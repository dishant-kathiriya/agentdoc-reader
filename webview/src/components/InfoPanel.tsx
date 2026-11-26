import type { LoadedDocumentDto } from '../../../src/shared/ipc';
import { t } from '../i18n';

interface InfoPanelProps {
  document: LoadedDocumentDto | null;
  isOpen: boolean;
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

export function InfoPanel({ document, isOpen, onOpenUri }: InfoPanelProps) {
  if (!isOpen || !document) {
    return null;
  }

  const frontmatterEntries = Object.entries(document.frontmatter.data);
  const agent = document.agentMetadata;
  const allWarnings = [
    ...document.frontmatter.warnings.map((w) => `Line ${w.line}: ${w.message}`),
    ...(agent?.validationWarnings ?? []),
  ];

  return (
    <aside className="info-panel" aria-label={t('info.title')}>
      <div className="info-panel-header">{t('info.title')}</div>

      <section className="info-section">
        <h2 className="info-section-title">{t('info.metadata')}</h2>
        <dl className="info-dl">
          <dt>{t('info.path')}</dt>
          <dd className="mono-wrap">{document.relativePath}</dd>
          <dt>{t('info.format')}</dt>
          <dd>{document.formatLabel}</dd>
          <dt>{t('info.category')}</dt>
          <dd>{document.category}</dd>
          <dt>{t('info.size')}</dt>
          <dd>{formatBytes(document.sizeBytes)}</dd>
          <dt>{t('info.modified')}</dt>
          <dd>{new Date(document.mtimeMs).toLocaleString()}</dd>
          <dt>{t('info.stats')}</dt>
          <dd>
            {document.lineCount} / {document.wordCount}
          </dd>
        </dl>
      </section>

      {agent && (
        <section className="info-section">
          <h2 className="info-section-title">{t('info.agentScope')}</h2>
          <div className="scope-row">
            <span>{agent.scopeLabel}</span>
            <span className={`verify-badge is-${agent.scopeVerification}`}>
              {agent.scopeVerification === 'verified'
                ? t('info.verified')
                : t('info.inferred')}
            </span>
          </div>
        </section>
      )}

      {document.frontmatter.hasFrontmatter && (
        <section className="info-section">
          <h2 className="info-section-title">{t('info.frontmatter')}</h2>
          {frontmatterEntries.length === 0 ? (
            <p className="info-empty">Empty frontmatter</p>
          ) : (
            <dl className="info-dl">
              {frontmatterEntries.map(([key, val]) => (
                <div key={key} className="info-fm-row">
                  <dt>{key}</dt>
                  <dd className="mono-wrap">
                    {typeof val === 'string' ? val : JSON.stringify(val)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      {agent && agent.referencedFiles.length > 0 && (
        <section className="info-section">
          <h2 className="info-section-title">{t('info.referencedFiles')}</h2>
          <ul className="info-link-list">
            {agent.referencedFiles.map((ref) => (
              <li key={ref.rawRef}>
                {ref.existsInWorkspace && ref.uri ? (
                  <button
                    type="button"
                    className="info-ref-link"
                    onClick={() => onOpenUri(ref.uri!)}
                  >
                    {ref.rawRef}
                  </button>
                ) : (
                  <span className="info-ref-missing" title={t('info.missingRef')}>
                    {ref.rawRef} ({t('info.missingRef')})
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {agent && agent.relatedFiles.length > 0 && (
        <section className="info-section">
          <h2 className="info-section-title">{t('info.relatedFiles')}</h2>
          <ul className="info-link-list">
            {agent.relatedFiles.map((rel) => (
              <li key={rel.uri} className="info-related-item">
                <button
                  type="button"
                  className="info-ref-link"
                  onClick={() => onOpenUri(rel.uri)}
                >
                  {rel.relativePath}
                </button>
                <span className="info-rel-meta">
                  {rel.relationship} · {t('info.inferred')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {document.securityWarnings.length > 0 && (
        <section className="info-section">
          <h2 className="info-section-title">{t('info.securityCenter')}</h2>
          <ul className="security-list">
            {document.securityWarnings.map((sw, idx) => (
              <li key={idx} className={`security-card is-${sw.severity}`}>
                <div className="security-card-head">
                  <strong>{sw.title}</strong>
                  <span>Line {sw.line}</span>
                </div>
                {sw.redactedMatch && (
                  <div className="security-redacted">Match: {sw.redactedMatch}</div>
                )}
                <p className="security-explain">{sw.explanation}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {allWarnings.length > 0 && (
        <section className="info-section">
          <h2 className="info-section-title">{t('info.warnings')}</h2>
          <ul className="info-warnings">
            {allWarnings.map((w, idx) => (
              <li key={idx} className="info-warning-item">
                {w}
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}
