# Security Policy & Architecture

## 1. Privacy & Local-First Guarantee

- **Zero External Uploads**: All file discovery, Markdown parsing, frontmatter validation, full-text search, and security scanning happen locally.
- **Zero Telemetry**: No analytics, crash reporting, or outbound network requests are made.
- **Webview Network Lock**: The Webview Content Security Policy enforces `connect-src 'none'`, `frame-src 'none'`, and `object-src 'none'`.

---

## 2. File Access & Workspace Boundary Model

- Every file read, image resolution, relative link navigation, and full-text search target passes through `validateWorkspacePath`:
  - Rejects null bytes and non-workspace paths.
  - Normalizes Windows drive-letter casing.
  - Resolves canonical paths via `fs.realpathSync` on the nearest existing ancestor directory to block symlink escapes.
- Webview `localResourceRoots` is restricted strictly to `dist/webview` and the active workspace folder(s).

---

## 3. Webview & Markdown Sanitization

- **Dual-Layer HTML Sanitization**: Rendered HTML is sanitized on the Extension Host with `sanitize-html` before IPC, and again in the Webview DOM with `DOMPurify`.
- **Blocked Elements**: `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<style>`, `<link>`, `<svg>` (inline), and all `on*` event handlers are stripped. Disabled GFM task-list checkboxes (`<input type="checkbox" disabled>`) are explicitly allowlisted.
- **Links & Images**: `javascript:`, `vbscript:`, `data:text/html`, and `file:` hrefs are blocked. External links require `rel="noopener noreferrer"` and optional host confirmation (`confirmExternalLinks`). Local images render strictly via `<img>` tags.
- **Mermaid**: Initialized with `securityLevel: 'strict'`, and generated SVGs are sanitized via `DOMPurify`.

---

## 4. IPC Validation

All messages from the Webview to the Extension Host are validated against `zod` discriminated unions with strict string-length limits (`MAX_URI_LENGTH = 2048`, `MAX_QUERY_LENGTH = 256`, `MAX_ANCHOR_LENGTH = 256`).

---

## 5. Non-Destructive Security Scanning

The Security Center scans opened documents for potential credentials (redacted in UI and never logged) and suspicious instruction patterns (hidden HTML comments, invisible/bidi Unicode, `curl | sh`). Findings are informational only—files are never automatically altered or deleted.

---

## 6. Reporting a Vulnerability

If you discover a security issue (such as an XSS bypass, symlink escape, or CSP weakness), please open a private security advisory or report it directly to the repository maintainers with minimal reproduction steps.
