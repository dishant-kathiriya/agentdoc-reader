# Planning Changelog

This document records all critical and high-priority corrections applied to the planning documentation following [FINAL_PLANNING_REVIEW.md](file:///e:/vscode%20extention/md%20file%20extention/docs/FINAL_PLANNING_REVIEW.md).

---

## Summary of Corrections

| # | Issue Identified | Correction Made | Affected Document(s) | Why Necessary |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **CSS Token Naming Mismatch** (`--color-*` / `--color-accent` vs. `--accent-primary`) | Removed `--color-*` references and standardized on `THEME_SYSTEM.md` §2 tokens (`--bg-primary`, `--accent-primary`, etc.). | `THEME_SYSTEM.md`, `UI_UX_SPECIFICATION.md` | Prevents broken focus rings and mismatched CSS custom properties during UI implementation. |
| **2** | **Search Architecture Contradiction** (Metadata-only discovery vs. cross-document search) | Kept metadata-only initial discovery for filename/path filtering, and added bounded on-demand full-text search (`search:content` / `search:results`) with `2 MB` file-size cap, `CancellationToken`, and workspace boundary checks. | `TECHNICAL_ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md` | Enables full-text search without reading the entire workspace into memory on startup. |
| **3** | **Missing Host Bundler & `jsdom` Bloat** | Added `esbuild` for bundling `src/extension.ts` (externalizing `vscode`), documented `build:host`, `build:webview`, `build`, `package` commands, replaced `jsdom` with `sanitize-html` (host) + `DOMPurify` (webview), and specified `js-yaml` v4+. | `TECHNICAL_ARCHITECTURE.md`, `SECURITY_ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md` | Ensures fast extension activation, small `.vsix` size, and zero `jsdom` ESM/bundling issues. |
| **4** | **Internal Relative Markdown Links** | Added handling for relative `.md`, `.markdown`, and agent instruction links (with `#heading-anchor` support), validated via `validateWorkspacePath`, preserving Back/Forward history. | `SECURITY_ARCHITECTURE.md`, `TECHNICAL_ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md` | Clicking internal doc links must navigate inside the viewer safely rather than failing or opening an external browser. |
| **5** | **Windows Filesystem & Symlink Edge Cases** | Added Windows drive-letter/case normalization, nearest-existing-ancestor `realpathSync` validation for symlink escape prevention, and structured `FileNotFoundError` handling. | `SECURITY_ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md` | Prevents false rejections or symlink bypasses on Windows and when target files are missing. |
| **6** | **Mermaid Theme Synchronization** | Added Section 4 mapping all 8 built-in themes to Mermaid `theme: 'base'` + `themeVariables` with `securityLevel: 'strict'` and raw fallback. | `THEME_SYSTEM.md`, `SECURITY_ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md` | Prevents unreadable dark-on-dark Mermaid labels in dark themes (*Graphite Dark*, *Emerald Dark*, *Midnight*). |
| **7** | **UI Hosting Model Ambiguity** | Explicitly defined the Two-Tier Hosting Model: lightweight Activity Bar launcher (`WebviewViewProvider` / Tree) opens the full 3-pane reader in an editor `WebviewPanel`. Aligned `EditorCapabilities` in `EDITOR_COMPATIBILITY.md`. | `UI_UX_SPECIFICATION.md`, `EDITOR_COMPATIBILITY.md`, `DEVELOPMENT_ROADMAP.md` | Prevents cramming a 3-pane layout into a narrow ~260px Activity Bar sidebar. |
| **8** | **Host Keybinding Conflicts** | Replaced conflicting global shortcuts (`Ctrl/Cmd+P`, `Ctrl/Cmd+\`, `Alt+Left/Right`) with Webview-scoped bindings (`Ctrl/Cmd+K`, `Ctrl/Cmd+Shift+B`, `Ctrl/Cmd+Shift+I`, `Alt+[`/`]`) using `aiDocViewer.readerFocus`. | `UI_UX_SPECIFICATION.md`, `DEVELOPMENT_ROADMAP.md` | Avoids intercepting or losing shortcuts to VS Code / Antigravity / Cursor global keybindings. |
| **9** | **Additional Security Hardening** | Added Zod IPC payload size/string-length limits, explicit rule against logging detected secrets, explicit allowlist for disabled GFM task-list checkboxes, `rel="noopener noreferrer"` on external links, and `<img>`-only local image rendering (no inline `<svg>`). | `SECURITY_ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md` | Closes XSS, log-leakage, SVG-script, and oversized-IPC attack vectors. |

---

## Final Verification Pass Additions

| # | Issue Identified | Correction Made | Affected Document(s) | Why Necessary |
| :--- | :--- | :--- | :--- | :--- |
| **10** | **Mermaid `themeVariables` Format** | Clarified that Mermaid receives **resolved hex color values** (never raw `var(--...)` strings) and re-renders active diagrams when switching across all 8 themes. | `THEME_SYSTEM.md` | Mermaid's internal `khroma` color functions fail on CSS `var(...)` strings. |
| **11** | **YAML Frontmatter Error-Handling Spec** | Added explicit subsection in `TECHNICAL_ARCHITECTURE.md` documenting `js-yaml` v4+, safe parsing, `try/catch`, line-numbered warnings, and unknown field preservation. | `TECHNICAL_ARCHITECTURE.md` | Ensures consistent frontmatter error-handling contract between parser and Info Panel. |
| **12** | **Expanded Test Coverage** | Added explicit test cases for bounded search, relative/anchor links, Back/Forward history, Windows drive-letter normalization, ancestor symlink validation, IPC limits, GFM checkboxes, external links, Mermaid 8-theme switching, Webview shortcuts, and VS Code/Antigravity/Cursor compatibility. | `TESTING_STRATEGY.md` | Aligns test plan 1:1 with all corrected security, UI, and compatibility requirements. |
