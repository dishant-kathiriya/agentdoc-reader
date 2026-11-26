# Testing Strategy

## 1. Testing Pyramid

| Layer | Tool | Target |
| :--- | :--- | :--- |
| **Unit Tests** | Vitest | `src/core/` (parsers, format registry, security scanners, path guards, cache, search, Zod schemas) and `webview/src/themes/` |
| **Integration Tests** | Vitest | End-to-end discovery + parse + sanitize + search + cache invalidation pipelines on fixture workspaces |
| **Security Tests** | Vitest | XSS payloads, `javascript:`/`data:` links, path traversal (`../`), Windows drive-letter normalization, ancestor symlink escape, IPC payload limits, secret detection |
| **Extension Host Tests** | `@vscode/test-electron` | Extension activation, command registration, multi-root workspace discovery, Activity Bar + `WebviewPanel` lifecycle |
| **Cross-Editor Verification** | Manual + `.vsix` checklist | Independent verification in **VS Code**, **Google Antigravity**, and **Cursor** |

---

## 2. Required Test Coverage Areas

### 2.1 Markdown, Frontmatter & Mermaid
- CommonMark & GFM: headings (`H1`–`H6`), nested lists, task lists, tables with alignment, blockquotes, footnotes, escaped characters.
- Code blocks: language detection, syntax highlighting classes, copy metadata, zero execution.
- YAML frontmatter (`js-yaml` v4+): safe parsing, `try/catch` error handling with line-numbered warnings on malformed YAML, and preservation of unknown frontmatter fields.
- Mermaid rendering: lazy-loaded with `securityLevel: 'strict'`; receives **resolved hex color values** from the active theme; re-renders correctly when switching across all 8 themes while a document is open; invalid syntax falls back cleanly to raw diagram source.

### 2.2 Agent File Identification, Discovery & Navigation
- Accurate classification of `README.md` vs `AGENTS.md` vs `.cursor/rules/*.mdc` vs `.github/instructions/*.instructions.md`.
- Nested `AGENTS.md` and `AGENTS.override.md` discovery without duplicates.
- `CLAUDE.md` and `GEMINI.md` `@import` extraction.
- Cursor `.mdc` frontmatter validation (`description`, `globs`, `alwaysApply`).
- Default exclusions (`node_modules`, `.git`, `dist`, `build`) respected while `.cursor`, `.github`, `.clinerules`, `.kiro`, `.continue` are discovered.
- Multi-root workspace support and debounced file refresh (create, modify, rename, delete).
- Bounded on-demand full-text search: respects `2 MB` per-file size cap, `CancellationToken` abort, max result cap, and workspace boundaries.
- Relative Markdown and agent-instruction links: resolves relative `.md`/`.markdown`/agent paths, scrolls to `#heading-anchor` fragments, and preserves Back/Forward navigation history.

### 2.3 Security & Boundaries
- HTML sanitization (`sanitize-html` + `DOMPurify`): strips `<script>`, `<iframe>`, `onload=`, `onerror=`, `<form>`, while explicitly allowing safe disabled GFM task-list checkboxes (`<input type="checkbox" disabled>`).
- External-link security: blocks `javascript:`, `data:text/html`, `vbscript:`, `file:`; enforces `rel="noopener noreferrer"` and host confirmation dialog before opening external URLs.
- `validateWorkspacePath`: rejects `../../etc/passwd` and null bytes, normalizes Windows (`win32`) drive-letter casing, and walks up to the **nearest existing ancestor directory** with `fs.realpathSync` to prevent symlink escapes even when target files are missing.
- Relative image resolver: resolves `./img.png` inside workspace, renders strictly via `<img>` tags (no inline `<svg>`), and blocks `../../outside.png`.
- IPC validation: Zod schemas reject oversized payloads and excessive string lengths without crashing.
- Secret scanner: detects AWS/GitHub/OpenAI/Anthropic/private key patterns, ignores obvious placeholders (`YOUR_API_KEY`), and never writes detected secrets to logs.

### 2.4 Themes, Shortcuts, Performance & Compatibility
- All 8 themes define 100% of required semantic CSS custom properties (automated token-completeness test).
- Theme switching updates Webview `data-theme` only; host settings/themes are never touched.
- Webview-scoped keyboard shortcuts (`Ctrl/Cmd+K`, `Ctrl/Cmd+F`, `Alt+[/]`, `Ctrl/Cmd+Shift+B/I/S`, `Escape`) work when Webview has focus without overriding global host shortcuts.
- Large document (>1 MB / 10,000 lines) parses within acceptable latency without crashing.
- Independent `.vsix` compatibility verification on **VS Code**, **Google Antigravity**, and **Cursor**.

---

## 3. Running Tests (Planned Commands)

```bash
npm run test:unit        # Vitest unit, integration, and security tests
npm run test:extension   # @vscode/test-electron host tests
npm run test:coverage    # Vitest coverage report
npm run typecheck        # tsc --noEmit for host & webview
```
