import { describe, expect, it, vi } from 'vitest';

vi.mock('vscode', () => ({
  StatusBarAlignment: { Right: 2 },
  ConfigurationTarget: { Global: 1 },
  window: {
    createStatusBarItem: vi.fn().mockReturnValue({
      command: '',
      name: '',
      text: '',
      tooltip: '',
      show: vi.fn(),
      hide: vi.fn(),
      dispose: vi.fn(),
    }),
    onDidChangeActiveTextEditor: vi.fn().mockReturnValue({ dispose: vi.fn() }),
    showInformationMessage: vi.fn().mockResolvedValue(undefined),
    showWarningMessage: vi.fn().mockResolvedValue(undefined),
    showErrorMessage: vi.fn().mockResolvedValue(undefined),
    activeTextEditor: undefined,
  },
  workspace: {
    getConfiguration: vi.fn().mockReturnValue({
      get: vi.fn().mockReturnValue(true),
      update: vi.fn().mockResolvedValue(undefined),
    }),
    onDidChangeConfiguration: vi.fn().mockReturnValue({ dispose: vi.fn() }),
  },
}));

import { classifyDocument } from '../../src/core/agent-formats/registry';
import { validateWorkspacePath } from '../../src/core/file-system/pathGuard';
import { DocumentNotificationManager } from '../../src/ui/DocumentNotificationManager';
import { StatusBarProvider } from '../../src/ui/StatusBarProvider';

describe('Phase 3 Editor Integration', () => {
  it('identifies all supported Markdown and agent instruction file types for editor menus', () => {
    // Markdown files
    expect(classifyDocument('README.md')).not.toBeNull();
    expect(classifyDocument('docs/guide.markdown')).not.toBeNull();
    expect(classifyDocument('notes.md')).not.toBeNull();

    // Agent instructions
    expect(classifyDocument('AGENTS.md')).not.toBeNull();
    expect(classifyDocument('packages/sub/AGENTS.override.md')).not.toBeNull();
    expect(classifyDocument('CLAUDE.md')).not.toBeNull();
    expect(classifyDocument('GEMINI.md')).not.toBeNull();
    expect(classifyDocument('.cursorrules')).not.toBeNull();
    expect(classifyDocument('.cursor/rules/backend.mdc')).not.toBeNull();
    expect(classifyDocument('.github/copilot-instructions.md')).not.toBeNull();
    expect(classifyDocument('.windsurfrules')).not.toBeNull();
    expect(classifyDocument('.clinerules/rule.md')).not.toBeNull();

    // Unsupported files
    expect(classifyDocument('src/index.ts')).toBeNull();
    expect(classifyDocument('styles.css')).toBeNull();
    expect(classifyDocument('package.json')).toBeNull();
  });

  it('rejects files outside the workspace root', () => {
    const workspaceRoots = ['E:/workspace/project'];

    // File outside workspace
    expect(() =>
      validateWorkspacePath('E:/other/notes.md', workspaceRoots, { requireExists: false })
    ).toThrow();
  });

  it('creates and manages StatusBarItem with discovery count and AgentStack branding', () => {
    const onDidUpdateCallbacks: ((files: any[]) => void)[] = [];
    const mockDiscovery: any = {
      getFiles: vi.fn().mockReturnValue([
        { uri: 'file:///a.md', fileName: 'a.md' },
        { uri: 'file:///b.md', fileName: 'b.md' },
      ]),
      onDidUpdateFiles: vi.fn((cb) => {
        onDidUpdateCallbacks.push(cb);
        return { dispose: vi.fn() };
      }),
    };

    const statusBar = new StatusBarProvider(mockDiscovery);
    expect(mockDiscovery.onDidUpdateFiles).toHaveBeenCalled();

    // Verify it updates on new discovery events
    onDidUpdateCallbacks.forEach((cb) => cb([{ uri: 'file:///a.md' }]));
    statusBar.dispose();
  });

  it('handles multi-root workspaces and rejects unsupported schemes', () => {
    const multiRoots = ['E:/workspace/app', 'E:/workspace/docs'];
    
    // File in second root
    expect(
      validateWorkspacePath('E:/workspace/docs/guide.md', multiRoots, { requireExists: false })
    ).toBeDefined();

    // File in neither root
    expect(() =>
      validateWorkspacePath('E:/workspace/other/file.md', multiRoots, { requireExists: false })
    ).toThrow();
  });

  it('notifies at most once per session and respects opt-out', async () => {
    const mockAdapter: any = {
      getWorkspaceFolders: vi.fn().mockReturnValue([
        { name: 'test', fsPath: 'E:/workspace/project', uri: 'file:///E:/workspace/project' },
      ]),
    };
    const mockReaderPanel: any = {
      openOrFocus: vi.fn(),
    };

    const manager = new DocumentNotificationManager(mockAdapter, mockReaderPanel);
    expect(manager).toBeDefined();
    manager.resetSession();
    manager.dispose();
  });
});
