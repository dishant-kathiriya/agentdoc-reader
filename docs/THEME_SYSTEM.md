# Theme System Specification

## 1. Strict Theme Rules

1. **Exactly 8 Built-in Themes**: No more, no fewer.
2. **Extension-Scoped Only**: Themes apply exclusively inside the extension's Webview (`[data-theme="<id>"]` on `:root` / `#app`).
3. **Zero Host Interference**: Never read, mutate, or override the host editor's `workbench.colorTheme` or `editor.tokenColorCustomizations`.
4. **Zero Hardcoded Colors**: All React components and Markdown styles must consume semantic CSS custom properties defined in Section 2 (e.g., `var(--bg-primary)`, `var(--text-primary)`, `var(--accent-primary)`). Never use ad-hoc `--color-*` aliases.
5. **Local Persistence**: Selected theme ID is persisted locally via extension `globalState` (default: `graphite-dark`).
6. **Live Preview**: Settings page renders a live miniature document preview card for each theme.
7. **Accessible Contrast**: All foreground/background pairs target WCAG AA (>= 4.5:1 for body text, >= 3:1 for large text/UI borders).

---

## 2. Semantic Design Tokens

Every theme defines the exact same set of CSS custom properties:

- **Surfaces**: `--bg-primary`, `--bg-surface`, `--bg-elevated`
- **Typography**: `--text-primary`, `--text-secondary`, `--text-muted`, `--text-heading`
- **Structure & Interactive**: `--border-subtle`, `--border-strong`, `--accent-primary`, `--accent-fg`, `--link-color`, `--link-hover`
- **Code & Syntax**: `--code-inline-bg`, `--code-inline-fg`, `--code-block-bg`, `--code-block-border`, `--syntax-comment`, `--syntax-keyword`, `--syntax-string`, `--syntax-number`, `--syntax-function`, `--syntax-operator`, `--syntax-type`, `--syntax-punctuation`
- **Markdown Elements**: `--table-header-bg`, `--table-row-alt-bg`, `--table-border`, `--blockquote-bg`, `--blockquote-border`, `--blockquote-text`
- **Semantic Status**: `--status-warning-bg`, `--status-warning-border`, `--status-warning-text`, `--status-success-bg`, `--status-success-border`, `--status-success-text`, `--status-error-bg`, `--status-error-border`, `--status-error-text`

---

## 3. The 8 Built-in Themes

### 3.1 `graphite-dark` — Graphite Dark (Dark)
Neutral charcoal developer workspace inspired by Linear.
- **Surfaces**: `--bg-primary: #111214`, `--bg-surface: #18191C`, `--bg-elevated: #202226`
- **Text**: `--text-primary: #EDEDEF`, `--text-secondary: #A1A1AA`, `--text-muted: #71717A`, `--text-heading: #FAFAFA`
- **Borders & Accent**: `--border-subtle: #27272A`, `--border-strong: #3F3F46`, `--accent-primary: #E4E4E7`, `--accent-fg: #111214`, `--link-color: #7DD3FC`, `--link-hover: #BAE6FD`
- **Code**: `--code-inline-bg: #27272A`, `--code-inline-fg: #F4F4F5`, `--code-block-bg: #141518`, `--code-block-border: #27272A`
- **Syntax**: comment `#6B7280`, keyword `#C084FC`, string `#86EFAC`, number `#FDBA74`, function `#60A5FA`, operator `#94A3B8`, type `#FDE047`, punctuation `#CBD5E1`
- **Table & Blockquote**: `--table-header-bg: #1E2024`, `--table-row-alt-bg: #16171A`, `--table-border: #27272A`, `--blockquote-bg: #18191C`, `--blockquote-border: #52525B`, `--blockquote-text: #D4D4D8`
- **Status**: warning (`#2A2111` / `#854D0E` / `#FDE047`), success (`#0F291E` / `#166534` / `#86EFAC`), error (`#2C1417` / `#991B1B` / `#FCA5A5`)

### 3.2 `paper-light` — Paper Light (Light)
Crisp off-white editorial paper for daylight reading.
- **Surfaces**: `--bg-primary: #F8F7F4`, `--bg-surface: #F1EFEA`, `--bg-elevated: #FFFFFF`
- **Text**: `--text-primary: #1C1917`, `--text-secondary: #57534E`, `--text-muted: #78716C`, `--text-heading: #0C0A09`
- **Borders & Accent**: `--border-subtle: #E7E5E4`, `--border-strong: #D6D3D1`, `--accent-primary: #292524`, `--accent-fg: #FAFAF9`, `--link-color: #0369A1`, `--link-hover: #075985`
- **Code**: `--code-inline-bg: #E7E5E4`, `--code-inline-fg: #1C1917`, `--code-block-bg: #F3F1EC`, `--code-block-border: #E7E5E4`
- **Syntax**: comment `#78716C`, keyword `#7C3AED`, string `#15803D`, number `#C2410C`, function `#1D4ED8`, operator `#44403C`, type `#A16207`, punctuation `#57534E`
- **Table & Blockquote**: `--table-header-bg: #EFECE6`, `--table-row-alt-bg: #F5F3EE`, `--table-border: #E7E5E4`, `--blockquote-bg: #F1EFEA`, `--blockquote-border: #A8A29E`, `--blockquote-text: #44403C`
- **Status**: warning (`#FEF9C3` / `#CA8A04` / `#854D0E`), success (`#DCFCE7` / `#16A34A` / `#166534`), error (`#FEE2E2` / `#DC2626` / `#991B1B`)

### 3.3 `emerald-dark` — Emerald Dark (Dark)
Deep forest-slate dark theme with calm emerald accents.
- **Surfaces**: `--bg-primary: #0B1210`, `--bg-surface: #111C18`, `--bg-elevated: #172621`
- **Text**: `--text-primary: #E6F0EC`, `--text-secondary: #9DB5AC`, `--text-muted: #6C877D`, `--text-heading: #F3FAF7`
- **Borders & Accent**: `--border-subtle: #1F332C`, `--border-strong: #2E4A40`, `--accent-primary: #34D399`, `--accent-fg: #06281E`, `--link-color: #6EE7B7`, `--link-hover: #A7F3D0`
- **Code**: `--code-inline-bg: #1A2B25`, `--code-inline-fg: #D1FAE5`, `--code-block-bg: #0E1714`, `--code-block-border: #1F332C`
- **Syntax**: comment `#5F7D72`, keyword `#6EE7B7`, string `#A7F3D0`, number `#FCD34D`, function `#7DD3FC`, operator `#94A3B8`, type `#F9A8D4`, punctuation `#CBD5E1`
- **Table & Blockquote**: `--table-header-bg: #14221D`, `--table-row-alt-bg: #0F1A16`, `--table-border: #1F332C`, `--blockquote-bg: #111C18`, `--blockquote-border: #10B981`, `--blockquote-text: #C5DBD2`
- **Status**: warning (`#26200E` / `#A16207` / `#FDE047`), success (`#0D2A20` / `#059669` / `#6EE7B7`), error (`#2B1316` / `#B91C1C` / `#FCA5A5`)

### 3.4 `sage-light` — Sage Light (Light)
Soft botanical sage-tinted light theme for low-glare reading.
- **Surfaces**: `--bg-primary: #F3F6F4`, `--bg-surface: #E9EFEA`, `--bg-elevated: #FFFFFF`
- **Text**: `--text-primary: #18231E`, `--text-secondary: #485B52`, `--text-muted: #6B7F75`, `--text-heading: #0F1713`
- **Borders & Accent**: `--border-subtle: #D5E0D8`, `--border-strong: #B8C9BD`, `--accent-primary: #15803D`, `--accent-fg: #FFFFFF`, `--link-color: #0F766E`, `--link-hover: #115E59`
- **Code**: `--code-inline-bg: #E2EAE4`, `--code-inline-fg: #14532D`, `--code-block-bg: #ECF2EE`, `--code-block-border: #D5E0D8`
- **Syntax**: comment `#6B7F75`, keyword `#0F766E`, string `#15803D`, number `#B45309`, function `#1D4ED8`, operator `#475569`, type `#7E22CE`, punctuation `#485B52`
- **Table & Blockquote**: `--table-header-bg: #E3EBE5`, `--table-row-alt-bg: #EEF3EF`, `--table-border: #D5E0D8`, `--blockquote-bg: #E9EFEA`, `--blockquote-border: #16A34A`, `--blockquote-text: #33473D`
- **Status**: warning (`#FEF3C7` / `#D97706` / `#92400E`), success (`#DCFCE7` / `#16A34A` / `#166534`), error (`#FEE2E2` / `#DC2626` / `#991B1B`)

### 3.5 `midnight` — Midnight (Dark)
Deep navy-black night reading mode with crisp sky-blue accents.
- **Surfaces**: `--bg-primary: #090D16`, `--bg-surface: #0F1624`, `--bg-elevated: #162033`
- **Text**: `--text-primary: #E2E8F0`, `--text-secondary: #94A3B8`, `--text-muted: #64748B`, `--text-heading: #F8FAFC`
- **Borders & Accent**: `--border-subtle: #1E293B`, `--border-strong: #334155`, `--accent-primary: #38BDF8`, `--accent-fg: #082F49`, `--link-color: #38BDF8`, `--link-hover: #7DD3FC`
- **Code**: `--code-inline-bg: #1E293B`, `--code-inline-fg: #E0F2FE`, `--code-block-bg: #0C121E`, `--code-block-border: #1E293B`
- **Syntax**: comment `#64748B`, keyword `#818CF8`, string `#4ADE80`, number `#FB923C`, function `#38BDF8`, operator `#94A3B8`, type `#FACC15`, punctuation `#CBD5E1`
- **Table & Blockquote**: `--table-header-bg: #131C2E`, `--table-row-alt-bg: #0D1422`, `--table-border: #1E293B`, `--blockquote-bg: #0F1624`, `--blockquote-border: #38BDF8`, `--blockquote-text: #CBD5E1`
- **Status**: warning (`#27200D` / `#CA8A04` / `#FDE047`), success (`#0B281E` / `#16A34A` / `#86EFAC`), error (`#2B1218` / `#DC2626` / `#FCA5A5`)

### 3.6 `lavender-light` — Lavender Light (Light)
Subtle cool-toned light surface with muted plum/indigo accents (no heavy gradients).
- **Surfaces**: `--bg-primary: #F7F6FA`, `--bg-surface: #EFEDF5`, `--bg-elevated: #FFFFFF`
- **Text**: `--text-primary: #1E1B29`, `--text-secondary: #544E68`, `--text-muted: #78718E`, `--text-heading: #12101B`
- **Borders & Accent**: `--border-subtle: #E2DFEC`, `--border-strong: #C9C3DB`, `--accent-primary: #5B21B6`, `--accent-fg: #FFFFFF`, `--link-color: #4F46E5`, `--link-hover: #4338CA`
- **Code**: `--code-inline-bg: #E8E5F2`, `--code-inline-fg: #3B0764`, `--code-block-bg: #F1EFF8`, `--code-block-border: #E2DFEC`
- **Syntax**: comment `#78718E`, keyword `#6D28D9`, string `#047857`, number `#C2410C`, function `#2563EB`, operator `#475569`, type `#BE185D`, punctuation `#544E68`
- **Table & Blockquote**: `--table-header-bg: #EAE7F3`, `--table-row-alt-bg: #F3F1F9`, `--table-border: #E2DFEC`, `--blockquote-bg: #EFEDF5`, `--blockquote-border: #7C3AED`, `--blockquote-text: #3F3952`
- **Status**: warning (`#FEF3C7` / `#D97706` / `#92400E`), success (`#DCFCE7` / `#16A34A` / `#166534`), error (`#FEE2E2` / `#DC2626` / `#991B1B`)

### 3.7 `warm-reading` — Warm Reading (Light)
Sepia-inspired low-blue-light theme for long-form documentation sessions.
- **Surfaces**: `--bg-primary: #F6EFE2`, `--bg-surface: #EDE3D2`, `--bg-elevated: #FAF6EE`
- **Text**: `--text-primary: #2B2218`, `--text-secondary: #5E4E3D`, `--text-muted: #82705D`, `--text-heading: #1C150E`
- **Borders & Accent**: `--border-subtle: #DFD3BF`, `--border-strong: #C7B69C`, `--accent-primary: #9A3412`, `--accent-fg: #FFFBEB`, `--link-color: #B45309`, `--link-hover: #92400E`
- **Code**: `--code-inline-bg: #E6DAC6`, `--code-inline-fg: #431407`, `--code-block-bg: #EFE6D6`, `--code-block-border: #DFD3BF`
- **Syntax**: comment `#82705D`, keyword `#9A3412`, string `#15803D`, number `#B45309`, function `#1D4ED8`, operator `#5E4E3D`, type `#7E22CE`, punctuation `#5E4E3D`
- **Table & Blockquote**: `--table-header-bg: #E7DCC9`, `--table-row-alt-bg: #F2E9DA`, `--table-border: #DFD3BF`, `--blockquote-bg: #EDE3D2`, `--blockquote-border: #B45309`, `--blockquote-text: #473A2C`
- **Status**: warning (`#FEF3C7` / `#D97706` / `#92400E`), success (`#DCFCE7` / `#15803D` / `#166534`), error (`#FEE2E2` / `#DC2626` / `#991B1B`)

### 3.8 `pure-white` — Pure White (Light)
High-contrast, minimal monochrome white inspired by Vercel Docs.
- **Surfaces**: `--bg-primary: #FFFFFF`, `--bg-surface: #FAFAFA`, `--bg-elevated: #FFFFFF`
- **Text**: `--text-primary: #171717`, `--text-secondary: #525252`, `--text-muted: #737373`, `--text-heading: #000000`
- **Borders & Accent**: `--border-subtle: #E5E5E5`, `--border-strong: #D4D4D4`, `--accent-primary: #171717`, `--accent-fg: #FFFFFF`, `--link-color: #0070F3`, `--link-hover: #0051B3`
- **Code**: `--code-inline-bg: #F4F4F5`, `--code-inline-fg: #171717`, `--code-block-bg: #FAFAFA`, `--code-block-border: #E5E5E5`
- **Syntax**: comment `#737373`, keyword `#D946EF`, string `#059669`, number `#EA580C`, function `#0070F3`, operator `#525252`, type `#B45309`, punctuation `#525252`
- **Table & Blockquote**: `--table-header-bg: #F5F5F5`, `--table-row-alt-bg: #FAFAFA`, `--table-border: #E5E5E5`, `--blockquote-bg: #FAFAFA`, `--blockquote-border: #171717`, `--blockquote-text: #404040`
- **Status**: warning (`#FEF9C3` / `#CA8A04` / `#854D0E`), success (`#DCFCE7` / `#16A34A` / `#166534`), error (`#FEE2E2` / `#DC2626` / `#991B1B`)

---

## 4. Mermaid Diagram Theme Mapping

All 8 built-in themes map their active semantic tokens to Mermaid's `theme: 'base'` + `themeVariables` configuration before rendering (alongside `securityLevel: 'strict'`):

- **Resolved Color Values Required**: Because Mermaid's internal color engine (`khroma`) performs color math on `themeVariables`, the Webview **must pass resolved hex color strings** (from the active theme's TypeScript token map or `getComputedStyle(root)`), never raw `var(--...)` CSS strings.
- `darkMode`: `true` for `graphite-dark`, `emerald-dark`, `midnight`; `false` for `paper-light`, `sage-light`, `lavender-light`, `warm-reading`, `pure-white`.
- `background`: resolved `--bg-surface`
- `primaryColor`: resolved `--bg-elevated`
- `primaryTextColor`: resolved `--text-primary`
- `primaryBorderColor`: resolved `--border-strong`
- `lineColor`: resolved `--text-secondary`
- `secondaryColor`: resolved `--bg-primary`
- `tertiaryColor`: resolved `--bg-surface`
- `noteBkgColor`: resolved `--blockquote-bg`
- `noteTextColor`: resolved `--blockquote-text`
- `fontFamily`: Inherited reading sans/mono stack

When the user switches between any of the 8 themes while a document containing Mermaid diagrams is open, the Webview re-renders active Mermaid blocks using the newly resolved `themeVariables`. Invalid Mermaid syntax falls back cleanly to displaying the raw diagram source block with a non-blocking error banner.
