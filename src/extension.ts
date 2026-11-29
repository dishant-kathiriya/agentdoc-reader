import * as vscode from 'vscode';
import { createEditorAdapter } from './adapters/detect';
import { registerCommands } from './commands/registerCommands';
import { WorkspaceDiscoveryService } from './discovery/WorkspaceDiscoveryService';
import { ReaderPanelProvider } from './providers/ReaderPanelProvider';
import { DocumentNotificationManager } from './ui/DocumentNotificationManager';
import { StatusBarProvider } from './ui/StatusBarProvider';

export function activate(context: vscode.ExtensionContext): void {
  const adapter = createEditorAdapter(context);
  const discovery = new WorkspaceDiscoveryService(adapter);
  const readerPanel = new ReaderPanelProvider(context.extensionUri, adapter, discovery);
  const statusBar = new StatusBarProvider(discovery);
  const notificationManager = new DocumentNotificationManager(adapter, readerPanel);

  context.subscriptions.push(
    discovery,
    readerPanel,
    statusBar,
    notificationManager
  );

  registerCommands(context, readerPanel, discovery, adapter);
  void discovery.refresh();
}

export function deactivate(): void {
  // All disposables are registered on context.subscriptions.
}
