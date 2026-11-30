import { useMemo, useState } from 'react';
import type { DiscoveredFileDto, DocumentCategory } from '../../../src/shared/ipc';
import { areUrisEqual } from '../../../src/shared/ipc';
import { t } from '../i18n';

type FilterTab = 'all' | DocumentCategory | 'recent' | 'favorites';

interface SidebarProps {
  workspaceNames: string[];
  files: DiscoveredFileDto[];
  favorites: string[];
  recentUris: string[];
  activeUri?: string;
  widthPx: number;
  onSelectFile: (uri: string) => void;
  onToggleFavorite: (uri: string) => void;
  onOpenSettings: () => void;
  isOpen: boolean;
}

function getFileIcon(category: DocumentCategory, fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.startsWith('agents') || lower === 'claude.md' || lower === 'gemini.md') {
    return '🤖';
  }
  if (lower.includes('cursor') || lower.includes('copilot') || lower.includes('windsurf') || lower.includes('cline')) {
    return '⚡';
  }
  if (category === 'project-doc') {
    return '📘';
  }
  return '📄';
}

export function Sidebar({
  workspaceNames,
  files,
  favorites,
  recentUris,
  activeUri,
  widthPx,
  onSelectFile,
  onToggleFavorite,
  onOpenSettings,
  isOpen,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<FilterTab>('all');

  // Collapsible section states
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(true);
  const [isRecentOpen, setIsRecentOpen] = useState(true);
  const [isAllOpen, setIsAllOpen] = useState(true);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let base: DiscoveredFileDto[];

    if (tab === 'recent') {
      const byUri = new Map(files.map((f) => [f.uri, f]));
      base = recentUris
        .map((uri) => byUri.get(uri))
        .filter((f): f is DiscoveredFileDto => Boolean(f));
    } else if (tab === 'favorites') {
      base = files.filter((f) => favoriteSet.has(f.uri));
    } else if (tab !== 'all') {
      base = files.filter((f) => f.category === tab);
    } else {
      base = files;
    }

    if (!q) {
      return base;
    }
    return base.filter(
      (file) =>
        file.fileName.toLowerCase().includes(q) ||
        file.relativePath.toLowerCase().includes(q)
    );
  }, [files, tab, query, recentUris, favoriteSet]);

  const favoriteFiles = useMemo(() => files.filter((f) => favoriteSet.has(f.uri)), [files, favoriteSet]);
  const recentFiles = useMemo(() => {
    const byUri = new Map(files.map((f) => [f.uri, f]));
    return recentUris
      .map((uri) => byUri.get(uri))
      .filter((f): f is DiscoveredFileDto => Boolean(f))
      .slice(0, 8);
  }, [files, recentUris]);

  if (!isOpen) {
    return null;
  }

  const renderFileItem = (file: DiscoveredFileDto) => {
    const isActive = areUrisEqual(activeUri, file.uri);
    const isFav = favoriteSet.has(file.uri);
    const icon = getFileIcon(file.category, file.fileName);

    return (
      <li key={file.uri}>
        <div
          className={`sidebar-file-item ${isActive ? 'is-active' : ''}`}
          onClick={() => onSelectFile(file.uri)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectFile(file.uri);
            }
          }}
        >
          <div className="sidebar-file-row">
            <span className="sidebar-file-icon" aria-hidden="true">{icon}</span>
            <span className="sidebar-file-name" title={file.fileName}>
              {file.fileName}
            </span>
            <button
              type="button"
              className={`fav-btn ${isFav ? 'is-fav' : ''}`}
              title={t('sidebar.favoriteToggle')}
              aria-label={t('sidebar.favoriteToggle')}
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(file.uri);
              }}
            >
              ★
            </button>
          </div>
          <div className="sidebar-file-sub">
            <span className="sidebar-file-path" title={file.relativePath}>
              {file.relativePath}
            </span>
            <span className={`format-pill category-${file.category}`}>{file.formatLabel}</span>
          </div>
        </div>
      </li>
    );
  };

  const styleObj: React.CSSProperties = widthPx > 0
    ? { width: `${widthPx}px` }
    : { width: '100%', height: '100%', flex: '1 1 auto' };

  return (
    <aside
      className="reader-sidebar"
      aria-label="Document navigation"
      style={styleObj}
    >
      <div className="sidebar-header">
        <span className="sidebar-project-name" title={workspaceNames.join(', ')}>
          {workspaceNames[0] ?? t('app.noWorkspace')}
        </span>
        <span className="sidebar-count">{filtered.length} docs</span>
      </div>

      <div className="sidebar-search">
        <div className="sidebar-search-box">
          <input
            type="search"
            className="sidebar-search-input"
            placeholder={t('sidebar.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="sidebar-search-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="sidebar-tabs" role="tablist" aria-label="Filter documents">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all'}
          className={`sidebar-tab ${tab === 'all' ? 'is-active' : ''}`}
          onClick={() => setTab('all')}
        >
          {t('sidebar.allDocuments')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'agent-instruction'}
          className={`sidebar-tab ${tab === 'agent-instruction' ? 'is-active' : ''}`}
          onClick={() => setTab('agent-instruction')}
        >
          {t('sidebar.agentInstructions')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'markdown'}
          className={`sidebar-tab ${tab === 'markdown' ? 'is-active' : ''}`}
          onClick={() => setTab('markdown')}
        >
          {t('sidebar.markdownFiles')}
        </button>
      </div>

      <div className="sidebar-list-container">
        {/* If filtering or searching, show flat list */}
        {query || tab !== 'all' ? (
          <ul className="sidebar-file-list">
            {filtered.length === 0 ? (
              <li className="sidebar-empty-state">
                <div className="sidebar-empty-icon">🔍</div>
                <div className="sidebar-empty-title">No matching documents</div>
                <div className="sidebar-empty-hint">Try clearing your search query or switching tabs.</div>
              </li>
            ) : (
              filtered.map((file) => renderFileItem(file))
            )}
          </ul>
        ) : (
          /* Default structured view with collapsible sections */
          <div className="sidebar-sections">
            {favoriteFiles.length > 0 && (
              <section className="sidebar-section">
                <header
                  className="sidebar-section-header"
                  role="button"
                  tabIndex={0}
                  aria-expanded={isFavoritesOpen}
                  onClick={() => setIsFavoritesOpen((v) => !v)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsFavoritesOpen((v) => !v);
                    }
                  }}
                >
                  <span className="section-arrow">{isFavoritesOpen ? '▼' : '▶'}</span>
                  <span className="section-title">Favorites ({favoriteFiles.length})</span>
                </header>
                {isFavoritesOpen && (
                  <ul className="sidebar-file-list">
                    {favoriteFiles.map((file) => renderFileItem(file))}
                  </ul>
                )}
              </section>
            )}

            {recentFiles.length > 0 && (
              <section className="sidebar-section">
                <header
                  className="sidebar-section-header"
                  role="button"
                  tabIndex={0}
                  aria-expanded={isRecentOpen}
                  onClick={() => setIsRecentOpen((v) => !v)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsRecentOpen((v) => !v);
                    }
                  }}
                >
                  <span className="section-arrow">{isRecentOpen ? '▼' : '▶'}</span>
                  <span className="section-title">Recent ({recentFiles.length})</span>
                </header>
                {isRecentOpen && (
                  <ul className="sidebar-file-list">
                    {recentFiles.map((file) => renderFileItem(file))}
                  </ul>
                )}
              </section>
            )}

            <section className="sidebar-section">
              <header
                className="sidebar-section-header"
                role="button"
                tabIndex={0}
                aria-expanded={isAllOpen}
                onClick={() => setIsAllOpen((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsAllOpen((v) => !v);
                  }
                }}
              >
                <span className="section-arrow">{isAllOpen ? '▼' : '▶'}</span>
                <span className="section-title">Workspace Documents ({files.length})</span>
              </header>
              {isAllOpen && (
                <ul className="sidebar-file-list">
                  {files.length === 0 ? (
                    <li className="sidebar-empty-state">
                      <div className="sidebar-empty-icon">📁</div>
                      <div className="sidebar-empty-title">No markdown files</div>
                      <div className="sidebar-empty-hint">Add .md files to workspace to view them here</div>
                    </li>
                  ) : (
                    files.map((file) => renderFileItem(file))
                  )}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>

      <div className="sidebar-footer">
        <button type="button" className="sidebar-settings-btn" onClick={onOpenSettings}>
          ⚙️ {t('settings.title')}
        </button>
      </div>
    </aside>
  );
}
