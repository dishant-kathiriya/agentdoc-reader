import { useState } from 'react';
import type {
  ExtensionSettings,
  BodyFontId,
  HeadingFontId,
  CodeFontId,
  HeadingScale,
  TextAlign,
} from '../../../src/shared/ipc';
import {
  BODY_FONT_OPTIONS,
  HEADING_FONT_OPTIONS,
  CODE_FONT_OPTIONS,
  FONT_CATEGORIES,
  BODY_FONT_STACKS,
  HEADING_FONT_STACKS,
  CODE_FONT_STACKS,
  getTypographyCssVariables,
} from '../../../src/shared/ipc';
import { t } from '../i18n';
import { THEME_LIST, THEME_DESCRIPTIONS } from '../themes/themes';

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
  const [showFontGallery, setShowFontGallery] = useState(false);

  const resetAllTypography = () =>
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
      inlineCodeFontSizePx: 13,
      blockquoteFontSizePx: 15,
      blockquoteItalic: false,
      textAlign: 'left',
      readingBold: false,
      readingItalic: false,
      readingUnderline: false,
      readingStrikethrough: false,
      customTextColor: '',
      customHighlightColor: '',
    });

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
                    <span
                      className="theme-preview-desc"
                      style={{ color: tk['--text-secondary'] }}
                    >
                      {theme.description ?? THEME_DESCRIPTIONS[theme.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="settings-controls-grid">
              <label className="settings-field">
                <span>Font Size ({settings.fontSizePx}px)</span>
                <input
                  type="range"
                  min={10}
                  max={32}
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
              <div className="section-header-actions">
                <button
                  type="button"
                  className="action-btn text-btn"
                  onClick={() => setShowFontGallery((v) => !v)}
                >
                  {showFontGallery ? 'Hide Font Previews' : 'Browse Font Library'}
                </button>
                <button
                  type="button"
                  className="action-btn text-btn"
                  onClick={resetAllTypography}
                >
                  Reset to Defaults
                </button>
              </div>
            </div>
            <p className="settings-hint">
              Independently configure body, heading, code, inline code, and blockquote typography. All options use locally available fonts with safe system fallbacks and zero network calls. Formatting changes apply to reading presentation only and never modify your Markdown files.
            </p>

            {showFontGallery && (
              <div className="font-gallery-panel" aria-label="Font Library with Live Previews">
                {FONT_CATEGORIES.map((category) => {
                  const items =
                    category === 'Monospace'
                      ? CODE_FONT_OPTIONS
                      : BODY_FONT_OPTIONS.filter((f) => f.category === category);
                  if (items.length === 0) return null;
                  return (
                    <div key={category} className="font-gallery-group">
                      <div className="font-gallery-group-title">{category}</div>
                      <div className="font-gallery-grid">
                        {items.map((font) => (
                          <button
                            key={font.id}
                            type="button"
                            className={`font-gallery-card ${
                              (category === 'Monospace'
                                ? settings.codeFont === font.id
                                : settings.bodyFont === font.id)
                                ? 'is-active'
                                : ''
                            }`}
                            onClick={() =>
                              category === 'Monospace'
                                ? onUpdate({ codeFont: font.id as CodeFontId })
                                : onUpdate({ bodyFont: font.id as BodyFontId })
                            }
                          >
                            <span className="font-gallery-name">{font.label}</span>
                            <span
                              className="font-gallery-sample"
                              style={{ fontFamily: font.stack }}
                            >
                              Aa Bb Cc 123 — Clarity
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="settings-controls-grid">
              {/* Body Font */}
              <label className="settings-field">
                <span>Body Font</span>
                <div className="font-select-row">
                  <select
                    className="theme-select"
                    value={settings.bodyFont}
                    onChange={(e) => onUpdate({ bodyFont: e.target.value as BodyFontId })}
                  >
                    {(['System Fonts', 'Sans Serif', 'Serif'] as const).map((cat) => (
                      <optgroup key={cat} label={cat}>
                        {BODY_FONT_OPTIONS.filter((f) => f.category === cat).map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <span
                    className="font-inline-preview"
                    style={{ fontFamily: BODY_FONT_STACKS[settings.bodyFont] }}
                    title="Live body font sample"
                  >
                    Aa Bb Cc
                  </span>
                </div>
                <small className="settings-field-hint">
                  {BODY_FONT_OPTIONS.find((f) => f.id === settings.bodyFont)?.description}
                </small>
              </label>

              {/* Heading Font */}
              <label className="settings-field">
                <span>Heading Font</span>
                <div className="font-select-row">
                  <select
                    className="theme-select"
                    value={settings.headingFont}
                    onChange={(e) => onUpdate({ headingFont: e.target.value as HeadingFontId })}
                  >
                    {(['System Fonts', 'Sans Serif', 'Serif'] as const).map((cat) => (
                      <optgroup key={cat} label={cat}>
                        {HEADING_FONT_OPTIONS.filter((f) => f.category === cat).map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <span
                    className="font-inline-preview"
                    style={{ fontFamily: HEADING_FONT_STACKS[settings.headingFont], fontWeight: 700 }}
                    title="Live heading font sample"
                  >
                    Aa Bb Cc
                  </span>
                </div>
                <small className="settings-field-hint">
                  {HEADING_FONT_OPTIONS.find((f) => f.id === settings.headingFont)?.description}
                </small>
              </label>

              {/* Code Font */}
              <label className="settings-field">
                <span>Code Font</span>
                <div className="font-select-row">
                  <select
                    className="theme-select"
                    value={settings.codeFont}
                    onChange={(e) => onUpdate({ codeFont: e.target.value as CodeFontId })}
                  >
                    <optgroup label="Monospace">
                      {CODE_FONT_OPTIONS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <span
                    className="font-inline-preview"
                    style={{ fontFamily: CODE_FONT_STACKS[settings.codeFont] }}
                    title="Live code font sample"
                  >
                    {'fn(x)=>0'}
                  </span>
                </div>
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
                  min={10}
                  max={32}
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
                  min={1.2}
                  max={2.5}
                  step={0.05}
                  value={settings.lineHeight}
                  onChange={(e) =>
                    onUpdate({ lineHeight: Number.parseFloat(e.target.value) })
                  }
                />
              </label>

              {/* Code Font Size */}
              <label className="settings-field">
                <span>Code Block Font Size ({settings.codeFontSizePx}px)</span>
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

              {/* Inline Code Font Size */}
              <label className="settings-field">
                <span>Inline Code Font Size ({settings.inlineCodeFontSizePx}px)</span>
                <input
                  type="range"
                  min={10}
                  max={24}
                  value={settings.inlineCodeFontSizePx}
                  onChange={(e) =>
                    onUpdate({ inlineCodeFontSizePx: Number.parseInt(e.target.value, 10) })
                  }
                />
              </label>

              {/* Blockquote Font Size */}
              <label className="settings-field">
                <span>Blockquote Font Size ({settings.blockquoteFontSizePx}px)</span>
                <input
                  type="range"
                  min={10}
                  max={26}
                  value={settings.blockquoteFontSizePx}
                  onChange={(e) =>
                    onUpdate({ blockquoteFontSizePx: Number.parseInt(e.target.value, 10) })
                  }
                />
              </label>

              {/* Text Alignment */}
              <label className="settings-field">
                <span>Text Alignment</span>
                <select
                  className="theme-select"
                  value={settings.textAlign}
                  onChange={(e) => onUpdate({ textAlign: e.target.value as TextAlign })}
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                  <option value="justify">Justify</option>
                </select>
              </label>

              {/* Blockquote Style */}
              <label className="settings-toggle">
                <input
                  type="checkbox"
                  checked={settings.blockquoteItalic}
                  onChange={(e) => onUpdate({ blockquoteItalic: e.target.checked })}
                />
                <span>Italicize Blockquotes</span>
              </label>
            </div>

            {/* Word-Inspired Global Presentation Formatting */}
            <div className="settings-formatting-strip" role="group" aria-label="Global reading presentation formatting">
              <span className="settings-formatting-label">Reading Presentation:</span>
              <button
                type="button"
                className={`fmt-btn ${settings.readingBold ? 'is-active' : ''}`}
                onClick={() => onUpdate({ readingBold: !settings.readingBold })}
                title="Bold reading text"
              >
                <strong>B</strong>
              </button>
              <button
                type="button"
                className={`fmt-btn ${settings.readingItalic ? 'is-active' : ''}`}
                onClick={() => onUpdate({ readingItalic: !settings.readingItalic })}
                title="Italic reading text"
              >
                <em>I</em>
              </button>
              <button
                type="button"
                className={`fmt-btn ${settings.readingUnderline ? 'is-active' : ''}`}
                onClick={() => onUpdate({ readingUnderline: !settings.readingUnderline })}
                title="Underline reading text"
              >
                <u>U</u>
              </button>
              <button
                type="button"
                className={`fmt-btn ${settings.readingStrikethrough ? 'is-active' : ''}`}
                onClick={() => onUpdate({ readingStrikethrough: !settings.readingStrikethrough })}
                title="Strikethrough reading text"
              >
                <s>S</s>
              </button>
              <label className="fmt-color-label" title="Custom Text Color">
                <span>Color</span>
                <input
                  type="color"
                  value={settings.customTextColor || '#ededef'}
                  onChange={(e) => onUpdate({ customTextColor: e.target.value })}
                />
                {settings.customTextColor && (
                  <button
                    type="button"
                    className="fmt-clear-btn"
                    onClick={() => onUpdate({ customTextColor: '' })}
                    title="Reset text color"
                  >
                    ✕
                  </button>
                )}
              </label>
              <label className="fmt-color-label" title="Custom Highlight Color">
                <span>Highlight</span>
                <input
                  type="color"
                  value={settings.customHighlightColor || '#fde047'}
                  onChange={(e) => onUpdate({ customHighlightColor: e.target.value })}
                />
                {settings.customHighlightColor && (
                  <button
                    type="button"
                    className="fmt-clear-btn"
                    onClick={() => onUpdate({ customHighlightColor: '' })}
                    title="Clear highlight"
                  >
                    ✕
                  </button>
                )}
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
                  This is regular paragraph text with <strong>bold emphasis</strong>, <em>italic nuances</em>,{' '}
                  <u>underlined phrases</u>, <s>strikethrough notes</s>, and{' '}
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
