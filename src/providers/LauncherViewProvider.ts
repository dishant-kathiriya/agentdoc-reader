import * as vscode from 'vscode';
import { createNonce } from '../utils/nonce';

export class LauncherViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'aiDocViewer.launcher';

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    webviewView.webview.options = {
      enableScripts: true,
    };

    const nonce = createNonce();
    webviewView.webview.html = this.getHtml(webviewView.webview, nonce);

    webviewView.webview.onDidReceiveMessage((message: unknown) => {
      if (
        typeof message === 'object' &&
        message !== null &&
        'type' in message &&
        (message as { type: unknown }).type === 'launcher:openReader'
      ) {
        void vscode.commands.executeCommand('aiDocViewer.openReader');
      }
    });
  }

  private getHtml(webview: vscode.Webview, nonce: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'none'; frame-src 'none'; object-src 'none';" />
  <title>AgentDoc Reader</title>
  <style>
    body {
      font-family: var(--vscode-font-family);
      color: var(--vscode-foreground);
      padding: 12px;
      margin: 0;
    }
    p {
      font-size: 12px;
      line-height: 1.5;
      color: var(--vscode-descriptionForeground);
      margin: 0 0 12px 0;
    }
    button {
      width: 100%;
      padding: 8px 12px;
      border: none;
      border-radius: 4px;
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
    }
    button:hover {
      background: var(--vscode-button-hoverBackground);
    }
  </style>
</head>
<body>
  <p>Open the dedicated Documentation &amp; Agent Instructions Reader in an editor tab.</p>
  <button id="open-reader" type="button">Open Documentation Reader</button>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    document.getElementById('open-reader')?.addEventListener('click', () => {
      vscode.postMessage({ type: 'launcher:openReader' });
    });
  </script>
</body>
</html>`;
  }
}
