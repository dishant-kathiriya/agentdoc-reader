# Product Requirements Document (PRD)

## 1. Product Vision

**AI Documentation & Agent Instructions Viewer** is a lightweight, local-first, cross-editor extension for **Visual Studio Code**, **Google Antigravity**, **Cursor**, and compatible VS Code-based editors. It provides developers with a dedicated, high-readability interface to discover, read, preview, inspect, and organize Markdown documentation and AI agent instruction files across a workspace.

This product is **not** a general-purpose editor theme extension and **not** a full Markdown authoring suite. Its sole purpose is to deliver a calm, fast, secure, and structured reading experience for project documentation and AI coding-agent configurations.

---

## 2. Non-Negotiable Product Rules

1. **Extension-Scoped Themes Only**: Built-in themes apply exclusively inside the extension's own Webview UI and document preview.
2. **Zero Host Theme Interference**: Never modify the user's VS Code, Antigravity, Cursor, or other host editor theme.
3. **Zero Source Syntax Interference**: Never alter source-code editor syntax highlighting or TextMate grammars.
4. **Zero Settings Interference**: Never overwrite or mutate the user's existing host editor settings.
5. **No Automatic File Modification**: Never automatically edit, format, rewrite, or delete documentation or instruction files.
6. **Read-Only Preview by Default**: Document preview is strictly read-only; editing is delegated to the host editor via "Open Original File in Editor".
7. **Source Inspection**: Always provide a quick toggle to inspect the raw Markdown/instruction source.
8. **Local-First Architecture**: All parsing, discovery, security scanning, and rendering run locally on the user's machine.
9. **Zero External Uploads**: Never upload project files, instructions, or telemetry to external servers.
10. **Core Priorities**: Prioritize readability, security, performance, and ease of use above feature bloat.

---

## 3. Target Users & Use Cases

- **Software Engineers** onboarding onto repositories with `README.md`, `CONTRIBUTING.md`, and `docs/` hierarchies.
- **AI-Assisted Developers** managing multi-agent instruction files (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, `.mdc`, Copilot instructions, Windsurf/Cline/Kiro/Continue rules) who need to verify what instructions exist, their scope, frontmatter metadata, and referenced files.
- **Security-Conscious Teams** reviewing third-party repositories' agent instructions for accidental secrets, suspicious directives, or hidden HTML/scripts before letting an AI agent read them.

---

## 4. Functional Requirements

### 4.1 File Discovery Engine
- Automatically discover Markdown and AI agent instruction files in all opened workspace folders (including multi-root and nested workspaces).
- Categorize files accurately into **General Markdown**, **Project Documentation**, and **Agent Instructions** via a configurable format registry.
- Respect workspace boundaries and exclude heavy/irrelevant directories (`node_modules`, `.git`, `dist`, `build`, `out`, etc.) by default, while allowing targeted hidden directories needed for agent configs (`.cursor`, `.github`, `.clinerules`, `.kiro`, `.continue`).
- Support user-configurable ignore patterns, deduplication, and debounced filesystem watching (create, rename, delete, modify).

### 4.2 Advanced Markdown Rendering Engine
- Full CommonMark + GitHub Flavored Markdown (GFM) support: headings (`H1`–`H6`), bold/italic, ordered/unordered/nested lists, task lists, inline code, fenced code blocks with syntax highlighting + copy button + optional line numbers + horizontal scroll, tables with column alignment & horizontal scroll, blockquotes, horizontal rules, footnotes, escaped characters.
- YAML frontmatter parsing and structured display.
- Safe HTML handling via strict sanitization.
- Safe Mermaid diagram rendering with readable raw/error fallback.
- Safe relative workspace image resolution and safe external link handling.

### 4.3 Agent Instruction Viewer
- Dedicated inspector metadata for agent instruction files: detected format, file type, path, last modified date, instruction sections, heading navigation, referenced/imported files, applicable scope (when detectable), and schema validation warnings.
- Format-specific adapters for `AGENTS.md` / `AGENTS.override.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules` / `.cursor/rules/**/*.mdc`, GitHub Copilot instructions, `.windsurfrules`, `.clinerules/**`, `.kiro/steering/**`, and `.continue/rules/**`.
- Clearly distinguish **verified** platform behavior/metadata from **inferred** relationships (never fabricate inheritance).

### 4.4 Document Navigation & Organization
- Sidebar categories: All Documents, Markdown Files, Agent Instructions, Project Documentation, Recently Opened, Favorites, Settings.
- Automatic Table of Contents (TOC) with active-heading scroll spy.
- In-document search, cross-document search, quick file switching, back/forward history, and keyboard shortcuts.

### 4.5 Document Actions (Read-Only + Host Delegation)
- Toggle between **Preview** and **Source** modes.
- **Open Original File in Editor** (delegates editing to the host editor).
- **Copy Document Content**, **Refresh Preview**, **Reveal File in Explorer**.

### 4.6 Theme System (Exactly 8 Built-in Themes)
- Exactly 8 built-in themes: *Graphite Dark*, *Paper Light*, *Emerald Dark*, *Sage Light*, *Midnight*, *Lavender Light*, *Warm Reading*, *Pure White*.
- Complete semantic CSS token system; zero hardcoded colors in React components; live preview in Settings; persisted locally.

### 4.7 Security Center
- Strict Webview Content Security Policy (CSP).
- HTML sanitization, blocked dangerous URL schemes (`javascript:`, `data:`, `vbscript:`), external link confirmation.
- Workspace boundary enforcement and path traversal protection.
- Non-destructive secret detection (API keys/tokens) and suspicious instruction warnings with clear explanations.
- Zod-validated IPC messages between Extension Host and Webview.

### 4.8 Settings, Accessibility & Localization
- Organized settings: General, Appearance, Markdown, Security, Shortcuts.
- Full keyboard navigation, ARIA landmarks/labels, visible focus indicators, accessible contrast, and `prefers-reduced-motion` support.
- Externalized UI strings (English default) for straightforward future localization.

---

## 5. Non-Functional Requirements

- **Performance**: Lazy-load document contents on selection, cache parsed AST/HTML with file-watcher invalidation, virtualize large file lists, debounce watchers, minimize extension activation footprint.
- **Reliability**: Graceful error states for malformed YAML, unreadable files, missing images, or invalid Mermaid syntax.
- **Portability**: Clean separation between shared core logic and editor-specific adapters.

---

## 6. Explicit Out-of-Scope (v1)

- Full WYSIWYG or split-pane Markdown editor inside the extension.
- Cloud sync, team sharing servers, or telemetry collection.
- Custom user-authored CSS theme marketplace or >8 built-in themes.
- Executing code blocks, shell commands, or AI agent instructions.
