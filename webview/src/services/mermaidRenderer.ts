import DOMPurify from 'dompurify';
import type { ThemeId } from '../../../src/shared/ipc';
import { getMermaidThemeConfig } from '../themes/themes';

export interface MermaidApi {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, text: string) => Promise<{ svg: string }>;
}

export interface RenderMermaidOptions {
  signal?: AbortSignal;
  onFullscreen?: (svg: string, source: string) => void;
  loadMermaid?: () => Promise<MermaidApi>;
  fontFamily?: string;
}

let diagramCounter = 0;

export function sanitizeMermaidSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'foreignObject'],
    FORBID_ATTR: [
      'onerror',
      'onload',
      'onclick',
      'onmouseover',
      'onmouseenter',
      'onfocus',
    ],
  });
}

export function downloadSvgFile(svg: string, fileName: string = 'diagram.svg'): void {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = fileName;
  window.document.body.appendChild(link);
  link.click();
  window.document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function renderFallback(block: HTMLElement, source: string, message: string): void {
  const notice = window.document.createElement('div');
  notice.className = 'mermaid-error';
  notice.setAttribute('role', 'alert');
  notice.textContent = message;

  const pre = window.document.createElement('pre');
  pre.className = 'mermaid-source';
  const code = window.document.createElement('code');
  code.textContent = source;
  pre.appendChild(code);

  block.innerHTML = '';
  block.appendChild(notice);
  block.appendChild(pre);
}

function attachInteractiveDiagram(
  block: HTMLElement,
  cleanSvg: string,
  source: string,
  diagramIndex: number,
  onFullscreen?: (svg: string, source: string) => void
): void {
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let showingSource = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;

  const toolbar = window.document.createElement('div');
  toolbar.className = 'mermaid-toolbar';

  const leftGroup = window.document.createElement('div');
  leftGroup.className = 'mermaid-toolbar-group';
  const label = window.document.createElement('span');
  label.className = 'mermaid-toolbar-label';
  label.textContent = 'Mermaid';
  leftGroup.appendChild(label);

  const rightGroup = window.document.createElement('div');
  rightGroup.className = 'mermaid-toolbar-group';

  const zoomOutBtn = window.document.createElement('button');
  zoomOutBtn.type = 'button';
  zoomOutBtn.className = 'mermaid-btn';
  zoomOutBtn.textContent = '−';
  zoomOutBtn.title = 'Zoom out';

  const zoomResetBtn = window.document.createElement('button');
  zoomResetBtn.type = 'button';
  zoomResetBtn.className = 'mermaid-btn';
  zoomResetBtn.textContent = '100%';
  zoomResetBtn.title = 'Reset zoom & pan';

  const zoomInBtn = window.document.createElement('button');
  zoomInBtn.type = 'button';
  zoomInBtn.className = 'mermaid-btn';
  zoomInBtn.textContent = '+';
  zoomInBtn.title = 'Zoom in';

  const fitBtn = window.document.createElement('button');
  fitBtn.type = 'button';
  fitBtn.className = 'mermaid-btn';
  fitBtn.textContent = 'Fit';
  fitBtn.title = 'Fit to screen';

  const sourceBtn = window.document.createElement('button');
  sourceBtn.type = 'button';
  sourceBtn.className = 'mermaid-btn';
  sourceBtn.textContent = 'Source';
  sourceBtn.title = 'Toggle Mermaid source';

  const copyBtn = window.document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'mermaid-btn';
  copyBtn.textContent = 'Copy';
  copyBtn.title = 'Copy Mermaid source';

  const downloadBtn = window.document.createElement('button');
  downloadBtn.type = 'button';
  downloadBtn.className = 'mermaid-btn';
  downloadBtn.textContent = 'SVG';
  downloadBtn.title = 'Download SVG';

  const fullscreenBtn = window.document.createElement('button');
  fullscreenBtn.type = 'button';
  fullscreenBtn.className = 'mermaid-btn';
  fullscreenBtn.textContent = 'Expand';
  fullscreenBtn.title = 'Open fullscreen';

  rightGroup.append(
    zoomOutBtn,
    zoomResetBtn,
    zoomInBtn,
    fitBtn,
    sourceBtn,
    copyBtn,
    downloadBtn,
    fullscreenBtn
  );
  toolbar.append(leftGroup, rightGroup);

  const viewport = window.document.createElement('div');
  viewport.className = 'mermaid-viewport';

  const svgWrap = window.document.createElement('div');
  svgWrap.className = 'mermaid-svg-wrap';
  svgWrap.innerHTML = cleanSvg;
  viewport.appendChild(svgWrap);

  const sourcePre = window.document.createElement('pre');
  sourcePre.className = 'mermaid-source';
  sourcePre.style.display = 'none';
  const sourceCode = window.document.createElement('code');
  sourceCode.textContent = source;
  sourcePre.appendChild(sourceCode);

  const applyTransform = () => {
    svgWrap.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
    zoomResetBtn.textContent = `${Math.round(zoom * 100)}%`;
  };

  zoomInBtn.addEventListener('click', () => {
    zoom = Math.min(3, +(zoom + 0.2).toFixed(2));
    applyTransform();
  });

  zoomOutBtn.addEventListener('click', () => {
    zoom = Math.max(0.3, +(zoom - 0.2).toFixed(2));
    applyTransform();
  });

  zoomResetBtn.addEventListener('click', () => {
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  });

  fitBtn.addEventListener('click', () => {
    const svgEl = svgWrap.querySelector('svg');
    if (!svgEl) {
      return;
    }
    const svgWidth = svgEl.getBoundingClientRect().width / zoom || 1;
    const viewportWidth = Math.max(100, viewport.clientWidth - 24);
    zoom = Math.min(2, Math.max(0.3, +(viewportWidth / svgWidth).toFixed(2)));
    panX = 0;
    panY = 0;
    applyTransform();
  });

  sourceBtn.addEventListener('click', () => {
    showingSource = !showingSource;
    sourceBtn.classList.toggle('is-active', showingSource);
    viewport.style.display = showingSource ? 'none' : 'block';
    sourcePre.style.display = showingSource ? 'block' : 'none';
  });

  copyBtn.addEventListener('click', () => {
    void navigator.clipboard?.writeText(source).then(() => {
      copyBtn.textContent = 'Copied';
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1500);
    });
  });

  downloadBtn.addEventListener('click', () => {
    downloadSvgFile(cleanSvg, `diagram-${diagramIndex}.svg`);
  });

  fullscreenBtn.addEventListener('click', () => {
    onFullscreen?.(cleanSvg, source);
  });

  viewport.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragStartX = e.clientX - panX;
    dragStartY = e.clientY - panY;
    viewport.classList.add('is-panning');
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!isDragging) {
      return;
    }
    panX = e.clientX - dragStartX;
    panY = e.clientY - dragStartY;
    applyTransform();
  });

  const stopPan = () => {
    isDragging = false;
    viewport.classList.remove('is-panning');
  };
  viewport.addEventListener('pointerup', stopPan);
  viewport.addEventListener('pointerleave', stopPan);

  block.innerHTML = '';
  block.append(toolbar, viewport, sourcePre);
}

async function defaultLoadMermaid(): Promise<MermaidApi> {
  const mod = (await import('mermaid')) as unknown as {
    default?: MermaidApi;
  } & Partial<MermaidApi>;
  const api = mod?.default ?? (mod as MermaidApi);
  if (!api || typeof api.initialize !== 'function' || typeof api.render !== 'function') {
    throw new Error('Mermaid API failed to expose initialize/render.');
  }
  return api;
}

function decodeBase64Utf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function extractMermaidSource(block: HTMLElement): string | null {
  const b64 = block.getAttribute('data-mermaid-b64');
  if (b64) {
    try {
      const decoded = decodeBase64Utf8(b64);
      if (decoded.trim()) return decoded;
    } catch {
      // Fall back to other attributes
    }
  }
  const attr = block.getAttribute('data-mermaid-source');
  if (attr && attr.trim()) {
    return attr;
  }
  const codeEl = typeof block.querySelector === 'function'
    ? block.querySelector('pre.mermaid-source code')
    : null;
  const text = codeEl?.textContent ?? null;
  return text && text.trim() ? text : null;
}

export async function renderMermaidBlocks(
  container: HTMLElement,
  themeId: ThemeId,
  options: RenderMermaidOptions = {}
): Promise<void> {
  const blocks = Array.from(
    container.querySelectorAll<HTMLElement>('.mermaid-block')
  );
  if (blocks.length === 0 || options.signal?.aborted) {
    return;
  }

  let mermaid: MermaidApi;
  try {
    const loader = options.loadMermaid ?? defaultLoadMermaid;
    mermaid = await loader();
  } catch (err) {
    if (options.signal?.aborted) {
      return;
    }
    const msg =
      err instanceof Error ? err.message : 'Unable to load Mermaid diagram engine.';
    for (const block of blocks) {
      const source = extractMermaidSource(block) ?? '';
      renderFallback(block, source, `Mermaid engine failed to load: ${msg}`);
    }
    return;
  }

  if (options.signal?.aborted) {
    return;
  }

  const config = getMermaidThemeConfig(themeId);
  try {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: config.securityLevel,
      theme: config.theme,
      darkMode: config.darkMode,
      htmlLabels: false,
      flowchart: { htmlLabels: false },
      class: { htmlLabels: false },
      state: { htmlLabels: false },
      themeVariables: {
        ...config.themeVariables,
        ...(options.fontFamily ? { fontFamily: options.fontFamily } : {}),
      },
    });
  } catch (err) {
    if (options.signal?.aborted) {
      return;
    }
    const msg =
      err instanceof Error ? err.message : 'Unable to initialize Mermaid diagram engine.';
    for (const block of blocks) {
      const source = extractMermaidSource(block) ?? '';
      renderFallback(block, source, `Mermaid initialization failed: ${msg}`);
    }
    return;
  }

  let idx = 0;
  for (const block of blocks) {
    if (options.signal?.aborted) {
      return;
    }
    const source = extractMermaidSource(block);
    if (!source) {
      continue;
    }

    idx += 1;
    diagramCounter += 1;
    const renderId = `mermaid-svg-${diagramCounter}`;

    try {
      const { svg } = await mermaid.render(renderId, source);
      if (options.signal?.aborted) {
        return;
      }
      const cleanSvg = sanitizeMermaidSvg(svg);
      attachInteractiveDiagram(block, cleanSvg, source, idx, options.onFullscreen);
    } catch (err) {
      if (options.signal?.aborted) {
        return;
      }
      // Remove any stray error elements created in document.body by Mermaid
      const doc = typeof window !== 'undefined' ? window.document : undefined;
      const strayErr = typeof doc?.getElementById === 'function'
        ? (doc.getElementById(`d${renderId}`) ?? doc.getElementById(renderId))
        : null;
      if (strayErr && typeof (strayErr as { remove?: () => void }).remove === 'function') {
        (strayErr as { remove: () => void }).remove();
      }
      const msg = err instanceof Error ? err.message : 'Invalid Mermaid syntax';
      renderFallback(block, source, `Mermaid diagram error: ${msg}`);
    }
  }
}
