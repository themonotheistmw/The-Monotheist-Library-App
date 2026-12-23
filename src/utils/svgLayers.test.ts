import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLayeredCoverSvg, sanitizeSvgString } from './svgLayers';

test('buildLayeredCoverSvg produces valid layered SVG markup with all <g> layers', () => {
  const svg = buildLayeredCoverSvg({
    templateId: 'emerald-rosette',
    titleEn: 'Tafsir Al-Mizan',
    titleAr: 'الميزان',
    author: 'Allamah Tabatabai',
    baseColor: '#1B4D3E',
    accentColor: '#C9A45A',
  });
  assert.ok(svg.includes('<svg'));
  assert.ok(svg.includes('id="layer-background"'));
  assert.ok(svg.includes('id="layer-border"'));
  assert.ok(svg.includes('id="layer-rosette"'));
  assert.ok(svg.includes('id="layer-typography"'));
  assert.ok(svg.includes('Tafsir Al-Mizan'));
  assert.ok(svg.includes('الميزان'));
});

test('buildLayeredCoverSvg escapes special XML characters in titles', () => {
  const svg = buildLayeredCoverSvg({
    templateId: 'indigo-arch',
    titleEn: 'Faith & Reason <Vol 1>',
    author: 'Author "A"',
    baseColor: '#1E3446',
    accentColor: '#C8A35F',
  });
  assert.ok(svg.includes('Faith &amp; Reason'));
  assert.ok(svg.includes('&lt;Vol'));
  assert.ok(svg.includes('1&gt;'));
  assert.ok(svg.includes('&quot;A&quot;'));
  assert.ok(!svg.includes('<Vol 1>'));
});

test('sanitizeSvgString removes inline script tags', () => {
  const dirty = '<svg><script>alert(1)</script><g id="layer-1" onclick="evil()"></g></svg>';
  const cleaned = sanitizeSvgString(dirty);
  assert.ok(!cleaned.includes('<script'));
  assert.ok(!cleaned.includes('onclick='));
});
