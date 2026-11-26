import { useMemo, useState } from 'react';
import type { DiscoveredFileDto, DocumentCategory } from '../../../src/shared/ipc';
import { t } from '../i18n';

type FilterTab = 'all' | DocumentCategory | 'recent' | 'favorites';

interface SidebarProps {
  workspaceNames: string[];
  files: DiscoveredFileDto[];
  favorites: string[];
  recentUris: string[];
  activeUri?: string;
  onSelectFile: (uri: string) => void;
  onToggleFavorite: (uri: string) => void;
  onOpenSettings: () => void;
  isOpen: boolean;
}

export function Sidebar({
  workspaceNames,
  files,
  favorites,
  recentUris,
  activeUri,
  onSelectFile,
  onToggleFavorite,
  onOpenSettings,
  isOpen,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<FilterTab>('all');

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

  if (!isOpen) {
    return null;
  }

  return (
    <aside className="reader-sidebar" aria-label="Document navigation">
      <div className="sidebar-header">
        <span className="sidebar-project-name" title={workspaceNames.join(', ')}>
          {workspaceNames[0] ?? t('app.noWorkspace')}
        </span>
        <span className="sidebar-count">{files.length}</span>
      </div>

      <div className="sidebar-search">
        <input
          type="search"
          className="sidebar-search-input"
          placeholder={t('sidebar.searchPlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t('sidebar.searchPlaceholder')}
        />
      </div>

      <nav className="sidebar-tabs" aria-label="Document categories">
        {(
          [
            ['all', t('sidebar.allDocuments')],
            ['agent-instruction', t('sidebar.agentInstructions')],
            ['project-doc', t('sidebar.projectDocs')],
            ['markdown', t('sidebar.markdownFiles')],
            ['recent', t('sidebar.recent')],
            ['favorites', t('sidebar.favorites')],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`sidebar-tab ${tab === id ? 'is-active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <ul className="sidebar-file-list" role="list">
        {filtered.map((file) => {
          const isActive = file.uri === activeUri;
          const isFav = favoriteSet.has(file.uri);
          return (
            <li key={file.uri} className="sidebar-file-li">
              <button
                type="button"
                className={`sidebar-file-item ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'location' : undefined}
                onClick={() => onSelectFile(file.uri)}
              >
                <div className="sidebar-file-row">
                  <span className="sidebar-file-name">{file.fileName}</span>
                  <span className={`format-pill category-${file.category}`}>
                    {file.formatLabel}
                  </span>
                </div>
                {file.relativePath !== file.fileName && (
                  <div className="sidebar-file-path">{file.relativePath}</div>
                )}
              </button>
              <button
                type="button"
                className={`fav-btn ${isFav ? 'is-fav' : ''}`}
                aria-label={t('sidebar.favoriteToggle')}
                aria-pressed={isFav}
                onClick={() => onToggleFavorite(file.uri)}
              >
                {isFav ? '★' : '☆'}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="sidebar-footer">
        <button type="button" className="sidebar-settings-btn" onClick={onOpenSettings}>
          {t('settings.title')}
        </button>
      </div>
    </aside>
  );
}
