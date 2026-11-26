# Editor Compatibility Strategy

## 1. Compatibility Philosophy

We do **not** assume all VS Code-compatible editors expose identical APIs, URI schemes, or Webview behaviors. All host interactions go through an `IEditorAdapter` abstraction (`src/adapters/types.ts`), and compatibility is documented only for editors that are **actually tested**.

---

## 2. Target Editors

### Initial Targets
| Editor | Status | Adapter | Notes |
| :--- | :--- | :--- | :--- |
| **Visual Studio Code** | Primary Target | `VSCodeAdapter` | Baseline `vscode` API (`^1.85.0`) |
| **Google Antigravity** | Primary Target | `AntigravityAdapter` | VS Code-based fork; requires independent verification of Webview CSP, `appName`, and custom panel placement |
| **Cursor** | Primary Target | `CursorAdapter` | VS Code-based fork; verify `.cursor/rules/*.mdc` handling and Webview resource loading |

### Future Targets (Post-v1)
- **Windsurf**
- **VSCodium** (verify Open VSX packaging & lack of proprietary APIs)

---

## 3. Editor Compatibility Layer (`IEditorAdapter`)

```typescript
export interface EditorCapabilities {
  editorId: 'vscode' | 'antigravity' | 'cursor' | 'unknown';
  appName: string;
  supportsWebviewPanel: boolean;
  supportsActivityBarView: boolean;
  supportsRevealInExplorer: boolean;
  supportsExternalUriConfirmation: boolean;
}

export interface IEditorAdapter {
  getCapabilities(): EditorCapabilities;
  openFileInEditor(uri: string): Promise<void>;
  revealInExplorer(uri: string): Promise<void>;
  openExternalUrl(uri: string): Promise<boolean>;
  getWorkspaceFolders(): WorkspaceFolderInfo[];
  getState<T>(key: string, defaultValue: T): T;
  setState<T>(key: string, value: T): Promise<void>;
}
```

### Runtime Detection (`src/adapters/detect.ts`)
- Inspects `vscode.env.appName` and `vscode.env.uriScheme` safely at activation time.
- Falls back cleanly to `VSCodeAdapter` for unrecognized VS Code forks rather than crashing.

---

## 4. Known Risks & API Differences

1. **Webview `asWebviewUri` & `localResourceRoots`**: Some forks use custom internal schemes (`vscode-webview://` vs fork-specific schemes). The adapter must never hardcode `vscode-webview://` in CSP; always use `${webview.cspSource}`.
2. **Command IDs**: Standard commands like `revealInExplorer` and `vscode.open` exist across forks, but if a command fails or is absent, the adapter catches the error and shows a non-fatal notification.
3. **Extension Engine Version**: Keep `engines.vscode` in `package.json` conservative (`^1.85.0`) so older fork bases (Cursor / Antigravity / VSCodium) can install the `.vsix` cleanly.
4. **Activation Events**: Use `onView:aiDocViewer.sidebar` and `onCommand:aiDocViewer.open` rather than `*` so startup impact is zero until the user opens the viewer.

---

## 5. Independent Verification Requirement

Before claiming support for Antigravity or Cursor, we will package the `.vsix` and run the verification checklist in each editor independently:
- Extension activates without console errors.
- Sidebar and Document Workspace Webviews render with strict CSP.
- Local workspace images load via `asWebviewUri`.
- "Open Original File in Editor" and "Reveal in Explorer" work.
- Host editor theme and settings remain 100% untouched.
