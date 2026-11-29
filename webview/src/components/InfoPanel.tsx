import type { LoadedDocumentDto } from '../../../src/shared/ipc';
import { t } from '../i18n';

interface InfoPanelProps {
  document: LoadedDocumentDto | null;
  isOpen: boolean;
  widthPx: number;
  activeHeadingId: string | null;
  onSelectHeading: (id: string) => void;
  onOpenUri: (uri: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function InfoPanel({
  document,
  isOpen,
  widthPx,
  activeHeadingId,
  onSelectHeading,
  onOpenUri,
}: InfoPanelProps) {
  if (!isOpen || !document) {
    return null;
  }

  const frontmatterEntries = Object.entries(document.frontmatter.data);
  const agent = document.agentMetadata;
  const tocItems = document.toc.filter((h) => h.level <= 4);

  return (
    <aside
      className="info-panel"
      aria-label={t('info.title')}
      style={{ width: `${widthPx}px` }}
    >
      <div className="info-panel-header">
        <span className="info-header-title">{t('info.title')}</span>
      </div>

      {/* ── Section 1: Primary Table of Contents ── */}
      <section className="info-section info-section-toc">
        <h2 className="info-section-title">
          <span>📑 {t('workspace.toc')}</span>
          <span className="info-badge">{tocItems.length}</span>
        </h2>
        {tocItems.length === 0 ? (
          <p className="info-empty">{t('workspace.noHeadings')}</p>
        ) : (
          <ul className="info-toc-list">
            {tocItems.map((item) => {
              const isActive = item.id === activeHeadingId;
              return (
                <li key={item.id} className={`info-toc-item toc-level-${item.level}`}>
                  <button
                    type="button"
                    className={`info-toc-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => onSelectHeading(item.id)}
                    title={item.text}
                  >
                    {item.text}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ── Section 2: File Metadata ── */}
      <section className="info-section">
        <h2 className="info-section-title">📄 {t('info.metadata')}</h2>
        <dl className="info-dl">
          <dt>{t('info.path')}</dt>
          <dd className="mono-wrap" title={document.relativePath}>
            {document.relativePath}
          </dd>
          <dt>{t('info.format')}</dt>
          <dd>
            <span className={`format-pill category-${document.category}`}>
              {document.formatLabel}
            </span>
          </dd>
          <dt>{t('info.size')}</dt>
          <dd>{formatBytes(document.sizeBytes)}</dd>
          <dt>{t('info.modified')}</dt>
          <dd>{new Date(document.mtimeMs).toLocaleDateString()}</dd>
          <dt>{t('info.stats')}</dt>
          <dd>
            {document.lineCount} lines / {document.wordCount} words
          </dd>
        </dl>
      </section>

      {/* ── Section 3: AI Agent Scope (if applicable) ── */}
      {agent && (
        <section className="info-section">
          <h2 className="info-section-title">🤖 {t('info.agentScope')}</h2>
          <div className="scope-row">
            <span className="scope-label">{agent.scopeLabel}</span>
            <span className={`verify-badge is-${agent.scopeVerification}`}>
              {agent.scopeVerification === 'verified'
                ? t('info.verified')
                : t('info.inferred')}
            </span>
          </div>
          {agent.referencedFiles.length > 0 && (
            <div className="info-ref-group">
              <span className="info-sub-label">{t('info.referencedFiles')}</span>
              <ul className="info-ref-list">
                {agent.referencedFiles.map((rf) => (
                  <li key={rf.rawRef}>
                    {rf.uri && rf.existsInWorkspace ? (
                      <button
                        type="button"
                        className="info-ref-link"
                        onClick={() => onOpenUri(rf.uri!)}
                      >
                        {rf.rawRef}
                      </button>
                    ) : (
                      <span className="info-ref-missing" title={t('info.missingRef')}>
                        {rf.rawRef} (missing)
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ── Section 4: Frontmatter Fields (if available) ── */}
      {document.frontmatter.hasFrontmatter && frontmatterEntries.length > 0 && (
        <section className="info-section">
          <h2 className="info-section-title">
            <span>🏷️ {t('info.frontmatter')}</span>
            <span className="info-badge">{frontmatterEntries.length}</span>
          </h2>
          <dl className="info-dl">
            {frontmatterEntries.map(([key, val]) => (
              <div key={key} className="info-fm-row">
                <dt>{key}</dt>
                <dd className="mono-wrap">{String(val)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* ── Section 5: Truthful Warnings (only displayed if actual warnings exist) ── */}
      {document.securityWarnings.length > 0 && (
        <section className="info-section info-section-warn">
          <h2 className="info-section-title">⚠️ Warnings ({document.securityWarnings.length})</h2>
          <ul className="info-warn-list">
            {document.securityWarnings.map((w, idx) => (
              <li key={idx} className="info-warn-item">
                <span className="info-warn-line">Line {w.line}:</span> {w.title}
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}
