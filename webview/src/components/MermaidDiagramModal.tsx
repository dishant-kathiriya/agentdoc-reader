import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { downloadSvgFile } from '../services/mermaidRenderer';

interface MermaidDiagramModalProps {
  diagram: { svg: string; source: string } | null;
  onClose: () => void;
}

export function MermaidDiagramModal({ diagram, onClose }: MermaidDiagramModalProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showSource, setShowSource] = useState(false);
  const [copied, setCopied] = useState(false);
  const draggingRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setShowSource(false);
  }, [diagram]);

  useEffect(() => {
    if (!diagram) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [diagram, onClose]);

  if (!diagram) {
    return null;
  }

  const handleFit = () => {
    const vp = viewportRef.current;
    const svg = vp?.querySelector('svg');
    if (!vp || !svg) {
      return;
    }
    const svgW = svg.getBoundingClientRect().width / zoom || 1;
    const nextZoom = Math.min(3, Math.max(0.3, +((vp.clientWidth - 48) / svgW).toFixed(2)));
    setZoom(nextZoom);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className="mermaid-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t('mermaid.fullscreenTitle')}
      onClick={onClose}
    >
      <div className="mermaid-modal" onClick={(e) => e.stopPropagation()}>
        <header className="mermaid-toolbar">
          <div className="mermaid-toolbar-group">
            <span className="mermaid-toolbar-label">{t('mermaid.fullscreenTitle')}</span>
          </div>
          <div className="mermaid-toolbar-group">
            <button
              type="button"
              className="mermaid-btn"
              onClick={() => setZoom((z) => Math.max(0.3, +(z - 0.2).toFixed(2)))}
            >
              −
            </button>
            <button
              type="button"
              className="mermaid-btn"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="mermaid-btn"
              onClick={() => setZoom((z) => Math.min(4, +(z + 0.2).toFixed(2)))}
            >
              +
            </button>
            <button type="button" className="mermaid-btn" onClick={handleFit}>
              {t('mermaid.fit')}
            </button>
            <button
              type="button"
              className={`mermaid-btn ${showSource ? 'is-active' : ''}`}
              onClick={() => setShowSource((v) => !v)}
            >
              {t('mermaid.source')}
            </button>
            <button
              type="button"
              className="mermaid-btn"
              onClick={() => {
                void navigator.clipboard?.writeText(diagram.source).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              {copied ? t('workspace.copied') : t('workspace.copyContent')}
            </button>
            <button
              type="button"
              className="mermaid-btn"
              onClick={() => downloadSvgFile(diagram.svg, 'diagram-fullscreen.svg')}
            >
              {t('mermaid.downloadSvg')}
            </button>
            <button type="button" className="mermaid-btn" onClick={onClose}>
              {t('workspace.close')}
            </button>
          </div>
        </header>

        {showSource ? (
          <pre className="mermaid-source mermaid-modal-source">
            <code>{diagram.source}</code>
          </pre>
        ) : (
          <div
            ref={viewportRef}
            className="mermaid-modal-viewport"
            onPointerDown={(e) => {
              draggingRef.current = {
                active: true,
                x: e.clientX - pan.x,
                y: e.clientY - pan.y,
              };
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current.active) {
                return;
              }
              setPan({
                x: e.clientX - draggingRef.current.x,
                y: e.clientY - draggingRef.current.y,
              });
            }}
            onPointerUp={() => {
              draggingRef.current.active = false;
            }}
            onPointerLeave={() => {
              draggingRef.current.active = false;
            }}
          >
            <div
              className="mermaid-svg-wrap"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
              dangerouslySetInnerHTML={{ __html: diagram.svg }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
