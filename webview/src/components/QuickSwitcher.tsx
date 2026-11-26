import { useEffect, useMemo, useRef, useState } from 'react';
import type { DiscoveredFileDto, SearchMatchDto } from '../../../src/shared/ipc';
import { t } from '../i18n';

interface QuickSwitcherProps {
  isOpen: boolean;
  files: DiscoveredFileDto[];
  searchResults: SearchMatchDto[];
  searchQueryEcho: string;
  onClose: () => void;
  onSelectFile: (uri: string) => void;
  onSearchContent: (query: string) => void;
}

export function QuickSwitcher({
  isOpen,
  files,
  searchResults,
  searchQueryEcho,
  onClose,
  onSelectFile,
  onSearchContent,
}: QuickSwitcherProps) {
  const [mode, setMode] = useState<'files' | 'content'>('files');
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || mode !== 'content') {
      return;
    }
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }
    const timer = setTimeout(() => {
      onSearchContent(trimmed);
    }, 200);
    return () => clearTimeout(timer);
  }, [isOpen, mode, query, onSearchContent]);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return files.slice(0, 50);
    }
    return files
      .filter(
        (f) =>
          f.fileName.toLowerCase().includes(q) ||
          f.relativePath.toLowerCase().includes(q)
      )
      .slice(0, 50);
  }, [files, query]);

  if (!isOpen) {
    return null;
  }

  const itemsCount =
    mode === 'files' ? filteredFiles.length : searchResults.length;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown' && itemsCount > 0) {
      e.preventDefault();
      setSelectedIdx((i) => (i + 1) % itemsCount);
    } else if (e.key === 'ArrowUp' && itemsCount > 0) {
      e.preventDefault();
      setSelectedIdx((i) => (i - 1 + itemsCount) % itemsCount);
    } else if (e.key === 'Enter' && itemsCount > 0) {
      e.preventDefault();
      if (mode === 'files') {
        const target = filteredFiles[selectedIdx];
        if (target) {
          onSelectFile(target.uri);
          onClose();
        }
      } else {
        const target = searchResults[selectedIdx];
        if (target) {
          onSelectFile(target.uri);
          onClose();
        }
      }
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="quick-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t('workspace.quickSwitch')}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="quick-modal-header">
          <input
            ref={inputRef}
            type="search"
            className="quick-modal-input"
            placeholder={t('quickSwitcher.placeholder')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
          />
          <div className="segmented-control">
            <button
              type="button"
              className={`seg-btn ${mode === 'files' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('files');
                setSelectedIdx(0);
              }}
            >
              {t('quickSwitcher.filesTab')}
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === 'content' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('content');
                setSelectedIdx(0);
              }}
            >
              {t('quickSwitcher.contentTab')}
            </button>
          </div>
        </div>

        <ul className="quick-modal-list" role="listbox">
          {mode === 'files' &&
            filteredFiles.map((file, idx) => (
              <li key={file.uri}>
                <button
                  type="button"
                  className={`quick-modal-item ${idx === selectedIdx ? 'is-selected' : ''}`}
                  onClick={() => {
                    onSelectFile(file.uri);
                    onClose();
                  }}
                >
                  <span className="quick-item-title">{file.fileName}</span>
                  <span className="quick-item-sub">{file.relativePath}</span>
                </button>
              </li>
            ))}

          {mode === 'content' &&
            query.trim() &&
            searchQueryEcho !== query.trim() && (
              <li className="quick-modal-empty">{t('quickSwitcher.searching')}</li>
            )}

          {mode === 'content' &&
            searchResults.map((match, idx) => (
              <li key={`${match.uri}:${match.line}:${idx}`}>
                <button
                  type="button"
                  className={`quick-modal-item ${idx === selectedIdx ? 'is-selected' : ''}`}
                  onClick={() => {
                    onSelectFile(match.uri);
                    onClose();
                  }}
                >
                  <span className="quick-item-title">
                    {match.relativePath}:{match.line}
                  </span>
                  <span className="quick-item-sub">{match.snippet}</span>
                </button>
              </li>
            ))}

          {itemsCount === 0 && (
            <li className="quick-modal-empty">{t('quickSwitcher.noResults')}</li>
          )}
        </ul>
      </div>
    </div>
  );
}
