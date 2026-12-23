import DOMPurify from 'dompurify';

export interface SvgLayerMeta {
  id: string;
  label: string;
  visible: boolean;
  fill: string;
}

export interface SvgTextMeta {
  index: number;
  text: string;
  fill: string;
}

export interface LayeredCoverTemplate {
  id: string;
  name: string;
  subtitle: string;
  baseColor: string;
  accentColor: string;
  textColor: string;
}

export const COVER_TEMPLATES: LayeredCoverTemplate[] = [
  {
    id: 'emerald-rosette',
    name: 'Emerald Star Rosette',
    subtitle: 'Eight-point geometric centerpiece',
    baseColor: '#1B4D3E',
    accentColor: '#C9A45A',
    textColor: '#FAF5EA',
  },
  {
    id: 'indigo-arch',
    name: 'Andalusian Arch',
    subtitle: 'Pointed niche frame with fine filigree',
    baseColor: '#1E3446',
    accentColor: '#C8A35F',
    textColor: '#F7F3EA',
  },
  {
    id: 'amber-medallion',
    name: 'Cordoba Medallion',
    subtitle: 'Warm parchment border & central oval',
    baseColor: '#4A3122',
    accentColor: '#D6B16A',
    textColor: '#FBF6EB',
  },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapSvgLines(input: string, maxChars: number, maxLines: number): string[] {
  const words = input.trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  const usedWords = lines.join(' ').split(' ').filter(Boolean).length;
  const remainder = words.slice(usedWords).join(' ');
  if (remainder) {
    if (lines.length < maxLines) {
      lines.push(remainder);
    } else if (lines.length > 0) {
      lines[lines.length - 1] = `${lines[lines.length - 1]} ${remainder}`;
    }
  } else if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export function buildLayeredCoverSvg(params: {
  templateId: string;
  titleEn: string;
  titleAr?: string;
  author: string;
  baseColor: string;
  accentColor: string;
  textColor?: string;
}): string {
  const textColor = params.textColor ?? '#FAF5EA';
  const rawTitle = params.titleEn.trim() || 'Untitled Treatise';
  const titleAr = escapeXml((params.titleAr ?? '').trim() || 'الكتاب');
  const rawAuthor = (params.author.trim() || 'Classical Scholar').replace(/\s+/g, ' ');
  const base = escapeXml(params.baseColor);
  const accent = escapeXml(params.accentColor);

  const titleLines = wrapSvgLines(rawTitle, 19, 3);
  const titleFontSize = titleLines.some((l) => l.length > 22) ? 15.5 : 17.5;
  const titleStartY = titleLines.length === 1 ? 216 : titleLines.length === 2 ? 204 : 194;
  const titleTspans = titleLines
    .map(
      (line, idx) =>
        `<tspan x="160" dy="${idx === 0 ? 0 : 21}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const authorLines = wrapSvgLines(rawAuthor.toUpperCase(), 26, 2);
  const maxAuthorLine = authorLines.reduce((m, l) => Math.max(m, l.length), 0);
  const authorFontSize = maxAuthorLine > 36 ? 6.8 : maxAuthorLine > 28 ? 7.8 : 8.8;
  const authorStartY = authorLines.length > 1 ? 356 : 368;
  const authorTspans = authorLines
    .map(
      (line, idx) =>
        `<tspan x="160" dy="${idx === 0 ? 0 : 12.5}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const motifLayer =
    params.templateId === 'indigo-arch'
      ? `
    <g id="layer-arch" data-label="Pointed Arch" fill="none" stroke="${accent}" stroke-width="1.6">
      <path d="M72 384 L72 178 Q72 82 160 50 Q248 82 248 178 L248 384 Z" opacity="0.45"/>
      <path d="M84 374 L84 182 Q84 96 160 68 Q236 96 236 182 L236 374 Z" stroke-width="0.9" opacity="0.28"/>
    </g>`
      : params.templateId === 'amber-medallion'
      ? `
    <g id="layer-medallion" data-label="Central Medallion" fill="none" stroke="${accent}" stroke-width="1.3">
      <ellipse cx="160" cy="198" rx="96" ry="118" opacity="0.42"/>
      <ellipse cx="160" cy="198" rx="86" ry="106" opacity="0.22"/>
      <path d="M160 68 L168 78 L160 88 L152 78 Z" fill="${accent}" opacity="0.62"/>
      <path d="M160 308 L168 318 L160 328 L152 318 Z" fill="${accent}" opacity="0.62"/>
    </g>`
      : `
    <g id="layer-rosette" data-label="Star Rosette" fill="none" stroke="${accent}" stroke-width="1.2">
      <rect x="122" y="84" width="76" height="76" opacity="0.22" transform="rotate(0 160 122)"/>
      <rect x="122" y="84" width="76" height="76" opacity="0.22" transform="rotate(45 160 122)"/>
      <circle cx="160" cy="122" r="52" opacity="0.18"/>
      <circle cx="160" cy="122" r="18" opacity="0.24"/>
    </g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 440" width="320" height="440">
  <g id="layer-background" data-label="Cloth Binding">
    <rect x="0" y="0" width="320" height="440" rx="14" fill="${base}"/>
    <rect x="0" y="0" width="22" height="440" fill="#000000" opacity="0.16"/>
  </g>
  <g id="layer-border" data-label="Gold Border Frame" fill="none" stroke="${accent}">
    <rect x="26" y="22" width="272" height="396" rx="8" stroke-width="1.5" opacity="0.82"/>
    <rect x="34" y="30" width="256" height="380" rx="5" stroke-width="0.75" opacity="0.45"/>
  </g>${motifLayer}
  <g id="layer-typography" data-label="Title Typography">
    <text x="160" y="130" text-anchor="middle" fill="${accent}" font-family="Amiri, Noto Naskh Arabic, serif" font-size="24" font-weight="700">${titleAr}</text>
    <text x="160" y="${titleStartY}" text-anchor="middle" fill="${textColor}" font-family="Newsreader, Georgia, serif" font-size="${titleFontSize}" font-weight="600">${titleTspans}</text>
    <text x="160" y="${authorStartY}" text-anchor="middle" fill="${accent}" font-family="Inter, Noto Naskh Arabic, sans-serif" font-size="${authorFontSize}" letter-spacing="0.7">${authorTspans}</text>
  </g>
</svg>`;
}

export function sanitizeSvgString(rawSvg: string): string {
  if (typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function') {
    return DOMPurify.sanitize(rawSvg, { USE_PROFILES: { svg: true } });
  }
  // Safe fallback for non-DOM environments (unit tests / SSR)
  return rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '');
}

export function parseSvgLayersInBrowser(rawSvg: string): {
  layers: SvgLayerMeta[];
  texts: SvgTextMeta[];
} {
  if (typeof DOMParser === 'undefined') {
    return { layers: [], texts: [] };
  }
  const safe = sanitizeSvgString(rawSvg);
  const doc = new DOMParser().parseFromString(safe, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg) return { layers: [], texts: [] };

  const groupNodes = Array.from(svg.children).filter((el) => el.tagName.toLowerCase() === 'g');
  const layers: SvgLayerMeta[] = groupNodes.map((g, idx) => {
    const id = g.getAttribute('id') || `layer-${idx + 1}`;
    const label = g.getAttribute('data-label') || id.replace(/^layer-/, '').replace(/-/g, ' ');
    const display = g.getAttribute('display');
    const style = g.getAttribute('style') || '';
    const visible = display !== 'none' && !style.includes('display:none') && !style.includes('display: none');
    const primaryShape = g.querySelector('rect, circle, ellipse, path, polygon, text');
    const fill =
      g.getAttribute('stroke') ||
      primaryShape?.getAttribute('fill') ||
      primaryShape?.getAttribute('stroke') ||
      '#1B4D3E';
    return { id, label: label.charAt(0).toUpperCase() + label.slice(1), visible, fill };
  });

  const textNodes = Array.from(svg.querySelectorAll('text'));
  const texts: SvgTextMeta[] = textNodes.map((t, index) => {
    const tspans = Array.from(t.querySelectorAll('tspan'));
    const text =
      tspans.length > 0
        ? tspans
            .map((s) => (s.textContent ?? '').trim())
            .filter(Boolean)
            .join(' ')
        : (t.textContent ?? '');
    return {
      index,
      text,
      fill: t.getAttribute('fill') || '#FFFFFF',
    };
  });

  return { layers, texts };
}

export function mutateSvgDocument(
  rawSvg: string,
  mutator: (svg: SVGSVGElement, doc: Document) => void
): string {
  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') {
    return rawSvg;
  }
  const safe = sanitizeSvgString(rawSvg);
  const doc = new DOMParser().parseFromString(safe, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg) return rawSvg;
  mutator(svg, doc);
  return sanitizeSvgString(new XMLSerializer().serializeToString(svg));
}

export function toggleSvgLayerVisibility(rawSvg: string, layerId: string): string {
  return mutateSvgDocument(rawSvg, (svg) => {
    const group = Array.from(svg.children).find(
      (el) => el.tagName.toLowerCase() === 'g' && el.getAttribute('id') === layerId
    );
    if (!group) return;
    const isHidden = group.getAttribute('display') === 'none';
    if (isHidden) {
      group.removeAttribute('display');
    } else {
      group.setAttribute('display', 'none');
    }
  });
}

export function reorderSvgLayer(rawSvg: string, layerId: string, direction: 'up' | 'down'): string {
  return mutateSvgDocument(rawSvg, (svg) => {
    const groups = Array.from(svg.children).filter((el) => el.tagName.toLowerCase() === 'g');
    const idx = groups.findIndex((g) => g.getAttribute('id') === layerId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= groups.length) return;
    if (direction === 'up') {
      const next = groups[targetIdx];
      svg.insertBefore(groups[idx], next.nextSibling);
    } else {
      const prev = groups[targetIdx];
      svg.insertBefore(groups[idx], prev);
    }
  });
}

export function updateSvgTextCopy(rawSvg: string, textIndex: number, nextValue: string): string {
  return mutateSvgDocument(rawSvg, (svg, doc) => {
    const textNodes = Array.from(svg.querySelectorAll('text'));
    const target = textNodes[textIndex];
    if (!target) return;
    const tspans = Array.from(target.querySelectorAll('tspan'));
    if (tspans.length === 0) {
      target.textContent = nextValue;
      return;
    }
    const fontSize = parseFloat(target.getAttribute('font-size') || '16');
    const isSmall = fontSize < 12;
    const maxChars = isSmall ? 26 : 19;
    const maxLines = isSmall ? 2 : 3;
    const dy = isSmall ? 12.5 : 21;
    const x = tspans[0].getAttribute('x') || target.getAttribute('x') || '160';
    const lines = wrapSvgLines(nextValue, maxChars, maxLines);
    while (target.firstChild) target.removeChild(target.firstChild);
    lines.forEach((line, idx) => {
      const span = doc.createElementNS('http://www.w3.org/2000/svg', 'tspan');
      span.setAttribute('x', x);
      span.setAttribute('dy', String(idx === 0 ? 0 : dy));
      span.textContent = line;
      target.appendChild(span);
    });
  });
}

export function updateSvgLayerColor(rawSvg: string, layerId: string, nextColor: string): string {
  return mutateSvgDocument(rawSvg, (svg) => {
    const group = Array.from(svg.children).find(
      (el) => el.tagName.toLowerCase() === 'g' && el.getAttribute('id') === layerId
    );
    if (!group) return;
    if (group.hasAttribute('stroke') && group.getAttribute('stroke') !== 'none') {
      group.setAttribute('stroke', nextColor);
    }
    if (layerId === 'layer-background') {
      const firstRect = group.querySelector('rect');
      if (firstRect) firstRect.setAttribute('fill', nextColor);
      return;
    }
    const shapes = group.querySelectorAll('rect, circle, ellipse, path, polygon, text');
    shapes.forEach((shape) => {
      const fill = shape.getAttribute('fill');
      const stroke = shape.getAttribute('stroke');
      if (stroke && stroke !== 'none') shape.setAttribute('stroke', nextColor);
      if (fill && fill !== 'none' && fill !== '#000000') shape.setAttribute('fill', nextColor);
    });
  });
}
