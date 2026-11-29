import * as vscode from 'vscode';
import type { WorkspaceDiscoveryService } from '../discovery/WorkspaceDiscoveryService';

export class StatusBarProvider implements vscode.Disposable {
  private readonly statusBarItem: vscode.StatusBarItem;
  private readonly disposables: vscode.Disposable[] = [];

  constructor(private readonly discovery: WorkspaceDiscoveryService) {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'aiDocViewer.openReader';
    this.statusBarItem.name = 'AgentStack';

    this.updateVisibility();
    this.updateText(this.discovery.getFiles().length);

    this.disposables.push(
      this.statusBarItem,
      this.discovery.onDidUpdateFiles((files) => {
        this.updateText(files.length);
      }),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration('aiDocViewer.showStatusBarItem')) {
          this.updateVisibility();
        }
      })
    );
  }

  private updateVisibility(): void {
    const config = vscode.workspace.getConfiguration('aiDocViewer');
    const enabled = config.get<boolean>('showStatusBarItem', true);
    if (enabled) {
      this.statusBarItem.show();
    } else {
      this.statusBarItem.hide();
    }
  }

  private updateText(count: number): void {
    if (count > 0) {
      this.statusBarItem.text = `$(book) AgentStack (${count})`;
      this.statusBarItem.tooltip = `Open AgentStack Documentation Reader (${count} documents discovered)`;
    } else {
      this.statusBarItem.text = '$(book) AgentStack';
      this.statusBarItem.tooltip = 'Open AgentStack Documentation Reader';
    }
  }

  dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
