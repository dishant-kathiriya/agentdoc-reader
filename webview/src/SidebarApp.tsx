import { useEffect, useState } from 'react';
import type {
  DiscoveredFileDto,
  ExtensionSettings,
  HostToWebviewMessage,
} from '../../src/shared/ipc';
import { DEFAULT_EXTENSION_SETTINGS, getTypographyCssVariables } from '../../src/shared/ipc';
import { Sidebar } from './components/Sidebar';
import { onHostMessage, postToHost } from './services/vscodeApi';
import { applyThemeTokens } from './themes/applyTheme';

export function SidebarApp() {
  const [workspaceNames, setWorkspaceNames] = useState<string[]>([]);
  const [files, setFiles] = useState<DiscoveredFileDto[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentUris, setRecentUris] = useState<string[]>([]);
  const [activeUri, setActiveUri] = useState<string | undefined>(undefined);
  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_EXTENSION_SETTINGS);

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
          if (msg.activeDocumentUri) {
            setActiveUri(msg.activeDocumentUri);
          }
          break;

        case 'workspace:filesUpdated':
          setFiles(msg.files);
          break;

        case 'document:activeChanged':
          setActiveUri(msg.uri);
          break;

        case 'state:userListsUpdated':
          setFavorites(msg.favorites);
          setRecentUris(msg.recentUris);
          break;

        case 'settings:updated':
          applyThemeTokens(msg.settings.theme);
          setSettings(msg.settings);
          break;
      }
    });

    try {
      postToHost({ type: 'app:ready' });
    } catch {
      // host will re-send on ready
    }

    return unsubscribe;
  }, []);

  return (
    <div
      className="native-sidebar-root"
      data-theme={settings.theme}
      style={{
        ...getTypographyCssVariables(settings),
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <Sidebar
        workspaceNames={workspaceNames}
        files={files}
        favorites={favorites}
        recentUris={recentUris}
        activeUri={activeUri}
        isOpen={true}
        widthPx={-1}
        onSelectFile={(uri) => postToHost({ type: 'document:open', uri })}
        onToggleFavorite={(uri) =>
          postToHost({ type: 'state:toggleFavorite', uri })
        }
        onOpenSettings={() =>
          postToHost({ type: 'navigation:openSettings' })
        }
      />
    </div>
  );
}
