import * as vscode from 'vscode';
import type { EditorId } from '../shared/ipc';
import type { IEditorAdapter } from './types';
import { VSCodeAdapter } from './vscode/VSCodeAdapter';
import { AntigravityAdapter } from './antigravity/AntigravityAdapter';
import { CursorAdapter } from './cursor/CursorAdapter';

export function detectEditorId(appName: string, uriScheme: string): EditorId {
  const normalizedApp = appName.toLowerCase();
  const normalizedScheme = uriScheme.toLowerCase();

  if (normalizedApp.includes('antigravity') || normalizedScheme.includes('antigravity')) {
    return 'antigravity';
  }
  if (normalizedApp.includes('cursor') || normalizedScheme.includes('cursor')) {
    return 'cursor';
  }
  if (normalizedApp.includes('visual studio code') || normalizedScheme === 'vscode' || normalizedScheme === 'vscode-insiders') {
    return 'vscode';
  }
  return 'unknown';
}

export function createEditorAdapter(context: vscode.ExtensionContext): IEditorAdapter {
  const editorId = detectEditorId(vscode.env.appName, vscode.env.uriScheme);

  switch (editorId) {
    case 'antigravity':
      return new AntigravityAdapter(context);
    case 'cursor':
      return new CursorAdapter(context);
    case 'vscode':
    case 'unknown':
    default:
      return new VSCodeAdapter(context, {
        editorId,
        appName: vscode.env.appName,
        supportsWebviewPanel: true,
        supportsActivityBarView: true,
        supportsRevealInExplorer: true,
        supportsExternalUriConfirmation: true,
      });
  }
}
