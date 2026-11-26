import path from 'node:path';
import * as vscode from 'vscode';
import type { IEditorAdapter } from '../adapters/types';
import { DocumentParseCache } from '../core/cache/LruCache';
import { searchWorkspaceFiles } from '../core/file-system/contentSearch';
import { loadWorkspaceDocument } from '../core/file-system/documentLoader';
import { validateWorkspacePath } from '../core/file-system/pathGuard';
import type { RenderedMarkdown } from '../core/markdown/renderer';
import type { DiscoveredFile } from '../discovery/scanner';
import type { WorkspaceDiscoveryService } from '../discovery/WorkspaceDiscoveryService';
import {
  ExtensionSettingsSchema,
  parseWebviewMessage,
  type DiscoveredFileDto,
  type ExtensionSettings,
  type HostToWebviewMessage,
} from '../shared/ipc';
import { createNonce } from '../utils/nonce';

const SETTINGS_STATE_KEY = 'aiDocViewer.settings';
const FAVORITES_STATE_KEY = 'aiDocViewer.favorites';
const RECENTS_STATE_KEY = 'aiDocViewer.recents';
const MAX_RECENTS = 20;

const DEFAULT_SETTINGS: ExtensionSettings = {
  theme: 'graphite-dark',
  confirmExternalLinks: true,
  autoOpenReadme: true,
  fontSizePx: 15,
  readingWidthCh: 78,
  lineHeight: 1.7,
  density: 'comfortable',
  showToc: true,
  enableMermaid: true,
  enableSecretScan: true,
  enableSuspiciousInstructionScan: true,
};

export class ReaderPanelProvider implements vscode.Disposable {
  public static readonly viewType = 'aiDocViewer.reader';

  private panel: vscode.WebviewPanel | undefined;
  private currentDocumentUri: string | undefined;
  private activeSearchController: AbortController | undefined;
  private readonly parseCache = new DocumentParseCache<RenderedMarkdown>(50);
  private readonly disposables: vscode.Disposable[] = [];

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly adapter: IEditorAdapter,
    private readonly discovery: WorkspaceDiscoveryService
  ) {
    this.disposables.push(
      this.discovery.onDidUpdateFiles((files) => {
        this.parseCache.clear();
        this.postMessage({
          type: 'workspace:filesUpdated',
          files: this.toDtos(files),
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

  openOrFocus(): void {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Active);
      return;
    }

    const webviewDistUri = vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview');
    const workspaceRoots = this.adapter
      .getWorkspaceFolders()
      .map((folder) => vscode.Uri.parse(folder.uri));

    const panel = vscode.window.createWebviewPanel(
      ReaderPanelProvider.viewType,
      'AgentDoc Reader',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [webviewDistUri, ...workspaceRoots],
      }
    );

    this.panel = panel;
    panel.webview.html = this.getHtml(panel.webview, webviewDistUri);

    panel.onDidDispose(
      () => {
        this.panel = undefined;
      },
      null,
      this.disposables
    );

    panel.webview.onDidReceiveMessage(
      (raw: unknown) => {
        void this.handleMessage(raw);
      },
      null,
      this.disposables
    );
  }

  postMessage(message: HostToWebviewMessage): void {
    if (!this.panel) {
      return;
    }
    void this.panel.webview.postMessage(message);
  }

  private getSettings(): ExtensionSettings {
    const stored = this.adapter.getState<unknown>(SETTINGS_STATE_KEY, DEFAULT_SETTINGS);
    const parsed = ExtensionSettingsSchema.safeParse(stored);
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  }

  private getFavorites(): string[] {
    const raw = this.adapter.getState<unknown>(FAVORITES_STATE_KEY, []);
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
  }

  private getRecents(): string[] {
    const raw = this.adapter.getState<unknown>(RECENTS_STATE_KEY, []);
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
  }

  private async recordRecent(uri: string): Promise<void> {
    const next = [uri, ...this.getRecents().filter((u) => u !== uri)].slice(0, MAX_RECENTS);
    await this.adapter.setState(RECENTS_STATE_KEY, next);
    this.postMessage({
      type: 'state:userListsUpdated',
      favorites: this.getFavorites(),
      recentUris: next,
    });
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
        const files = await this.discovery.refresh();
        this.postMessage({
          type: 'host:initialized',
          workspace: {
            editorId: capabilities.editorId,
            appName: capabilities.appName,
            workspaceNames: folders.map((f) => f.name),
            fileCount: files.length,
          },
          settings: this.getSettings(),
          files: this.toDtos(files),
          favorites: this.getFavorites(),
          recentUris: this.getRecents(),
        });
        break;
      }
      case 'state:updateSettings': {
        const next: ExtensionSettings = {
          ...this.getSettings(),
          ...msg.settings,
        };
        await this.adapter.setState(SETTINGS_STATE_KEY, next);
        this.postMessage({
          type: 'settings:updated',
          settings: next,
        });
        break;
      }
      case 'link:openExternal': {
        const settings = this.getSettings();
        await this.adapter.openExternalUrl(msg.url, settings.confirmExternalLinks);
        break;
      }
      case 'document:open': {
        await this.openDocument(msg.uri, msg.baseUri, msg.anchor, false);
        break;
      }
      case 'document:refresh': {
        if (this.currentDocumentUri) {
          await this.openDocument(this.currentDocumentUri, undefined, undefined, true);
        }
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
      case 'state:toggleFavorite': {
        const current = this.getFavorites();
        const next = current.includes(msg.uri)
          ? current.filter((u) => u !== msg.uri)
          : [...current, msg.uri];
        await this.adapter.setState(FAVORITES_STATE_KEY, next);
        this.postMessage({
          type: 'state:userListsUpdated',
          favorites: next,
          recentUris: this.getRecents(),
        });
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

  private async openDocument(
    uriOrRelative: string,
    baseUri?: string,
    anchor?: string,
    forceRefresh: boolean = false
  ): Promise<void> {
    if (!this.panel) {
      return;
    }

    try {
      let targetFsPath: string;
      if (baseUri) {
        const baseFsPath = baseUri.startsWith('file://')
          ? vscode.Uri.parse(baseUri).fsPath
          : baseUri;
        targetFsPath = path.resolve(path.dirname(baseFsPath), decodeURIComponent(uriOrRelative));
      } else {
        targetFsPath = uriOrRelative.startsWith('file://')
          ? vscode.Uri.parse(uriOrRelative).fsPath
          : uriOrRelative;
      }

      const workspaceRoots = this.adapter.getWorkspaceFolders().map((f) => ({
        name: f.name,
        fsPath: f.fsPath,
        toUri: (p: string) => vscode.Uri.file(p).toString(),
      }));

      const webview = this.panel.webview;
      const settings = this.getSettings();
      const doc = await loadWorkspaceDocument({
        targetFsPath,
        workspaceRoots,
        toWebviewUri: (p) => webview.asWebviewUri(vscode.Uri.file(p)).toString(),
        cache: this.parseCache,
        allDiscoveredFiles: this.discovery.getFiles(),
        anchor,
        forceRefresh,
        securityOptions: {
          enableSecretScan: settings.enableSecretScan,
          enableSuspiciousInstructionScan: settings.enableSuspiciousInstructionScan,
        },
      });

      this.currentDocumentUri = doc.uri;
      this.postMessage({ type: 'document:loaded', document: doc });
      await this.recordRecent(doc.uri);
    } catch (err) {
      this.postMessage({
        type: 'document:error',
        code: err instanceof Error ? err.name : 'DocumentLoadError',
        message: err instanceof Error ? err.message : 'Unable to load document.',
      });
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

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; font-src ${webview.cspSource}; connect-src 'none'; frame-src 'none'; object-src 'none';" />
  <title>AgentDoc Reader</title>
  <link rel="stylesheet" href="${styleUri.toString()}" />
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" type="module" src="${scriptUri.toString()}"></script>
</body>
</html>`;
  }

  dispose(): void {
    this.panel?.dispose();
    while (this.disposables.length > 0) {
      this.disposables.pop()?.dispose();
    }
  }
}
