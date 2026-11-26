import type { ExtensionSettings } from '../../../src/shared/ipc';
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
