import * as path from 'node:path';
import * as vscode from 'vscode';
import type { IEditorAdapter } from '../adapters/types';
import { classifyDocument } from '../core/agent-formats/registry';
import { validateWorkspacePath } from '../core/file-system/pathGuard';
import type { ReaderPanelProvider } from '../providers/ReaderPanelProvider';

export class DocumentNotificationManager implements vscode.Disposable {
  private hasNotifiedInSession = false;
  private readonly disposables: vscode.Disposable[] = [];

  constructor(
    private readonly adapter: IEditorAdapter,
    private readonly readerPanel: ReaderPanelProvider
  ) {
    this.disposables.push(
      vscode.window.onDidChangeActiveTextEditor((editor) => {
        if (editor) {
          void this.handleEditorOpened(editor);
        }
      })
    );
  }

  private async handleEditorOpened(editor: vscode.TextEditor): Promise<void> {
    if (this.hasNotifiedInSession) {
      return;
    }

    const config = vscode.workspace.getConfiguration('aiDocViewer');
    const enabled = config.get<boolean>('enableOpenNotification', true);
    if (!enabled) {
      return;
    }

    const uri = editor.document.uri;
    if (uri.scheme !== 'file') {
      return;
    }

    const roots = this.adapter.getWorkspaceFolders().map((f) => f.fsPath);
    if (roots.length === 0) {
      return;
    }

    try {
      const validated = validateWorkspacePath(uri.fsPath, roots, { requireExists: true });
      const relPath = path.relative(validated.workspaceRoot, validated.canonicalPath);
      const classification = classifyDocument(relPath);

      if (!classification) {
        return;
      }

      // Mark notified so we only prompt at most once per session
      this.hasNotifiedInSession = true;

      const fileName = path.basename(validated.canonicalPath);
      const action = 'Open with AgentStack';
      const notNow = 'Not now';
      const optOut = "Don't show again";

      const choice = await vscode.window.showInformationMessage(
        `${fileName} can be viewed with rich formatting in AgentStack.`,
        action,
        notNow,
        optOut
      );

      if (choice === action) {
        this.readerPanel.openOrFocus(uri.toString());
      } else if (choice === optOut) {
        await config.update('enableOpenNotification', false, vscode.ConfigurationTarget.Global);
      }
      // "Not now" simply dismisses without updating persistent preferences
    } catch {
      // Path outside workspace or file unreadable — do nothing
    }
  }

  resetSession(): void {
    this.hasNotifiedInSession = false;
  }

  dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
