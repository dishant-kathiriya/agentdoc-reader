import DOMPurify from 'dompurify';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExtensionSettings, LoadedDocumentDto, ThemeId } from '../../../src/shared/ipc';
import { t } from '../i18n';
import { renderMermaidBlocks } from '../services/mermaidRenderer';
import { THEME_LIST } from '../themes/themes';
import { MermaidDiagramModal } from './MermaidDiagramModal';
import { BODY_FONT_STACKS, type BodyFontId } from '../../../src/shared/ipc';

const SOURCE_CHUNK = 150;

interface ReadingControlsProps {
  fontSizePx: number;
  readingWidthCh: number;
  lineHeight: number;
  showCodeLineNumbers: boolean;
  onUpdate: (patch: Partial<ExtensionSettings>) => void;
}

function ReadingControls({
  fontSizePx,
  readingWidthCh,
  lineHeight,
  showCodeLineNumbers,
  onUpdate,
}: ReadingControlsProps) {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="reading-controls-wrap" ref={popoverRef}>
      <button
        type="button"
        className={`action-btn reading-controls-btn ${open ? 'is-active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={t('workspace.readingControls')}
        title={t('workspace.readingControls')}
      >
        Aa
      </button>
      {open && (
        <div className="reading-controls-popover" role="dialog" aria-label={t('workspace.readingControls')}>
          <label className="rc-row">
            <span className="rc-label">{t('workspace.fontSize')}</span>
            <input
              type="range"
              min={12}
              max={22}
              step={1}
              value={fontSizePx}
              onChange={(e) => onUpdate({ fontSizePx: Number(e.target.value) })}
            />
            <span className="rc-value">{fontSizePx}px</span>
          </label>
          <label className="rc-row">
            <span className="rc-label">{t('workspace.readingWidth')}</span>
            <input
              type="range"
              min={55}
              max={100}
              step={5}
              value={readingWidthCh}
              onChange={(e) => onUpdate({ readingWidthCh: Number(e.target.value) })}
            />
            <span className="rc-value">{readingWidthCh}ch</span>
          </label>
          <label className="rc-row">
            <span className="rc-label">{t('workspace.lineHeight')}</span>
            <select
              value={lineHeight}
              onChange={(e) => onUpdate({ lineHeight: Number(e.target.value) })}
            >
              <option value={1.3}>Tight (1.3)</option>
              <option value={1.5}>Normal (1.5)</option>
              <option value={1.7}>Relaxed (1.7)</option>
              <option value={1.9}>Loose (1.9)</option>
              <option value={2.1}>Wide (2.1)</option>
            </select>
          </label>
          <label className="rc-row rc-row-check">
            <input
              type="checkbox"
              checked={showCodeLineNumbers}
              onChange={(e) => onUpdate({ showCodeLineNumbers: e.target.checked })}
            />
            <span className="rc-label">{t('workspace.lineNumbers')}</span>
          </label>
        </div>
      )}
    </div>
  );
}

interface DocumentWorkspaceProps {
  document: LoadedDocumentDto | null;
  themeId: ThemeId;
  showToc: boolean;
  isInfoOpen: boolean;
  activeHeadingId: string | null;
  onActiveHeadingChange: (id: string | null) => void;
  enableMermaid: boolean;
  bodyFont?: BodyFontId;
  showCodeLineNumbers: boolean;
  fontSizePx: number;
  readingWidthCh: number;
  lineHeight: number;
  onSelectTheme: (themeId: ThemeId) => void;
  onUpdateSettings: (patch: Partial<ExtensionSettings>) => void;
  hasFiles: boolean;
  mode: 'preview' | 'source';
  onModeChange: (mode: 'preview' | 'source') => void;
  isSidebarOpen: boolean;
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
  isInfoOpen,
  activeHeadingId,
  onActiveHeadingChange,
  enableMermaid,
  bodyFont,
  showCodeLineNumbers,
  fontSizePx,
  readingWidthCh,
  lineHeight,
  onSelectTheme,
  onUpdateSettings,
  hasFiles,
  mode,
  onModeChange,
  isSidebarOpen,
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
  const [findQuery, setFindQuery] = useState('');
  const [findMatches, setFindMatches] = useState<HTMLElement[]>([]);
  const [findIndex, setFindIndex] = useState(0);
  const [fullscreenDiagram, setFullscreenDiagram] = useState<{
    svg: string;
    source: string;
  } | null>(null);

  // Compact TOC popover when right panel is collapsed
  const [isCompactTocOpen, setIsCompactTocOpen] = useState(false);
  // Overflow menu state (•••)
  const [isOverflowOpen, setIsOverflowOpen] = useState(false);

  // Windowed source mode state
  const [sourceStart, setSourceStart] = useState(0);
  const [sourceEnd, setSourceEnd] = useState(SOURCE_CHUNK);

  const scrollRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const findInputRef = useRef<HTMLInputElement>(null);
  const overflowRef = useRef<HTMLDivElement>(null);
  const tocPopoverRef = useRef<HTMLDivElement>(null);
  const scrollRatioRef = useRef<number>(0);

  const sanitizedHtml = useMemo(() => {
    if (!doc) {
      return '';
    }
    return DOMPurify.sanitize(doc.html, {
      ADD_ATTR: ['data-mermaid-source', 'data-language', 'loading'],
    });
  }, [doc]);

  // Close popovers on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (overflowRef.current && !overflowRef.current.contains(target)) {
        setIsOverflowOpen(false);
      }
      if (tocPopoverRef.current && !tocPopoverRef.current.contains(target)) {
        setIsCompactTocOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    setSourceStart(0);
    setSourceEnd(SOURCE_CHUNK);
  }, [doc?.uri, mode]);

  const handleModeChange = useCallback(
    (nextMode: 'preview' | 'source') => {
      if (scrollRef.current) {
        const el = scrollRef.current;
        const max = el.scrollHeight - el.clientHeight;
        scrollRatioRef.current = max > 0 ? el.scrollTop / max : 0;
      }
      onModeChange(nextMode);
    },
    [onModeChange]
  );

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(() => {
      const max = el.scrollHeight - el.clientHeight;
      el.scrollTop = scrollRatioRef.current * max;
    });
    return () => cancelAnimationFrame(raf);
  }, [mode]);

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
    onActiveHeadingChange(doc?.toc[0]?.id ?? null);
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

  // TOC scroll-spy via IntersectionObserver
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
          onActiveHeadingChange(first.target.id);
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
  }, [sanitizedHtml, mode, doc, onActiveHeadingChange]);

  // In-document find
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

  // Code block copy buttons & line numbers
  useEffect(() => {
    const root = articleRef.current;
    if (!root || mode !== 'preview') {
      return;
    }

    const wrappers = root.querySelectorAll<HTMLElement>('.code-block-wrapper');
    wrappers.forEach((wrapper) => {
      if (!wrapper.querySelector('.code-copy-btn')) {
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
      }

      const codeEl = wrapper.querySelector<HTMLElement>('code');
      if (codeEl) {
        if (showCodeLineNumbers) {
          wrapper.classList.add('has-line-numbers');
          if (!wrapper.dataset.lineNumbersApplied) {
            wrapper.dataset.originalCode = codeEl.innerHTML;
            wrapper.dataset.lineNumbersApplied = '1';
            const lines = codeEl.innerHTML.split('\n');
            if (lines[lines.length - 1] === '') lines.pop();
            codeEl.innerHTML = lines
              .map(
                (lineHtml, i) =>
                  `<span class="code-line"><span class="code-line-num" aria-hidden="true">${i + 1}</span><span class="code-line-content">${lineHtml}</span></span>`
              )
              .join('\n');
          }
        } else {
          wrapper.classList.remove('has-line-numbers');
          if (wrapper.dataset.lineNumbersApplied && wrapper.dataset.originalCode) {
            codeEl.innerHTML = wrapper.dataset.originalCode;
            delete wrapper.dataset.lineNumbersApplied;
            delete wrapper.dataset.originalCode;
          }
        }
      }
    });
  }, [sanitizedHtml, mode, showCodeLineNumbers]);

  // Mermaid blocks
  useEffect(() => {
    const root = articleRef.current;
    if (!root || mode !== 'preview' || !doc?.hasMermaid || !enableMermaid) {
      return;
    }
    const controller = new AbortController();
    const fontStack = bodyFont ? BODY_FONT_STACKS[bodyFont] : undefined;
    void renderMermaidBlocks(root, themeId, {
      signal: controller.signal,
      fontFamily: fontStack,
      onFullscreen: (svg, source) => setFullscreenDiagram({ svg, source }),
    });
    return () => {
      controller.abort();
    };
  }, [sanitizedHtml, mode, doc?.hasMermaid, themeId, enableMermaid, bodyFont]);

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
      heading?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  const topSentinelRef = useRef<HTMLDivElement>(null);
  const botSentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode !== 'source' || !doc) return;
    const root = scrollRef.current;
    if (!root) return;

    const lines = doc.rawSource.split(/\r?\n/);
    const total = lines.length;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (entry.target === topSentinelRef.current) {
            setSourceStart((s) => Math.max(0, s - SOURCE_CHUNK));
          } else if (entry.target === botSentinelRef.current) {
            setSourceEnd((e) => Math.min(total, e + SOURCE_CHUNK));
          }
        });
      },
      { root, rootMargin: '200px 0px' }
    );

    if (topSentinelRef.current) observer.observe(topSentinelRef.current);
    if (botSentinelRef.current) observer.observe(botSentinelRef.current);
    return () => observer.disconnect();
  }, [mode, doc, sourceStart, sourceEnd]);

  // Empty state with quick start shortcuts
  if (!doc) {
    return (
      <section className="doc-workspace">
        <header className="workspace-topbar">
          <div className="topbar-left">
            {isSidebarOpen && onToggleSidebar ? (
              <button
                type="button"
                className="icon-btn"
                onClick={onToggleSidebar}
                aria-label={t('sidebar.collapse')}
              >
                ⟨
              </button>
            ) : null}
            <span className="workspace-empty-title">AgentStack Reader</span>
          </div>
          <button type="button" className="action-btn" onClick={onOpenQuickSwitcher}>
            {t('workspace.quickSwitch')}
          </button>
        </header>
        <div className="workspace-empty">
          <div className="workspace-empty-card">
            <div className="empty-icon">📖</div>
            <h2 className="empty-title">Welcome to AgentStack Reader</h2>
            <p className="empty-desc">
              {hasFiles
                ? 'Select a document or agent instruction file from the explorer to begin reading.'
                : 'No documentation or AI instruction files discovered in this workspace.'}
            </p>
            <div className="empty-shortcuts">
              <button type="button" className="action-btn empty-btn" onClick={onOpenQuickSwitcher}>
                🔍 Quick Switcher (Ctrl+K)
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const tocItems = doc.toc.filter((h) => h.level <= 4);
  const sourceLines = doc.rawSource.split(/\r?\n/);
  const totalLines = sourceLines.length;
  const visibleLines = sourceLines.slice(sourceStart, sourceEnd);
  const hasFrontmatterData =
    doc.frontmatter.hasFrontmatter && Object.keys(doc.frontmatter.data).length > 0;

  return (
    <section className="doc-workspace">
      <header className="workspace-topbar">
        <div className="topbar-left">
          {isSidebarOpen && onToggleSidebar ? (
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleSidebar}
              aria-label={t('sidebar.collapse')}
              title={t('sidebar.collapse')}
            >
              ⟨
            </button>
          ) : null}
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
          {/* Primary View Mode Switch */}
          <div className="segmented-control" role="group" aria-label="View mode">
            <button
              type="button"
              className={`seg-btn ${mode === 'preview' ? 'is-active' : ''}`}
              onClick={() => handleModeChange('preview')}
            >
              {t('workspace.preview')}
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === 'source' ? 'is-active' : ''}`}
              onClick={() => handleModeChange('source')}
            >
              {t('workspace.source')}
            </button>
          </div>

          {/* Reading Controls */}
          <ReadingControls
            fontSizePx={fontSizePx}
            readingWidthCh={readingWidthCh}
            lineHeight={lineHeight}
            showCodeLineNumbers={showCodeLineNumbers}
            onUpdate={onUpdateSettings}
          />

          {/* Theme Selector */}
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

          {/* Quick Switcher Button */}
          <button type="button" className="action-btn" onClick={onOpenQuickSwitcher}>
            🔍 {t('workspace.quickSwitch')}
          </button>

          {/* Compact TOC Popover Button (visible when right panel is closed) */}
          {!isInfoOpen && tocItems.length > 0 && (
            <div className="compact-toc-wrap" ref={tocPopoverRef}>
              <button
                type="button"
                className={`action-btn ${isCompactTocOpen ? 'is-active' : ''}`}
                onClick={() => setIsCompactTocOpen((v) => !v)}
                title={t('workspace.toc')}
              >
                📑 TOC
              </button>
              {isCompactTocOpen && (
                <div className="compact-toc-popover" role="dialog" aria-label={t('workspace.toc')}>
                  <div className="compact-toc-header">{t('workspace.toc')}</div>
                  <ul className="compact-toc-list">
                    {tocItems.map((item) => (
                      <li key={item.id} className={`toc-level-${item.level}`}>
                        <button
                          type="button"
                          className={`compact-toc-btn ${item.id === activeHeadingId ? 'is-active' : ''}`}
                          onClick={() => {
                            setIsCompactTocOpen(false);
                            onActiveHeadingChange(item.id);
                            scrollRef.current
                              ?.querySelector(`#${CSS.escape(item.id)}`)
                              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                        >
                          {item.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Overflow Menu (•••) for secondary actions */}
          <div className="overflow-menu-wrap" ref={overflowRef}>
            <button
              type="button"
              className={`action-btn overflow-btn ${isOverflowOpen ? 'is-active' : ''}`}
              onClick={() => setIsOverflowOpen((v) => !v)}
              aria-label="More actions"
              title="More actions"
            >
              •••
            </button>
            {isOverflowOpen && (
              <div className="overflow-dropdown" role="menu">
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onOpenInEditor(doc.uri);
                  }}
                >
                  📝 {t('workspace.openInEditor')}
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setIsOverflowOpen(false);
                    handleCopyDocument();
                  }}
                >
                  📋 {copiedDoc ? t('workspace.copied') : t('workspace.copyContent')}
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onRefresh();
                  }}
                >
                  🔄 {t('workspace.refresh')}
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onRevealInExplorer(doc.uri);
                  }}
                >
                  📂 {t('workspace.revealInExplorer')}
                </button>
              </div>
            )}
          </div>

          {/* Right Panel Toggle Button */}
          <button
            type="button"
            className={`action-btn ${isInfoOpen ? 'is-active' : ''}`}
            onClick={onToggleInfo}
            title={t('workspace.toggleInfo')}
          >
            ℹ️ {t('workspace.toggleInfo')}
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
              {hasFrontmatterData && (
                <details className="frontmatter-summary">
                  <summary className="frontmatter-summary-title">
                    {t('workspace.frontmatterSummary')} ({Object.keys(doc.frontmatter.data).length}{' '}
                    fields)
                  </summary>
                  <dl className="frontmatter-dl">
                    {Object.entries(doc.frontmatter.data).map(([k, v]) => (
                      <div key={k} className="frontmatter-row">
                        <dt className="frontmatter-key">{k}</dt>
                        <dd className="frontmatter-val">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
              <article
                ref={articleRef}
                className="markdown-body"
                onClick={handleArticleClick}
                dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
              />
            </div>
          ) : (
            <div className="source-view">
              <div className="source-view-header">
                {t('workspace.showingLines')
                  .replace('{start}', String(sourceStart + 1))
                  .replace('{end}', String(Math.min(sourceEnd, totalLines)))
                  .replace('{total}', String(totalLines))}
              </div>
              {sourceStart > 0 && (
                <div ref={topSentinelRef} className="source-sentinel" aria-hidden="true" />
              )}
              {visibleLines.map((line, i) => {
                const lineNum = sourceStart + i + 1;
                return (
                  <div key={lineNum} className="source-line">
                    <span className="source-line-num">{lineNum}</span>
                    <span className="source-line-text">{line || ' '}</span>
                  </div>
                );
              })}
              {sourceEnd < totalLines && (
                <div ref={botSentinelRef} className="source-sentinel" aria-hidden="true" />
              )}
            </div>
          )}
        </div>
      </div>

      <MermaidDiagramModal
        diagram={fullscreenDiagram}
        onClose={() => setFullscreenDiagram(null)}
      />
    </section>
  );
}
