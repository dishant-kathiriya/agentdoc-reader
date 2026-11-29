import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DiscoveredFileDto,
  ExtensionSettings,
  HostToWebviewMessage,
  LoadedDocumentDto,
  SearchMatchDto,
} from '../../src/shared/ipc';
import { DocumentWorkspace } from './components/DocumentWorkspace';
import { InfoPanel } from './components/InfoPanel';
import { QuickSwitcher } from './components/QuickSwitcher';
import { Sidebar } from './components/Sidebar';
import { t } from './i18n';
import { SettingsView } from './pages/SettingsView';
import { onHostMessage, postToHost } from './services/vscodeApi';
import { applyThemeTokens } from './themes/applyTheme';

// Sizing bounds
const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 450;
const DEFAULT_SIDEBAR_WIDTH = 260;

const MIN_INFO_WIDTH = 220;
const MAX_INFO_WIDTH = 450;
const DEFAULT_INFO_WIDTH = 270;

const MIN_CENTER_WIDTH = 380;

export function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspaceNames, setWorkspaceNames] = useState<string[]>([]);
  const [files, setFiles] = useState<DiscoveredFileDto[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentUris, setRecentUris] = useState<string[]>([]);
  const [settings, setSettings] = useState<ExtensionSettings>({
    theme: 'graphite-dark',
    confirmExternalLinks: true,
    autoOpenReadme: true,
    fontSizePx: 15,
    readingWidthCh: 78,
    lineHeight: 1.7,
    density: 'comfortable',
    showToc: true,
    enableMermaid: true,
    enableSecretScan: true,
    enableSuspiciousInstructionScan: true,
    showCodeLineNumbers: false,
    sidebarWidthPx: DEFAULT_SIDEBAR_WIDTH,
    infoPanelWidthPx: DEFAULT_INFO_WIDTH,
  });
  const [activeDoc, setActiveDoc] = useState<LoadedDocumentDto | null>(null);
  const [mode, setMode] = useState<'preview' | 'source'>('preview');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isInfoOpen, setIsInfoOpen] = useState(true);
  const [isQuickSwitcherOpen, setIsQuickSwitcherOpen] = useState(false);
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchMatchDto[]>([]);
  const [searchQueryEcho, setSearchQueryEcho] = useState('');

  // Active TOC heading tracked globally to synchronize between Center & Right panels
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);

  // Dragging state for resizers
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);
  const [isDraggingInfo, setIsDraggingInfo] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const isHistoryNavRef = useRef(false);
  const autoOpenedRef = useRef(false);

  const openUri = useCallback((uri: string, anchor?: string, baseUri?: string) => {
    setError(null);
    setIsSettingsOpen(false);
    postToHost({ type: 'document:open', uri, baseUri, anchor });
  }, []);

  const updateSettings = useCallback((patch: Partial<ExtensionSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      applyThemeTokens(next.theme);
      return next;
    });
    postToHost({ type: 'state:updateSettings', settings: patch });
  }, []);

  const userSidebarPrefRef = useRef(true);
  const userInfoPrefRef = useRef(true);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((v) => {
      const next = !v;
      userSidebarPrefRef.current = next;
      return next;
    });
  }, []);

  const toggleInfo = useCallback(() => {
    setIsInfoOpen((v) => {
      const next = !v;
      userInfoPrefRef.current = next;
      return next;
    });
  }, []);

  // ── Responsive window sizing listener ─────────────────────────────────────
  useEffect(() => {
    let lastWidth = window.innerWidth;
    const handleResize = () => {
      const width = window.innerWidth;
      if (width >= 1200 && lastWidth < 1200) {
        if (userSidebarPrefRef.current) setIsSidebarOpen(true);
        if (userInfoPrefRef.current) setIsInfoOpen(true);
      } else if (width >= 900 && lastWidth < 900) {
        if (userSidebarPrefRef.current) setIsSidebarOpen(true);
      } else if (width < 900) {
        setIsSidebarOpen(false);
        setIsInfoOpen(false);
      } else if (width < 1200) {
        setIsInfoOpen(false);
      }
      lastWidth = width;
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const unsubscribe = onHostMessage((msg: HostToWebviewMessage) => {
      switch (msg.type) {
        case 'host:initialized':
          applyThemeTokens(msg.settings.theme);
          setSettings(msg.settings);
          setWorkspaceNames(msg.workspace.workspaceNames);
          setFiles(msg.files);
          setFavorites(msg.favorites);
          setRecentUris(msg.recentUris);
          setLoading(false);

          if (!autoOpenedRef.current && msg.settings.autoOpenReadme && msg.files.length > 0) {
            autoOpenedRef.current = true;
            const preferred =
              msg.files.find((f) => f.fileName.toLowerCase() === 'readme.md') ??
              msg.files[0];
            if (preferred) {
              postToHost({ type: 'document:open', uri: preferred.uri });
            }
          }
          break;

        case 'workspace:filesUpdated':
          setFiles(msg.files);
          break;

        case 'state:userListsUpdated':
          setFavorites(msg.favorites);
          setRecentUris(msg.recentUris);
          break;

        case 'document:loaded':
          setError(null);
          setActiveDoc(msg.document);
          setActiveHeadingId(msg.document.toc[0]?.id ?? null);
          if (isHistoryNavRef.current) {
            isHistoryNavRef.current = false;
          } else {
            setHistory((prev) => {
              const sliced = prev.slice(0, historyIdx + 1);
              if (sliced[sliced.length - 1] === msg.document.uri) {
                return sliced;
              }
              const next = [...sliced, msg.document.uri];
              setHistoryIdx(next.length - 1);
              return next;
            });
          }
          break;

        case 'search:results':
          setSearchQueryEcho(msg.query);
          setSearchResults(msg.matches);
          break;

        case 'settings:updated':
          applyThemeTokens(msg.settings.theme);
          setSettings(msg.settings);
          break;

        case 'document:error':
          setError(msg.message);
          break;

        case 'navigation:trigger':
          if (msg.target === 'refresh') {
            postToHost({ type: 'document:refresh' });
          } else if (msg.target === 'quickSearch') {
            setIsQuickSwitcherOpen(true);
          } else if (msg.target === 'settings') {
            setIsSettingsOpen(true);
          }
          break;
      }
    });

    try {
      postToHost({ type: 'app:ready' });
    } catch (err) {
      setLoading(false);
      setError(
        err instanceof Error ? err.message : 'Failed to connect to Extension Host.'
      );
    }

    return unsubscribe;
  }, [historyIdx]);

  // ── Dragging logic for Left Sidebar ───────────────────────────────────────
  const handleSidebarPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDraggingSidebar(true);

    const onPointerMove = (moveEv: PointerEvent) => {
      const containerRect = containerRef.current?.getBoundingClientRect();
      const containerLeft = containerRect?.left ?? 0;
      const totalWidth = containerRect?.width ?? window.innerWidth;
      const currentInfoWidth = isInfoOpen ? infoWidth : 0;
      const maxAllowed = Math.max(
        MIN_SIDEBAR_WIDTH,
        totalWidth - currentInfoWidth - MIN_CENTER_WIDTH
      );
      const effectiveMax = Math.min(MAX_SIDEBAR_WIDTH, maxAllowed);
      const newWidth = Math.round(moveEv.clientX - containerLeft);
      const clamped = Math.min(effectiveMax, Math.max(MIN_SIDEBAR_WIDTH, newWidth));
      updateSettings({ sidebarWidthPx: clamped });
    };

    const onPointerUp = () => {
      setIsDraggingSidebar(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // ── Dragging logic for Right Info Panel ───────────────────────────────────
  const handleInfoPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDraggingInfo(true);

    const onPointerMove = (moveEv: PointerEvent) => {
      const containerRect = containerRef.current?.getBoundingClientRect();
      const containerRight = containerRect?.right ?? window.innerWidth;
      const totalWidth = containerRect?.width ?? window.innerWidth;
      const currentSidebarWidth = isSidebarOpen ? sidebarWidth : 0;
      const maxAllowed = Math.max(
        MIN_INFO_WIDTH,
        totalWidth - currentSidebarWidth - MIN_CENTER_WIDTH
      );
      const effectiveMax = Math.min(MAX_INFO_WIDTH, maxAllowed);
      const newWidth = Math.round(containerRight - moveEv.clientX);
      const clamped = Math.min(effectiveMax, Math.max(MIN_INFO_WIDTH, newWidth));
      updateSettings({ infoPanelWidthPx: clamped });
    };

    const onPointerUp = () => {
      setIsDraggingInfo(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const canGoBack = historyIdx > 0;
  const canGoForward = historyIdx >= 0 && historyIdx < history.length - 1;

  const goBack = useCallback(() => {
    if (!canGoBack) {
      return;
    }
    const target = history[historyIdx - 1];
    if (target) {
      isHistoryNavRef.current = true;
      setHistoryIdx(historyIdx - 1);
      openUri(target);
    }
  }, [canGoBack, history, historyIdx, openUri]);

  const goForward = useCallback(() => {
    if (!canGoForward) {
      return;
    }
    const target = history[historyIdx + 1];
    if (target) {
      isHistoryNavRef.current = true;
      setHistoryIdx(historyIdx + 1);
      openUri(target);
    }
  }, [canGoForward, history, historyIdx, openUri]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickSwitcherOpen(true);
      } else if (mod && !e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsFindOpen(true);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setMode((m) => (m === 'preview' ? 'source' : 'preview'));
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        toggleInfo();
      } else if (e.altKey && e.key === '[') {
        e.preventDefault();
        goBack();
      } else if (e.altKey && e.key === ']') {
        e.preventDefault();
        goForward();
      } else if (e.key === 'Escape') {
        if (isQuickSwitcherOpen) {
          setIsQuickSwitcherOpen(false);
        } else if (isFindOpen) {
          setIsFindOpen(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goBack, goForward, isQuickSwitcherOpen, isFindOpen]);

  if (loading) {
    return (
      <main className="shell-container" data-theme={settings.theme}>
        <p className="shell-subtitle">{t('app.loading')}</p>
      </main>
    );
  }

  const sidebarWidth = isSidebarOpen ? (settings.sidebarWidthPx ?? DEFAULT_SIDEBAR_WIDTH) : 0;
  const infoWidth = isInfoOpen && !isSettingsOpen ? (settings.infoPanelWidthPx ?? DEFAULT_INFO_WIDTH) : 0;

  return (
    <div
      ref={containerRef}
      className={`reader-shell density-${settings.density} ${isDraggingSidebar || isDraggingInfo ? 'is-resizing' : ''}`}
      data-theme={settings.theme}
      style={
        {
          '--doc-font-size': `${settings.fontSizePx}px`,
          '--doc-reading-width': `${settings.readingWidthCh}ch`,
          '--doc-line-height': String(settings.lineHeight),
          '--sidebar-width': `${sidebarWidth}px`,
          '--info-width': `${infoWidth}px`,
        } as React.CSSProperties
      }
    >
      {/* ── Left Panel: Sidebar ── */}
      <Sidebar
        workspaceNames={workspaceNames}
        files={files}
        favorites={favorites}
        recentUris={recentUris}
        activeUri={activeDoc?.uri}
        isOpen={isSidebarOpen}
        widthPx={sidebarWidth}
        onSelectFile={(uri) => openUri(uri)}
        onToggleFavorite={(uri) =>
          postToHost({ type: 'state:toggleFavorite', uri })
        }
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* ── Left Resizer Handle ── */}
      {isSidebarOpen && (
        <div
          role="separator"
          tabIndex={0}
          aria-label="Resize Documentation Explorer"
          aria-valuenow={sidebarWidth}
          aria-valuemin={MIN_SIDEBAR_WIDTH}
          aria-valuemax={MAX_SIDEBAR_WIDTH}
          className={`panel-resizer resizer-left ${isDraggingSidebar ? 'is-active' : ''}`}
          onPointerDown={handleSidebarPointerDown}
          onDoubleClick={() => updateSettings({ sidebarWidthPx: DEFAULT_SIDEBAR_WIDTH })}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              updateSettings({ sidebarWidthPx: Math.max(MIN_SIDEBAR_WIDTH, sidebarWidth - 10) });
            } else if (e.key === 'ArrowRight') {
              const totalWidth = containerRef.current?.getBoundingClientRect().width ?? window.innerWidth;
              const currentInfoWidth = isInfoOpen ? infoWidth : 0;
              const maxAllowed = Math.max(
                MIN_SIDEBAR_WIDTH,
                Math.min(MAX_SIDEBAR_WIDTH, totalWidth - currentInfoWidth - MIN_CENTER_WIDTH)
              );
              updateSettings({ sidebarWidthPx: Math.min(maxAllowed, sidebarWidth + 10) });
            }
          }}
        />
      )}

      {/* ── Center Panel: Document Workspace ── */}
      <main className="reader-main">
        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="action-btn" onClick={() => setError(null)}>
              Dismiss
            </button>
          </div>
        )}
        {isSettingsOpen ? (
          <SettingsView
            settings={settings}
            onUpdate={updateSettings}
            onClose={() => setIsSettingsOpen(false)}
          />
        ) : (
          <DocumentWorkspace
            document={activeDoc}
            themeId={settings.theme}
            showToc={settings.showToc}
            isInfoOpen={isInfoOpen}
            activeHeadingId={activeHeadingId}
            onActiveHeadingChange={setActiveHeadingId}
            enableMermaid={settings.enableMermaid}
            showCodeLineNumbers={settings.showCodeLineNumbers}
            fontSizePx={settings.fontSizePx}
            readingWidthCh={settings.readingWidthCh}
            lineHeight={settings.lineHeight}
            onSelectTheme={(theme) => updateSettings({ theme })}
            onUpdateSettings={updateSettings}
            hasFiles={files.length > 0}
            mode={mode}
            onModeChange={setMode}
            isSidebarOpen={isSidebarOpen}
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            onBack={goBack}
            onForward={goForward}
            onOpenQuickSwitcher={() => setIsQuickSwitcherOpen(true)}
            isFindOpen={isFindOpen}
            onCloseFind={() => setIsFindOpen(false)}
            onToggleSidebar={toggleSidebar}
            onToggleInfo={toggleInfo}
            onRefresh={() => postToHost({ type: 'document:refresh' })}
            onOpenInEditor={(uri) => postToHost({ type: 'document:openInEditor', uri })}
            onRevealInExplorer={(uri) =>
              postToHost({ type: 'document:revealInExplorer', uri })
            }
            onOpenExternal={(url) => postToHost({ type: 'link:openExternal', url })}
            onOpenRelative={(relativePath, baseUri, anchor) =>
              openUri(relativePath, anchor, baseUri)
            }
          />
        )}
      </main>

      {/* ── Right Resizer Handle ── */}
      {isInfoOpen && !isSettingsOpen && (
        <div
          role="separator"
          tabIndex={0}
          aria-label="Resize Document Inspector"
          aria-valuenow={infoWidth}
          aria-valuemin={MIN_INFO_WIDTH}
          aria-valuemax={MAX_INFO_WIDTH}
          className={`panel-resizer resizer-right ${isDraggingInfo ? 'is-active' : ''}`}
          onPointerDown={handleInfoPointerDown}
          onDoubleClick={() => updateSettings({ infoPanelWidthPx: DEFAULT_INFO_WIDTH })}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              updateSettings({ infoPanelWidthPx: Math.max(MIN_INFO_WIDTH, infoWidth - 10) });
            } else if (e.key === 'ArrowLeft') {
              const totalWidth = containerRef.current?.getBoundingClientRect().width ?? window.innerWidth;
              const currentSidebarWidth = isSidebarOpen ? sidebarWidth : 0;
              const maxAllowed = Math.max(
                MIN_INFO_WIDTH,
                Math.min(MAX_INFO_WIDTH, totalWidth - currentSidebarWidth - MIN_CENTER_WIDTH)
              );
              updateSettings({ infoPanelWidthPx: Math.min(maxAllowed, infoWidth + 10) });
            }
          }}
        />
      )}

      {/* ── Right Panel: Info & Primary TOC ── */}
      {!isSettingsOpen && (
        <InfoPanel
          document={activeDoc}
          isOpen={isInfoOpen}
          widthPx={infoWidth}
          activeHeadingId={activeHeadingId}
          onSelectHeading={(id) => {
            setActiveHeadingId(id);
            const heading = document.querySelector(`#${CSS.escape(id)}`);
            heading?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onOpenUri={(uri) => openUri(uri)}
        />
      )}

      <QuickSwitcher
        isOpen={isQuickSwitcherOpen}
        files={files}
        searchResults={searchResults}
        searchQueryEcho={searchQueryEcho}
        onClose={() => setIsQuickSwitcherOpen(false)}
        onSelectFile={(uri) => openUri(uri)}
        onSearchContent={(query) => postToHost({ type: 'search:content', query })}
      />
    </div>
  );
}
