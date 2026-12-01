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
  DEFAULT_EXTENSION_SETTINGS,
  ExtensionSettingsSchema,
  areUrisEqual,
  parseWebviewMessage,
  type DiscoveredFileDto,
  type ExtensionSettings,
  type HostToWebviewMessage,
} from '../shared/ipc';
import { createNonce } from '../utils/nonce';
import { buildWebviewCsp } from './csp';

const SETTINGS_STATE_KEY = 'aiDocViewer.settings';
const FAVORITES_STATE_KEY = 'aiDocViewer.favorites';
const RECENTS_STATE_KEY = 'aiDocViewer.recents';
const MAX_RECENTS = 20;

export const DEFAULT_SETTINGS: ExtensionSettings = DEFAULT_EXTENSION_SETTINGS;

export class ReaderPanelProvider implements vscode.Disposable {
  public static readonly viewType = 'aiDocViewer.reader';

  private panel: vscode.WebviewPanel | undefined;
  private currentDocumentUri: string | undefined;
  private currentRequestId = 0;
  private isWebviewReady = false;
  private pendingInitialDocument:
    | { uri: string; anchor?: string; baseUri?: string }
    | undefined;
  private activeSearchController: AbortController | undefined;
  private readonly parseCache = new DocumentParseCache<RenderedMarkdown>(50);
  private readonly disposables: vscode.Disposable[] = [];
  private readonly onDidActiveDocumentChangeEmitter = new vscode.EventEmitter<string | undefined>();
  public readonly onDidActiveDocumentChange = this.onDidActiveDocumentChangeEmitter.event;

  public getActiveDocumentUri(): string | undefined {
    return this.currentDocumentUri;
  }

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

        // Automatically update currently active document if still exists in workspace
        if (this.currentDocumentUri && this.panel && this.isWebviewReady) {
          const stillExists = files.some((f) =>
            areUrisEqual(f.uri, this.currentDocumentUri)
          );
          if (stillExists) {
            void this.openDocument(this.currentDocumentUri, undefined, undefined, true);
          } else {
            // Document was deleted or moved from workspace
            this.postMessage({
              type: 'document:error',
              code: 'FileNotFound',
              message: 'The currently open document was deleted or moved from the workspace.',
            });
          }
        }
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

  openOrFocus(initialDocumentUri?: string, anchor?: string, baseUri?: string): void {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Active);
      if (initialDocumentUri) {
        if (this.isWebviewReady) {
          void this.openDocument(initialDocumentUri, baseUri, anchor);
        } else {
          this.pendingInitialDocument = { uri: initialDocumentUri, anchor, baseUri };
        }
      }
      return;
    }

    this.isWebviewReady = false;
    this.pendingInitialDocument = initialDocumentUri
      ? { uri: initialDocumentUri, anchor, baseUri }
      : undefined;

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
        this.isWebviewReady = false;
        this.pendingInitialDocument = undefined;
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

  public getSettings(): ExtensionSettings {
    const stored = this.adapter.getState<unknown>(SETTINGS_STATE_KEY, DEFAULT_SETTINGS);
    const parsed = ExtensionSettingsSchema.safeParse(stored);
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  }

  public async updateSettings(patch: Partial<ExtensionSettings>): Promise<ExtensionSettings> {
    const next: ExtensionSettings = {
      ...this.getSettings(),
      ...patch,
    };
    await this.adapter.setState(SETTINGS_STATE_KEY, next);
    this.postMessage({
      type: 'settings:updated',
      settings: next,
    });
    return next;
  }

  public getFavorites(): string[] {
    const raw = this.adapter.getState<unknown>(FAVORITES_STATE_KEY, []);
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
  }

  public async toggleFavorite(uri: string): Promise<string[]> {
    const current = this.getFavorites();
    const next = current.includes(uri)
      ? current.filter((u) => u !== uri)
      : [...current, uri];
    await this.adapter.setState(FAVORITES_STATE_KEY, next);
    this.postMessage({
      type: 'state:userListsUpdated',
      favorites: next,
      recentUris: this.getRecents(),
    });
    return next;
  }

  public getRecents(): string[] {
    const raw = this.adapter.getState<unknown>(RECENTS_STATE_KEY, []);
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
  }

  public async recordRecent(uri: string): Promise<void> {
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
        this.isWebviewReady = true;
        const capabilities = this.adapter.getCapabilities();
        const folders = this.adapter.getWorkspaceFolders();
        const files = await this.discovery.refresh();

        const targetToOpen = this.pendingInitialDocument;
        this.pendingInitialDocument = undefined;

        const hasInitialTarget = Boolean(targetToOpen || this.currentDocumentUri);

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
          hasInitialTarget,
          activeDocumentUri: targetToOpen
            ? targetToOpen.uri
            : this.currentDocumentUri,
        });

        if (targetToOpen) {
          void this.openDocument(
            targetToOpen.uri,
            targetToOpen.baseUri,
            targetToOpen.anchor
          );
        }
        break;
      }
      case 'state:updateSettings': {
        await this.updateSettings(msg.settings);
        break;
      }
      case 'link:openExternal': {
        const settings = this.getSettings();
        await this.adapter.openExternalUrl(msg.url, settings.confirmExternalLinks);
        break;
      }
      case 'document:open': {
        await this.openDocument(
          msg.uri,
          msg.baseUri,
          msg.anchor,
          false,
          msg.requestId
        );
        break;
      }
      case 'document:refresh': {
        if (this.currentDocumentUri) {
          await this.openDocument(
            this.currentDocumentUri,
            undefined,
            undefined,
            true
          );
        }
        break;
      }
      case 'document:openInEditor': {
        const validated = this.validateUriToFsPath(msg.uri);
        if (validated) {
          await this.adapter.openFileInEditor(
            vscode.Uri.file(validated).toString()
          );
        }
        break;
      }
      case 'document:revealInExplorer': {
        const validated = this.validateUriToFsPath(msg.uri);
        if (validated) {
          await this.adapter.revealInExplorer(
            vscode.Uri.file(validated).toString()
          );
        }
        break;
      }
      case 'state:toggleFavorite': {
        await this.toggleFavorite(msg.uri);
        break;
      }
      case 'navigation:openSettings': {
        this.postMessage({ type: 'navigation:trigger', target: 'settings' });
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

  public async openDocument(
    uriOrRelative: string,
    baseUri?: string,
    anchor?: string,
    forceRefresh: boolean = false,
    clientRequestId?: number
  ): Promise<void> {
    if (!this.panel) {
      return;
    }

    const reqId = clientRequestId ?? ++this.currentRequestId;
    this.currentRequestId = reqId;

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

      // Discard stale response if a newer document open request has occurred
      if (reqId !== this.currentRequestId) {
        return;
      }

      this.currentDocumentUri = doc.uri;
      this.postMessage({ type: 'document:loaded', document: doc, requestId: reqId });
      this.onDidActiveDocumentChangeEmitter.fire(doc.uri);
      await this.recordRecent(doc.uri);
    } catch (err) {
      if (reqId !== this.currentRequestId) {
        return;
      }
      this.postMessage({
        type: 'document:error',
        code: err instanceof Error ? err.name : 'DocumentLoadError',
        message: err instanceof Error ? err.message : 'Unable to load document.',
        requestId: reqId,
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

    const csp = buildWebviewCsp(webview.cspSource, nonce);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <meta property="csp-nonce" nonce="${nonce}" />
  <title>AgentDoc Reader</title>
  <link rel="stylesheet" href="${styleUri.toString()}" />
</head>
<body>
  <div id="root" data-view-type="reader"></div>
  <script nonce="${nonce}">
    window.__AGENTSTACK_VIEW_TYPE__ = 'reader';
  </script>
  <script nonce="${nonce}" type="module" src="${scriptUri.toString()}"></script>
</body>
</html>`;
  }

  dispose(): void {
    this.panel?.dispose();
    this.onDidActiveDocumentChangeEmitter.dispose();
    while (this.disposables.length > 0) {
      this.disposables.pop()?.dispose();
    }
  }
}
