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

  // Webview-scoped keyboard shortcuts (non-conflicting with host editor)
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
        setIsSidebarOpen((v) => !v);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setIsInfoOpen((v) => !v);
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

  return (
    <div
      className={`reader-shell density-${settings.density}`}
      data-theme={settings.theme}
      style={
        {
          '--doc-font-size': `${settings.fontSizePx}px`,
          '--doc-reading-width': `${settings.readingWidthCh}ch`,
          '--doc-line-height': String(settings.lineHeight),
        } as React.CSSProperties
      }
    >
      <Sidebar
        workspaceNames={workspaceNames}
        files={files}
        favorites={favorites}
        recentUris={recentUris}
        activeUri={activeDoc?.uri}
        isOpen={isSidebarOpen}
        onSelectFile={(uri) => openUri(uri)}
        onToggleFavorite={(uri) =>
          postToHost({ type: 'state:toggleFavorite', uri })
        }
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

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
            enableMermaid={settings.enableMermaid}
            onSelectTheme={(theme) => updateSettings({ theme })}
            hasFiles={files.length > 0}
            mode={mode}
            onModeChange={setMode}
            isSidebarOpen={isSidebarOpen}
            isInfoOpen={isInfoOpen}
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            onBack={goBack}
            onForward={goForward}
            onOpenQuickSwitcher={() => setIsQuickSwitcherOpen(true)}
            isFindOpen={isFindOpen}
            onCloseFind={() => setIsFindOpen(false)}
            onToggleSidebar={() => setIsSidebarOpen((v) => !v)}
            onToggleInfo={() => setIsInfoOpen((v) => !v)}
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

      {!isSettingsOpen && (
        <InfoPanel
          document={activeDoc}
          isOpen={isInfoOpen}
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
