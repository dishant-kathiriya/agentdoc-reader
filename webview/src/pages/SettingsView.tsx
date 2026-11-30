import type {
  ExtensionSettings,
  BodyFontId,
  HeadingFontId,
  CodeFontId,
  HeadingScale,
} from '../../../src/shared/ipc';
import {
  BODY_FONT_OPTIONS,
  HEADING_FONT_OPTIONS,
  CODE_FONT_OPTIONS,
  getTypographyCssVariables,
} from '../../../src/shared/ipc';
import { t } from '../i18n';
import { THEME_LIST } from '../themes/themes';

interface SettingsViewProps {
  settings: ExtensionSettings;
  onUpdate: (patch: Partial<ExtensionSettings>) => void;
  onClose: () => void;
}

const SHORTCUTS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'Ctrl/Cmd + K', action: 'Open Quick Switcher & Content Search' },
  { keys: 'Ctrl/Cmd + F', action: 'Find within current document' },
  { keys: 'Alt + [ / Alt + ]', action: 'Navigate Back / Forward' },
  { keys: 'Ctrl/Cmd + Shift + S', action: 'Toggle Preview / Source mode' },
  { keys: 'Ctrl/Cmd + Shift + B', action: 'Toggle Sidebar' },
  { keys: 'Ctrl/Cmd + Shift + I', action: 'Toggle Information Panel' },
  { keys: 'Escape', action: 'Close modal or in-document search' },
];

export function SettingsView({ settings, onUpdate, onClose }: SettingsViewProps) {
  return (
    <section className="settings-page" aria-label={t('settings.title')}>
      <header className="workspace-topbar">
        <h1 className="topbar-file-title">{t('settings.title')}</h1>
        <button type="button" className="action-btn" onClick={onClose}>
          {t('settings.backToReader')}
        </button>
      </header>

      <div className="settings-scroll">
        <div className="settings-container">
          {/* General */}
          <section className="settings-section">
            <h2>{t('settings.general')}</h2>
            <label className="settings-toggle">
              <input
                type="checkbox"
                checked={settings.autoOpenReadme}
                onChange={(e) => onUpdate({ autoOpenReadme: e.target.checked })}
              />
              <span>Automatically open README.md on launch</span>
            </label>
          </section>

          {/* Appearance */}
          <section className="settings-section">
            <h2>{t('settings.appearance')}</h2>
            <p className="settings-hint">
              Themes apply exclusively inside this extension and never modify your host editor theme.
            </p>

            <div className="theme-grid" role="radiogroup" aria-label="Built-in themes">
              {THEME_LIST.map((theme) => {
                const isSelected = settings.theme === theme.id;
                const tk = theme.tokens;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`theme-preview-card ${isSelected ? 'is-selected' : ''}`}
                    style={{
                      background: tk['--bg-primary'],
                      color: tk['--text-primary'],
                      borderColor: isSelected ? tk['--accent-primary'] : tk['--border-subtle'],
                    }}
                    onClick={() => onUpdate({ theme: theme.id })}
                  >
                    <div
                      className="theme-preview-surface"
                      style={{
                        background: tk['--bg-surface'],
                        borderColor: tk['--border-subtle'],
                      }}
                    >
                      <span style={{ color: tk['--text-heading'], fontWeight: 600 }}>
                        {theme.name}
                      </span>
                      <span
                        className="theme-preview-code"
                        style={{
                          background: tk['--code-inline-bg'],
                          color: tk['--code-inline-fg'],
                        }}
                      >
                        const ok = true;
                      </span>
                      <span
                        className="theme-preview-accent"
                        style={{
                          background: tk['--accent-primary'],
                          color: tk['--accent-fg'],
                        }}
                      >
                        {theme.mode}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="settings-controls-grid">
              <label className="settings-field">
                <span>Font Size ({settings.fontSizePx}px)</span>
                <input
                  type="range"
                  min={12}
                  max={22}
                  value={settings.fontSizePx}
                  onChange={(e) =>
                    onUpdate({ fontSizePx: Number.parseInt(e.target.value, 10) })
                  }
                />
              </label>

              <label className="settings-field">
                <span>Reading Width ({settings.readingWidthCh}ch)</span>
                <select
                  className="theme-select"
                  value={settings.readingWidthCh}
                  onChange={(e) =>
                    onUpdate({ readingWidthCh: Number.parseInt(e.target.value, 10) })
                  }
                >
                  <option value={65}>Narrow (65ch)</option>
                  <option value={78}>Standard (78ch)</option>
                  <option value={95}>Wide (95ch)</option>
                </select>
              </label>

              <label className="settings-field">
                <span>Line Height</span>
                <select
                  className="theme-select"
                  value={settings.lineHeight}
                  onChange={(e) =>
                    onUpdate({ lineHeight: Number.parseFloat(e.target.value) })
                  }
                >
                  <option value={1.5}>Compact (1.5)</option>
                  <option value={1.7}>Balanced (1.7)</option>
                  <option value={1.9}>Relaxed (1.9)</option>
                </select>
              </label>

              <label className="settings-field">
                <span>Spacing</span>
                <select
                  className="theme-select"
                  value={settings.density}
                  onChange={(e) =>
                    onUpdate({ density: e.target.value as 'compact' | 'comfortable' })
                  }
                >
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>
              </label>
            </div>

            <label className="settings-toggle">
              <input
                type="checkbox"
                checked={settings.showToc}
                onChange={(e) => onUpdate({ showToc: e.target.checked })}
              />
              <span>Show Table of Contents</span>
            </label>
          </section>

          {/* Typography */}
          <section className="settings-section">
            <div className="section-header-row">
              <h2>Typography & Font Family</h2>
              <button
                type="button"
                className="action-btn text-btn"
                onClick={() =>
                  onUpdate({
                    bodyFont: 'system',
                    headingFont: 'system',
                    codeFont: 'jetbrains-mono',
                    fontSizePx: 15,
                    headingScale: 'normal',
                    lineHeight: 1.7,
                    readingWidthCh: 78,
                    codeFontSizePx: 13,
                    codeLineHeight: 1.45,
                  })
                }
              >
                Reset to Defaults
              </button>
            </div>
            <p className="settings-hint">
              Independently configure body, heading, and code typography. All options use locally available fonts with safe system fallbacks and zero network calls.
            </p>

            <div className="settings-controls-grid">
              {/* Body Font */}
              <label className="settings-field">
                <span>Body Font</span>
                <select
                  className="theme-select"
                  value={settings.bodyFont}
                  onChange={(e) => onUpdate({ bodyFont: e.target.value as BodyFontId })}
                >
                  {BODY_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} ({f.category})
                    </option>
                  ))}
                </select>
                <small className="settings-field-hint">
                  {BODY_FONT_OPTIONS.find((f) => f.id === settings.bodyFont)?.description}
                </small>
              </label>

              {/* Heading Font */}
              <label className="settings-field">
                <span>Heading Font</span>
                <select
                  className="theme-select"
                  value={settings.headingFont}
                  onChange={(e) => onUpdate({ headingFont: e.target.value as HeadingFontId })}
                >
                  {HEADING_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} ({f.category})
                    </option>
                  ))}
                </select>
                <small className="settings-field-hint">
                  {HEADING_FONT_OPTIONS.find((f) => f.id === settings.headingFont)?.description}
                </small>
              </label>

              {/* Code Font */}
              <label className="settings-field">
                <span>Code Font</span>
                <select
                  className="theme-select"
                  value={settings.codeFont}
                  onChange={(e) => onUpdate({ codeFont: e.target.value as CodeFontId })}
                >
                  {CODE_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <small className="settings-field-hint">
                  {CODE_FONT_OPTIONS.find((f) => f.id === settings.codeFont)?.description}
                </small>
              </label>

              {/* Heading Scale */}
              <label className="settings-field">
                <span>Heading Scale</span>
                <select
                  className="theme-select"
                  value={settings.headingScale}
                  onChange={(e) => onUpdate({ headingScale: e.target.value as HeadingScale })}
                >
                  <option value="compact">Compact (Subtle hierarchy)</option>
                  <option value="normal">Normal (Balanced proportions)</option>
                  <option value="prominent">Prominent (Strong visual impact)</option>
                </select>
              </label>

              {/* Body Font Size */}
              <label className="settings-field">
                <span>Body Font Size ({settings.fontSizePx}px)</span>
                <input
                  type="range"
                  min={12}
                  max={22}
                  value={settings.fontSizePx}
                  onChange={(e) =>
                    onUpdate({ fontSizePx: Number.parseInt(e.target.value, 10) })
                  }
                />
              </label>

              {/* Line Height */}
              <label className="settings-field">
                <span>Body Line Height ({settings.lineHeight})</span>
                <input
                  type="range"
                  min={1.3}
                  max={2.1}
                  step={0.05}
                  value={settings.lineHeight}
                  onChange={(e) =>
                    onUpdate({ lineHeight: Number.parseFloat(e.target.value) })
                  }
                />
              </label>

              {/* Code Font Size */}
              <label className="settings-field">
                <span>Code Font Size ({settings.codeFontSizePx}px)</span>
                <input
                  type="range"
                  min={11}
                  max={20}
                  value={settings.codeFontSizePx}
                  onChange={(e) =>
                    onUpdate({ codeFontSizePx: Number.parseInt(e.target.value, 10) })
                  }
                />
              </label>

              {/* Code Line Spacing */}
              <label className="settings-field">
                <span>Code Line Spacing ({settings.codeLineHeight})</span>
                <input
                  type="range"
                  min={1.2}
                  max={2.0}
                  step={0.05}
                  value={settings.codeLineHeight}
                  onChange={(e) =>
                    onUpdate({ codeLineHeight: Number.parseFloat(e.target.value) })
                  }
                />
              </label>
            </div>

            {/* Live Typography Preview Card */}
            <div className="typography-preview-panel">
              <div className="typography-preview-header">
                <span className="typography-preview-title">Live Typography Preview</span>
                <span className="typography-preview-meta">
                  {settings.bodyFont} (body) · {settings.headingFont} (headings) · {settings.codeFont} (code)
                </span>
              </div>
              <div
                className="typography-preview-content markdown-body"
                style={getTypographyCssVariables(settings) as React.CSSProperties}
              >
                <h1>Architectural Design &amp; Engineering</h1>
                <h2>Core Module Specifications</h2>
                <p>
                  AgentStack provides full typographic customization with local fallback font stacks.
                  This is regular paragraph text with <strong>bold emphasis</strong>, <em>italic nuances</em>, and{' '}
                  <code>inline code tokens</code> for configuration.
                </p>
                <ul>
                  <li>Fully responsive document layout with dynamic viewport width</li>
                  <li>Independent code typography preventing monospaced spillover</li>
                </ul>
                <blockquote>
                  “System performance and clarity are elevated when typography balances legibility and aesthetic hierarchy.”
                </blockquote>
                <table>
                  <thead>
                    <tr>
                      <th>Module</th>
                      <th>Protocol</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Core IPC</td>
                      <td>JSON-RPC</td>
                      <td>Active</td>
                    </tr>
                    <tr>
                      <td>Mermaid Engine</td>
                      <td>v12.3 AST</td>
                      <td>Rendered</td>
                    </tr>
                  </tbody>
                </table>
                <div className="code-block-wrapper">
                  <div className="code-block-header">
                    <span>typescript</span>
                    <span className="code-copy-btn">Copy</span>
                  </div>
                  <pre>
                    <code>
{`interface TypographyConfig {
  bodyFont: '${settings.bodyFont}';
  headingFont: '${settings.headingFont}';
  codeFont: '${settings.codeFont}';
  fontSize: ${settings.fontSizePx}px;
}`}
                    </code>
                  </pre>
                </div>
                <div className="preview-mermaid-chip">
                  <span className="mermaid-toolbar-label">Mermaid Label Preview:</span>
                  <span className="preview-mermaid-node">A[Client Node] --&gt; B(NestJS Gateway)</span>
                </div>
              </div>
            </div>
          </section>

          {/* Markdown */}
          <section className="settings-section">
            <h2>{t('settings.markdown')}</h2>
            <label className="settings-toggle">
              <input
                type="checkbox"
                checked={settings.enableMermaid}
                onChange={(e) => onUpdate({ enableMermaid: e.target.checked })}
              />
              <span>Render Mermaid diagrams (strict security mode)</span>
            </label>
          </section>

          {/* Security */}
          <section className="settings-section">
            <h2>{t('settings.security')}</h2>
            <label className="settings-toggle">
              <input
                type="checkbox"
                checked={settings.confirmExternalLinks}
                onChange={(e) => onUpdate({ confirmExternalLinks: e.target.checked })}
              />
              <span>Confirm before opening external links</span>
            </label>
            <label className="settings-toggle">
              <input
                type="checkbox"
                checked={settings.enableSecretScan}
                onChange={(e) => onUpdate({ enableSecretScan: e.target.checked })}
              />
              <span>Scan opened documents for potential secrets (redacted warnings)</span>
            </label>
            <label className="settings-toggle">
              <input
                type="checkbox"
                checked={settings.enableSuspiciousInstructionScan}
                onChange={(e) =>
                  onUpdate({ enableSuspiciousInstructionScan: e.target.checked })
                }
              />
              <span>Warn on hidden HTML comments, invisible Unicode, or remote script patterns</span>
            </label>
          </section>

          {/* Shortcuts */}
          <section className="settings-section">
            <h2>{t('settings.shortcuts')}</h2>
            <table className="shortcuts-table">
              <tbody>
                {SHORTCUTS.map((s) => (
                  <tr key={s.keys}>
                    <td>
                      <kbd>{s.keys}</kbd>
                    </td>
                    <td>{s.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </section>
  );
}
