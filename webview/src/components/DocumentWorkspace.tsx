import DOMPurify from 'dompurify';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { LoadedDocumentDto, ThemeId } from '../../../src/shared/ipc';
import { t } from '../i18n';
import { renderMermaidBlocks } from '../services/mermaidRenderer';
import { THEME_LIST } from '../themes/themes';

interface DocumentWorkspaceProps {
  document: LoadedDocumentDto | null;
  themeId: ThemeId;
  showToc: boolean;
  enableMermaid: boolean;
  onSelectTheme: (themeId: ThemeId) => void;
  hasFiles: boolean;
  mode: 'preview' | 'source';
  onModeChange: (mode: 'preview' | 'source') => void;
  isSidebarOpen: boolean;
  isInfoOpen: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onOpenQuickSwitcher: () => void;
  isFindOpen: boolean;
  onCloseFind: () => void;
  onToggleSidebar: () => void;
  onToggleInfo: () => void;
  onRefresh: () => void;
  onOpenInEditor: (uri: string) => void;
  onRevealInExplorer: (uri: string) => void;
  onOpenExternal: (url: string) => void;
  onOpenRelative: (relativePath: string, baseUri: string, anchor?: string) => void;
}

export function DocumentWorkspace({
  document: doc,
  themeId,
  showToc,
  enableMermaid,
  onSelectTheme,
  hasFiles,
  mode,
  onModeChange,
  isSidebarOpen,
  isInfoOpen,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  onOpenQuickSwitcher,
  isFindOpen,
  onCloseFind,
  onToggleSidebar,
  onToggleInfo,
  onRefresh,
  onOpenInEditor,
  onRevealInExplorer,
  onOpenExternal,
  onOpenRelative,
}: DocumentWorkspaceProps) {
  const [copiedDoc, setCopiedDoc] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);
  const [findQuery, setFindQuery] = useState('');
  const [findMatches, setFindMatches] = useState<HTMLElement[]>([]);
  const [findIndex, setFindIndex] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const findInputRef = useRef<HTMLInputElement>(null);

  const sanitizedHtml = useMemo(() => {
    if (!doc) {
      return '';
    }
    return DOMPurify.sanitize(doc.html, {
      ADD_ATTR: ['data-mermaid-source', 'data-language', 'loading'],
    });
  }, [doc]);

  useEffect(() => {
    if (isFindOpen) {
      setTimeout(() => findInputRef.current?.focus(), 0);
    } else {
      setFindQuery('');
      setFindMatches([]);
      setFindIndex(0);
    }
  }, [isFindOpen]);

  useEffect(() => {
    setScrollProgress(0);
    setActiveHeadingId(doc?.toc[0]?.id ?? null);
    if (!scrollRef.current) {
      return;
    }
    if (doc?.anchor) {
      const target = scrollRef.current.querySelector(`#${CSS.escape(doc.anchor)}`);
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    scrollRef.current.scrollTop = 0;
  }, [doc?.uri, doc?.anchor, doc?.toc]);

  // Active-heading TOC scroll spy via IntersectionObserver
  useEffect(() => {
    const root = scrollRef.current;
    const article = articleRef.current;
    if (!root || !article || mode !== 'preview' || !doc || doc.toc.length === 0) {
      return;
    }

    const headings = Array.from(
      article.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id], h4[id]')
    );
    if (headings.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const first = visible[0];
        if (first?.target instanceof HTMLElement && first.target.id) {
          setActiveHeadingId(first.target.id);
        }
      },
      {
        root,
        rootMargin: '0px 0px -70% 0px',
        threshold: 0.1,
      }
    );

    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [sanitizedHtml, mode, doc]);

  // In-document find matching across block elements in Preview mode or source lines in Source mode
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) {
      return;
    }
    container
      .querySelectorAll('.in-doc-match, .in-doc-match-active')
      .forEach((el) => el.classList.remove('in-doc-match', 'in-doc-match-active'));

    const q = findQuery.trim().toLowerCase();
    if (!isFindOpen || !q) {
      setFindMatches([]);
      setFindIndex(0);
      return;
    }

    const selector =
      mode === 'preview'
        ? 'p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, pre'
        : '.source-line-text';
    const candidates = Array.from(container.querySelectorAll<HTMLElement>(selector));
    const matched = candidates.filter((el) =>
      (el.textContent ?? '').toLowerCase().includes(q)
    );

    matched.forEach((el) => el.classList.add('in-doc-match'));
    if (matched[0]) {
      matched[0].classList.add('in-doc-match-active');
      matched[0].scrollIntoView({ block: 'center' });
    }
    setFindMatches(matched);
    setFindIndex(0);
  }, [findQuery, isFindOpen, mode, sanitizedHtml, doc?.uri]);

  const stepFindMatch = (delta: number) => {
    if (findMatches.length === 0) {
      return;
    }
    findMatches[findIndex]?.classList.remove('in-doc-match-active');
    const nextIdx = (findIndex + delta + findMatches.length) % findMatches.length;
    const target = findMatches[nextIdx];
    if (target) {
      target.classList.add('in-doc-match-active');
      target.scrollIntoView({ block: 'center' });
    }
    setFindIndex(nextIdx);
  };

  // Add Copy buttons to fenced code blocks after HTML render
  useEffect(() => {
    const root = articleRef.current;
    if (!root || mode !== 'preview') {
      return;
    }

    const wrappers = root.querySelectorAll<HTMLElement>('.code-block-wrapper');
    wrappers.forEach((wrapper) => {
      if (wrapper.querySelector('.code-copy-btn')) {
        return;
      }
      const lang = wrapper.getAttribute('data-language') ?? 'text';
      const header = window.document.createElement('div');
      header.className = 'code-block-header';

      const langSpan = window.document.createElement('span');
      langSpan.className = 'code-block-lang';
      langSpan.textContent = lang;

      const btn = window.document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy-btn';
      btn.textContent = t('workspace.copyContent');
      btn.setAttribute('aria-label', t('workspace.copyCode'));

      btn.addEventListener('click', () => {
        const codeText = wrapper.querySelector('code')?.textContent ?? '';
        void navigator.clipboard?.writeText(codeText).then(() => {
          btn.textContent = t('workspace.copied');
          setTimeout(() => {
            btn.textContent = t('workspace.copyContent');
          }, 1500);
        });
      });

      header.appendChild(langSpan);
      header.appendChild(btn);
      wrapper.insertBefore(header, wrapper.firstChild);
    });
  }, [sanitizedHtml, mode]);

  // Lazy-load and render Mermaid diagrams with resolved theme tokens (re-renders on theme switch)
  useEffect(() => {
    const root = articleRef.current;
    if (!root || mode !== 'preview' || !doc?.hasMermaid || !enableMermaid) {
      return;
    }
    void renderMermaidBlocks(root, themeId);
  }, [sanitizedHtml, mode, doc?.hasMermaid, themeId, enableMermaid]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }
    const max = el.scrollHeight - el.clientHeight;
    setScrollProgress(max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 0);
  };

  const handleArticleClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = (e.target as HTMLElement).closest('a');
    if (!target || !doc) {
      return;
    }
    const href = target.getAttribute('href');
    if (!href) {
      return;
    }
    e.preventDefault();

    if (href.startsWith('#')) {
      const id = href.slice(1);
      const heading = scrollRef.current?.querySelector(`#${CSS.escape(id)}`);
      heading?.scrollIntoView();
      return;
    }

    if (/^(?:https?:|mailto:)/i.test(href)) {
      onOpenExternal(href);
      return;
    }

    const [pathPart, anchorPart] = href.split('#');
    if (pathPart) {
      onOpenRelative(pathPart, doc.uri, anchorPart);
    }
  };

  const handleCopyDocument = () => {
    if (!doc) {
      return;
    }
    void navigator.clipboard?.writeText(doc.rawSource).then(() => {
      setCopiedDoc(true);
      setTimeout(() => setCopiedDoc(false), 1500);
    });
  };

  if (!doc) {
    return (
      <section className="doc-workspace">
        <div className="workspace-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleSidebar}
              aria-label={t('sidebar.collapse')}
            >
              {isSidebarOpen ? '⟨' : '⟩'}
            </button>
            <span className="workspace-empty-title">{t('app.title')}</span>
          </div>
          <button type="button" className="action-btn" onClick={onOpenQuickSwitcher}>
            {t('workspace.quickSwitch')}
          </button>
        </div>
        <div className="workspace-empty">
          <p>{hasFiles ? t('app.selectDocument') : t('app.emptyWorkspace')}</p>
        </div>
      </section>
    );
  }

  const tocItems = doc.toc.filter((h) => h.level <= 4);

  return (
    <section className="doc-workspace">
      <header className="workspace-topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleSidebar}
            aria-label={t('sidebar.collapse')}
            title={t('sidebar.collapse')}
          >
            {isSidebarOpen ? '⟨' : '⟩'}
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={!canGoBack}
            onClick={onBack}
            aria-label={t('workspace.back')}
            title={t('workspace.back')}
          >
            ←
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={!canGoForward}
            onClick={onForward}
            aria-label={t('workspace.forward')}
            title={t('workspace.forward')}
          >
            →
          </button>
          <div className="topbar-title-group">
            <span className="topbar-breadcrumb">{doc.workspaceName} / {doc.relativePath}</span>
            <div className="topbar-heading-row">
              <h1 className="topbar-file-title">{doc.fileName}</h1>
              <span className={`format-pill category-${doc.category}`}>{doc.formatLabel}</span>
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          <select
            className="theme-select"
            aria-label="Theme"
            value={themeId}
            onChange={(e) => onSelectTheme(e.target.value as ThemeId)}
          >
            {THEME_LIST.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.name}
              </option>
            ))}
          </select>

          <button type="button" className="action-btn" onClick={onOpenQuickSwitcher}>
            {t('workspace.quickSwitch')}
          </button>

          <div className="segmented-control" role="group" aria-label="View mode">
            <button
              type="button"
              className={`seg-btn ${mode === 'preview' ? 'is-active' : ''}`}
              onClick={() => onModeChange('preview')}
            >
              {t('workspace.preview')}
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === 'source' ? 'is-active' : ''}`}
              onClick={() => onModeChange('source')}
            >
              {t('workspace.source')}
            </button>
          </div>

          <button type="button" className="action-btn" onClick={() => onOpenInEditor(doc.uri)}>
            {t('workspace.openInEditor')}
          </button>
          <button type="button" className="action-btn" onClick={handleCopyDocument}>
            {copiedDoc ? t('workspace.copied') : t('workspace.copyContent')}
          </button>
          <button type="button" className="action-btn" onClick={onRefresh}>
            {t('workspace.refresh')}
          </button>
          <button type="button" className="action-btn" onClick={() => onRevealInExplorer(doc.uri)}>
            {t('workspace.revealInExplorer')}
          </button>
          <button
            type="button"
            className={`action-btn ${isInfoOpen ? 'is-active' : ''}`}
            onClick={onToggleInfo}
          >
            {t('workspace.toggleInfo')}
          </button>
        </div>
      </header>

      <div className="reading-progress-track" aria-hidden="true">
        <div className="reading-progress-bar" style={{ width: `${scrollProgress}%` }} />
      </div>

      {isFindOpen && (
        <div className="in-doc-find-bar" role="search">
          <input
            ref={findInputRef}
            type="search"
            className="in-doc-find-input"
            placeholder={t('workspace.findInDoc')}
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                stepFindMatch(e.shiftKey ? -1 : 1);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onCloseFind();
              }
            }}
          />
          <span className="in-doc-find-count">
            {findMatches.length > 0 ? `${findIndex + 1} / ${findMatches.length}` : '0 / 0'}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => stepFindMatch(-1)}
            aria-label={t('workspace.prevMatch')}
          >
            ↑
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => stepFindMatch(1)}
            aria-label={t('workspace.nextMatch')}
          >
            ↓
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onCloseFind}
            aria-label={t('workspace.close')}
          >
            ✕
          </button>
        </div>
      )}

      <div className="workspace-body">
        <div className="doc-scroll-area" ref={scrollRef} onScroll={handleScroll}>
          {mode === 'preview' ? (
            <div className="doc-reading-shell">
              <article
                ref={articleRef}
                className="markdown-body"
                onClick={handleArticleClick}
                dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
              />
            </div>
          ) : (
            <div className="source-view">
              {doc.rawSource.split(/\r?\n/).map((line, idx) => (
                <div key={idx} className="source-line">
                  <span className="source-line-num">{idx + 1}</span>
                  <span className="source-line-text">{line || ' '}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {mode === 'preview' && showToc && tocItems.length > 0 && (
          <nav className="doc-toc" aria-label={t('workspace.toc')}>
            <div className="doc-toc-title">{t('workspace.toc')}</div>
            <ul className="doc-toc-list">
              {tocItems.map((item) => {
                const isActive = item.id === activeHeadingId;
                return (
                  <li key={item.id} className={`toc-level-${item.level}`}>
                    <a
                      href={`#${item.id}`}
                      className={isActive ? 'is-active' : undefined}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveHeadingId(item.id);
                        scrollRef.current
                          ?.querySelector(`#${CSS.escape(item.id)}`)
                          ?.scrollIntoView();
                      }}
                    >
                      {item.text}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>
    </section>
  );
}
