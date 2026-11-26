# Development Guide

## 1. Prerequisites

- **Node.js**: v20+ (tested on Node v24.22.1)
- **npm**: v10+ (note: on Windows PowerShell with restricted execution policies, invoke `npm.cmd`)
- **Host Editor**: Visual Studio Code `^1.85.0`, Google Antigravity, or Cursor

---

## 2. Project Structure

```text
├── src/
│   ├── extension.ts               # Activation & lifecycle
│   ├── adapters/                  # IEditorAdapter (vscode, antigravity, cursor)
│   ├── commands/                  # VS Code commands
│   ├── discovery/                 # Metadata-only scanner & debounced watcher
│   ├── providers/                 # LauncherViewProvider & ReaderPanelProvider
│   ├── core/                      # Host-agnostic domain logic
│   │   ├── agent-formats/         # Format registry & instruction analyzer
│   │   ├── cache/                 # LRU parse cache
│   │   ├── file-system/           # Path guard, document loader, bounded search
│   │   ├── markdown/              # markdown-it, Prism, sanitize-html
│   │   ├── parser/                # js-yaml v4+ frontmatter parser
│   │   ├── security/              # Secret & suspicious instruction scanner
│   │   └── validation/            # Zod frontmatter schemas
│   ├── shared/                    # Zod IPC contracts & theme IDs
│   └── utils/                     # Nonce & debounce helpers
├── webview/                       # React 18 + Vite UI
│   └── src/
│       ├── components/            # Sidebar, DocumentWorkspace, InfoPanel, QuickSwitcher
│       ├── pages/                 # SettingsView
│       ├── themes/                # 8 built-in themes + Mermaid config
│       ├── services/              # vscodeApi wrapper & lazy Mermaid renderer
│       └── i18n/                  # Externalized UI strings (en.json)
└── tests/unit/                    # Vitest unit & security test suites
```

---

## 3. Setup, Build & Test Commands

```bash
# Install dependencies
npm install

# Type-check Extension Host and Webview
npm run typecheck

# Build Extension Host (esbuild -> dist/extension.js) and Webview (vite -> dist/webview/)
npm run build

# Run unit and security tests
npm run test:unit

# Package .vsix (requires @vscode/vsce)
npm run package
```

---

## 4. Debugging in Extension Development Host

1. Open this repository in VS Code, Antigravity, or Cursor.
2. Run `npm run build`.
3. Press `F5` to launch an Extension Development Host window.
4. Open the **AI Doc Viewer** view in the Activity Bar and click **Open Documentation Reader**.

---

## 5. Contribution Guidelines

- Keep `src/core/` completely free of `vscode` imports so all domain and security logic remains unit-testable in Node.
- Never hardcode colors in React components; use the semantic CSS variables defined in `webview/src/themes/themes.ts`.
- Run `npm run typecheck`, `npm run build`, and `npm run test:unit` before submitting changes.
