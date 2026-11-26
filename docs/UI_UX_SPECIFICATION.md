# UI / UX Specification

## 1. Design Philosophy

The interface is modeled after **Linear**, **Raycast**, **Vercel**, and modern developer documentation readers:
- **Minimalist & Crisp**: 1px hairline borders, subtle surface elevation steps, clean typographic hierarchy.
- **Restrained Visuals**: No excessive gradients, no purple/blue gradient-heavy hero banners, no heavy drop shadows, no gratuitous animations, no oversized cards.
- **Reading-First**: Generous line height, configurable reading column width (e.g., `68ch`–`85ch`), clear code block contrast, and zero visual clutter.

---

## 2. Hosting & Main Layout Architecture

### 2.1 Two-Tier Hosting Model
- **Activity Bar Launcher (`WebviewViewProvider` / Tree)**: Provides a lightweight, compact document discovery, filter, and navigation list in the host editor's Activity Bar. It **never** forces a three-pane layout inside a narrow sidebar.
- **Full Document Reader (`WebviewPanel`)**: Clicking any document in the Activity Bar (or running the open command) opens the full reader in an editor tab (`WebviewPanel`).

### 2.2 Three-Pane Reader Layout (`WebviewPanel`)
Inside the `WebviewPanel`, the application uses a **three-pane responsive layout** that adapts gracefully to split editor panes and full-width editor tabs:

```text
+------------------+------------------------------------+----------------------+
| A. Sidebar       | B. Document Workspace              | C. Info Panel (Opt.) |
| (240px–280px)    | (Fluid, centered reading column)   | (260px–300px)        |
|                  |                                    |                      |
| [Project Name]   | Breadcrumbs / File Title [Badge]   | File Metadata        |
| [Search...]      | [Preview | Source] [Actions...]    | Agent Format         |
|                  |------------------------------------| Instruction Scope    |
| • All Documents  |                                    | Frontmatter          |
| • Markdown Files |   Rendered Markdown / Source       | Validation Warnings  |
| • Agent Instr.   |   +----------------------------+   | Security Warnings    |
| • Project Docs   |   | Floating / Sticky TOC      |   | Referenced Files     |
| • Recently Opened|   +----------------------------+   |                      |
| • Favorites      |                                    |                      |
|                  |                                    |                      |
| [Settings]       | [Reading Progress Bar]             |                      |
+------------------+------------------------------------+----------------------+
```

### A. Sidebar
- **Header**: Workspace/project name + collapse toggle.
- **Search Input**: Instant filter across discovered document names and paths (`Ctrl/Cmd+K` or `/` focus).
- **Navigation Sections**:
  - **All Documents**
  - **Markdown Files**
  - **Agent Instructions**
  - **Project Documentation**
  - **Recently Opened**
  - **Favorites**
- **File Tree / List**: Compact rows with file icon/format badge, filename, and relative path subtitle (when ambiguous). Star icon on hover/focus to toggle Favorite.
- **Footer**: **Settings** button (opens Settings view in main workspace).

### B. Document Workspace
- **Top Bar**:
  - **Breadcrumbs**: Workspace folder > relative path.
  - **File Title & Type Indicator**: e.g. `AGENTS.md` with subtle pill `Agent Instruction` or `Cursor MDC`.
  - **Mode Toggle**: Segmented control `[ Preview | Source ]`.
  - **Document Actions**:
    - Open Original in Editor
    - Copy Content
    - Refresh Preview
    - Reveal in Explorer
    - Toggle Info Panel
- **Reading Progress**: Thin `2px` accent progress bar along the top edge of the scroll container.
- **Document Content**:
  - **Preview Mode**: Sanitized, themed Markdown with syntax-highlighted code blocks (language label, copy button, optional line numbers), responsive tables, and Mermaid diagrams.
  - **Source Mode**: Read-only monospace view with line numbers and subtle syntax tinting.
- **Table of Contents (TOC)**:
  - Auto-generated from `H1`–`H4` headings.
  - Highlights the currently visible heading via `IntersectionObserver` scroll-spy.
  - Collapses into a compact dropdown on narrow widths.

### C. Optional Information Panel
Collapsible right-hand inspector showing:
- **File Metadata**: Relative path, size, last modified timestamp, line/word count.
- **Agent Format & Scope**: Format name, verified vs. inferred scope, parent/child hierarchy (e.g., nested `AGENTS.md`).
- **Frontmatter**: Key-value table for parsed YAML fields (e.g., `description`, `globs`, `alwaysApply`).
- **Validation & Security Warnings**: Non-blocking badges with expandable explanations (missing required fields, potential secrets, suspicious instructions).
- **Referenced Files**: Clickable list of detected imports/links (e.g., `@path/to/file` in `CLAUDE.md`) that navigate directly if present in workspace.

---

## 3. Responsive Behavior (No Forced Full-Screen)

- **Wide (`>= 1100px`)**: Sidebar + Document Workspace + Info Panel (if open) side-by-side.
- **Medium (`750px – 1099px`)**: Sidebar + Document Workspace; Info Panel overlays as a slide-over drawer.
- **Narrow (`< 750px`, e.g., split pane)**: Sidebar collapses to an overlay drawer toggled via hamburger button; TOC moves to a compact top popover.

---

## 4. Navigation, Search & Keyboard Shortcuts

To avoid conflicting with global host editor shortcuts (`Ctrl/Cmd + P` Quick Open, `Ctrl/Cmd + \` Split Editor, `Alt + Left/Right` Editor History), all extension shortcuts use non-conflicting bindings scoped to Webview focus (`when: aiDocViewer.readerFocus`):

- `Ctrl/Cmd + K`: Quick file switcher modal (filename & path filter, plus bounded content search trigger).
- `Ctrl/Cmd + F`: In-document search bar (highlights matches + next/prev; scoped to Webview focus).
- `Alt + [` / `Alt + ]`: Back / Forward document navigation history within the viewer.
- `Ctrl/Cmd + Shift + S`: Toggle Preview / Source mode.
- `Ctrl/Cmd + Shift + B`: Toggle Reader Sidebar.
- `Ctrl/Cmd + Shift + I`: Toggle Information Panel.
- `Escape`: Close active modal, drawer, or search bar.

---

## 5. Accessibility & Localization

- **Keyboard Navigation**: Full `Tab` order, arrow-key navigation in file list and TOC, `Enter`/`Space` activation.
- **ARIA**: Semantic landmarks (`<aside>`, `<main>`, `<nav>`), `aria-current="location"` on active file and active TOC heading, `aria-expanded` on collapsible sections.
- **Focus Indicators**: High-contrast `2px` outline using `var(--accent-primary)` with `2px` offset.
- **Reduced Motion**: Respect `@media (prefers-reduced-motion: reduce)` by disabling smooth scrolling and transitions.
- **Localization**: All UI copy stored in `webview/src/i18n/en.json` and accessed via a `t(key, params)` helper—zero hardcoded English strings in components.
