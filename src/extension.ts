import * as vscode from 'vscode';
import { createEditorAdapter } from './adapters/detect';
import { registerCommands } from './commands/registerCommands';
import { WorkspaceDiscoveryService } from './discovery/WorkspaceDiscoveryService';
import { LauncherViewProvider } from './providers/LauncherViewProvider';
import { ReaderPanelProvider } from './providers/ReaderPanelProvider';

export function activate(context: vscode.ExtensionContext): void {
  const adapter = createEditorAdapter(context);
  const discovery = new WorkspaceDiscoveryService(adapter);
  const readerPanel = new ReaderPanelProvider(context.extensionUri, adapter, discovery);
  const launcherProvider = new LauncherViewProvider();

  context.subscriptions.push(
    discovery,
    readerPanel,
    vscode.window.registerWebviewViewProvider(
      LauncherViewProvider.viewType,
      launcherProvider
    )
  );

  registerCommands(context, readerPanel, discovery);
  void discovery.refresh();
}

export function deactivate(): void {
  // All disposables are registered on context.subscriptions.
}
