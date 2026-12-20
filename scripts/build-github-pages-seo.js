#!/usr/bin/env node
'use strict';

// Render the SEO pages normally provided by api/bijbel-seo.js into plain files
// so GitHub Pages can serve them without Vercel rewrites or functions.
const fs = require('fs');
const path = require('path');
const renderSeo = require('../api/bijbel-seo.js');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://deonlinebijbel.nl';
const urls = new Set();
const legacyAliases = new Map([
  ['/onderwerpen/opruiing-hoe-gestraft', '/onderwerpen/opruiing/'],
]);

function addUrl(raw) {
  try {
    const u = new URL(raw, SITE);
    if (u.origin !== SITE) return;
    const pathname = decodeURI(u.pathname).replace(/\/+/g, '/');
    if (pathname === '/' || pathname.startsWith('/api/')) return;
    urls.add(pathname);
  } catch {}
}

for (const name of ['sitemap.xml', 'sitemap-vragen.xml', 'sitemap-onderwerpen.xml']) {
  const file = path.join(ROOT, name);
  if (!fs.existsSync(file)) continue;
  const xml = fs.readFileSync(file, 'utf8');
  for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/g)) addUrl(match[1]);
}

const bible = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sv.json'), 'utf8'));
const byCode = new Map(bible.map((b) => [b.code, slugify(b.name)]));
const verseRefs = [];

function slugify(name) {
  return String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Every topic reference is also a public verse URL. Generate these paths even
// when they are not explicitly listed in a sitemap (topic pages link to them).
const topicDir = path.join(ROOT, 'data/topics/seo');
if (fs.existsSync(topicDir)) {
  for (const file of fs.readdirSync(topicDir)) {
    if (!/^[a-z0-9]\.json$/i.test(file)) continue;
    let shard;
    try { shard = JSON.parse(fs.readFileSync(path.join(topicDir, file), 'utf8')); } catch { continue; }
    for (const topic of Object.values(shard)) {
      for (const ref of topic.r || []) verseRefs.push(ref);
    }
  }
}

// Add all single-verse paths so each Bible verse has a stable, crawlable page.
for (const book of bible) {
  const slug = byCode.get(book.code);
  book.chapters.forEach((chapter, i) => {
    chapter.v.forEach((_, vi) => urls.add(`/${slug}/${i + 1}/${vi + 1}`));
  });
}

// Add ranges referenced by topics.
for (const [code, chapter, start, end] of verseRefs) {
  const slug = byCode.get(code);
  if (slug) urls.add(`/${slug}/${chapter}/${start === end ? start : `${start}-${end}`}`);
}

function fileForRoute(route) {
  const clean = route.replace(/^\/+|\/+$/g, '');
  return path.join(ROOT, clean, 'index.html');
}

function render(route) {
  return new Promise((resolve) => {
    const headers = {};
    let body = '';
    const res = {
      statusCode: 200,
      setHeader(k, v) { headers[String(k).toLowerCase()] = String(v); },
      end(html) { body = String(html || ''); resolve({ status: this.statusCode, headers, body }); },
    };
    const req = {
      url: route,
      headers: { 'user-agent': 'Googlebot Static GitHub Pages Generator' },
      query: { seo_path: route.replace(/^\/+|\/+$/g, '') },
    };
    Promise.resolve(renderSeo(req, res)).catch(() => resolve({ status: 500, headers, body }));
  });
}

function escapeRx(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function normalizeSitemaps() {
  for (const name of ['sitemap.xml', 'sitemap-vragen.xml', 'sitemap-onderwerpen.xml']) {
    const file = path.join(ROOT, name);
    if (!fs.existsSync(file)) continue;
    const xml = fs.readFileSync(file, 'utf8').replace(/<loc>(.*?)<\/loc>/g, (tag, raw) => {
      try {
        const u = new URL(raw, SITE);
        if (u.origin === SITE && !u.pathname.endsWith('/')) u.pathname += '/';
        return `<loc>${u.toString()}</loc>`;
      } catch { return tag; }
    });
    fs.writeFileSync(file, xml);
  }
}

(async () => {
  let written = 0;
  let skipped = 0;
  let failed = 0;
  for (const route of urls) {
    // Keep only routes whose dynamic pages are implemented by the SEO renderer.
    const parts = route.split('/').filter(Boolean);
    const isTopic = parts.length === 2 && parts[0] === 'onderwerpen';
    const isVerse = parts.length === 3 && /^\d+$/.test(parts[1]) && /^\d+(?:-\d+)?$/.test(parts[2]);
    const versionSlugs = new Set(['herziene-statenvertaling', 'nbg-1951', 'king-james-nederlands']);
    const isVersion = parts.length >= 2 && parts.length <= 3 && versionSlugs.has(parts[0]);
    if (!isTopic && !isVerse && !isVersion) continue;

    const out = fileForRoute(route);
    if (fs.existsSync(out)) { skipped++; continue; }
    const result = await render(route);
    if (result.status !== 200 || !result.body.includes('<html')) {
      failed++;
      console.warn(`Skipped route that did not render as a page: ${route} (${result.status})`);
      continue;
    }

    let html = result.body;
    const canonicalPath = route.endsWith('/') ? route : route + '/';
    const exactUrl = new RegExp(escapeRx(SITE + route) + '(?=["?#])', 'g');
    html = html.replace(exactUrl, SITE + canonicalPath);
    if (/noindex/i.test(result.headers['x-robots-tag'] || '')) {
      html = html.replace('</head>', '<meta name="robots" content="noindex, follow">\n</head>');
    }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
    written++;
    if (written % 1000 === 0) console.log(`Generated ${written} pages…`);
  }
  for (const [alias, target] of legacyAliases) {
    const targetFile = fileForRoute(target);
    const aliasFile = fileForRoute(alias);
    if (!fs.existsSync(targetFile) || fs.existsSync(aliasFile)) continue;
    const targetUrl = SITE + target;
    const html = fs.readFileSync(targetFile, 'utf8')
      .replace(/<title>[^<]*<\/title>/, '<title>Opruiing — Bijbelteksten | De Bijbel Online</title>')
      .replace(/<h1[^>]*>[^<]*<\/h1>/, '<h1>Opruiing</h1>')
      .replace(/(<link rel="canonical" href=")[^"]+("\s*\/?>)/, `$1${targetUrl}$2`)
      .replace(/(<meta property="og:url" content=")[^"]+("\s*\/?>)/, `$1${targetUrl}$2`);
    fs.mkdirSync(path.dirname(aliasFile), { recursive: true });
    fs.writeFileSync(aliasFile, html);
    written++;
  }
  normalizeSitemaps();
  console.log(`GitHub Pages SEO build complete: ${written} generated, ${skipped} already present, ${failed} failed.`);
  if (failed) process.exitCode = 1;
})().catch((err) => { console.error(err); process.exitCode = 1; });
