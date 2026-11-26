# Supported Formats

## 1. Discovery Locations & Exclusions

- **Workspace-Scoped**: Scans only folders in the currently opened workspace(s).
- **Excluded by Default**: `node_modules`, `.git`, `dist`, `build`, `out`, `.next`, `.turbo`, `coverage`, `.venv`, `venv`, plus any patterns in `aiDocViewer.excludePatterns`.
- **Targeted Hidden Directories**: General dot-directories (e.g., `.vscode`) are skipped, while `.cursor`, `.github`, `.clinerules`, `.kiro`, `.continue`, `.claude`, `.gemini`, and `.windsurf` are scanned.

---

## 2. General & Project Documentation

| Format ID | Pattern | Category |
| :--- | :--- | :--- |
| `readme` | `**/README.md` (case-insensitive) | `project-doc` |
| `contributing` | `**/CONTRIBUTING.md` | `project-doc` |
| `changelog` | `**/CHANGELOG.md` | `project-doc` |
| `security-doc` | `**/SECURITY.md` | `project-doc` |
| `license-doc` | `**/LICENSE.md` | `project-doc` |
| `docs-markdown` | `docs/**/*.md` | `project-doc` |
| `general-markdown` | `**/*.md`, `**/*.markdown` | `markdown` |

---

## 3. AI Agent Instruction Formats

| Format ID | Pattern | Metadata & Validation |
| :--- | :--- | :--- |
| `agents-md` | `**/AGENTS.md` | Detects nested parent/child `AGENTS.md` (`Inferred` directory hierarchy) |
| `agents-override-md` | `**/AGENTS.override.md` | Paired with sibling `AGENTS.md` (`Inferred` override) |
| `claude-md` | `**/CLAUDE.md`, `.claude/CLAUDE.md` | Extracts `@path/to/file` imports and relative links |
| `gemini-md` | `**/GEMINI.md`, `.gemini/GEMINI.md` | Extracts `@path/to/file` imports and relative links |
| `cursor-rules-legacy` | `.cursorrules` | Legacy format notice recommending `.cursor/rules/*.mdc` |
| `cursor-mdc` | `.cursor/rules/**/*.mdc` | Zod validation for `description`, `globs`, `alwaysApply` (`Verified` scope) |
| `copilot-repo` | `.github/copilot-instructions.md` | `Verified` Repository-wide scope |
| `copilot-path` | `.github/instructions/**/*.instructions.md` | Zod validation for `applyTo` (`Verified` path-specific scope) |
| `windsurf-rules` | `.windsurfrules`, `.windsurf/rules/**/*.md` | Dedicated Windsurf badge & frontmatter preservation |
| `cline-rules` | `.clinerules`, `.clinerules/**/*.md` | Single-file and folder-based rules |
| `kiro-steering` | `.kiro/steering/**/*.md` | Zod validation for `inclusion` & `fileMatchPattern` |
| `continue-rules` | `.continue/rules/**/*.md` | Zod validation for `name`, `globs`, `alwaysApply` |

---

## 4. Compatibility Limitations

- User-level files outside the workspace (such as `~/.claude/CLAUDE.md`) are not scanned automatically to enforce strict workspace boundaries.
- Unknown YAML frontmatter fields are preserved and displayed without modification.
