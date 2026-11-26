import * as vscode from 'vscode';
import type { IEditorAdapter } from '../adapters/types';
import { debounce } from '../utils/debounce';
import { scanWorkspaceFolders, type DiscoveredFile } from './scanner';

export class WorkspaceDiscoveryService implements vscode.Disposable {
  private files: DiscoveredFile[] = [];
  private readonly disposables: vscode.Disposable[] = [];
  private readonly onDidUpdateEmitter = new vscode.EventEmitter<readonly DiscoveredFile[]>();
  public readonly onDidUpdateFiles = this.onDidUpdateEmitter.event;

  private readonly debouncedRefresh: ReturnType<typeof debounce>;

  constructor(private readonly adapter: IEditorAdapter) {
    this.debouncedRefresh = debounce(() => {
      void this.refresh();
    }, 250);

    const watcher = vscode.workspace.createFileSystemWatcher('**/*');
    this.disposables.push(
      watcher,
      watcher.onDidCreate(() => this.debouncedRefresh()),
      watcher.onDidChange(() => this.debouncedRefresh()),
      watcher.onDidDelete(() => this.debouncedRefresh()),
      vscode.workspace.onDidChangeWorkspaceFolders(() => this.debouncedRefresh()),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration('aiDocViewer.excludePatterns')) {
          this.debouncedRefresh();
        }
      }),
      this.onDidUpdateEmitter
    );
  }

  getFiles(): readonly DiscoveredFile[] {
    return this.files;
  }

  async refresh(): Promise<readonly DiscoveredFile[]> {
    const excludePatterns = vscode.workspace
      .getConfiguration('aiDocViewer')
      .get<string[]>('excludePatterns', []);

    const folders = this.adapter.getWorkspaceFolders().map((folder) => ({
      name: folder.name,
      fsPath: folder.fsPath,
      toUri: (fsPath: string) => vscode.Uri.file(fsPath).toString(),
    }));

    this.files = await scanWorkspaceFolders(folders, excludePatterns);
    this.onDidUpdateEmitter.fire(this.files);
    return this.files;
  }

  dispose(): void {
    this.debouncedRefresh.cancel();
    while (this.disposables.length > 0) {
      this.disposables.pop()?.dispose();
    }
  }
}
