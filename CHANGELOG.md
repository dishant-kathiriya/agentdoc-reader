# Changelog

## [0.4.0] - 2026-12-01

### Mermaid Reliability, Advanced Typography & Theme Expansion
- **Mermaid Rendering Fix**: Resolved a DOMPurify attribute-stripping bug (`<-->` operators in Mermaid source) by emitting UTF-8 Base64 `data-mermaid-b64` alongside `data-mermaid-source`, adding `extractMermaidSource()` fallback priority, wrapping `mermaid.initialize()` safely, adding `<meta property="csp-nonce">` for Vite dynamic chunk preloading, and expanding Mermaid viewport SVG scaling to fill container width cleanly.
- **Expanded Font Family Library**: Expanded to 23 local-first font options organized into System Fonts, Sans Serif, Serif, and Monospace (`Inter`, `Segoe UI`, `Arial`, `Roboto`, `Open Sans`, `Lato`, `Source Sans 3`, `Verdana`, `Tahoma`, `Trebuchet MS`, `Georgia`, `Merriweather`, `Cambria`, `Palatino`, `Garamond`, `JetBrains Mono`, `Fira Code`, `Cascadia Code`, `Consolas`, `Monaco`, `Courier New`, `Monospace`) with inline live font previews and a Font Library browser.
- **Microsoft Word-Inspired Formatting Toolbar**: Added a toggleable `¶ Format` toolbar in Preview mode with font family, font size (`10–32px`), Bold, Italic, Underline, Strikethrough, alignment (`Left`, `Center`, `Right`, `Justify`), text color, highlight color, line spacing (`1.2×–2.4×`), and Reset — supporting both ephemeral selection presentation and persisted global reading presentation without ever modifying source `.md` files.
- **Independent Typography Controls & Live Preview**: Added independent controls for body, headings, code blocks, inline code, and blockquotes with an expanded live preview card.
- **10 Built-in Themes**: Added **Royal Purple** and **Forest Night** alongside all 8 existing themes with WCAG AA/AAA contrast verification and theme descriptions.

## [0.3.0] - 2026-11-30

### Complete Feature Restoration, Sidebar Redesign & Markdown Enhancement
- **Native Activity Bar & Sidebar Integration**: Restored the native AgentStack Activity Bar icon and contributed a dedicated `WebviewViewProvider` (`aiDocViewer.sidebarView`) housing the Documentation Explorer, Favorites, Recent Documents, and Document Search directly in the native editor sidebar.
- **Streamlined Reader Workspace**: Decoupled the main Markdown reader tab from embedded sidebars, maximizing reading canvas width while synchronizing seamlessly with the native sidebar.
- **Rapid Document Switching Hardening**: Implemented asynchronous request sequencing (`currentRequestId`) and canonical URI normalization (`areUrisEqual`) to eliminate race conditions during rapid document switching.
- **Advanced Diagram & Chart Engine**: Extended Mermaid 12.3 support across flowcharts, sequence diagrams, class diagrams, ER diagrams, state diagrams, Gantt charts, pie charts, git graphs, and mindmaps, with interactive controls (pan, zoom, fit, fullscreen, SVG export) and safe fallback blocks for external diagram formats.
- **Advanced Typography & Font Family Controls**: Added comprehensive typography settings in AgentStack Settings with 10 body fonts, 8 heading fonts, 7 code fonts, 3 heading scale presets, code font sizing, line height controls, and a live preview card.
- **UI/UX & Accessibility Polish**: Added active document left accent indicators, accessible keyboard section headers, table hover highlighting, and full WCAG AA/AAA compliant color contrast across all 8 built-in themes.
- **Security & Quality Hardening**: Verified strict Content Security Policy (`default-src 'none'`, `script-src 'nonce-...'`, `connect-src 'none'`), HTML/SVG sanitization, IPC bounds checking, and symlink path guard protection.

## [0.2.1] - 2026-11-30

### Phase 4: UI/UX Refinement
- **Interactive Panel Resizers & Layout Bounds**: Added draggable horizontal splitter handles (`panel-resizer`) between panels with pointer capture, double-click reset to defaults, keyboard arrow resizing, and strict boundary clamping (sidebar: 200px–450px, info panel: 220px–450px, center reading pane: min 380px guaranteed).
- **Persistent Panel Dimensions**: Added `sidebarWidthPx` (default: 260px) and `infoPanelWidthPx` (default: 270px) to `ExtensionSettingsSchema` and `DEFAULT_EXTENSION_SETTINGS`, persisting panel widths across sessions via IPC.
- **Documentation Explorer Hierarchy & Collapsible Sections**: Enhanced the left sidebar with collapsible sections for Favorites, Recent Documents, and Workspace Documents, quick search clear button (`✕`), and category-specific icons (🤖 for AI agents, ⚡ for IDE assistant rules, 📘 for project docs, 📄 for generic markdown).
- **Consolidated Table of Contents**: Designated the right panel (`InfoPanel.tsx`) as the primary Table of Contents host with real-time active heading highlighting. Added a compact top bar TOC popover button (`📑 TOC`) when the right panel is collapsed.
- **Truthful Metadata Inspector**: Organized Document Inspector into clean semantic sections (Table of Contents, File Metadata, AI Agent Scope with reference links, and Frontmatter badges); security/warning items are only displayed when verified warnings exist.
- **Streamlined Top Bar & Overflow Actions**: Reduced visual clutter by introducing an overflow dropdown menu (`•••`) for secondary actions (Open in Editor, Reveal in Explorer, Refresh), clean view-mode switcher, and an informative empty state card.
- **Responsive Auto-Collapse**: Added automated viewport width listeners collapsing panels smoothly on narrower windows (<1200px hides inspector, <900px hides both sidebars) while respecting `prefers-reduced-motion`.

### Phase 3: Editor Integration
- **Clean & Pure Navigation Architecture (Option A)**: Completely removed the redundant Activity Bar sidebar view container and launcher view, eliminating sidebar layout jumping and empty containers across VS Code, Google Antigravity, and Cursor.
- **AgentStack Status Bar Integration**: Contributed a compact, right-aligned status bar button `$(book) AgentStack` (with dynamic discovery counts) that directly opens or focuses the single-instance full documentation reader tab.
- **AgentStack Command Palette & Keyboard Shortcuts**: Added `AgentStack: Open Documentation Reader`, `AgentStack: Refresh Workspace Documents`, and `AgentStack: Open Settings`, along with `ctrl+alt+d` (Windows/Linux) and `cmd+alt+d` (macOS) default keybindings.
- **Editor & Explorer Context Menus**: Added `"Open with AgentStack"` on right-click in both the active editor and Explorer file tree, conditionally restricted to recognized Markdown and agent instruction file types.
- **Smart File Open Notification**: Implemented non-intrusive session-throttled notification when opening supported files, featuring `"Open with AgentStack"`, `"Not now"`, and persistent `"Don't show again"` options with multi-root workspace confinement.
- **Full Compatibility Across Editors**: Preserved all internal command IDs and state keys for 100% backward compatibility while using consistent `AgentStack` branding throughout user-facing surfaces.

### Phase 2: Advanced Markdown Preview
- **GitHub-Style Callouts**: Added parser and styling support for GitHub Alerts (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`) rendered with theme-aware borders, icons, and titles.
- **Extended Prism Languages**: Added local offline Prism language definitions for `markup` (HTML/XML), `powershell` (ps1), `toml`, `ini`, `docker` (Dockerfile), `graphql`, `java`, `c`, and `cpp`, with graceful fallback for unknown languages.
- **Windowed Source Mode**: Implemented virtualized line windowing via `IntersectionObserver` with sentinels for rendering large documents incrementally without DOM bloat.
- **Scroll Preservation**: Implemented relative scroll-ratio persistence across Preview ↔ Source mode switches in both directions.
- **Reading Controls & Code Line Numbers**: Added inline reading controls popover (`Aa` button) for real-time font size, reading width, line height, and optional code line numbers (`showCodeLineNumbers`) synchronized with extension state via IPC.
- **Collapsible Frontmatter Summary**: Added collapsible summary card displaying parsed document metadata above the rendered markdown.
- **Security & Sanitization**: Updated `sanitizer.ts` with strict allowlists for callout elements/classes while keeping XSS protections intact.

### Phase 1: Mermaid and Diagram Rendering
- **Fixed Webview CSP**: Updated `buildWebviewCsp` in `src/providers/csp.ts` and `ReaderPanelProvider.ts` so `script-src` includes `${webview.cspSource}` alongside the cryptographic nonce, allowing Vite's local code-split Mermaid chunks to load without relaxing `connect-src 'none'`, `eval`, or external scripts.
- **SVG-Native Mermaid Rendering & Security**: Configured Mermaid `12.3.0` with `htmlLabels: false` and `securityLevel: 'strict'`, and hardened `sanitizeMermaidSvg` (`DOMPurify`) to forbid `<script>`, `<foreignObject>`, and inline event attributes.
- **Lifecycle Protection & Visible Fallbacks**: Added `AbortController` cancellation in `DocumentWorkspace.tsx` and `renderMermaidBlocks` to prevent stale renders on rapid document/theme switches, plus clear `.mermaid-error` fallback banners on dynamic import or syntax failures.
- **Interactive Diagram Toolbar & Fullscreen Modal**: Added zoom in/out, reset (`100%`), fit-to-screen, pointer-drag pan, fullscreen modal (`MermaidDiagramModal.tsx`), SVG download, copy source, and source toggle, synchronized across all 8 built-in themes.

## [0.1.0] - 2026-11-26

### Added
- **Extension Foundation**: `IEditorAdapter` layer for VS Code, Google Antigravity, and Cursor; Activity Bar launcher (`WebviewViewProvider`) and `WebviewPanel` reader; Zod-validated IPC.
- **File Discovery Engine**: Metadata-only workspace scanner, configurable `excludePatterns`, targeted hidden AI directories (`.cursor`, `.github`, `.clinerules`, `.kiro`, `.continue`, `.claude`, `.gemini`, `.windsurf`), and 250ms debounced `FileSystemWatcher`.
- **Markdown & Frontmatter Engine**: `js-yaml` v4+ frontmatter parsing with line-numbered warnings, `markdown-it` + GFM + footnotes + task lists + `prismjs` syntax highlighting, `sanitize-html` + `DOMPurify` dual-layer sanitization, and 50-entry LRU parse cache.
- **Agent Instruction Viewer**: Format registry and analyzer for `AGENTS.md`, `AGENTS.override.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, `.mdc`, Copilot, Windsurf, Cline, Kiro, and Continue rules with `Verified` vs. `Inferred` scope badges.
- **Navigation & Bounded Search**: Active-heading TOC scroll-spy, `Ctrl/Cmd+K` Quick Switcher, bounded on-demand full-text search, `Ctrl/Cmd+F` in-document search, Back/Forward history, Favorites, and Recently Opened.
- **Eight-Theme System & Mermaid**: 8 extension-scoped semantic themes with live preview cards and lazy-loaded Mermaid rendering using resolved hex `themeVariables`.
- **Security Center & Settings**: Non-destructive secret and suspicious instruction scanning, workspace boundary & ancestor symlink checks, external link confirmation, and 5-section Settings UI.
