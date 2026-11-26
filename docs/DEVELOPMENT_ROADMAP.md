# Development Roadmap

## Phase 1 & 2: Planning & Review (Complete)
- [x] Author all 9 planning documents in `docs/`.
- [x] Review for consistency, security gaps, and architectural feasibility (`FINAL_PLANNING_REVIEW.md`).
- [x] Apply all critical and high-priority corrections (`PLANNING_CHANGELOG.md`).
- [ ] Obtain user approval before writing application code.

---

## Phase 3: Incremental Implementation

### Step 1: Extension Foundation
- Initialize `package.json`, `tsconfig.json`, `esbuild` host build, `vite.config.ts`, `vitest.config.ts`.
- Implement `IEditorAdapter` (`vscode`, `antigravity`, `cursor` adapters + detection).
- Register extension activation, commands, Activity Bar launcher (`WebviewViewProvider`), and Editor Reader (`WebviewPanel`).
- Implement Zod-validated IPC message contracts with payload size/length limits in `src/shared/`.

### Step 2: File Discovery Engine
- Implement `src/discovery/` metadata-only workspace scanner with configurable ignore patterns and targeted hidden folders.
- Implement debounced `FileSystemWatcher` and deduplication for multi-root workspaces.

### Step 3: Markdown Parser & Cache
- Implement `src/core/parser/` (YAML frontmatter via `js-yaml` v4+).
- Implement `src/core/markdown/` (`markdown-it` + GFM, task lists with safe disabled checkboxes, footnotes, heading anchors, TOC extraction, `prismjs` syntax highlighting, `sanitize-html` host sanitization).
- Implement `src/core/cache/` (LRU cache with watcher invalidation).

### Step 4: Document Preview & Core UI
- Scaffold React + Vite Webview (`webview/`) with `DOMPurify` DOM-level defense-in-depth.
- Implement Two-Tier Hosting: lightweight Activity Bar launcher + responsive 3-pane `WebviewPanel` (`Sidebar`, `DocumentWorkspace`, `InfoPanel`).
- Implement Preview/Source mode toggle, reading progress bar, copy code blocks, relative workspace image resolution (`<img>` only), and externalized `en.json` i18n.

### Step 5: Agent Format Detection & Viewer
- Implement `src/core/agent-formats/` registry and format-specific adapters (`AGENTS.md`, `AGENTS.override.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, `.mdc`, Copilot, Windsurf, Cline, Kiro, Continue).
- Render format badges, frontmatter tables, referenced/imported files, verified vs. inferred scope indicators, and validation warnings in Info Panel.

### Step 6: Navigation & Search
- Implement active-heading TOC scroll spy (`IntersectionObserver`).
- Implement in-document search (`Ctrl/Cmd+F` scoped to Webview), filename/path filtering, bounded on-demand full-text search (`CancellationToken`, size cap), quick file switcher (`Ctrl/Cmd+K`), internal relative `.md`/agent link navigation with `#anchor` support, back/forward history (`Alt+[/]`), Favorites, and Recently Opened.

### Step 7: Eight-Theme System
- Implement all 8 built-in themes (`graphite-dark`, `paper-light`, `emerald-dark`, `sage-light`, `midnight`, `lavender-light`, `warm-reading`, `pure-white`) using authoritative CSS custom properties (`--bg-primary`, `--accent-primary`, etc.) and Mermaid `themeVariables` mapping.
- Verify zero hardcoded colors in React components and live preview in Settings.

### Step 8: Security Center
- Enforce strict Webview CSP with nonce (`connect-src 'none'`).
- Implement `validateWorkspacePath` (Windows drive-letter normalization, nearest-existing-ancestor `realpathSync`, missing-file handling).
- Implement non-destructive Secret Scanner (never logging detected secrets) & Suspicious Instruction Scanner with clear explanations.
- Implement external link confirmation flow and dangerous scheme blocking.

### Step 9: Settings
- Implement Settings page (General, Appearance, Markdown, Security, Shortcuts) persisted locally via `IEditorAdapter`.

### Step 10: User Documentation
- Author `README.md`, `USER_GUIDE.md`, `SUPPORTED_FORMATS.md`, `SECURITY.md`, `DEVELOPMENT.md`, `CHANGELOG.md`.

### Step 11: Automated Tests
- Complete Vitest unit, integration, and security suites + `@vscode/test-electron` extension host suite.

### Step 12: Packaging & Cross-Editor Verification
- Package `.vsix` with `vsce`.
- Independently test on VS Code, Google Antigravity, and Cursor.

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Large monorepos slow down discovery | High | Metadata-only scan, strict default excludes (`node_modules`, `.git`, `dist`), debounced watcher, sidebar virtualization |
| Mermaid bundle size bloats Webview | Medium | Dynamic `import('mermaid')` only when `language-mermaid` blocks exist |
| Malicious HTML/XSS in third-party Markdown | Critical | Strict allowlist sanitizer + nonce CSP with `connect-src 'none'` + blocked `javascript:` URLs |
| Fork-specific Webview quirks in Cursor/Antigravity | Medium | `IEditorAdapter` isolation + `webview.cspSource` + independent `.vsix` testing |
