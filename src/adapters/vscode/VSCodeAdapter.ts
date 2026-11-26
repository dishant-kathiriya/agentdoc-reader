import * as vscode from 'vscode';
import type { EditorCapabilities, IEditorAdapter, WorkspaceFolderInfo } from '../types';

export class VSCodeAdapter implements IEditorAdapter {
  constructor(
    protected readonly context: vscode.ExtensionContext,
    protected readonly capabilities: EditorCapabilities = {
      editorId: 'vscode',
      appName: vscode.env.appName,
      supportsWebviewPanel: true,
      supportsActivityBarView: true,
      supportsRevealInExplorer: true,
      supportsExternalUriConfirmation: true,
    }
  ) {}

  getCapabilities(): EditorCapabilities {
    return this.capabilities;
  }

  async openFileInEditor(uri: string): Promise<void> {
    const parsed = vscode.Uri.parse(uri);
    const doc = await vscode.workspace.openTextDocument(parsed);
    await vscode.window.showTextDocument(doc, { preview: false });
  }

  async revealInExplorer(uri: string): Promise<void> {
    try {
      await vscode.commands.executeCommand('revealInExplorer', vscode.Uri.parse(uri));
    } catch {
      void vscode.window.showWarningMessage('Unable to reveal file in Explorer.');
    }
  }

  async openExternalUrl(uri: string, confirmFirst: boolean): Promise<boolean> {
    const parsed = vscode.Uri.parse(uri);
    const scheme = parsed.scheme.toLowerCase();
    if (scheme !== 'http' && scheme !== 'https' && scheme !== 'mailto') {
      return false;
    }

    if (confirmFirst) {
      const choice = await vscode.window.showWarningMessage(
        `Open external URL?\n${uri}`,
        { modal: true },
        'Open'
      );
      if (choice !== 'Open') {
        return false;
      }
    }

    return vscode.env.openExternal(parsed);
  }

  getWorkspaceFolders(): WorkspaceFolderInfo[] {
    return (vscode.workspace.workspaceFolders ?? []).map((folder) => ({
      name: folder.name,
      uri: folder.uri.toString(),
      fsPath: folder.uri.fsPath,
    }));
  }

  getState<T>(key: string, defaultValue: T): T {
    return this.context.globalState.get<T>(key, defaultValue);
  }

  async setState<T>(key: string, value: T): Promise<void> {
    await this.context.globalState.update(key, value);
  }
}
