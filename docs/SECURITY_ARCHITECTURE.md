# Security Architecture

## 1. Security Principles

1. **Zero Arbitrary Execution**: Never execute code blocks, shell commands, or AI agent instructions.
2. **Local-First & Zero Telemetry**: No external network requests, no analytics, no file uploads.
3. **Read-Only by Default**: Never automatically modify, sanitize-on-disk, or delete user files—even if warnings are detected.
4. **Defense-in-Depth**: Enforce security at both the Extension Host (filesystem/IPC) and Webview (CSP/DOM) layers.

---

## 2. Webview Content Security Policy (CSP)

The Webview HTML shell enforces a strict CSP with a per-session cryptographic `nonce`:

```http
default-src 'none';
img-src ${webview.cspSource} data:;
style-src ${webview.cspSource} 'unsafe-inline';
script-src 'nonce-${nonce}';
font-src ${webview.cspSource};
connect-src 'none';
frame-src 'none';
object-src 'none';
```

- `connect-src 'none'` guarantees the Webview cannot make `fetch`, `XHR`, or `WebSocket` calls.
- Inline `<script>` tags and inline event handlers (`onload`, `onclick`) are blocked by CSP.

---

## 3. Markdown & HTML Sanitization

- **Parser**: `markdown-it` configured with `linkify: true`, `typographer: false`, and controlled HTML handling.
- **Sanitizer**: Dual-layer allowlist sanitization—`sanitize-html` on the Extension Host before IPC and `DOMPurify` in the Webview DOM before rendering:
  - **Blocked tags**: `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<input>` (except explicit GFM task-list `<input type="checkbox" disabled>`), `<meta>`, `<base>`, `<style>`, `<link>`.
  - **Blocked attributes**: All `on*` event handlers, `srcdoc`, `formaction`, `style` (except safe alignment classes).
  - **Link attributes**: All external `<a>` tags receive `rel="noopener noreferrer"`.
- **Mermaid**: Initialized with `securityLevel: 'strict'`, `startOnLoad: false`, and active theme `themeVariables`. Rendered inside a sandboxed container; errors fall back to displaying the raw Mermaid source block.

---

## 4. Link & Image Safety

### External Links
- Allowed schemes: `http:`, `https:`, `mailto:`.
- Blocked schemes: `javascript:`, `data:`, `vbscript:`, `file:` (for external links).
- Clicking an external link sends `link:openExternal` to the Extension Host, which (by default) displays a confirmation dialog showing the full target URL before calling `vscode.env.openExternal`.

### Internal Relative Document Links
- Relative links to `.md`, `.markdown`, or supported agent instruction files (e.g., `./CONTRIBUTING.md`, `../docs/guide.md#setup`) are intercepted in the Webview and sent to the Extension Host (`document:open` with `baseUri`).
- The host resolves and validates the target path via `validateWorkspacePath`; paths outside authorized workspaces are blocked with a warning.
- Valid internal links open inside the Document Workspace, preserving Back/Forward navigation history and scrolling to any `#heading-anchor` fragment.

### Local Workspace Images
- Relative image paths (e.g., `./assets/arch.png`) are resolved relative to the current document's directory.
- Before converting to `webview.asWebviewUri(...)`, the host verifies the resolved path is strictly inside the active workspace root(s) via `validateWorkspacePath`.
- Images are rendered strictly via `<img>` tags (never inlined as `<svg>` DOM) to prevent SVG script execution.
- `localResourceRoots` on the Webview is restricted to `[extensionDistUri, ...workspaceFolderUris]`.
- Missing images or out-of-bounds paths render a clean, non-broken placeholder badge.

---

## 5. Workspace Boundary & Path Traversal Protection

Every file-read, image, search, or navigation request in `src/core/file-system/` passes through `validateWorkspacePath(targetPath, workspaceRoots)`:
1. Rejects null bytes and non-file schemes.
2. Normalizes Windows (`win32`) drive-letter casing and path separators before comparison.
3. Resolves canonical paths (`path.resolve`) and walks up to the **nearest existing ancestor directory** to call `fs.realpathSync`—defeating symlink escapes even when the target file does not yet exist or is missing.
4. Verifies `path.relative(canonicalRoot, canonicalTarget)` does not start with `..` and is not absolute.
5. Handles missing target files safely by returning a structured `FileNotFoundError` after boundary validation, and rejects any path outside permitted workspace roots with `WorkspaceBoundaryError`.

---

## 6. Secret & Suspicious Instruction Detection (Security Center)

The Security Scanner runs locally on opened documents (configurable in Settings) and produces **informational, non-destructive warnings** in the Info Panel:

### 6.1 Secret Detection
Detects common high-confidence patterns (redacting matched values in the UI):
- AWS Access Key IDs (`AKIA[0-9A-Z]{16}`)
- GitHub tokens (`ghp_`, `gho_`, `github_pat_`)
- OpenAI / Anthropic / Google API keys (`sk-`, `sk-ant-`, `AIza`)
- Private key headers (`-----BEGIN (RSA|EC|OPENSSH|PGP) PRIVATE KEY-----`)
- Generic high-entropy `api_key=` / `secret=` / `token=` assignments (with allowlist for obvious placeholders like `YOUR_API_KEY`, `example`, `xxx`).

### 6.2 Suspicious Instruction Warnings
Flags patterns that warrant developer review—without falsely claiming malice:
- Hidden HTML comments (`<!-- ... -->`) containing imperative directives or base64 blobs.
- Zero-width / invisible Unicode characters (`U+200B`, `U+200C`, `U+200D`, `U+FEFF`, `U+202E` bidi override).
- Shell download-and-execute patterns inside instruction files (`curl ... | sh`, `wget ... | bash`, `Invoke-Expression`).

Each warning includes: **Severity** (`info` / `warning`), **Line number**, **Category**, and a **Plain-English explanation** so the developer can decide what action to take. **Detected secrets are always redacted in the UI and are never written to logs, Output Channels, or persistent storage.**

---

## 7. Secure IPC Validation

Every message received by the Extension Host from the Webview is parsed with `zod` discriminated unions with **strict payload size and string-length limits** (e.g., max URI/query length, bounded settings object size). Invalid or oversized payloads are dropped and logged (without sensitive data) without crashing the extension.
