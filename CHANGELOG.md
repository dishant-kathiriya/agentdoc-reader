# Changelog

## [0.1.0] - 2026-11-26

### Added
- **Extension Foundation**: `IEditorAdapter` layer for VS Code, Google Antigravity, and Cursor; Activity Bar launcher (`WebviewViewProvider`) and `WebviewPanel` reader; Zod-validated IPC.
- **File Discovery Engine**: Metadata-only workspace scanner, configurable `excludePatterns`, targeted hidden AI directories (`.cursor`, `.github`, `.clinerules`, `.kiro`, `.continue`, `.claude`, `.gemini`, `.windsurf`), and 250ms debounced `FileSystemWatcher`.
- **Markdown & Frontmatter Engine**: `js-yaml` v4+ frontmatter parsing with line-numbered warnings, `markdown-it` + GFM + footnotes + task lists + `prismjs` syntax highlighting, `sanitize-html` + `DOMPurify` dual-layer sanitization, and 50-entry LRU parse cache.
- **Agent Instruction Viewer**: Format registry and analyzer for `AGENTS.md`, `AGENTS.override.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, `.mdc`, Copilot, Windsurf, Cline, Kiro, and Continue rules with `Verified` vs. `Inferred` scope badges.
- **Navigation & Bounded Search**: Active-heading TOC scroll-spy, `Ctrl/Cmd+K` Quick Switcher, bounded on-demand full-text search, `Ctrl/Cmd+F` in-document search, Back/Forward history, Favorites, and Recently Opened.
- **Eight-Theme System & Mermaid**: 8 extension-scoped semantic themes with live preview cards and lazy-loaded Mermaid rendering using resolved hex `themeVariables`.
- **Security Center & Settings**: Non-destructive secret and suspicious instruction scanning, workspace boundary & ancestor symlink checks, external link confirmation, and 5-section Settings UI.
