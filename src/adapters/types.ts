import type { EditorId } from '../shared/ipc';

export interface EditorCapabilities {
  editorId: EditorId;
  appName: string;
  supportsWebviewPanel: boolean;
  supportsActivityBarView: boolean;
  supportsRevealInExplorer: boolean;
  supportsExternalUriConfirmation: boolean;
}

export interface WorkspaceFolderInfo {
  name: string;
  uri: string;
  fsPath: string;
}

export interface IEditorAdapter {
  getCapabilities(): EditorCapabilities;
  openFileInEditor(uri: string): Promise<void>;
  revealInExplorer(uri: string): Promise<void>;
  openExternalUrl(uri: string, confirmFirst: boolean): Promise<boolean>;
  getWorkspaceFolders(): WorkspaceFolderInfo[];
  getState<T>(key: string, defaultValue: T): T;
  setState<T>(key: string, value: T): Promise<void>;
}
