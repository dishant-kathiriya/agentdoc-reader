import * as vscode from 'vscode';
import { VSCodeAdapter } from '../vscode/VSCodeAdapter';

export class AntigravityAdapter extends VSCodeAdapter {
  constructor(context: vscode.ExtensionContext) {
    super(context, {
      editorId: 'antigravity',
      appName: vscode.env.appName,
      supportsWebviewPanel: true,
      supportsActivityBarView: true,
      supportsRevealInExplorer: true,
      supportsExternalUriConfirmation: true,
    });
  }
}
