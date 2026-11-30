import * as path from 'node:path';
import * as vscode from 'vscode';
import type { IEditorAdapter } from '../adapters/types';
import { classifyDocument } from '../core/agent-formats/registry';
import { validateWorkspacePath } from '../core/file-system/pathGuard';
import type { WorkspaceDiscoveryService } from '../discovery/WorkspaceDiscoveryService';
import type { ReaderPanelProvider } from '../providers/ReaderPanelProvider';

export function registerCommands(
  context: vscode.ExtensionContext,
  readerPanel: ReaderPanelProvider,
  discovery: WorkspaceDiscoveryService,
  adapter: IEditorAdapter
): void {
  const resolveTargetUri = (commandArg?: unknown): string | null => {
    let candidateUri: vscode.Uri | undefined;

    if (commandArg instanceof vscode.Uri) {
      candidateUri = commandArg;
    } else if (vscode.window.activeTextEditor?.document.uri) {
      candidateUri = vscode.window.activeTextEditor.document.uri;
    }

    if (!candidateUri || candidateUri.scheme !== 'file') {
      return null;
    }

    const roots = adapter.getWorkspaceFolders().map((f) => f.fsPath);
    if (roots.length === 0) {
      return null;
    }

    try {
      const validated = validateWorkspacePath(candidateUri.fsPath, roots, { requireExists: true });
      const relPath = path.relative(validated.workspaceRoot, validated.canonicalPath);
      const classification = classifyDocument(relPath);

      if (!classification) {
        void vscode.window.showWarningMessage(
          `AgentStack does not recognize "${path.basename(validated.canonicalPath)}" as a supported document.`
        );
        return null;
      }

      return vscode.Uri.file(validated.canonicalPath).toString();
    } catch {
      void vscode.window.showErrorMessage(
        'Selected file is outside the current workspace or cannot be accessed.'
      );
      return null;
    }
  };

  context.subscriptions.push(
    vscode.commands.registerCommand('aiDocViewer.openReader', (arg?: unknown) => {
      const targetUri = resolveTargetUri(arg);
      readerPanel.openOrFocus(targetUri ?? undefined);
    }),
    vscode.commands.registerCommand('aiDocViewer.openCurrentInReader', (arg?: unknown) => {
      const targetUri = resolveTargetUri(arg);
      if (targetUri) {
        readerPanel.openOrFocus(targetUri);
      } else if (!arg && !vscode.window.activeTextEditor) {
        readerPanel.openOrFocus();
      }
    }),
    vscode.commands.registerCommand('aiDocViewer.refresh', () => {
      void discovery.refresh();
      readerPanel.postMessage({ type: 'navigation:trigger', target: 'refresh' });
    }),
    vscode.commands.registerCommand('aiDocViewer.openSettings', () => {
      readerPanel.openOrFocus();
      readerPanel.postMessage({ type: 'navigation:trigger', target: 'settings' });
    })
  );
}
