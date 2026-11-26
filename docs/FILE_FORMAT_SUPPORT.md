# File Format Support & Discovery Registry

## 1. Discovery Engine Rules

- **Workspace-Scoped**: Scans only folders in `vscode.workspace.workspaceFolders` (supports multi-root and nested workspaces).
- **Default Exclusions**: `**/node_modules/**`, `**/.git/**`, `**/dist/**`, `**/build/**`, `**/out/**`, `**/.next/**`, `**/.turbo/**`, `**/coverage/**`, `**/.venv/**`, `**/venv/**`.
- **Targeted Hidden Directories**: While general hidden folders are ignored unless configured, known AI config directories (`.cursor`, `.github`, `.clinerules`, `.kiro`, `.continue`) are explicitly included.
- **Deduplication**: Files are keyed by canonical URI string to prevent duplicate entries in overlapping/nested workspace configurations.
- **Live Refresh**: `FileSystemWatcher` listens for create, change, delete, and rename events, debounced at `250ms`.

---

## 2. Format Registry

Each discovered file is classified by `src/core/agent-formats/registry.ts` into one of three categories:
1. `project-doc` — Project Documentation
2. `agent-instruction` — AI Agent Instructions
3. `markdown` — General Markdown

### 2.1 General & Project Markdown
| Format ID | Match Pattern | Category | Notes |
| :--- | :--- | :--- | :--- |
| `readme` | `**/README.md` (case-insensitive) | `project-doc` | Primary project overview |
| `contributing` | `**/CONTRIBUTING.md` | `project-doc` | Contribution guidelines |
| `changelog` | `**/CHANGELOG.md` | `project-doc` | Release history |
| `security-doc` | `**/SECURITY.md` | `project-doc` | Security policy |
| `license-doc` | `**/LICENSE.md` | `project-doc` | License document |
| `docs-markdown` | `docs/**/*.md` | `project-doc` | Structured project docs |
| `general-markdown` | `**/*.md`, `**/*.markdown` | `markdown` | All other Markdown files |

### 2.2 AI Agent Instruction Formats

| Format ID | Match Pattern | Metadata & Special Handling |
| :--- | :--- | :--- |
| `agents-md` | `**/AGENTS.md` | Detects nested `AGENTS.md` files; displays directory-based parent/child hierarchy (labeled as **inferred** directory nesting, not guaranteed runtime inheritance). |
| `agents-override-md` | `**/AGENTS.override.md` | Explicitly flagged as override file paired with sibling `AGENTS.md`. |
| `claude-md` | `**/CLAUDE.md`, `.claude/CLAUDE.md` | Parses `@path/to/file` import references; resolves workspace-relative targets; distinguishes project-level vs. user-level (`~/.claude/CLAUDE.md` only noted if explicitly opened, never scanned outside workspace). |
| `gemini-md` | `**/GEMINI.md`, `.gemini/GEMINI.md` | Parses `@path/to/file` imports and directory hierarchy metadata. |
| `cursor-rules-legacy` | `.cursorrules` | Plaintext/Markdown rules at workspace root; warns that `.cursorrules` is legacy compared to `.cursor/rules/*.mdc`. |
| `cursor-mdc` | `.cursor/rules/**/*.mdc` | Parses YAML frontmatter (`description`, `globs`, `alwaysApply`) with Zod; validates types; renders Markdown body. |
| `copilot-repo` | `.github/copilot-instructions.md` | Identified as **Repository-wide** Copilot instructions (verified). |
| `copilot-path` | `.github/instructions/**/*.instructions.md` | Parses YAML frontmatter (`applyTo`) to display **Path-specific** scope. |
| `windsurf-rules` | `.windsurfrules`, `.windsurf/rules/**/*.md` | Dedicated Windsurf format badge and metadata preservation. |
| `cline-rules` | `.clinerules`, `.clinerules/**/*.md` | Supports both single-file `.clinerules` and folder-based rules. |
| `kiro-steering` | `.kiro/steering/**/*.md` | Parses optional YAML frontmatter (`inclusion`, `fileMatchPattern`) and preserves unknown fields. |
| `continue-rules` | `.continue/rules/**/*.md` | Parses optional YAML frontmatter (`name`, `globs`, `alwaysApply`). |

---

## 3. Verified vs. Inferred Relationships

To avoid misleading developers:
- **Verified**: Explicitly declared metadata (e.g., `globs: ["src/**/*.ts"]` in `.mdc`, `applyTo` in `.instructions.md`, `@import` lines in `CLAUDE.md`).
- **Inferred**: Directory-nesting relationships (e.g., `packages/api/AGENTS.md` nested under root `AGENTS.md`). The UI explicitly badges these as `Inferred (directory hierarchy)` rather than claiming a specific agent runtime merges them.
- **Unknown Metadata**: Any unrecognized frontmatter keys are preserved and displayed in the Info Panel without modification or deletion.
