# Technical Architecture

## 1. Architectural Overview

The extension uses a **layered, modular architecture** separating host editor APIs, pure domain logic, and the React Webview UI:

```text
+-------------------------------------------------------------------+
|                        Host Editor (VS Code / Antigravity / Cursor)|
+-------------------------------------------------------------------+
|  src/adapters/ (IEditorAdapter)                                   |
|   ├── vscode/     ├── antigravity/     └── cursor/                |
+-------------------------------------------------------------------+
|  src/extension.ts  |  src/commands/  |  src/providers/            |
|  src/discovery/ (Workspace scanner + debounced FileSystemWatcher) |
+-------------------------------------------------------------------+
|  src/core/ (Pure TypeScript, host-agnostic, unit-testable)        |
|   ├── agent-formats/   ├── markdown/    ├── parser/               |
|   ├── security/        ├── validation/  ├── cache/                |
|   └── file-system/                                                |
+===================================================================+
|          Zod-Validated Typed RPC (postMessage / onDidReceive)     |
+===================================================================+
|  webview/ (React + Vite + CSS Variables + Mermaid + i18n)         |
|   ├── components/  ├── layouts/  ├── pages/  ├── themes/          |
|   └── hooks/       └── services/                                  |
+-------------------------------------------------------------------+
```

---

## 2. Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| Language | TypeScript (strict mode) | End-to-end type safety across Extension Host, Core, and Webview |
| Host API | VS Code Extension API (`@types/vscode`) | Baseline API shared across VS Code, Antigravity, and Cursor |
| Host Bundler | `esbuild` | Bundles `src/extension.ts` for fast activation (externalizes `vscode`) |
| Webview UI | React 18 + Vite | Fast HMR during dev, small single-bundle production output for Webview |
| Styling | Vanilla CSS + CSS Custom Properties | Zero runtime CSS-in-JS overhead; clean 8-theme token switching |
| Markdown Engine | `markdown-it` + GFM/footnote/task-list/heading-anchor plugins | Fast, extensible, deterministic, synchronous CommonMark + GFM parsing |
| Syntax Highlighting | `prismjs` (core + common languages) | Lightweight, works cleanly with CSS custom properties for all 8 themes |
| Frontmatter | `js-yaml` v4+ (`yaml.load()`, safe by default) + custom delimiter extractor | Parses YAML frontmatter without executing arbitrary JS/tags |
| HTML Sanitization | `sanitize-html` (Extension Host) + `DOMPurify` (Webview DOM) | Pure-JS host sanitization (avoids `jsdom` bloat) + Webview DOM defense-in-depth |
| Diagrams | `mermaid` (lazy-loaded in Webview) | Renders fenced `mermaid` blocks safely with `securityLevel: 'strict'` |
| Validation | `zod` | Validates IPC messages, settings, and agent frontmatter schemas |
| Unit Testing | `vitest` | Fast unit/security testing for `src/core/` and `webview/` |
| E2E / Host Testing | `@vscode/test-electron` | Verifies extension activation, commands, and Webview lifecycle |

### YAML Frontmatter Parsing (`src/core/parser/`)
- Uses `js-yaml` v4+ (`yaml.load()`), which enforces safe YAML parsing by default without executing arbitrary JavaScript or custom tags.
- Wrapped in `try/catch`: malformed YAML frontmatter never crashes document rendering; instead, it emits a structured, **line-numbered warning** (offset to document line numbers) in the Info Panel and renders the document body safely.
- **Unknown Field Preservation**: Unrecognized frontmatter keys are preserved as-is in the parsed metadata object for display in the Info Panel without mutation or deletion.

---

## 3. Directory Structure

```text
ai-doc-viewer/
├── package.json
├── tsconfig.json
├── tsconfig.webview.json
├── vite.config.ts
├── vitest.config.ts
├── README.md
├── CHANGELOG.md
├── LICENSE
├── docs/
│   ├── PRODUCT_REQUIREMENTS.md
│   ├── TECHNICAL_ARCHITECTURE.md
│   ├── UI_UX_SPECIFICATION.md
│   ├── THEME_SYSTEM.md
│   ├── SECURITY_ARCHITECTURE.md
│   ├── FILE_FORMAT_SUPPORT.md
│   ├── EDITOR_COMPATIBILITY.md
│   ├── DEVELOPMENT_ROADMAP.md
│   └── TESTING_STRATEGY.md
├── src/
│   ├── extension.ts                 # Activation, DI wiring, disposables
│   ├── commands/                    # Registered VS Code commands
│   ├── providers/                   # WebviewPanel & Sidebar ViewProvider
│   ├── discovery/                   # Workspace file discovery & watcher
│   ├── adapters/
│   │   ├── types.ts                 # IEditorAdapter interface
│   │   ├── detect.ts                # Runtime host detection
│   │   ├── vscode/
│   │   ├── antigravity/
│   │   └── cursor/
│   ├── core/
│   │   ├── agent-formats/           # Registry + format-specific parsers
│   │   ├── cache/                   # LRU document & parse cache
│   │   ├── file-system/             # Path boundary & traversal guards
│   │   ├── markdown/                # markdown-it pipeline & TOC extractor
│   │   ├── parser/                  # YAML frontmatter extractor
│   │   ├── security/                # Secret scanner, link/HTML/prompt checks
│   │   └── validation/              # Zod schemas for formats & settings
│   ├── shared/                      # IPC message contracts, types, i18n keys
│   └── utils/                       # Debounce, logger, URI helpers
├── webview/
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── components/              # Sidebar, DocWorkspace, InfoPanel, CodeBlock, etc.
│       ├── layouts/                 # Responsive 2/3-pane shell
│       ├── pages/                   # DocumentView, SettingsView, EmptyState
│       ├── hooks/                   # useTheme, useScrollSpy, useKeyboardNav, useIpc
│       ├── services/                # vscodeApi wrapper & typed message bus
│       ├── themes/                  # 8 theme token definitions + CSS generator
│       ├── styles/                  # Base reset, typography, markdown, tokens
│       ├── i18n/                    # en.json & translation helper
│       └── types/
└── tests/
    ├── unit/
    ├── integration/
    ├── security/
    └── extension/
```

---

## 4. Extension Host & Webview Communication (IPC)

All messages between the Extension Host and Webview pass through a **Zod-validated typed RPC channel**:

### Host → Webview Events
- `workspace:filesUpdated` — Discovered file tree metadata (paths, categories, format IDs, favorites/recent flags; **no file contents**).
- `document:loaded` — Parsed HTML (sanitized), raw source (for Source mode), TOC headings, frontmatter, agent metadata, security warnings, resolved relative image URIs.
- `document:error` — Structured error (not found, outside workspace, read error).
- `search:results` — Bounded full-text search matches (file URI, line number, snippet) for the active query.
- `settings:updated` — Current persisted settings + active theme ID.
- `navigation:trigger` — Host command triggers (e.g. open quick search, focus sidebar).

### Webview → Host Requests
- `app:ready` — Webview mounted and ready for initial state.
- `document:open` — Request to load and parse a specific workspace file URI (or relative link resolved against `baseUri` + optional `#anchor`).
- `document:refresh` — Force re-read and re-parse of current file.
- `document:openInEditor` — Open file in host text editor.
- `document:revealInExplorer` — Reveal file in host file explorer.
- `search:content` — Request bounded, cancellable full-text search across discovered workspace files.
- `link:openExternal` — Request host confirmation + safe external browser open.
- `state:toggleFavorite` / `state:updateSettings` — Persist user preferences locally.

---

## 5. Build, Packaging & Performance Strategy

### Build & Packaging Commands
- `npm run build:host` — `esbuild src/extension.ts --bundle --platform=node --external:vscode --outfile=dist/extension.js`
- `npm run build:webview` — `vite build` (outputs to `dist/webview/`)
- `npm run build` — Runs `build:host` and `build:webview`
- `npm run package` — Runs `vsce package` to produce the `.vsix`

### Performance, Caching & Bounded Search
1. **Metadata-Only Initial Discovery**: Initial workspace scan collects only file URIs, relative paths, file sizes, and `mtime`. File contents are **never** read until a user opens a document or triggers content search.
2. **Filename & Path Search**: Instant client-side filtering in the Sidebar and Quick Switcher using metadata only.
3. **Bounded On-Demand Full-Text Search**: Triggered only on explicit user query; runs on the Extension Host across discovered workspace URIs with `validateWorkspacePath`, a per-file size cap (`2 MB`), streaming/line-by-line matching, max result cap (e.g., 200 matches), and `CancellationToken` support—never loading the entire workspace into memory.
4. **LRU Parse Cache**: Extension host caches parsed `{ html, toc, frontmatter, securityReport, mtime }` keyed by `uri` (default max 50 documents). Cache entries are invalidated immediately on `FileSystemWatcher` `onDidChange` / `onDidDelete`.
5. **Debounced Watcher**: Filesystem events are debounced (`250ms`) and batched before sending `workspace:filesUpdated` to the Webview.
6. **Large File Guard**: Files above `2 MB` trigger a non-blocking warning and optional raw/truncated preview mode to prevent UI thread stalls.
7. **Webview Virtualization**: File lists exceeding 100 items use lightweight windowing/virtualization in the Sidebar.
8. **Lazy Mermaid Loading**: `mermaid` is dynamically imported in the Webview only when a document actually contains `language-mermaid` blocks.
