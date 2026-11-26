import DOMPurify from 'dompurify';
import type { ThemeId } from '../../../src/shared/ipc';
import { getMermaidThemeConfig } from '../themes/themes';

let diagramCounter = 0;

export async function renderMermaidBlocks(
  container: HTMLElement,
  themeId: ThemeId
): Promise<void> {
  const blocks = Array.from(
    container.querySelectorAll<HTMLElement>('.mermaid-block[data-mermaid-source]')
  );
  if (blocks.length === 0) {
    return;
  }

  const mermaidMod = await import('mermaid');
  const mermaid = mermaidMod.default;
  const config = getMermaidThemeConfig(themeId);

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: config.securityLevel,
    theme: config.theme,
    darkMode: config.darkMode,
    themeVariables: config.themeVariables,
  });

  for (const block of blocks) {
    const source = block.getAttribute('data-mermaid-source');
    if (!source) {
      continue;
    }

    diagramCounter += 1;
    const renderId = `mermaid-svg-${diagramCounter}`;

    try {
      const { svg } = await mermaid.render(renderId, source);
      const cleanSvg = DOMPurify.sanitize(svg, {
        USE_PROFILES: { svg: true, svgFilters: true },
      });
      block.innerHTML = `<div class="mermaid-svg-wrap">${cleanSvg}</div>`;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid Mermaid syntax';
      const pre = window.document.createElement('pre');
      pre.className = 'mermaid-source';
      const code = window.document.createElement('code');
      code.textContent = source;
      pre.appendChild(code);

      const notice = window.document.createElement('div');
      notice.className = 'mermaid-error';
      notice.textContent = `Mermaid diagram fallback: ${msg}`;

      block.innerHTML = '';
      block.appendChild(notice);
      block.appendChild(pre);
    }
  }
}
