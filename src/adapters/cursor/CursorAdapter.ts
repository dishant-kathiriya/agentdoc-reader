import * as vscode from 'vscode';
import { VSCodeAdapter } from '../vscode/VSCodeAdapter';

export class CursorAdapter extends VSCodeAdapter {
  constructor(context: vscode.ExtensionContext) {
    super(context, {
      editorId: 'cursor',
      appName: vscode.env.appName,
      supportsWebviewPanel: true,
      supportsActivityBarView: true,
      supportsRevealInExplorer: true,
      supportsExternalUriConfirmation: true,
    });
  }
}
