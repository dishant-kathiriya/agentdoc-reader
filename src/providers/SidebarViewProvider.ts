import * as vscode from 'vscode';
import type { IEditorAdapter } from '../adapters/types';
import { searchWorkspaceFiles } from '../core/file-system/contentSearch';
import { validateWorkspacePath } from '../core/file-system/pathGuard';
import type { DiscoveredFile } from '../discovery/scanner';
import type { WorkspaceDiscoveryService } from '../discovery/WorkspaceDiscoveryService';
import {
  parseWebviewMessage,
  type DiscoveredFileDto,
  type HostToWebviewMessage,
} from '../shared/ipc';
import { createNonce } from '../utils/nonce';
import { buildWebviewCsp } from './csp';
import type { ReaderPanelProvider } from './ReaderPanelProvider';

export class SidebarViewProvider implements vscode.WebviewViewProvider, vscode.Disposable {
  public static readonly viewType = 'aiDocViewer.sidebarView';

  private view: vscode.WebviewView | undefined;
  private activeSearchController: AbortController | undefined;
  private readonly disposables: vscode.Disposable[] = [];

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly adapter: IEditorAdapter,
    private readonly discovery: WorkspaceDiscoveryService,
    private readonly readerPanel: ReaderPanelProvider
  ) {
    this.disposables.push(
      this.discovery.onDidUpdateFiles((files) => {
        this.postMessage({
          type: 'workspace:filesUpdated',
          files: this.toDtos(files),
        });
      }),
      this.readerPanel.onDidActiveDocumentChange((uri) => {
        this.postMessage({
          type: 'document:activeChanged',
          uri,
        });
      })
    );
  }

  private toDtos(files: readonly DiscoveredFile[]): DiscoveredFileDto[] {
    return files.map((f) => ({
      uri: f.uri,
      relativePath: f.relativePath,
      workspaceName: f.workspaceName,
      fileName: f.fileName,
      category: f.category,
      formatId: f.formatId,
      formatLabel: f.formatLabel,
      sizeBytes: f.sizeBytes,
      mtimeMs: f.mtimeMs,
    }));
  }

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void {
    this.view = webviewView;

    const webviewDistUri = vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview');
    const workspaceRoots = this.adapter
      .getWorkspaceFolders()
      .map((folder) => vscode.Uri.parse(folder.uri));

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [webviewDistUri, ...workspaceRoots],
    };

    webviewView.webview.html = this.getHtml(webviewView.webview, webviewDistUri);

    webviewView.onDidDispose(
      () => {
        this.view = undefined;
      },
      null,
      this.disposables
    );

    webviewView.webview.onDidReceiveMessage(
      (raw: unknown) => {
        void this.handleMessage(raw);
      },
      null,
      this.disposables
    );
  }

  public postMessage(message: HostToWebviewMessage): void {
    if (!this.view) {
      return;
    }
    void this.view.webview.postMessage(message);
  }

  private async handleMessage(raw: unknown): Promise<void> {
    const msg = parseWebviewMessage(raw);
    if (!msg) {
      return;
    }

    switch (msg.type) {
      case 'app:ready': {
        const capabilities = this.adapter.getCapabilities();
        const folders = this.adapter.getWorkspaceFolders();
        const files = this.discovery.getFiles();
        const settings = this.readerPanel.getSettings();
        const favorites = this.readerPanel.getFavorites();
        const recentUris = this.readerPanel.getRecents();
        const activeUri = this.readerPanel.getActiveDocumentUri();

        this.postMessage({
          type: 'host:initialized',
          workspace: {
            editorId: capabilities.editorId,
            appName: capabilities.appName,
            workspaceNames: folders.map((f) => f.name),
            fileCount: files.length,
          },
          settings,
          files: this.toDtos(files),
          favorites,
          recentUris,
          activeDocumentUri: activeUri,
        });
        break;
      }

      case 'document:open': {
        this.readerPanel.openOrFocus(msg.uri, msg.anchor, msg.baseUri);
        break;
      }

      case 'state:toggleFavorite': {
        const nextFavorites = await this.readerPanel.toggleFavorite(msg.uri);
        this.postMessage({
          type: 'state:userListsUpdated',
          favorites: nextFavorites,
          recentUris: this.readerPanel.getRecents(),
        });
        break;
      }

      case 'state:updateSettings': {
        const nextSettings = await this.readerPanel.updateSettings(msg.settings);
        this.postMessage({
          type: 'settings:updated',
          settings: nextSettings,
        });
        break;
      }

      case 'document:openInEditor': {
        const validated = this.validateUriToFsPath(msg.uri);
        if (validated) {
          await this.adapter.openFileInEditor(vscode.Uri.file(validated).toString());
        }
        break;
      }

      case 'document:revealInExplorer': {
        const validated = this.validateUriToFsPath(msg.uri);
        if (validated) {
          await this.adapter.revealInExplorer(vscode.Uri.file(validated).toString());
        }
        break;
      }

      case 'document:refresh': {
        await this.discovery.refresh();
        break;
      }

      case 'navigation:openSettings': {
        this.readerPanel.openOrFocus();
        this.readerPanel.postMessage({ type: 'navigation:trigger', target: 'settings' });
        break;
      }

      case 'search:content': {
        this.activeSearchController?.abort();
        const controller = new AbortController();
        this.activeSearchController = controller;
        const roots = this.adapter.getWorkspaceFolders().map((f) => f.fsPath);
        const matches = await searchWorkspaceFiles({
          query: msg.query,
          files: this.discovery.getFiles(),
          workspaceRoots: roots,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          this.postMessage({
            type: 'search:results',
            query: msg.query,
            matches,
          });
        }
        break;
      }
    }
  }

  private validateUriToFsPath(uriOrPath: string): string | null {
    try {
      const fsPath = uriOrPath.startsWith('file://')
        ? vscode.Uri.parse(uriOrPath).fsPath
        : uriOrPath;
      const roots = this.adapter.getWorkspaceFolders().map((f) => f.fsPath);
      return validateWorkspacePath(fsPath, roots, { requireExists: true }).canonicalPath;
    } catch {
      return null;
    }
  }

  private getHtml(webview: vscode.Webview, webviewDistUri: vscode.Uri): string {
    const nonce = createNonce();
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(webviewDistUri, 'assets', 'index.js')
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(webviewDistUri, 'assets', 'index.css')
    );

    const csp = buildWebviewCsp(webview.cspSource, nonce);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <title>AgentStack Explorer</title>
  <link rel="stylesheet" href="${styleUri.toString()}" />
</head>
<body>
  <div id="root" data-view-type="sidebar"></div>
  <script nonce="${nonce}">
    window.__AGENTSTACK_VIEW_TYPE__ = 'sidebar';
  </script>
  <script nonce="${nonce}" type="module" src="${scriptUri.toString()}"></script>
</body>
</html>`;
  }

  dispose(): void {
    while (this.disposables.length > 0) {
      this.disposables.pop()?.dispose();
    }
  }
}
