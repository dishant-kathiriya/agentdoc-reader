import * as vscode from 'vscode';
import type { WorkspaceDiscoveryService } from '../discovery/WorkspaceDiscoveryService';
import type { ReaderPanelProvider } from '../providers/ReaderPanelProvider';

export function registerCommands(
  context: vscode.ExtensionContext,
  readerPanel: ReaderPanelProvider,
  discovery: WorkspaceDiscoveryService
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('aiDocViewer.openReader', () => {
      readerPanel.openOrFocus();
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
