# User Guide

## 1. Getting Started

1. Open any project folder or multi-root workspace.
2. Click the **AI Doc Viewer** book icon in the Activity Bar, then click **Open Documentation Reader**.
3. The reader opens in an editor tab (`WebviewPanel`) with three responsive areas:
   - **Left Sidebar**: Project name, file filter, category tabs, and Settings button.
   - **Center Workspace**: Document title, breadcrumbs, Preview/Source toggle, Reading Progress bar, content, and Table of Contents.
   - **Right Info Panel**: File metadata, Agent Instruction scope, Frontmatter, Referenced/Related files, and Security Center warnings.

---

## 2. Opening & Switching Documents

- **Sidebar Tabs**: Filter by `All`, `Agents`, `Docs`, `Markdown`, `Recent`, or `Favorites`.
- **Favorites**: Hover any file in the Sidebar and click `☆` to pin it as `★`.
- **Quick Switcher (`Ctrl/Cmd + K`)**: Jump to any discovered file by name/path, or switch to **Content Search** for bounded on-demand full-text search.
- **Back / Forward (`Alt + [` / `Alt + ]`)**: Navigate your reading history.
- **Internal Links**: Clicking relative `.md` or agent instruction links opens them directly in the viewer and scrolls to any `#heading` anchor.

---

## 3. Preview vs. Source Mode & Editing

- Use the `[ Preview | Source ]` toggle (or `Ctrl/Cmd + Shift + S`) to switch between rendered Markdown and line-numbered raw source.
- Both modes are **read-only**. To edit a document, click **Open Original** in the top bar to open it in your host editor.

---

## 4. Switching Themes & Appearance

- Use the theme dropdown in the top bar for instant switching, or open **Settings → Appearance** for live miniature preview cards of all **8 built-in themes**.
- Customize font size (`12px`–`22px`), reading column width (`65ch` / `78ch` / `95ch`), line height, compact/comfortable spacing, and TOC visibility.

---

## 5. Navigating Agent Instructions

When viewing `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursor/rules/*.mdc`, Copilot instructions, or other supported formats, the **Info Panel** displays:
- **Instruction Scope**: Labeled `Verified` (explicitly declared in frontmatter/format spec) or `Inferred` (derived from directory nesting).
- **Frontmatter**: Parsed YAML fields, preserving any unknown custom fields.
- **Referenced & Directory Hierarchy Files**: Clickable links to `@import` targets, relative links, parent/child `AGENTS.md`, and sibling `AGENTS.override.md`.

---

## 6. Security Warnings

If a document contains potential API keys/tokens, hidden HTML comments with directive phrasing, invisible/bidirectional Unicode characters, or `curl | sh` patterns, the **Security Center** section in the Info Panel explains why it was flagged. Secret matches are always redacted.

---

## 7. Troubleshooting

- **Missing files in Sidebar**: Check `aiDocViewer.excludePatterns` in host settings. Default exclusions skip `node_modules`, `.git`, `dist`, `build`, and `out`.
- **Large files (> 2 MB)**: Files over 2 MB show a truncated Source notice to keep the UI responsive. Click **Open Original** to view the full file in your editor.
- **Mermaid fallback**: If a Mermaid diagram has invalid syntax, the viewer displays a warning banner and the raw diagram source.
