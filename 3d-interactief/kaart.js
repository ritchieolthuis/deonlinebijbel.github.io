/* De Bijbel op de kaart: every event of the site's own timeline on a 3D globe or a flat map.
 * Data: data/kaart.json (built by bron/bouw.py). Library: MapLibre GL (vendor/, BSD). Map tiles: OpenFreeMap (free, no key). */
import * as ml from './vendor/maplibre-gl.mjs';
import { plekIn, persIn } from './plaatsnaam.js?v=25e1d4901c';
ml.setWorkerUrl(new URL('./vendor/maplibre-gl-worker.mjs', import.meta.url).href);

/* ---------- language, storage, helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
const Q = new URLSearchParams(location.search);
let EN = (() => { const l = (Q.get('lang') || Q.get('locale') || '').toLowerCase(); return l ? l === 'en' : (ls.get('bible-locale') || '').toLowerCase().startsWith('en'); })();
const T = (nl, en) => EN ? en : nl, L = () => EN ? 1 : 0;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nrm = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9:]+/g, ' ').trim();
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = () => innerWidth < 768 && innerHeight > 520;
const signedIn = () => { try { return !!localStorage.getItem('bible-auth-v1'); } catch { return false; } };
let set = { flat: false, borders: true, all: true, relief: true, spin: true, web: false, stam: false, orde: false, light: 'dag', hour: 14 };
try { Object.assign(set, JSON.parse(ls.get('onk-3dkaart') || '{}')); } catch { }
if (still) set.spin = false;
const save = () => ls.set('onk-3dkaart', JSON.stringify(set));
const I = {
  uit: '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>', zoek: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', min: '<path d="M5 12h14"/>',
  tand: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8l1.6 2.6 3-.6.6 3 2.6 1.6-1.6 2.6 1.6 2.6-2.6 1.6-.6 3-3-.6L12 21.2l-1.6-2.6-3 .6-.6-3-2.6-1.6L5.800 12 4.200 9.400l2.600-1.600.6-3 3 .6z"/>',
  bol: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.600 6 3.600 9s-.6 6-3.600 9c-3-3-3.600-6-3.600-9s.6-6 3.600-9z"/>', kompas: '<path d="M12 3l4 9H8z" fill="currentColor"/><path d="M12 21l4-9H8z"/>',
  speel: '<path d="M8 5.500v13l11-6.500z"/>', pauze: '<path d="M8 5v14M16 5v14" stroke-width="3.500"/>', vor: '<path d="M15 6l-6 6 6 6"/>', vol: '<path d="M9 6l6 6-6 6"/>',
  boek: '<path d="M12 6.500C10 5 7 4.500 3.500 4.800V18c3.500-.3 6.500.2 8.500 1.700 2-1.500 5-2 8.500-1.700V4.800C17 4.500 14 5 12 6.500zM12 6.500v13.200"/>', pin: '<path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  weg: '<circle cx="6" cy="18" r="2.500"/><circle cx="18" cy="6" r="2.500"/><path d="M8.500 18H15a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h6.500" transform="translate(0 1)"/>', stam: '<circle cx="12" cy="5" r="2.500"/><circle cx="6" cy="19" r="2.500"/><circle cx="18" cy="19" r="2.500"/><path d="M12 7.500V12M6 16.500V12h12v4.500"/>', lijn: '<path d="M3 12h18M7 12V7M12 12v5M17 12V7"/>', ster: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', zon: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.100 17.100l1.400 1.400M5.500 18.500l1.400-1.400M17.100 6.900l1.400-1.400"/>', maan: '<path d="M20 14.200A8.300 8.300 0 0 1 9.800 4 8.300 8.300 0 1 0 20 14.200z"/>', aarde: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.300 6.400-3.900 9c-2.600-2.600-3.900-5.600-3.900-9S9.400 5.600 12 3z"/>', web: '<circle cx="5.500" cy="7" r="2.200"/><circle cx="18.500" cy="7" r="2.200"/><circle cx="12" cy="18" r="2.200"/><path d="M7.700 7h8.600M6.700 9l4.200 7M17.300 9l-4.200 7"/>', groot: '<path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3"/>', klok: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', husel: '<path d="M4 7h3.500c3.500 0 5.500 10 9 10H20M4 17h3.500c1.400 0 2.500-1.500 3.500-3.500M13 9.500C14 8 15 7 16.500 7H20M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/>', pijl: '<path d="M5 12h14M13 6l6 6-6 6"/>', stap: '<path d="M5 5v11a3 3 0 0 0 3 3h11M9 9h10M9 14h10"/><circle cx="5" cy="5" r="1.500"/>', filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', mens: '<circle cx="12" cy="8" r="3.600"/><path d="M5 20c.6-4 3.300-6 7-6s6.400 2 7 6"/>', thema: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.500" cy="6" r="1"/><circle cx="4.500" cy="12" r="1"/><circle cx="4.500" cy="18" r="1"/>', tijd: '<path d="M4 12h16M6.500 9v6M12 9v6M17.500 9v6"/>'
};
const ic = (n, c = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${c}>${I[n]}</svg>`;

/* ---------- data ---------- */
let D, E, P, B, M, H, S = [], siteOf = [], byBook = [], evP = [], evM = [];
const N = { all: 0, ot: 39 };
function prep() {
  B = D.books; P = D.places; E = D.events; M = D.people; H = D.themes; evM = E.map(() => []); M.forEach((m, i) => m[5].forEach(e => evM[e].push(i)));
  byBook = B.map(() => []); evP = P.map(() => []);
  E.forEach((e, i) => { byBook[e[0]].push(i); e[7].forEach(p => evP[p].push(i)); });
  // places with (almost) the same position share one pin
  const m = new Map();
  P.forEach((p, i) => { const k = p[2].toFixed(3) + ',' + p[3].toFixed(3); if (!m.has(k)) { m.set(k, S.length); S.push({ c: [p[2], p[3]], p: [] }); } siteOf[i] = m.get(k); S[m.get(k)].p.push(i); });
  S.forEach(s => { s.p.sort((a, b) => evP[b].length - evP[a].length || P[b][7].length - P[a][7].length); s.main = s.p[0]; s.ev = [...new Set(s.p.flatMap(p => evP[p]))].sort((a, b) => a - b); s.n = s.p.reduce((a, p) => a + P[p][7].length, 0); });
}
const bn = b => B[b][1 + L()], pn = p => P[p][L()], et = i => E[i][4 + L()];
const span = r => r.map(([c, a, z], k) => (k && r[k - 1][0] === c ? '' : c + ':') + (a === z ? a : a + '-' + z)).join(', ');
/* verse numbers: the data uses the numbers of the Statenvertaling; D.num gives the numbers of the other translations */
const IV = {}, RG = {}, inv = v => { if (IV[v]) return IV[v]; const o = IV[v] = {}, t = D.num[v] || {}; for (const k in t) { const [b, c] = k.split('.'); for (const n in t[k]) if (t[k][n]) (o[b + '.' + t[k][n].join('.')] ||= []).push([+c, +n]); } return o; };
function vn(b, c, n) { if (ver === 'sv') return [[c, n]]; const k = B[b][0], r = (inv(ver)[`${k}.${c}.${n}`] || []).slice(), t = (D.num[ver] || {})[k + '.' + c]; if (!t || !(n in t)) r.push([c, n]); return r.sort((x, y) => x[0] - y[0] || x[1] - y[1]); }
function v1(b, c, n) { const d = B[b][0] === 'PSA' ? 1 : -1; for (const s of [d, -d]) for (let k = n; k > 0 && k <= B[b][4][c - 1]; k += s) { const r = vn(b, c, k); if (r.length) return r[0]; } return [c, n]; }   // a psalm title or merged verse gets the verse next to it
const vl = (b, c, n) => v1(b, c, n).join(':'), naarSv = (b, c, n) => ((D.num[ver] || {})[B[b][0] + '.' + c] || {})[n] || [c, n];
function rg(i) { if (ver === 'sv') return E[i][6]; const m = RG[ver] ||= {}; if (m[i]) return m[i]; const o = []; for (const [c, a, z] of E[i][6]) for (let n = a; n <= z; n++) o.push(...vn(E[i][0], c, n)); o.sort((x, y) => x[0] - y[0] || x[1] - y[1]); const r = []; for (const [c, n] of o) { const l = r[r.length - 1]; if (l && l[0] === c && n <= l[2] + 1) l[2] = Math.max(l[2], n); else r.push([c, n, n]); } return m[i] = r.length ? r : E[i][6]; }
function ref(i) { const e = E[i], r = rg(i); if (r.length > 1 && r[0][0] !== r[r.length - 1][0]) { const f = r[0], l = r[r.length - 1]; return `${bn(e[0])} ${f[0]}:${f[1]} ${T('tot', 'to')} ${l[0]}:${l[2]}`; } return bn(e[0]) + ' ' + span(r); }
const where = i => E[i][7].length ? E[i][7].slice(0, 3).map(pn).join(', ') + (E[i][7].length > 3 ? '…' : '') : T('Geen plaats vermeld', 'No place mentioned');
const nVers = i => E[i][6].reduce((a, r) => a + r[2] - r[1] + 1, 0);
const evsAt = (b, c, v) => byBook[b].filter(i => E[i][6].some(r => r[0] === c && v >= r[1] && v <= r[2])).sort((a, b) => nVers(a) - nVers(b));   // the most precise event first
const evAt = (b, c, v) => evsAt(b, c, v)[0], par = i => E[i][11] >= 0 ? E[i][11] : i, moments = i => { const o = []; for (let k = i + 1; k < E.length && E[k][11] === i; k++) o.push(k); return o; };
const km = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }, nf = n => Math.round(n).toLocaleString(EN ? 'en-GB' : 'nl-NL');

/* ---------- map ---------- */
let map, ready = false, cur = -1, curSite = -1, route = null, filter = null, list = [], view = { tab: 'e' }, timer = 0, spinning = false;
const FC = f => ({ type: 'FeatureCollection', features: f }), F = (g, c, p = {}) => ({ type: 'Feature', geometry: { type: g, coordinates: c }, properties: p });
function arc(a, b) { // great circle
  const r = Math.PI / 180, v = ([x, y]) => [Math.cos(y * r) * Math.cos(x * r), Math.cos(y * r) * Math.sin(x * r), Math.sin(y * r)], p = v(a), q = v(b), d = Math.acos(Math.min(1, Math.max(-1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
  if (d < 1e-5) return [a, b]; const n = Math.max(2, Math.min(64, Math.ceil(d / r * 2))), o = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin((1 - t) * d) / Math.sin(d), u = Math.sin(t * d) / Math.sin(d), w = p.map((x, k) => s * x + u * q[k]); o.push([Math.atan2(w[1], w[0]) / r, Math.atan2(w[2], Math.hypot(w[0], w[1])) / r]); } return o;
}
function pinImg(c1, c2, c3, book, stip) {
  const k = 3, w = 40 * k, h = 50 * k, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(k, k);
  const path = () => { x.beginPath(); x.arc(20, 19, 14, Math.PI * .84, Math.PI * .16); x.bezierCurveTo(30, 32, 23.500, 36.500, 21.600, 42.300); x.quadraticCurveTo(20, 45.500, 18.400, 42.300); x.bezierCurveTo(16.500, 36.500, 10, 32, 6.700, 25.700); x.closePath(); };
  x.shadowColor = 'rgba(18,52,70,.34)'; x.shadowBlur = 9; x.shadowOffsetY = 5; path(); const g = x.createLinearGradient(8, 5, 30, 40); g.addColorStop(0, c1); g.addColorStop(.55, c2); g.addColorStop(1, c3); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent';
  x.save(); path(); x.clip(); const l = x.createRadialGradient(14, 8, 0, 14, 8, 17); l.addColorStop(0, 'rgba(255,255,255,.42)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, 40, 50); x.restore();
  path(); x.strokeStyle = 'rgba(255,255,255,.88)'; x.lineWidth = 1.300; x.stroke();
  if (book) { x.translate(11.600, 10.800); x.scale(.7, .7); x.strokeStyle = book; x.lineWidth = 1.900; x.lineJoin = x.lineCap = 'round'; x.stroke(new Path2D('M12 6.500C10 5 7 4.500 3.500 4.800V18c3.500-.3 6.500.2 8.500 1.700 2-1.500 5-2 8.500-1.700V4.800C17 4.500 14 5 12 6.500zM12 6.500v13.200')); }
  if (stip) { x.fillStyle = stip; x.beginPath(); x.arc(20, 19, 4.600, 0, 7); x.fill(); }
  return x.getImageData(0, 0, w, h);
}
const nightCanvas = document.createElement('canvas'); nightCanvas.width = nightCanvas.height = 256; nightCanvas.getContext('2d').clearRect(0, 0, 1, 1);
const SEA = '#9ccff5', LAND = '#eef3e6';
function style() {
  const z = (...a) => ['interpolate', ['linear'], ['zoom'], ...a], V = { source: 'v' };
  return {
    version: 8, projection: { type: set.flat ? 'mercator' : 'globe' }, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sky: { 'atmosphere-blend': 0 },
    sources: {
      land: { type: 'geojson', data: new URL('data/land.json?v=25e1d4901c', location.href).href },
      ne: { type: 'raster', tiles: ['https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 6 },
      v: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      dem: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12, attribution: 'Terrain Tiles' },
      dem2: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12 },
      sites: { type: 'geojson', data: FC([]), attribution: '<a href="https://www.openbible.info/geo/" target="_blank" rel="noopener">OpenBible.info</a> (CC BY)' },
      places: { type: 'geojson', data: FC([]) }, lines: { type: 'geojson', data: FC([]), lineMetrics: true }, stops: { type: 'geojson', data: FC([]) }, sel: { type: 'geojson', data: FC([]) }, web: { type: 'geojson', data: FC([]) }, ends: { type: 'geojson', data: FC([]) }, reis: { type: 'geojson', data: FC([]) }, stam: { type: 'geojson', data: FC([]) }, stamnaam: { type: 'geojson', data: FC([]) }, nacht: { type: 'canvas', canvas: nightCanvas, animate: true, coordinates: [[-180, 85.0511], [180, 85.0511], [180, -85.0511], [-180, -85.0511]] }
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': z(6, SEA, 7.500, LAND) } },
      { id: 'land', type: 'fill', source: 'land', maxzoom: 8, paint: { 'fill-color': LAND, 'fill-antialias': true, 'fill-opacity': z(7, 1, 8, 0) } },
      { id: 'ne', type: 'raster', source: 'ne', maxzoom: 9, paint: { 'raster-opacity': z(0, .78, 5, .7, 9, 0), 'raster-saturation': .12, 'raster-brightness-min': .22, 'raster-contrast': -.05, 'raster-fade-duration': 200 } },
      { id: 'ice', type: 'fill', ...V, 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'ice'], paint: { 'fill-color': '#fff', 'fill-opacity': .8 } },
      { id: 'zand', type: 'fill', ...V, 'source-layer': 'landcover', minzoom: 7, filter: ['==', ['get', 'class'], 'sand'], paint: { 'fill-color': '#f6efdc', 'fill-opacity': .8 } },
      { id: 'groen', type: 'fill', ...V, 'source-layer': 'landcover', minzoom: 7, filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass', 'farmland']]], paint: { 'fill-color': '#cfe5b8', 'fill-opacity': z(7, 0, 9, .55) } },
      { id: 'schaduw', type: 'hillshade', source: 'dem2', minzoom: 4, layout: { visibility: set.relief ? 'visible' : 'none' }, paint: { 'hillshade-exaggeration': z(4, .15, 8, .42, 13, .3), 'hillshade-shadow-color': '#7d8b6b', 'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#b9c3a4' } },
      { id: 'water', type: 'fill', ...V, 'source-layer': 'water', paint: { 'fill-color': z(0, SEA, 8, '#a9d6f7'), 'fill-opacity': z(0, .55, 5, .8, 7, 1) } },
      { id: 'rivier', type: 'line', ...V, 'source-layer': 'waterway', minzoom: 4, filter: ['in', ['get', 'class'], ['literal', ['river', 'canal', 'stream']]], paint: { 'line-color': '#86c0ea', 'line-width': z(4, .6, 9, 1.400, 14, 3) } },
      { id: 'wegen', type: 'line', ...V, 'source-layer': 'transportation', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']]], paint: { 'line-color': '#fff', 'line-width': z(11, .8, 16, 5), 'line-opacity': .9 } },
      { id: 'straat', type: 'line', ...V, 'source-layer': 'transportation', minzoom: 14, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'path', 'track']]], paint: { 'line-color': '#fff', 'line-width': z(14, .6, 18, 5) } },
      { id: 'huis', type: 'fill', ...V, 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': '#dcdccf', 'fill-opacity': .8 } },
      { id: 'grens', type: 'line', ...V, 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], layout: { visibility: set.borders ? 'visible' : 'none' }, paint: { 'line-color': '#8fae9b', 'line-width': z(1, .5, 6, 1.200), 'line-opacity': .75, 'line-dasharray': [4, 1.500] } },
      { id: 'landnaam', type: 'symbol', ...V, 'source-layer': 'place', minzoom: 3, maxzoom: 7, filter: ['==', ['get', 'class'], 'country'], layout: { visibility: set.borders ? 'visible' : 'none', 'text-field': '', 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-letter-spacing': .12 }, paint: { 'text-color': '#6f8a7c', 'text-halo-color': 'rgba(255,255,255,.75)', 'text-halo-width': 1.200 } },
      { id: 'nacht', type: 'raster', source: 'nacht', paint: { 'raster-opacity': 0, 'raster-fade-duration': 0, 'raster-opacity-transition': { duration: 600 } } },
      { id: 'lichtjes', type: 'circle', source: 'places', paint: { 'circle-radius': z(0, 2.200, 6, 5, 10, 9), 'circle-color': '#ffe9a0', 'circle-blur': 1, 'circle-opacity': 0, 'circle-opacity-transition': { duration: 900 } } },
      { id: 'webgloed', type: 'line', source: 'web', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#4cc3fa', 'line-width': z(1, 3, 6, 6), 'line-blur': 5, 'line-opacity': .2 } },
      { id: 'web', type: 'line', source: 'web', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#1597dc', 'line-width': ['interpolate', ['linear'], ['get', 'w'], 1, .7, 8, 2], 'line-blur': .4, 'line-opacity': ['interpolate', ['linear'], ['get', 'w'], 1, .3, 8, .75] } },
      { id: 'xgloed', type: 'line', source: 'lines', filter: ['==', ['get', 'k'], 'x'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#7fd4fb', 'line-width': 9, 'line-blur': 8, 'line-opacity': .5 } },
      { id: 'lijnx', type: 'line', source: 'lines', filter: ['==', ['get', 'k'], 'x'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1597dc', 'line-width': 2.200, 'line-blur': .3, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'rgba(125,185,40,.95)', .25, 'rgba(76,195,250,.95)', 1, 'rgba(21,151,220,.8)'] } },
      { id: 'lijn0', type: 'line', source: 'lines', filter: ['==', ['get', 'k'], 'r'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 10, 'line-opacity': .75, 'line-blur': 5 } },
      { id: 'lijn', type: 'line', source: 'lines', filter: ['==', ['get', 'k'], 'r'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#29546c', 'line-width': 3.600, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#7fd4fb', .45, '#2f8fc0', 1, '#29546c'] } },
      { id: 'stam', type: 'circle', source: 'stam', layout: { visibility: set.stam ? 'visible' : 'none' }, paint: { 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 5, 5, 11, 320], 'circle-color': ['get', 'kl'], 'circle-blur': .75, 'circle-opacity': .38 } },
      { id: 'eind', type: 'circle', source: 'ends', paint: { 'circle-radius': 5.500, 'circle-color': '#4cc3fa', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.800 } },
      { id: 'stip', type: 'circle', source: 'places', minzoom: 6.400, layout: { visibility: set.all ? 'visible' : 'none' }, paint: { 'circle-radius': z(5, 2, 9, 4.500), 'circle-color': ['case', ['==', ['get', 'l'], 1], '#ffd21f', '#fff'], 'circle-stroke-color': ['case', ['==', ['get', 'l'], 1], '#b98600', '#4cb6ea'], 'circle-stroke-width': z(5, 1, 9, 1.800), 'circle-opacity': z(6.400, 0, 7.200, 1), 'circle-stroke-opacity': z(6.400, 0, 7.200, 1) } },
      { id: 'stipnaam', type: 'symbol', source: 'places', minzoom: 7.200, layout: { visibility: set.all ? 'visible' : 'none', 'text-field': ['get', 'nm'], 'text-font': ['Noto Sans Regular'], 'text-size': z(7, 10.500, 11, 12.500), 'text-offset': [0, .75], 'text-anchor': 'top', 'symbol-sort-key': ['-', 0, ['get', 'n']] }, paint: { 'text-color': '#37505d', 'text-halo-color': 'rgba(255,255,255,.92)', 'text-halo-width': 1.400 } },
      { id: 'stamnaam', type: 'symbol', source: 'stamnaam', minzoom: 5.500, maxzoom: 10.500, layout: { visibility: set.stam ? 'visible' : 'none', 'text-field': ['get', 'nm'], 'text-font': ['Noto Sans Bold'], 'text-size': z(6, 9, 9, 18), 'text-transform': 'uppercase', 'text-letter-spacing': .14, 'text-max-width': 9, 'text-allow-overlap': true }, paint: { 'text-color': ['get', 'kl'], 'text-halo-color': 'rgba(255,255,255,.95)', 'text-halo-width': 2 } },
      { id: 'pin', type: 'symbol', source: 'sites', layout: { 'icon-image': ['get', 'im'], 'icon-anchor': 'bottom', 'icon-offset': [0, 5], 'icon-size': ['interpolate', ['linear'], ['get', 'n'], 1, .86, 40, 1.020, 400, 1.260], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'text-field': ['get', 's'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['get', 'n'], 1, 11, 40, 12, 400, 13], 'text-offset': ['interpolate', ['linear'], ['get', 'n'], 1, ['literal', [0, -2.060]], 40, ['literal', [0, -2.230]], 400, ['literal', [0, -2.550]]], 'text-allow-overlap': true, 'text-ignore-placement': true, 'symbol-sort-key': ['get', 'n'], 'symbol-z-order': 'source' }, paint: { 'text-color': ['case', ['==', ['get', 'l'], 1], '#4a3700', '#fff'] } },
      { id: 'pinnaam', type: 'symbol', source: 'sites', minzoom: 2.600, layout: { 'text-field': ['get', 'nm'], 'text-font': ['Noto Sans Regular'], 'text-size': 12.500, 'text-anchor': 'top', 'text-offset': [0, .2], 'text-optional': true, 'text-padding': 5, 'symbol-sort-key': ['-', 0, ['+', ['get', 'n'], ['coalesce', ['get', 'lv'], 0]]] }, paint: { 'text-color': '#1d3b4a', 'text-halo-color': 'rgba(255,255,255,.9)', 'text-halo-width': 1.500, 'text-halo-blur': .8 } },
      { id: 'eindnaam', type: 'symbol', source: 'ends', layout: { 'text-field': ['get', 'nm'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-variable-anchor': ['top', 'bottom', 'right', 'left'], 'text-radial-offset': .8, 'text-max-width': 11 }, paint: { 'text-color': '#1d3b4a', 'text-halo-color': 'rgba(255,255,255,.9)', 'text-halo-width': 1.500, 'text-halo-blur': .8 } },
      { id: 'halte', type: 'circle', source: 'stops', paint: { 'circle-radius': ['case', ['get', 'on'], 13, 10.500], 'circle-color': ['case', ['get', 'on'], '#a6d92a', '#29546c'], 'circle-stroke-color': 'rgba(255,255,255,.92)', 'circle-stroke-width': 1.600 } },
      { id: 'haltenr', type: 'symbol', source: 'stops', layout: { 'text-field': ['get', 'nr'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': ['case', ['get', 'on'], '#17364a', '#fff'] } },
      { id: 'reisgloed', type: 'circle', source: 'reis', paint: { 'circle-radius': 18, 'circle-color': '#ffe45c', 'circle-blur': 1, 'circle-opacity': .9 } },
      { id: 'reis', type: 'circle', source: 'reis', paint: { 'circle-radius': 6.500, 'circle-color': '#ffdc1e', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } },
      { id: 'haltenaam', type: 'symbol', source: 'stops', layout: { 'text-field': ['get', 'nm'], 'text-font': ['Noto Sans Regular'], 'text-size': 12.500, 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': 1.200, 'text-justify': 'auto' }, paint: { 'text-color': '#1d2b33', 'text-halo-color': 'rgba(255,255,255,.95)', 'text-halo-width': 1.700 } },
      { id: 'selring', type: 'circle', source: 'sel', paint: { 'circle-radius': 20, 'circle-color': '#b6e63c', 'circle-blur': .9, 'circle-opacity': .75 } },
      { id: 'selpin', type: 'symbol', source: 'sel', layout: { 'icon-image': 'pinkies', 'icon-anchor': 'bottom', 'icon-size': 1.250, 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'text-field': ['get', 'nm'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-anchor': 'top', 'icon-offset': [0, 5], 'text-offset': [0, .5], 'text-allow-overlap': true }, paint: { 'text-color': '#1d2b33', 'text-halo-color': 'rgba(255,255,255,.95)', 'text-halo-width': 1.800, 'text-halo-blur': .6 } }
    ]
  };
}
const basePad = () => { const b = innerHeight <= 520 ? 0 : $('#onder').offsetHeight || 90; return { top: small() ? 40 : 0, bottom: b, left: 0, right: 0 }; };
let home = true, extra = 0, film = false;   // the whole globe is in view: keep it fitting when the window changes
const baseZoom = () => { const h = $('#veld').clientHeight, w = $('#veld').clientWidth, r = Math.min((h - basePad().bottom - basePad().top) * .5, w * .45); return Math.log2(r * .86 * 2 * Math.PI * Math.cos(24 * Math.PI / 180) / 512); };
/* opening: the pin with all events is in view from the first moment (never the empty back of the globe); the globe comes closer and turns to the right, as the earth does (west to east), to the Middle East; then it sways there slowly, first to the right */
const HART = [37.500, 29], VER = { lng: 34, lat: 18, get z() { return Math.min(-1.250, -.080 - baseZoom()); } }, DICHT = .75;
function opening() {
  film = true; extra = DICHT; let t0 = 0, u = 0; const f = t => {
    if (!film) return; if (t0 && !document.hidden) u = Math.min(1, u + Math.min(50, t - t0) / 4400); t0 = t;
    const e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2, z = 1 - (1 - u) ** 2.600, o = z * .45 + e * .55;
    map.jumpTo({ center: [HART[0] + VER.lng * (1 - o), HART[1] + (VER.lat - HART[1]) * (1 - o)], zoom: baseZoom() + VER.z * (1 - e) + DICHT * e });
    if (u < 1) return requestAnimationFrame(f); film = false; spin(true);
  }; requestAnimationFrame(f);
}
function start() {
  const op = set.spin && !set.flat && !still && !location.hash;
  map = new ml.Map({ container: 'kaart', style: style(), center: op ? [HART[0] + VER.lng, VER.lat] : [35.200, 24], zoom: baseZoom() + (op ? VER.z : 0), minZoom: 0, maxZoom: 17, maxPitch: 75, attributionControl: false, renderWorldCopies: true, fadeDuration: 150, canvasContextAttributes: { antialias: true } });
  window.__kaart = map; map.setPadding(basePad()); map.on('resize', () => { if (home) map.jumpTo({ zoom: set.flat ? Math.max(1.200, Math.log2(innerWidth / 512)) : baseZoom() + extra, padding: basePad() }); else map.setPadding(basePad()); });
  map.addControl(new ml.AttributionControl({ compact: true }), 'bottom-right');
  map.on('style.load', () => { const DK = ['#4a7f9b', '#29546c', '#1c4559'], LB = ['#4cc3fa', '#1597dc', '#0a78b8'], GR = ['#d9f56a', '#a6d92a', '#7db928']; map.addImage('pin', pinImg(...DK), { pixelRatio: 3 }); const GL = ['#ffeb7a', '#ffd21f', '#e5a800']; map.addImage('ping', pinImg(...GL), { pixelRatio: 3 }); map.addImage('pingstip', pinImg(...GL, 0, '#fff'), { pixelRatio: 3 }); map.addImage('pinboek', pinImg(...DK, '#fff'), { pixelRatio: 3 }); map.addImage('pinl', pinImg(...LB), { pixelRatio: 3 }); map.addImage('pinlboek', pinImg(...LB, '#fff'), { pixelRatio: 3 }); map.addImage('pinkies', pinImg(...GR, '#17364a'), { pixelRatio: 3 }); ready = true; names(); pins(); relief(); night(); ink(document.body.classList.contains('nacht')); if (set.light === 'dag') setTimeout(() => set.light === 'dag' && map.getSource('nacht').pause(), 400); draw(); fromHash(); $('#laden').classList.add('weg'); for (const t of [600, 2500]) setTimeout(() => { const a = $('.maplibregl-ctrl-attrib'); a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); }, t); if (op) opening(); });
  map.on('render', glow); map.on('zoom', () => group()); map.on('moveend', () => ready && relief()); map.on('resize', stars);
  for (const l of ['eind', 'eindnaam', 'pin', 'pinnaam', 'stip', 'stipnaam', 'halte', 'haltenaam']) { map.on('mouseenter', l, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', l, () => map.getCanvas().style.cursor = ''); }
  map.on('click', click);
  if (matchMedia('(hover:hover)').matches) { const tp = $('#tip'); map.on('mousemove', 'pin', ev => { const g = grp[ev.features.sort((a, b) => b.properties.n - a.properties.n)[0].properties.g]; if (!g) return; const l = [...g.ev].sort((a, b) => a - b), k = g.leeg + '.' + (g.leeg ? g.s.length : l.length) + '.' + g.s[0]; if (tp.dataset.k !== k) { tp.dataset.k = k; tp.innerHTML = `<b>${esc(pn(S[g.s[0]].main))}${g.s.length > 1 ? T(' en omgeving', ' and surroundings') : ''}</b>` + (g.leeg ? `<small>${g.s.length > 1 ? T(`${g.s.length} plaatsen zonder gebeurtenis`, `${g.s.length} places without an event`) : T('Plaats zonder gebeurtenis', 'Place without an event')}</small>` : '') + l.slice(0, 3).map(i => `<span>${esc(et(i))}</span>`).join('') + (l.length > 3 ? `<small>${T('en nog', 'and')} ${nf(l.length - 3)}${T('', ' more')}</small>` : ''); } tp.hidden = false; const w = tp.offsetWidth, W = $('#veld').clientWidth; tp.style.left = Math.min(W - w - 10, Math.max(10, ev.point.x - w / 2)) + 'px'; const up = ev.point.y > tp.offsetHeight + 70; tp.style.top = (up ? ev.point.y - tp.offsetHeight - 26 : ev.point.y + 24) + 'px'; }); map.on('mouseleave', 'pin', () => tp.hidden = true); map.on('movestart', () => tp.hidden = true); }
  const stop = () => { home = false; spin(false); }; for (const e of ['pointerdown', 'wheel', 'keydown']) map.getCanvasContainer().addEventListener(e, stop, { passive: true });
  map.on('error', e => { if (e.error && /style|glyph/i.test(e.error.message || '')) console.warn(e.error.message); });
  stars();
}
function click(ev) {
  $('#menu').hidden = true;
  const q = (ls, r) => map.queryRenderedFeatures([[ev.point.x - r, ev.point.y - r], [ev.point.x + r, ev.point.y + r]], { layers: ls });
  let f = q(['halte', 'haltenaam'], 4)[0]; if (f) return openStop(+f.properties.i);
  f = q(['eind', 'eindnaam'], 5)[0]; if (f) return openEvent(+f.properties.i);
  f = q(['pin', 'pinnaam'], 3).sort((a, b) => b.properties.n - a.properties.n)[0];
  if (f) {
    const g = grp[f.properties.g]; if (!g) return; if (g.s.length === 1) return openSite(g.s[0]);
    const b = new ml.LngLatBounds(); g.s.forEach(i => b.extend(S[i].c)); const cam = map.cameraForBounds(b, { padding: 90, maxZoom: 14 });
    return go({ center: cam ? cam.center : S[g.s[0]].c, zoom: Math.max(map.getZoom() + 1.200, Math.min(cam ? cam.zoom : 14, map.getZoom() + 3.200)) });
  }
  f = q(['stip', 'stipnaam'], 4)[0]; if (f) openSite(+f.properties.i);
}
/* padding so the target is not under the panel or the bar */
function pad(m = 0) { const o = !$('#paneel').hidden, bar = $('#onder').offsetHeight + 24; return small() ? { top: 60 + m / 2, bottom: (o ? $('#paneel').offsetHeight + 10 : 0) + bar + m / 2, left: 20 + m / 3, right: 56 + m / 3 } : { top: 30 + m, bottom: bar + m, left: (o ? $('#paneel').offsetWidth + 20 : 0) + m, right: 84 + m }; }
function go(o) { home = false; spin(false); const p = pad(), h = $('#veld'), q = basePad(), off = [(p.left - p.right) / 2, (p.top - p.bottom) / 2 - (q.top - q.bottom) / 2]; if (h.clientHeight < p.top + p.bottom + 40) off[1] = 0; map.flyTo({ ...o, offset: off, speed: 1.300, curve: 1.450, maxDuration: 2600, essential: false }); }
/* bring these positions into the free part of the map, also when the panel leaves little room */
function past(cs, max, m = 40) {
  if (!cs.length) return; const y = a => Math.log(Math.tan(Math.PI / 4 + a * Math.PI / 360)) * 180 / Math.PI, xs = cs.map(c => c[0]), ys = cs.map(c => y(c[1])), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), h = $('#veld'), p = pad(small() ? 16 : m);
  const f = (px, deg) => deg ? Math.log2(Math.max(90, px) * 360 / 512 / deg) : 99, z = Math.min(max, f(h.clientWidth - p.left - p.right, b - a), f(h.clientHeight - p.top - p.bottom, d - c));
  go({ center: [(a + b) / 2, Math.atan(Math.sinh((c + d) / 2 * Math.PI / 180)) * 180 / Math.PI], zoom: Math.max(.6, z), pitch: 0, bearing: 0 });
}
/* the glow follows the real outline of the globe */
function glow() {
  const g = $('#gloed'); if (set.flat || !map) return;
  const c = map.getCenter(), h = map.getContainer().clientHeight, w = map.getContainer().clientWidth, fov = map.getVerticalFieldOfView() * Math.PI / 180, d = .5 * h / Math.tan(fov / 2), pit = map.getPitch() * Math.PI / 180, bear = 0;
  const r = 512 * 2 ** map.getZoom() / (2 * Math.PI) / Math.cos(c.lat * Math.PI / 180), dep = d + r * Math.cos(pit), off = r * Math.sin(pit), dist = Math.hypot(dep, off), R = d * Math.tan(Math.asin(Math.min(.9999, r / dist))), y = d * off / dep;
  const vis = R < Math.hypot(w, h) * 1.300; g.style.display = vis ? '' : 'none'; if (!vis) return;
  g.style.width = g.style.height = 2 * R - 2 + 'px'; g.style.left = w / 2 - R + 1 + 'px'; g.style.top = h / 2 + (basePad().top - basePad().bottom) / 2 + y - R + 1 + 'px';
}
function stars() { const c = $('#sterren'), w = c.clientWidth, h = c.clientHeight, k = Math.min(2, devicePixelRatio || 1); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.scale(k, k); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < w * h / 5200; i++) { x.globalAlpha = .25 + r() * .65; x.fillStyle = r() > .88 ? '#bfe6fb' : '#fff'; x.beginPath(); x.arc(r() * w, r() * h, .45 + r() * .85, 0, 7); x.fill(); } }
function spin(on) { if (!on) film = false; if (on === spinning) return; spinning = on; if (!on) return; const l0 = map.getCenter().lng; let t0 = 0, a = 0, v = 0; const f = t => { if (!spinning) return; if (t0 && !document.hidden) { v = Math.min(1, v + Math.min(100, t - t0) / 1800); a += Math.min(100, t - t0) * .00013 * v; const c = map.getCenter(); c.lng = l0 - Math.sin(a) * 18; map.jumpTo({ center: c }); } t0 = t; if (a > 19.200) return spin(false); requestAnimationFrame(f); }; requestAnimationFrame(f); }   // a slow sway, so the Bible lands stay in view; it rests after two minutes to save battery
/* mountains only when zoomed in; far out they are not visible and cost battery */
let hill = false;
function relief(off) { map.setLayoutProperty('schaduw', 'visibility', set.relief ? 'visible' : 'none'); const on = !off && set.relief && !set.flat && !dayRun && map.getZoom() > (hill ? 5.200 : 5.800); if (on !== hill) { hill = on; map.setTerrain(on ? { source: 'dem', exaggeration: 1.500 } : null); } }
function flat(on) { if (!ready) return; set.flat = on; save(); document.body.classList.toggle('vlak', on); if (on) { spin(false); map.easeTo({ pitch: 0, bearing: 0, duration: 0 }); } map.setProjection({ type: on ? 'mercator' : 'globe' }); relief(); glow(); right(); if (on && map.getZoom() < 1.200) map.easeTo({ zoom: Math.max(1.200, Math.log2(innerWidth / 512)), duration: 800 }); }
function names() {
  group(true); map.setLayoutProperty('landnaam', 'text-field', EN ? ['coalesce', ['get', 'name:en'], ['get', 'name']] : ['coalesce', ['get', 'name:nl'], ['get', 'name']]);
  const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
  map.getSource('stam').setData(FC(D.tribes.flatMap(t => t[3].map(p => F('Point', [P[p][2], P[p][3]], { kl: t[2] })))));
  map.getSource('stamnaam').setData(FC(D.tribes.map(t => F('Point', [mid(t[3].map(p => P[p][2])), mid(t[3].map(p => P[p][3]))], { kl: t[2], nm: t[L()] }))));
  map.getSource('places').setData(FC(P.map((p, i) => F('Point', [p[2], p[3]], { i: siteOf[i], nm: pn(i), n: p[7].length, l: S[siteOf[i]].ev.length ? 0 : 1 })).filter((f, i) => S[siteOf[i]].main === i)));
}
/* which events are shown: all, one testament, or one book */
const FS = {}, soort = f => typeof f === 'string' && /^[pht]\d/.test(f) ? f[0] : '';   // p = person, h = subject, t = period
const fset = f => FS[f] ||= new Set(f[0] === 'p' ? M[+f.slice(1)][5] : f[0] === 'h' ? H[+f.slice(1)][2].map(x => x[2][0][0]) : E.map((_, i) => i).filter(i => D.per[i] === +f.slice(1)));
const fnaam = f => f === null ? T('Hele Bijbel', 'Whole Bible') : f === 'ot' ? T('Oude Testament', 'Old Testament') : f === 'nt' ? T('Nieuwe Testament', 'New Testament') : soort(f) === 'p' ? M[+f.slice(1)][L()] : soort(f) === 'h' ? H[+f.slice(1)][L()] : soort(f) === 't' ? D.periods[+f.slice(1)][L()] : bn(f);
const inF = i => filter === null || (filter === 'ot' ? E[i][0] < N.ot : filter === 'nt' ? E[i][0] >= N.ot : soort(filter) ? fset(filter).has(i) : E[i][0] === filter);
/* with the tribes on, the overview shows their names; the pins come back when you zoom in or choose something */
function stamrust(vrij) { const z = set.stam && vrij ? 8.700 : 0; for (const [l, m] of [['pin', 0], ['pinnaam', 2.600], ['stipnaam', 7.200]]) map.setLayerZoomRange(l, Math.max(m, z), 24); }
/* which places have a pin: with an event, without one (yellow), or both */
let plek = 'met';
function setPlek(k) { plek = k; if (k !== 'met') filter = null; route = null; stops(); pins(); bar(); if (ready) draw(); }
const orde = () => set.orde && filter === null && !route;
function pins() { list = E.map((_, i) => i).filter(inF); if (orde()) list.sort((a, b) => D.per[a] - D.per[b] || a - b); group(true); if (ready) web(); }
/* focus: with a search or a selection the map shows only what belongs to it; without one it shows everything */
let zoek = null, kk = '', zkT = 0;
const zoekt = () => !$('#paneel').hidden && (view.q || '').trim().length > 1;
function kring() {
  if (route) return null; const lv = !zoekt() && cur < 0 && curSite < 0 && lvKring(); if (lv) return lv;
  if (zoekt()) { if (!zoek) return null; const m = new Map(); zoek.si.forEach(i => m.set(i, new Set(S[i].ev))); zoek.ev.forEach(e => E[e][7].forEach(p => { const k = siteOf[p]; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(e); })); return { key: zoek.key, m }; }
  if (view.tab === 'f' && !view.d && !$('#paneel').hidden && signedIn()) { const l = favEv(), m = new Map(); l.forEach(i => E[i][7].forEach(p => { const k = siteOf[p]; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(i); })); if (l.length) return { key: 'f' + l.join(), m }; }
  if (cur >= 0) return { key: 'e' + cur, m: new Map(E[cur][7].map(p => [siteOf[p], new Set([cur])])), sel: E[cur][7].length ? siteOf[E[cur][7][0]] : -1 };
  if (curSite >= 0) return { key: 's' + curSite, m: new Map([[curSite, new Set(S[curSite].ev)]]), sel: curSite };
  return null;
}
function focus() {
  const k = kring(), at = route ? D.routes[route.r][2].map(x => siteOf[x[0]]) : k ? [...k.m.keys()] : null, key = route ? 'r' + route.r : k ? k.key : plek + '.' + filter; document.body.classList.toggle('kies', !!(k || route || filter !== null || plek !== 'met')); if (key === kk) return; kk = key; group(true);
  for (const l of ['stip', 'stipnaam', 'lichtjes']) map.setFilter(l, at ? ['in', ['get', 'i'], ['literal', at]] : plek === 'zonder' ? ['==', ['get', 'l'], 1] : filter !== null ? ['==', ['get', 'l'], 0] : null); stamrust(!at && filter === null && plek === 'met');
}
function toonZoek(fit) { if (!ready || !zoekt()) return; draw(); const k = kring(); if (!fit || !k || !k.m.size) return; past([...k.m.keys()].map(i => S[i].c), k.m.size > 1 ? 8 : 7); }
/* Nearby places share one pin. Every event counts once, also when it touches several places. */
let grp = [], gz = null;
function group(force) {
  if (!ready) return; const z = Math.floor(map.getZoom() * 2) / 2; if (!force && z === gz) return; gz = z;
  const k = 512 * 2 ** z / 360, my = y => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) * 180 / Math.PI, R = z > 13.500 ? 0 : z < 1.300 ? 34 : z < 4 ? 27 : 38; grp = [];
  const fo = kring(), src = fo ? [...fo.m].filter(a => a[0] !== fo.sel).map(([i, v]) => ({ i, ev: [...v] })) : plek === 'zonder' ? [] : S.map((s, i) => ({ i, ev: s.ev.filter(inF) })).filter(a => a.ev.length);
  const bundel = (src, leeg) => { const o = []; src.map(a => ({ ...a, x: S[a.i].c[0] * k, y: my(S[a.i].c[1]) * k })).sort((a, b) => (fo && fo.nm ? fo.nm.has(b.i) - fo.nm.has(a.i) : 0) || b.ev.length - a.ev.length).forEach(a => { const nl = fo && fo.nm && fo.nm.has(a.i), g = o.find(g => Math.hypot(g.x - a.x, g.y - a.y) < (nl ? 9 : R)); if (g) { g.s.push(a.i); a.ev.forEach(e => g.ev.add(e)); } else o.push({ x: a.x, y: a.y, s: [a.i], ev: new Set(a.ev), leeg }); }); grp.push(...o); };
  if (!route) { bundel(src.filter(a => a.ev.length), 0); bundel(fo ? src.filter(a => !a.ev.length) : plek === 'met' ? [] : S.map((s, i) => ({ i, ev: [] })).filter(a => !S[a.i].ev.length), 1); }
  map.getSource('sites').setData(FC(grp.map((g, q) => F('Point', S[g.s[0]].c, { g: q, lv: fo && fo.nm && fo.nm.has(g.s[0]) ? 9999 : 0, l: g.leeg, n: g.leeg ? g.s.length : g.ev.size, s: g.leeg ? (g.s.length > 1 ? nf(g.s.length) : '') : g.ev.size > 1 ? nf(g.ev.size) : '', im: g.leeg && fo && fo.nm && fo.nm.has(g.s[0]) ? (fo.nt ? 'pinlboek' : 'pinboek') : g.leeg ? (g.s.length > 1 ? 'ping' : 'pingstip') : (g.ev.size && [...g.ev].every(i => E[i][0] >= N.ot) ? 'pinl' : 'pin') + (g.ev.size > 1 ? '' : 'boek'), nm: (fo && fo.nm ? g.s.map(i => fo.nm.get(i)).filter(Boolean).join('\n') : '') || pn(S[g.s[0]].main) + (g.s.length > 1 ? T(' e.o.', ' area') : '') }))));
}
function setFilter(f, fit) { filter = f; if (f !== null) plek = 'met'; route = null; stops(); pins(); bar(); if (fit && ready) past(S.filter(s => s.ev.some(inF)).map(s => s.c), 8); }
/* every place of an event has been read against the text; where a place comes from tradition (a note), lines only join the places the verses name */
const named = i => E[i][12] ? E[i][7].filter(p => P[p][7].some(([b, c, v]) => b === E[i][0] && E[i][6].some(([ch, a, z]) => c === ch && v >= a && v <= z))) : E[i][7];
/* lines and markers for the selected event; the lines grow smoothly */
let growId = 0, drawn = '';
const cut = (c, t) => { const n = (c.length - 1) * t, k = Math.floor(n), o = c.slice(0, k + 1); if (k < c.length - 1) { const f = n - k; o.push([c[k][0] + (c[k + 1][0] - c[k][0]) * f, c[k][1] + (c[k + 1][1] - c[k][1]) * f]); } return o; };
function grow(ln, ms) { const me = ++growId, t0 = performance.now(), src = map.getSource('lines'), all = () => src.setData(FC(ln.map(l => F('LineString', l.c, { k: l.k })))); if (!ln.length || still || document.hidden) return all(); const f = t => { if (me !== growId) return; const p = Math.max(0, Math.min(1, (t - t0) / ms)), e = 1 - (1 - p) ** 3, n = ln.length; if (p >= 1) return all(); src.setData(FC(ln.map((l, i) => { const q = l.k === 'r' ? Math.max(0, Math.min(1, e * n - i)) : e; return q > .01 ? F('LineString', cut(l.c, q), { k: l.k }) : null; }).filter(Boolean))); requestAnimationFrame(f); }; requestAnimationFrame(f); }
function draw() {
  if (!ready) return; focus(); const zk = zoekt() && !route, ln = [], se = [], en = new Map(), key = zk ? 'z' : route ? 'r' + route.r : cur >= 0 ? 'e' + cur : 's' + curSite;
  if (route === null && !zk && cur >= 0) {
    const e = E[cur];
    if (e[7].length) { se.push(F('Point', [P[e[7][0]][2], P[e[7][0]][3]], { nm: pn(e[7][0]) })); const n = named(cur); n.slice(1).forEach(q => { const k = siteOf[q]; if (k !== siteOf[n[0]] && !en.has(k)) { en.set(k, q); ln.push({ k: 'x', c: arc([P[n[0]][2], P[n[0]][3]], S[k].c) }); } }); }
  } else if (route === null && !zk && curSite >= 0) se.push(F('Point', S[curSite].c, { nm: pn(S[curSite].main) }));
  if (route) { const s = D.routes[route.r][2]; for (let i = 1; i < s.length; i++) { const a = siteOf[s[i - 1][0]], b = siteOf[s[i][0]]; if (a !== b) ln.push({ k: 'r', c: arc(S[a].c, S[b].c) }); } }
  if (key !== drawn) { drawn = key; grow(ln, route ? 2400 : 1200); }
  map.getSource('sel').setData(FC(se)); map.getSource('ends').setData(FC([...en].map(([s, q]) => F('Point', S[s].c, { i: cur, nm: pn(q) })))); if (!route) { trip++; map.getSource('reis').setData(FC([])); }
  web();
}
/* a light travels along the journey to the next stop */
let trip = 0;
function travel(a, b) { const me = ++trip, src = map.getSource('reis'), A = S[siteOf[a]].c, Z = S[siteOf[b]].c, end = () => src.setData(FC([F('Point', Z)])); if (siteOf[a] === siteOf[b] || still || document.hidden) return end(); const c = arc(A, Z), t0 = performance.now(), f = t => { if (me !== trip || !route) return; const p = Math.max(0, Math.min(1, (t - t0) / 2200)), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2, q = cut(c, e); src.setData(FC([F('Point', q[q.length - 1])])); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
/* the web: places that belong to the same event, in the current selection */
let webKey = '';
function web() {
  const on = set.web && !route && !zoekt() && cur < 0 && curSite < 0, key = on ? 'w' + filter : ''; if (key === webKey) return; webKey = key;
  if (!on) return map.getSource('web').setData(FC([]));
  const m = new Map(); E.forEach((e, i) => { if (!e[7].length || !inF(i)) return; const n = named(i); if (n.length < 2) return; const a = siteOf[n[0]]; n.slice(1).forEach(q => { const b = siteOf[q]; if (a === b) return; const k = a < b ? a * 1e4 + b : b * 1e4 + a; m.set(k, (m.get(k) || 0) + 1); }); });
  map.getSource('web').setData(FC([...m].sort((a, b) => b[1] - a[1]).slice(0, 900).map(([k, w]) => F('LineString', arc(S[Math.floor(k / 1e4)].c, S[k % 1e4].c), { w: Math.min(8, w) }))));
}
/* day and night: a soft shadow over the part of the earth where the sun is down at the chosen hour in Jerusalem */
let nightKey = '', dayRun = false, nightT = 0;
function sunAt(h) { const d = new Date(), doy = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5; return { dec: -23.440 * Math.cos((doy + 10) / 365 * 2 * Math.PI) * Math.PI / 180, lon: (35.230 - (h - 12) * 15) * Math.PI / 180 }; }
function night() {
  const m = set.light, key = m + (m === 'klok' ? set.hour.toFixed(2) : ''), sun = sunAt(set.hour), la = 31.778 * Math.PI / 180, up = Math.sin(la) * Math.sin(sun.dec) + Math.cos(la) * Math.cos(sun.dec) * Math.cos(35.230 * Math.PI / 180 - sun.lon);
  const dark = m === 'nacht' || (m === 'klok' && up < -.05); if (document.body.classList.contains('nacht') !== dark) { document.body.classList.toggle('nacht', dark); if (ready) ink(dark); }
  $('meta[name="theme-color"]').content = dark ? '#29546c' : '#ffffff';
  // warm light around sunrise and sunset, only when the clock decides day and night
  const warm = m === 'klok' ? Math.max(0, 1 - Math.abs(up) / .34) : 0, bs = document.body.style;
  bs.setProperty('--schemer', warm.toFixed(2)); bs.setProperty('--zonx', set.hour < 12 ? '74%' : '26%'); document.body.classList.toggle('schemer', warm > .35);
  if (!ready || key === nightKey) return; nightKey = key; const src = map.getSource('nacht'); map.setPaintProperty('nacht', 'raster-opacity', m === 'dag' ? 0 : 1); if (m === 'dag') { if (hill) { relief(true); setTimeout(relief, 750); } return src.pause(); }
  const c = nightCanvas, w = c.width, h = c.height, x = c.getContext('2d'), im = x.createImageData(w, h), sd = Math.sin(sun.dec), cd = Math.cos(sun.dec);
  for (let j = 0; j < h; j++) { const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (j + .5) / h))), sl = Math.sin(lat), cl = Math.cos(lat); for (let i = 0; i < w; i++) { let a = 1; if (m === 'klok') { const s = sl * sd + cl * cd * Math.cos((i + .5) / w * 2 * Math.PI - Math.PI - sun.lon); a = Math.min(1, Math.max(0, (.1 - s) / .34)); a = a * a * (3 - 2 * a); } const o = (j * w + i) * 4; im.data[o] = 7; im.data[o + 1] = 30; im.data[o + 2] = 60; im.data[o + 3] = 160 * a; } }
  x.putImageData(im, 0, 0); if (hill) relief(true); src.play(); map.triggerRepaint(); clearTimeout(nightT); nightT = setTimeout(() => { src.pause(); relief(); }, 700);
}
function ink(dark) { map.setPaintProperty('bg', 'background-color', set.light === 'nacht' ? '#5f97bd' : ['interpolate', ['linear'], ['zoom'], 6, SEA, 7.500, LAND]); const a = dark ? '#eef7fb' : '#1d3b4a', b = dark ? 'rgba(9,32,46,.88)' : 'rgba(255,255,255,.92)'; for (const l of ['stipnaam', 'pinnaam', 'haltenaam', 'selpin', 'eindnaam', 'landnaam']) { map.setPaintProperty(l, 'text-color', l === 'landnaam' ? (dark ? '#9fbccb' : '#7b9487') : a); map.setPaintProperty(l, 'text-halo-color', b); } map.setPaintProperty('lichtjes', 'circle-opacity', dark ? .8 : 0); }
const clock = h => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
function setLight(m, h) { set.light = m; if (h !== undefined) set.hour = (h + 24) % 24; save(); night(); const l = $('#uur'); if (l) { l.textContent = clock(set.hour); const r = $('#klok'); if (document.activeElement !== r || dayRun) r.value = set.hour; r.style.setProperty('--p', set.hour / 24 * 100 + '%'); } const b = $('[data-a=licht]'); if (b) b.innerHTML = ic(document.body.classList.contains('nacht') ? 'zon' : 'maan'); }
function runDay(on) { if (on === dayRun) return; dayRun = on; let t0 = 0, last = 0; const f = t => { if (!dayRun) return; if (t0) { set.hour = (set.hour + Math.min(100, t - t0) * .0011) % 24; if (t - last > 60) { last = t; setLight('klok', set.hour); } } t0 = t; requestAnimationFrame(f); }; if (on) requestAnimationFrame(f); }
function stops() {
  if (!ready) return; const o = [];
  if (route) { const g = new Map(); D.routes[route.r][2].forEach((s, i) => { const k = siteOf[s[0]]; if (!g.has(k)) g.set(k, []); g.get(k).push(i); }); g.forEach((v, k) => o.push(F('Point', S[k].c, { i: v.includes(route.i) ? route.i : v[0], nr: v.length > 2 ? v[0] + 1 + '+' : v.map(x => x + 1).join('/'), nm: pn(D.routes[route.r][2][v[0]][0]), on: v.includes(route.i) }))); }
  map.getSource('stops').setData(FC(o)); draw();
}

/* ---------- verse text ---------- */
const VERS = { sv: ['Statenvertaling', 'SV', '/data/sv.json'], hsv: ['Herziene Statenvertaling', 'HSV', '/data/seo/hsv.json'], nbg51: ['NBG-vertaling 1951', 'NBG 1951', '/data/seo/nbg51.json'], kjv: ['King James Version', 'KJV', '/data/kjv.json'] }, TX = {};
/* English starts with the King James Version, Dutch with the Statenvertaling; a choice is remembered per language */
const eigen = () => { const k = (set.ver || {})[EN ? 'en' : 'nl']; if (VERS[k]) return k; const a = (ls.get('bible-default-version') || '').toLowerCase(); return VERS[a] && (a === 'kjv') === EN ? a : EN ? 'kjv' : 'sv'; };
let ver = (Q.get('v') || '').toLowerCase(); if (!VERS[ver]) ver = eigen();
function setVer(v) { if (!VERS[v] || v === ver) return; ver = v; set.ver = { ...set.ver, [EN ? 'en' : 'nl']: v }; save(); const t = $('.inh'); view.top = t ? t.scrollTop : 0; if (!$('#paneel').hidden) panel(); if (!$('#menu').hidden) menu(); bar(); day(); }
const kies = vol => `<select data-ver aria-label="${T('Vertaling', 'Translation')}">${Object.entries(VERS).map(([k, x]) => `<option value="${k}"${k === ver ? ' selected' : ''}>${x[vol ? 0 : 1]}</option>`).join('')}</select>`;
const load = u => fetch(u).then(r => { if (!r.ok) throw r.status; return r.json(); });
async function verses(i, v) {
  let b; try { b = await (TX[v] ||= load(VERS[v][2])); } catch (e) { delete TX[v]; throw e; }
  const e = E[i], bk = b.find(x => x.code === B[e[0]][0]), o = [];
  for (const [c, a, z] of rg(i)) for (let n = a; n <= z; n++) { const t = bk.chapters[c - 1]?.v[n - 1]; if (t) o.push([c, n, t]); }
  return o;
}
const readUrl = (b, c, v) => `/${B[b][3]}/${c}/?ref=${B[b][0]}.${c}${v ? '.' + v : ''}&v=${ver}`, svUrl = (b, c, v) => readUrl(b, ...v1(b, c, v));
/* "Read in the Bible" opens every verse that is named: rs = [chapter, first, last] in the numbers of the chosen translation */
const bereikUrl = (b, rs) => { const p = rs.map(([c, a, z]) => `${B[b][0]}.${c}.${a}${z > a ? '-' + z : ''}`); return `/${B[b][3]}/${rs[0][0]}/?ref=${p[0]}${p.length > 1 ? '&ook=' + p.slice(1).join(',') : ''}&v=${ver}`; };
/* a life reference [book, chapter, verse, last verse], in the numbers of the data */
const lvUrl = r => { const o = []; for (let n = r[2]; n <= (r[3] || r[2]); n++) { const [c, v] = v1(r[0], r[1], n), l = o[o.length - 1]; if (l && l[0] === c && v >= l[1] && v <= l[2] + 1) l[2] = Math.max(l[2], v); else o.push([c, v, v]); } return bereikUrl(r[0], o); };   // readUrl: numbers of the chosen translation, svUrl: numbers of the data
/* the reader opens with the timeline beside the text, at this event (boektijdlijn.js reads onk-tl-pend) */
function tlKlaar(i) { const e = E[i]; try { e ? sessionStorage.setItem('onk-tl-pend', `${B[e[0]][0]}:${e[2]}:${e[3]}`) : sessionStorage.removeItem('onk-tl-pend'); } catch { } }
/* what was searched: a person, a place, or just the words, to mark in the text */
/* people with this name: Kain, Abel, Habel and "Kaïn en Abel" all give both brothers */
const heet = q => { const w = q.split(' ').filter(x => !/^(en|and|van|de|the|of)$/.test(x)); return w.length ? M.map((_, p) => p).filter(p => { const f = new Set(M[p][6].map(x => nrm(x.replace('~', '')))), n = new Set([...f, ...nrm(M[p][0] + ' ' + M[p][1]).split(' ')]); return w.every(x => n.has(x)) && (w.some(x => f.has(x)) || M[p].slice(0, 2).some(x => nrm(x) === q)); }) : []; };
function gezocht(i, raw) {
  const q = nrm(raw), pr = parseRef(q); if (pr && (pr.c || !heet(q).length)) return {};
  const pe = heet(q).filter(p => M[p][5].includes(i)); if (pe.length) return { pe };
  const b = E[i][0], pl = S.findIndex(s => s.p.some(p => [P[p][0], P[p][1]].some(x => nrm(x) === q) && P[p][7].some(r => r[0] === b && E[i][6].some(([c, a, z]) => c === r[1] && r[2] >= a && r[2] <= z)))); if (pl >= 0) return { pl };
  return { zw: q.split(' ').filter(x => x.length > 2) };
}
/* the marked names go along to the Bible (koppeling.js marks them there): per verse the word and which one of the same words it is */
function geelMee(a) {
  try { sessionStorage.removeItem('onk-kaart-geel'); const el = $('#tekst'); if (view.d !== 'e' || !el || !el.querySelector('mark') || (a && !a.closest('.acties,#tekst'))) return; const v = {};
    el.querySelectorAll('[data-vs]').forEach(x => { const t = x.textContent.slice(x.querySelector('sup').textContent.length), l = [...x.querySelectorAll('mark')].map(m => { const r = document.createRange(); r.setStart(x, 1); r.setEndBefore(m); const w = m.textContent; return [w, t.slice(0, r.toString().length).split(w).length - 1]; }); if (l.length) v[x.dataset.vs] = l; });
    sessionStorage.setItem('onk-kaart-geel', JSON.stringify({ n: E[view.i][0], b: B[E[view.i][0]][0], s: B[E[view.i][0]][3], v })); } catch { }
}
function toTimeline(i) { geelMee(); tlKlaar(i); location.href = `/?ref=${B[E[i][0]][0]}.${E[i][6][0][0]}`; }
/* the same favourites as the timeline in the app */
const favKey = i => `${B[E[i][0]][0]}:${E[par(i)][6][0][0]}:${E[par(i)][6][0][1]}`, favs = () => { try { return JSON.parse(ls.get('onk-tl-favs') || '[]'); } catch { return []; } };
/* the same list as the star in the timeline and the page Bewaard; newest first */
const favEv = () => { const m = new Map(); E.forEach((e, i) => { if (e[11] < 0 && !m.has(favKey(i))) m.set(favKey(i), i); }); return favs().map(k => m.get(k)).filter(i => i !== undefined); };
const favList = () => { const l = favEv(); return l.length ? `<div class="lab">${cnt(l.length, 'favoriet', 'favorieten', 'favourite', 'favourites')}</div>` + box(l.map(i => evRow(i)).join('')) : `<p class="leeg">${T('Nog geen favorieten. Kies de ster bij een gebeurtenis om deze hier te bewaren.', 'No favourites yet. Choose the star at an event to save it here.')}</p>`; };
function fav(i) { const k = favKey(i), f = favs(), n = f.indexOf(k); n < 0 ? f.unshift(k) : f.splice(n, 1); ls.set('onk-tl-favs', JSON.stringify(f)); }

/* ---------- panel ---------- */
const row = (a, icn, col, t, s, on) => `<button type="button" class="regel${on ? ' aan' : ''}" ${a}><span class="ic ${col}">${icn}</span><span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span></button>`;
const evRow = (i, s, sub) => row(`data-e="${i}"${sub && E[i][11] >= 0 ? ' data-sub' : ''}`, ic(E[i][11] >= 0 && sub ? 'stap' : E[i][7].length ? 'pin' : 'boek'), !E[i][7].length ? 'x' : E[i][0] < N.ot ? 'd' : 'b', et(i), s || ref(i) + '. ' + where(i), i === cur), box = h => h ? `<div class="kaartje">${h}</div>` : '';
const SOORT = { settlement: ['Stad of dorp', 'Town'], region: ['Streek', 'Region'], mountain: ['Berg', 'Mountain'], 'mountain range': ['Gebergte', 'Mountain range'], campsite: ['Legerplaats', 'Camp'], river: ['Rivier', 'River'], valley: ['Dal', 'Valley'], gate: ['Poort', 'Gate'], island: ['Eiland', 'Island'], 'body of water': ['Water', 'Body of water'], hill: ['Heuvel', 'Hill'], 'natural area': ['Landschap', 'Natural area'], structure: ['Bouwwerk', 'Building'], spring: ['Bron', 'Spring'], pool: ['Vijver', 'Pool'], road: ['Weg', 'Road'], tree: ['Boom', 'Tree'], well: ['Put', 'Well'], 'district in settlement': ['Stadsdeel', 'City district'], field: ['Veld', 'Field'], garden: ['Hof', 'Garden'], ford: ['Doorwaadbare plaats', 'Ford'], cliff: ['Rots', 'Cliff'], rock: ['Rots', 'Rock'], altar: ['Altaar', 'Altar'], fortification: ['Vesting', 'Fortress'], promontory: ['Kaap', 'Promontory'], canal: ['Kanaal', 'Canal'], 'mountain pass': ['Bergpas', 'Mountain pass'], forest: ['Woud', 'Forest'], 'stone heap': ['Steenhoop', 'Stone heap'], wadi: ['Beek', 'Brook'] };
/* one line under a place name, as in an atlas: kind, present-day name, or that the exact place is unknown */
const kop = p => { const x = P[p], s = SOORT[x[5]], mod = x[6], wijd = /region|people|water|river|range|sea/.test(x[5]), eng = /\b(of|and|the|between|near|east|south|hills|Church|Cave|Pool|Hill|River|Valley|Gulf|Mount|Well|Canal|Seas?|Wadi|site|palace|theater|branch|in|on)\b/; const nu = mod && !wijd && x[4] && /^[A-Z‘’]/.test(mod) && ![x[0], x[1], x[8]].includes(mod) && (EN ? !/^(east|south)/.test(mod) : !eng.test(mod)); return [s && s[L()], nu && T('nabij het huidige ', 'near present-day ') + mod, !x[4] && T('exacte locatie onbekend', 'exact location unknown')].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()); };
const bron = (u, naam, sub) => `<a class="regel" href="${u}" target="_blank" rel="noopener"><span class="ic x">${ic('uit')}</span><span><b>${naam}</b><small>${sub}</small></span></a>`;
const bronnen = m => { const u = P[m][11]; return u ? `<div class="lab">${T('Bron', 'Source')}</div>` + box(/^http/.test(u) ? bron(u, 'Wikipedia', T('Achtergrond bij deze plaats', 'Background on this place')) : bron('https://www.openbible.info/geo/ancient/' + u, 'OpenBible.info', T('Locatiegegevens van deze plaats', 'Location data for this place'))) : ''; };
function panel(open = true) {
  kopje();
  const p = $('#paneel'), was = p.hidden; p.hidden = !open; document.body.classList.toggle('pan', open); if (!open) { $('#paneel').classList.remove('hoog'); return; }
  const v = view, q = v.q || '';
  if (!$('.pk', p)) p.innerHTML = `<div class="pk"><button type="button" class="balk" data-a="hoog" aria-label="${T('Groter of kleiner', 'Larger or smaller')}"></button><div class="zk"><label>${ic('zoek')}<input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="${T('Zoek gebeurtenis, plaats of vers', 'Search event, place or verse')}" aria-label="${T('Zoeken', 'Search')}"></label><button type="button" class="rond" data-a="dicht" aria-label="${T('Sluiten', 'Close')}">${ic('x')}</button></div><div class="tabs" role="tablist"></div></div><div class="inh"></div>`;
  const inp = $('#q'); if (inp.value !== q) inp.value = q;
  $('.tabs', p).innerHTML = [['e', T('Gebeurtenissen', 'Events')], ['p', T('Plaatsen', 'Places')], ['m', T('Personen', 'People')], ['r', T('Reizen', 'Journeys')], ...(signedIn() ? [['f', T('Favorieten', 'Favourites')]] : [])].map(([k, t]) => `<button type="button" role="tab" aria-selected="${v.tab === k}" class="${v.tab === k ? 'aan' : ''}${k === 'f' ? ' fv' : ''}" data-tab="${k}" aria-label="${t}">${k === 'f' ? ic('ster') + `<span>${t}</span>` : t}</button>`).join('');
  const b = $('.inh', p); b.innerHTML = q.trim().length > 1 ? search(q) : v.d === 'e' ? evDet(v.i) : v.d === 's' ? siteDet(v.i) : v.d === 'r' ? rtDet(v.i) : v.d === 'm' ? mDet(v.i) : v.d === 'h' ? hDet(v.i) : v.d === 'l' ? lDet(v.i) : v.d === 'g' ? gDet(v.i) : v.tab === 'm' ? mKies() + (mSoort === 'a' ? lList() : mSoort === 'g' ? gList() : mList()) : v.tab === 'e' ? evList() : v.tab === 'p' ? plList() : v.tab === 'f' && signedIn() ? favList() : rtList(); b.scrollTop = v.top || 0; v.top = 0;
  if (q.trim().length < 2) { zoek = null; clearTimeout(zkT); } if (ready) draw(); if (v.d === 'e' && q.trim().length < 2) fill(v.i); if (was && ready && small()) map.resize();
}
let groep = 'b';   // how the events are listed: per book, period or subject
function mList() { let h = '', g = -1, r = ''; M.forEach((m, i) => { if (m[4] !== g) { h += box(r); r = ''; g = m[4]; h += `<div class="lab">${esc(D.pgroups[g][L()])}</div>`; } r += mRow(i); }); return h + box(r); }
const mRow = i => row(`data-m="${i}"`, ic('mens'), M[i][5][0] < byBook[N.ot][0] ? 'd' : 'b', M[i][L()], M[i][2 + L()] + '. ' + cnt(M[i][5].length, 'gebeurtenis', 'gebeurtenissen', 'event', 'events')), mChip = i => `<button type="button" class="chip" data-m="${i}">${ic('mens')}${esc(M[i][L()])}</button>`;
/* events of one set, with a heading per Bible book */
function perBoek(l) { let h = '', b = -1, r = ''; for (const i of l) { if (E[i][0] !== b) { h += box(r); r = ''; b = E[i][0]; h += `<div class="lab">${esc(bn(b))}</div>`; } r += evRow(i, span(rg(i)) + '. ' + where(i), 1); } return h + box(r); }
function mDet(i) {
  const m = M[i], pl = new Map(); m[5].forEach(e => E[e][7].slice(0, 1).forEach(p => pl.set(siteOf[p], (pl.get(siteOf[p]) || 0) + 1))); const top = [...pl].sort((a, b) => b[1] - a[1]);
  return back() + `<div class="det"><h2>${esc(m[L()])}</h2><p class="grp">${esc(m[2 + L()])}. ${cnt(m[5].length, 'gebeurtenis', 'gebeurtenissen', 'event', 'events')} ${T('op', 'at')} ${cnt(pl.size, 'plaats', 'plaatsen', 'place', 'places')}.</p></div><div class="acties"><button type="button" class="knop" data-a="speel">${ic('speel')}${T('Volg op de kaart', 'Follow on the map')}</button>${STAM[m[0]] ? `<button type="button" class="knop w" data-a="stam">${ic('stam')}${T('Stamboom', 'Family tree')}</button>` : ''}</div>` + lvBlok('m' + i) + (top.length ? `<div class="chips">${top.slice(0, 10).map(([s]) => `<button type="button" class="chip" data-s="${s}">${ic('pin')}${esc(pn(S[s].main))}</button>`).join('')}</div>` : '') + perBoek(m[5]);
}
/* ---------- places in the life of a person, and the tribes ----------
 * data/leven.json (bron/leven.txt) stands on its own: without it the map works as before. l: places per person ("m3" = person of the map, else id of the family tree),
 * n: names, f: parents, partners, children, g: tribe, t: tribes, r: journeys, v: id of the tree -> person of the map. */
let LV = null, mSoort = 'b';
const LS = { g: ['Geboren', 'Born'], u: ['Afkomstig uit', 'From'], w: ['Woonde', 'Lived'], k: ['Regeerde', 'Reigned'], s: ['Gestorven', 'Died'], b: ['Begraven', 'Buried'], v: ['Vader van', 'Father of'], r: ['', ''] };
const lvId = () => view.d === 'l' ? view.i : view.d === 'm' ? 'm' + view.i : null, lvLijst = k => ((LV && LV.l[k]) || []).map((x, n) => [x, n]);
const gNaam = k => T('Stam ', 'Tribe of ') + LV.t[k][L()], lvBoom = k => k[0] === 'm' ? Object.keys(LV.v).find(x => LV.v[x] === +k.slice(1)) : k;
/* what the map shows: the places of this life with "Born", "Buried" at the pin, or the towns of the tribe */
function lvKring() {
  if (!LV) return null;
  if (view.d === 'g') return { key: 'g' + view.i, m: new Map(LV.t[view.i][4].map(p => [siteOf[p], new Set(S[siteOf[p]].ev)])) };
  const k = lvId(), l = k && lvLijst(k); if (!l || !l.length) return null; const m = new Map(), w = new Map();
  if (view.d === 'm') M[view.i][5].forEach(e => E[e][7].forEach(p => { const s = siteOf[p]; m.has(s) || m.set(s, new Set()); m.get(s).add(e); }));
  for (const [x] of l) { const s = siteOf[x[1]]; m.has(s) || m.set(s, new Set()); w.has(s) || w.set(s, []); const t = LS[x[0]][L()]; const n = pn(x[1]), z = w.get(s).find(a => a.n === n) || (w.get(s).push({ n, t: [] }), w.get(s).at(-1)); if (t && !z.t.includes(t)) z.t.push(t); }
  return { key: 'l' + k, m, nt: l[0][0][2][0] >= N.ot, nm: new Map([...w].map(([s, a]) => [s, a.map(z => (z.t.length ? z.t.join(', ').replace(/, (.)/g, (_, c) => ', ' + c.toLowerCase()) + ': ' : '') + z.n).join('\n')])) };
}
function lvPast() { const k = kring(); if (k && ready) past([...k.m.keys()].map(i => S[i].c), k.m.size > 1 ? 8.500 : 7.500); }
const lvRef = r => bn(r[0]) + ' ' + vl(...r) + (r[3] && r[3] !== r[2] ? '-' + v1(r[0], r[1], r[3])[1] : '');
/* the verse with the place and the verse with the person; one reference when one holds the other, "Genesis 35:23, 26" in the same chapter */
const lvVs = x => !x[3] ? [x[2]] : x[3][0] === x[2][0] && x[3][1] === x[2][1] && x[2][2] >= x[3][2] && x[2][2] <= x[3][3] ? [x[3]] : [x[2], x[3]].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
const lvRefs = x => { const [a, b] = lvVs(x); return !b ? lvRef(a) : a[0] === b[0] && a[1] === b[1] && v1(...a.slice(0, 3))[0] === v1(...b.slice(0, 3))[0] ? lvRef(a) + ', ' + lvRef(b).split(':').pop() : lvRef(a) + T(' en ', ' and ') + lvRef(b); };
function lvBlok(k) {
  if (!LV) return ''; const l = lvLijst(k), id = lvBoom(k), f = id && LV.f[id], n = i => LV.n[i], z = (i, m, v) => n(i)[3] === 1 ? v : m, kan = i => LV.v[i] !== undefined || LV.l[i];
  const chip = (i, t) => `<button type="button" class="chip" data-ld="${i}">${ic(kan(i) ? 'pin' : 'stam')}${t ? `<small>${t}</small>` : ''}${esc(n(i)[L()])}</button>`;
  let h = l.length ? `<div class="lab">${T('Levensloop', 'Life')}</div>` + box(l.map(([x, q]) => row(`data-lv="${k}.${q}"`, ic('pin'), x[2][0] < N.ot ? 'd' : 'b', (LS[x[0]][L()] ? LS[x[0]][L()] + ': ' : '') + pn(x[1]), (x[4] ? x[4 + L()] + '. ' : '') + lvRefs(x))).join('')) : '';
  const r = LV.r[k]; if (r) h += `<div class="lab">${T('Reizen', 'Journeys')}</div>` + box(r.map(i => row(`data-r="${i}"`, ic('weg'), 'b', D.routes[i][L()], cnt(D.routes[i][2].length, 'halte', 'haltes', 'stop', 'stops'))).join(''));
  if (f && f.some(x => x.length)) h += `<div class="lab">${T('Familie', 'Family')}</div><div class="chips fam">${f[0].map(i => chip(i, z(i, T('Vader', 'Father'), T('Moeder', 'Mother')))).join('')}${f[1].map(i => chip(i, z(i, T('Man', 'Husband'), T('Vrouw', 'Wife')))).join('')}${f[2].map(i => chip(i, z(i, T('Zoon', 'Son'), T('Dochter', 'Daughter')))).join('')}</div>`;
  const g = id && LV.g[id]; if (g !== undefined && g !== null && g !== '') h += `<div class="lab">${T('Stam', 'Tribe')}</div>` + box(gRow(g));
  return h ? h + (k[0] === 'm' ? `<div class="lab">${T('Gebeurtenissen', 'Events')}</div>` : '') : '';
}
const lZin = k => { const n = LV.n[k], o = (LV.f[k] || [[]])[0].map(i => LV.n[i][L()]); return n[4 + L()] || (o.length ? (n[3] === 1 ? T('Dochter van ', 'Daughter of ') : T('Zoon van ', 'Son of ')) + o.join(T(' en ', ' and ')) : ''); };
const lRow = k => { const l = lvLijst(k), z = lZin(k); return row(`data-ld="${k}"`, ic('mens'), l[0][0][2][0] < N.ot ? 'd' : 'b', LV.n[k][L()], (z ? z + '. ' : '') + [...new Set(l.map(([x]) => pn(x[1])))].slice(0, 3).join(', ')); };
const gRow = k => row(`data-g="${k}"`, `<i class="stambol" style="background:${LV.t[k][3]}"></i>`, 'x', gNaam(k), cnt(LV.t[k][4].length, 'plaats', 'plaatsen', 'place', 'places') + (LV.t[k][5].length ? T(' en ', ' and ') + cnt(LV.t[k][5].length, 'persoon', 'personen', 'person', 'people') : ''));
function lDet(k) { return back() + `<div class="det"><h2>${esc(LV.n[k][L()])}</h2><p class="grp">${esc(lZin(k))}</p></div><div class="acties">${LV.l[k].length > 1 ? `<button type="button" class="knop" data-a="speel">${ic('speel')}${T('Volg op de kaart', 'Follow on the map')}</button>` : ''}<button type="button" class="knop w" data-a="stam">${ic('stam')}${T('Stamboom', 'Family tree')}</button></div>` + lvBlok(k); }
function gDet(k) {
  const t = LV.t[k], levi = !D.tribes.some(x => x[2] === t[3]), z = s => [...s].sort((a, b) => a.localeCompare(b));
  return back() + `<div class="det"><h2>${esc(gNaam(k))}</h2><p class="grp">${levi ? T('Steden van de Levieten, Jozua 21', 'Cities of the Levites, Joshua 21') : T('Het erfdeel van de stam, plaatsen uit Jozua 13 tot 19', 'The inheritance of the tribe, places from Joshua 13 to 19')}</p></div><div class="acties"><button type="button" class="knop" data-ld="${t[2]}">${ic('mens')}${esc(t[L()])}</button><button type="button" class="knop w" data-a="stam">${ic('stam')}${T('Stamboom', 'Family tree')}</button></div>`
    + (t[5].length ? `<div class="lab">${T('Mensen uit deze stam', 'People of this tribe')}</div>` + box(t[5].map(q => q[0] === 'm' ? mRow(+q.slice(1)) : lRow(q)).join('')) : '')
    + `<div class="lab">${cnt(t[4].length, 'plaats', 'plaatsen', 'place', 'places')}</div><div class="chips">${[...new Set(t[4].map(p => siteOf[p]))].sort((a, b) => pn(S[a].main).localeCompare(pn(S[b].main))).map(s => `<button type="button" class="chip" data-s="${s}">${esc(pn(S[s].main))}</button>`).join('')}</div>`;
}
const mKies = () => LV ? `<div class="seg s3" style="margin-bottom:10px">${[['b', T('Bekend', 'Well known')], ['a', T('A tot Z', 'A to Z')], ['g', T('Stammen', 'Tribes')]].map(([k, t]) => `<button type="button" class="${mSoort === k ? 'aan' : ''}" aria-pressed="${mSoort === k}" data-ms="${k}">${t}</button>`).join('')}</div>` : '';
function lList() { const l = [...M.map((m, i) => [m[L()], mRow(i)]), ...Object.keys(LV.l).filter(k => k[0] !== 'm').map(k => [LV.n[k][L()], lRow(k)])].sort((a, b) => a[0].localeCompare(b[0])); let h = '', r = '', c = ''; for (const [n, x] of l) { const y = nrm(n)[0].toUpperCase(); if (y !== c) { h += box(r); r = ''; c = y; h += `<div class="lab">${y}</div>`; } r += x; } return h + box(r); }
const gList = () => box(LV.t.map((_, k) => gRow(k)).join(''));
/* a person: on the map when the text gives a place, else in the family tree */
function lvNaar(i) { if (LV.v[i] !== undefined) return openPerson(LV.v[i]); if (LV.l[i]) return openLeven(i); const v = view; view = { d: 'l', i }; stam(); view = v; }
/* a place of a life: go there and show the verse below it */
const lvBar = () => LV && view.d === 'l' && LV.l[view.i];
function lvStap(k) { view.k = k; const b = $(`.inh [data-lv="${view.i}.${k}"]`); if (b) { if (!b.classList.contains('aan')) lvToon(b); b.scrollIntoView({ block: 'nearest' }); } bar(); }
async function lvToon(b) {
  if (view.d === 'l') { const n = +b.dataset.lv.split('.')[1]; if (view.k !== n) { view.k = n; bar(); } }
  const [k, q] = b.dataset.lv.split('.'), x = LV.l[k][+q], open = b.nextElementSibling; if (ready) go({ center: [P[x[1]][2], P[x[1]][3]], zoom: Math.max(7.500, Math.min(11, map.getZoom())) });
  $$('.lvt').forEach(e => e.remove()); $$('.regel.aan[data-lv]').forEach(e => e.classList.remove('aan')); if (open && open.classList.contains('lvt')) return; b.classList.add('aan');
  const el = document.createElement('div'); el.className = 'lvt'; b.after(el); let t; try { t = await (TX[ver] ||= load(VERS[ver][2])); } catch { delete TX[ver]; return el.remove(); }
  el.innerHTML = lvVs(x).map(r => { let h = ''; for (let n = r[2]; n <= (r[3] || r[2]); n++) { const [c, v] = v1(r[0], r[1], n), y = t.find(z => z.code === B[r[0]][0]).chapters[c - 1]?.v[v - 1]; if (y) h += `<p><sup>${v}</sup>${esc(y)}</p>`; } return h + `<a data-tl="" href="${lvUrl(r)}">${ic('boek')}${esc(lvRef(r))}</a>`; }).join('');
}
function hDet(i) { const h = H[i]; return back() + `<div class="det"><h2>${esc(h[L()])}</h2><p class="grp">${h[2].length} ${T('gebeurtenissen en gedeelten', 'events and passages')}</p></div><div style="height:10px"></div>` + box(h[2].map((x, k) => row(`data-e="${x[2][0][0]}"`, k + 1, x[2][0][1] < N.ot ? 'd' : 'b', x[L()], x[2].map(q => bn(q[1]) + ' ' + vl(q[1], q[2], q[3])).join(', ') + '. ' + where(x[2][0][0]))).join('')); }
function evList() {
  if (soort(filter) === 'p') return mDet(+filter.slice(1)); if (soort(filter) === 'h') return hDet(+filter.slice(1));
  if (soort(filter) === 't') { const p = D.periods[+filter.slice(1)]; return `<button type="button" class="terug" data-a="alle">${ic('vor')}${T('Alle tijdvakken', 'All periods')}</button><div class="det"><h2>${esc(p[L()])}</h2><p class="grp">${cnt(list.length, 'gebeurtenis', 'gebeurtenissen', 'event', 'events')}</p></div>` + perBoek(list); }
  if (typeof filter === 'number') {
    let h = `<button type="button" class="terug" data-a="alle">${ic('vor')}${T('Alle Bijbelboeken', 'All Bible books')}</button><div class="det"><h2>${esc(bn(filter))}</h2><p class="grp">${byBook[filter].length} ${T('gebeurtenissen en gedeelten', 'events and passages')}</p></div>`, g = -1, r = '';
    for (const i of byBook[filter]) { if (E[i][1] !== g) { h += box(r); r = ''; g = E[i][1]; h += `<div class="lab">${esc(D.groups[g][L()])}</div>`; } r += evRow(i, span(rg(i)) + '. ' + where(i), 1); } return h + box(r);
  }
  const bk = (a, z) => `<div class="boeken">${B.slice(a, z).map((x, i) => `<button type="button" data-b="${a + i}">${esc(x[1 + L()])}</button>`).join('')}</div>`;
  const kies3 = `<div class="seg s3" style="margin-bottom:10px">${[['b', T('Bijbelboeken', 'Bible books')], ['t', T('Tijdvakken', 'Periods')], ['h', T("Thema's", 'Subjects')]].map(([k, t]) => `<button type="button" class="${groep === k ? 'aan' : ''}" data-gr="${k}">${t}</button>`).join('')}</div>`;
  if (groep === 't') return kies3 + box(`<button type="button" class="rij" style="border:0;padding:8px 13px" role="switch" aria-checked="${!!set.orde}" data-a="orde"><span>${T('Tijdlijn op tijdvak', 'Timeline by period')}<small>${T('Speel de gebeurtenissen per tijdvak af', 'Play the events period by period')}</small></span><span class="sch"></span></button>`) + '<div style="height:10px"></div>' + box(D.periods.map((p, k) => row(`data-f="t${k}"`, k < D.periods.length - 1 ? k + 1 : ic('boek'), k > 7 && k < 10 ? 'b' : k < 10 ? 'd' : 'x', p[L()], perBk(k) + '. ' + cnt(fset('t' + k).size, 'gebeurtenis', 'gebeurtenissen', 'event', 'events'))).join(''));
  if (groep === 'h') return kies3 + box(H.map((h, k) => row(`data-h2="${k}"`, ic('thema'), h[2].every(x => x[2][0][1] < N.ot) ? 'd' : 'b', h[L()], h[2].length + ' ' + T('gebeurtenissen en gedeelten', 'events and passages'))).join(''));
  return kies3 + `<div class="seg">${[[null, T('Hele Bijbel', 'Whole Bible')], ['ot', T('Oude Testament', 'Old Testament')], ['nt', T('Nieuwe Testament', 'New Testament')]].map(([k, t]) => `<button type="button" style="flex:1;padding:0 4px" class="${filter === k ? 'aan' : ''}" data-f="${k}">${t}</button>`).join('')}</div>` + (filter === null ? ideas() : '') + (filter !== 'nt' ? `<div class="lab">${T('Oude Testament', 'Old Testament')}</div>` + bk(0, 39) : '') + (filter !== 'ot' ? `<div class="lab">${T('Nieuwe Testament', 'New Testament')}</div>` + bk(39, 66) : '');
}
const perBk = k => { const b = [...new Set([...fset('t' + k)].map(i => E[i][0]))]; return b.length > 3 ? bn(b[0]) + T(' tot ', ' to ') + bn(b[b.length - 1]) : b.map(bn).join(', '); };
function plList() {
  const az = plek !== 'met', s = S.map((x, i) => i).filter(i => plek === 'alle' || !S[i].ev.length === (plek === 'zonder')).sort((a, b) => az ? pn(S[a].main).localeCompare(pn(S[b].main)) : S[b].ev.length - S[a].ev.length);
  return `<div class="seg s3">${[['met', T('Met gebeurtenis', 'With event')], ['zonder', T('Zonder', 'Without')], ['alle', T('Alle', 'All')]].map(([k, t]) => `<button type="button" class="${plek === k ? 'aan' : ''}" aria-pressed="${plek === k}" data-pl="${k}">${k === 'met' ? '<i class="bol bd"></i>' : k === 'zonder' ? '<i class="bol bg"></i>' : ''}${t}</button>`).join('')}</div><div class="lab">${plek === 'zonder' ? T(`${nf(s.length)} plaatsen die de Bijbel noemt, zonder gebeurtenis`, `${nf(s.length)} places the Bible names, without an event`) : plek === 'met' ? T(`${nf(s.length)} plaatsen met een gebeurtenis`, `${nf(s.length)} places with an event`) : T(`${nf(s.length)} plaatsen, A tot Z`, `${nf(s.length)} places, A to Z`)}</div>` + box(s.map(i => row(`data-s="${i}"`, ic('pin'), S[i].ev.length ? 'd' : 'g', pn(S[i].main), siteSub(i))).join(''));
}
const cnt = (n, a, b, c, d) => n + ' ' + (EN ? (n === 1 ? c : d) : (n === 1 ? a : b));
const siteSub = i => [S[i].ev.length ? cnt(S[i].ev.length, 'gebeurtenis', 'gebeurtenissen', 'event', 'events') : '', S[i].n ? cnt(S[i].n, 'vers', 'verzen', 'verse', 'verses') : T('traditionele locatie', 'traditional location')].filter(Boolean).join(', ');
const rtRow = i => { const r = D.routes[i]; return row(`data-r="${i}"`, ic('weg'), r[2][0][2] < N.ot ? 'd' : 'b', r[L()], bn(r[2][0][2]) + '. ' + cnt(r[2].length, 'halte', 'haltes', 'stop', 'stops') + ', ' + nf(leg(i)) + ' km'); };
const rtList = () => { const o = D.routes.map((_, i) => i).sort((a, b) => D.routes[a][2][0][1] - D.routes[b][2][0][1]), nt = i => D.routes[i][2][0][2] >= N.ot; return `<div class="lab">${T('Oude Testament', 'Old Testament')}</div>` + box(o.filter(i => !nt(i)).map(rtRow).join('')) + `<div class="lab">${T('Nieuwe Testament', 'New Testament')}</div>` + box(o.filter(nt).map(rtRow).join('')); };
const back = () => `<button type="button" class="terug" data-a="terug">${ic('vor')}${T('Terug', 'Back')}</button>`;
function evDet(i) {
  const e = E[i], g = D.groups[e[1]], bas = { c: T('Locatie op basis van de context', 'Location based on the context'), r: T('Traditionele locatie', 'Traditional location'), a: T('Woonplaats van de ontvangers', 'Home of the recipients'), m: T('Genoemd in de tekst', 'Mentioned in the text'), '-': T('Geen plaats vermeld', 'No place mentioned') }[e[8]];
  const kids = moments(i), here = e[7].length ? S[siteOf[e[7][0]]].ev.filter(x => x !== i && E[x][11] !== i && x !== e[11]) : [], near = here.slice().sort((a, b) => Math.abs(a - i) - Math.abs(b - i)).slice(0, 4).sort((a, b) => a - b), f = signedIn() && favs().includes(favKey(i));
  return back() + `<div class="det"><div class="ref">${esc(ref(i))}</div><h2>${esc(et(i))}</h2><p class="grp">${esc(g[L()])}</p></div><div class="chips">${e[7].map(p => `<button type="button" class="chip" data-s="${siteOf[p]}">${ic('pin')}${esc(pn(p))}</button>`).join('')}</div>${bas ? `<p class="uitleg">${bas}</p>` : ''}${e[12] ? `<p class="uitleg nt"><b>${T('Achtergrond', 'Background')}</b> ${esc(e[12][L()])}</p>` : ''}
  <div class="acties"><a class="knop" href="${bereikUrl(e[0], rg(i))}">${ic('boek')}${T('Lees in de Bijbel', 'Read in the Bible')}</a><button type="button" class="knop w" data-a="tl">${ic('lijn')}${T('Tijdlijn', 'Timeline')}</button>${signedIn() ? `<button type="button" class="knop w i${f ? ' aan' : ''}" data-a="fav" aria-pressed="${f}" aria-label="${T('Favoriet', 'Favourite')}">${ic('ster')}</button>` : ''}</div>
  <div class="vers"><header><span>${T('Bijbeltekst', 'Bible text')}</span>${kies()}</header><div class="dicht" id="tekst"><p class="uitleg">${T('Laden…', 'Loading…')}</p></div></div>
  ${(D.same[i] || []).length ? `<div class="lab">${T('Ook beschreven in', 'Also told in')}</div>` + box(D.same[i].map(x => row(`data-e="${x[0]}"`, ic('boek'), 'n', ref(x[0]), et(x[0]))).join('')) : ''}
  <div class="lab">${evM[i].length ? T('Personen en tijdvak', 'People and period') : T('Tijdvak', 'Period')}</div><div class="chips" style="margin-top:0">${evM[i].map(mChip).join('')}<button type="button" class="chip" data-f="t${D.per[i]}">${ic('tijd')}${esc(D.periods[D.per[i]][2 + L()])}</button></div>
  ${kids.length ? `<div class="lab">${T('Verloop van de gebeurtenis', 'Course of events')}</div>` + box(kids.map(x => evRow(x, span(rg(x)) + '. ' + where(x))).join('')) : ''}${e[11] >= 0 ? `<div class="lab">${T('Onderdeel van', 'Part of')}</div>` + box(evRow(e[11], ref(e[11]))) : ''}
  ${e[10].length ? `<div class="lab">${T('Verwante gebeurtenissen', 'Related events')}</div>` + box(e[10].map(x => row(`data-e="${x[0]}"`, ic('link'), 'b', et(x[0]), `${bn(E[x[0]][0])} ${vl(E[x[0]][0], x[1], x[2])} ${T('bij', 'with')} ${vl(e[0], x[3], x[4])}. ${where(x[0])}`)).join('')) : ''}
  ${near.length ? `<div class="lab">${T('Op dezelfde locatie', 'At the same location')}</div>` + box(near.map(x => evRow(x, ref(x))).join('') + (here.length > near.length ? `<button type="button" class="regel" data-s="${siteOf[e[7][0]]}"><span class="ic d">${here.length + 1}</span><span><b>${T('Alle gebeurtenissen op deze locatie', 'All events at this location')}</b></span></button>` : '')) : ''}
  ${e[9].length ? `<div class="lab">${T('Ook genoemd', 'Also mentioned')}</div><div class="chips" style="margin-top:0">${e[9].slice(0, 24).map(p => `<button type="button" class="chip" data-s="${siteOf[p]}">${esc(pn(p))}</button>`).join('')}</div>` : ''}`;
}
/* opened from a place: its name is marked in the verses, as in the search results, and the chosen verse comes into view */
const noemt = (b, c, n) => { const s = view.pl; if (s === undefined) return []; const [y, m] = naarSv(b, c, n); return S[s].p.filter(p => P[p][7].some(r => r[0] === b && r[1] === y && r[2] === m)); };
/* opened from a person (or a search for a name): the name is marked in all verses of the event */
const wie = i => (soort(filter) === 'p' ? [+filter.slice(1)] : view.pe || []).filter(p => M[p][5].includes(i));
function namen(i, v) {
  const l = wie(i), b = E[i][0]; if (l.length) { const r = l.map(p => persIn(v.map(x => x[2]), M[p][6], j => { const [c, n] = naarSv(b, v[j][0], v[j][1]); return (M[p][7] || []).find(r => r[0] === b && r[1] === c && r[2] === n)?.[3]; })); return v.map((_, j) => r.flatMap(x => x[j])); }
  const w = view.zw || []; return v.map(x => w.flatMap(y => [...x[2].matchAll(/\p{L}[\p{L}'’-]*/gu)].filter(m => nrm(m[0]).startsWith(y)).map(m => [m.index, m[0].length])));
}
function geel(t, x, n = []) {
  const l = noemt(E[view.i][0], x[0], x[1]).flatMap(p => plekIn(t, P[p][0], P[p][1], P[p][8] || '')).concat(n).sort((a, b) => a[0] - b[0] || b[1] - a[1]); let h = '', k = 0;
  for (const [a, n] of l) if (a >= k) { h += esc(t.slice(k, a)) + '<mark>' + esc(t.slice(a, a + n)) + '</mark>'; k = a + n; } return h + esc(t.slice(k));
}
function naar(el) { const v = view.vs, a = v ? v1(E[view.i][0], v[1], v[2]).join('.') : '', t = (view.pl === undefined && view.zw === undefined && !wie(view.i).length) || view.gezien ? null : (v && el.querySelector(`[data-vs="${a}"]`)) || (el.querySelector('mark') || {}).parentNode; if (!t) return; view.gezien = 1; if (v) t.classList.add('gekozen'); requestAnimationFrame(() => { if (t.offsetTop - el.offsetTop + t.offsetHeight > el.clientHeight) el.classList.remove('dicht'), $('.meer', el.parentNode)?.remove(); const b = $('.inh'); if (b) b.scrollTop += t.getBoundingClientRect().top - b.getBoundingClientRect().top - 70; }); }
async function fill(i) {
  const el = $('#tekst'); if (!el) return; try { const v = await verses(i, ver); if (!el.isConnected) return; let c = 0; const many = E[i][6].length > 1, nm = namen(i, v); el.innerHTML = v.map((x, j) => { const h = many && x[0] !== c ? `<p class="lab" style="margin:8px 0 2px">${esc(bn(E[i][0]))} ${x[0]}</p>` : ''; c = x[0]; return h + `<a class="vs" data-vs="${x[0]}.${x[1]}" href="${readUrl(E[i][0], x[0], x[1])}" title="${T('Open dit vers in de Bijbel', 'Open this verse in the Bible')}"><sup>${x[1]}</sup>${geel(x[2], x, nm[j])}</a>`; }).join(''); naar(el); if (el.scrollHeight <= el.clientHeight + 6) el.classList.remove('dicht'); else if (!$('.meer', el.parentNode)) el.insertAdjacentHTML('afterend', `<button type="button" class="meer" data-a="meer">${T('Toon alle verzen', 'Show all verses')}</button>`); }
  catch { el.innerHTML = `<p class="uitleg">${T('De Bijbeltekst is tijdelijk niet beschikbaar.', 'The Bible text is temporarily unavailable.')}</p>`; }
}
function siteDet(i) {
  const s = S[i], m = s.main, by = new Map(); s.p.forEach(p => P[p][7].forEach(r => { const k = r[0]; if (!by.has(k)) by.set(k, new Map()); by.get(k).set(r[1] * 1000 + r[2], r); }));
  const jz = P.findIndex(p => p[1] === 'Jerusalem' && p[7].length > 300), dk = P[m][4] && !/region|people|water|river|range|sea|road/.test(P[m][5]) ? km(s.c, S[siteOf[jz]].c) : 0, ver2 = dk >= 1.500 ? T(`${nf(dk)} km van Jeruzalem, hemelsbreed`, `${nf(dk)} km from Jerusalem, as the crow flies`) : '', wie = new Map(); s.ev.forEach(e => evM[e].forEach(x => wie.set(x, (wie.get(x) || 0) + 1)));
  const oth = [...new Set(s.p.slice(1).map(pn))].filter(x => x !== pn(m));
  const nee = s.p.flatMap(p => P[p][9]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]), al = [...new Set(s.p.map(p => P[p][8]).filter(Boolean))];
  return back() + `<div class="det"><h2>${esc(pn(m))}</h2><p class="grp">${esc(kop(m))}</p>${oth.length ? `<p class="grp">${T('Ook op deze locatie: ', 'Also at this location: ') + esc(oth.join(', '))}</p>` : ''}${EN && al.length ? `<p class="grp">Also written: ${esc(al.join(', '))}</p>` : ''}${ver2 ? `<p class="grp">${ver2}</p>` : ''}${s.ev.length ? '' : `<p class="grp gl"><i class="bol bg"></i>${T('Genoemd in de Bijbel, zonder gebeurtenis op deze plaats', 'Named in the Bible, without an event at this place')}</p>`}</div>` +
    (wie.size ? `<div class="lab">${T('Personen', 'People')}</div><div class="chips" style="margin-top:0">${[...wie].sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => mChip(x[0])).join('')}</div>` : '') + (s.ev.length ? `<div class="lab">${cnt(s.ev.length, 'gebeurtenis', 'gebeurtenissen', 'event', 'events')}</div>` + box(s.ev.map(x => evRow(x, ref(x))).join('')) : '') +
    (P[m][10] ? `<p class="uitleg nt"><b>${T('Achtergrond', 'Background')}</b> ${T('Traditionele locatie. De naam komt in de Bijbeltekst niet voor.', 'Traditional location. The name does not occur in the Bible text.')}</p>` : '') + (by.size ? `<div class="lab">${T('Bijbelverzen', 'Bible verses')}</div>` : '') + box([...by].sort((a, b) => a[0] - b[0]).map(([b, v]) => `<div style="border-top:1px solid var(--line)"><div style="padding:9px 12px 0;font-weight:600">${esc(bn(b))}</div><div class="vz">${[...v].sort((a, b) => a[0] - b[0]).map(([, r]) => `<button type="button" data-v="${r.join(',')}">${vl(...r)}</button>`).join('')}</div></div>`).join('')) + '' +
    (nee.length ? `<div class="lab">${T('Verwante verzen', 'Related verses')}</div>` + box(`<div class="vz">${nee.map(r => `<button type="button" data-v="${r.join(',')}">${esc(bn(r[0]))} ${vl(...r)}</button>`).join('')}</div>`) : '') + bronnen(m);
}
const leg = i => { const s = D.routes[i][2]; let t = 0; for (let j = 1; j < s.length; j++) t += km(S[siteOf[s[j - 1][0]]].c, S[siteOf[s[j][0]]].c); return t; };
function rtDet(i) { const r = D.routes[i]; return back() + `<div class="det"><h2>${esc(r[L()])}</h2><p class="grp">${r[2].length} ${T('haltes, circa', 'stops, about')} ${nf(leg(i))} km ${T('hemelsbreed', 'as the crow flies')}</p></div><p class="uitleg" style="margin-top:4px">${T('De lijnen verbinden de haltes in rechte lijn. De exacte route is niet overgeleverd.', 'The lines connect the stops directly. The exact route is not recorded.')}</p><div style="height:10px"></div>` + box(r[2].map((s, k) => row(`data-h="${k}"`, k + 1, route && route.i === k ? 'n' : 'd', pn(s[0]), `${bn(s[2])} ${vl(s[2], s[3], s[4])}${(d => d >= 1 ? ', ' + nf(d) + ' km' : '')(k ? km(S[siteOf[r[2][k - 1][0]]].c, S[siteOf[s[0]]].c) : 0)}. ${et(s[1])}`, route && route.i === k)).join('')); }

/* ---------- search: verse, place, event, journey, in both languages ---------- */
let IX;
function parseRef(q) { const m = q.match(/^((?:[123]\s*)?[a-z][a-z ]*?)\s*(\d+)?(?:\s*[: ]\s*(\d+))?(?:\s*-\s*\d+)?$/); if (!m) return null; const k = m[1].replace(/\s+/g, ''); if (k.length < 2) return null; const nk = s => nrm(s).replace(/ /g, ''), al = { joh: 42, ps: 18, matt: 39, mat: 39, openb: 65, hand: 43, hld: 21, hoogl: 21, klaagl: 24, '1kor': 45, '2kor': 46, '1cor': 45, '2cor': 46, jn: 42, rev: 65 }; let b = al[k] ?? B.findIndex(x => nk(x[1]) === k || nk(x[2]) === k); if (b < 0) b = B.findIndex(x => nk(x[1]).startsWith(k)); if (b < 0) b = B.findIndex(x => nk(x[2]).startsWith(k)); return b < 0 ? null : { b, c: +m[2] || 0, v: +m[3] || 0 }; }
let vzT = 0; const VX = {};
async function verseHits(raw) {
  const v = ver; let b; try { b = await (TX[v] ||= load(VERS[v][2])); } catch { delete TX[v]; $('#vzk')?.replaceChildren(); return toonZoek(true); }
  VX[v] ||= b.map(x => x.chapters.map(c => c.v.map(t => ' ' + nrm(t || '')))); const q = nrm(raw), w = q.split(' ').filter(Boolean), A = [], O = []; let n = 0;
  b.forEach((bk, i) => { const bi = B.findIndex(x => x[0] === bk.code); if (bi < 0) return; VX[v][i].forEach((c, j) => c.forEach((t, k) => { if (((D.num[v] || {})[bk.code + '.' + (j + 1)] || {})[k + 1] === 0 || !w.every(x => t.includes(' ' + x))) return; n++; (t.includes(' ' + q) ? A : O).push([bi, j + 1, k + 1, bk.chapters[j].v[k]]); })); });
  const el = $('#vzk'); if (!el || view.q !== raw || v !== ver) return;
  if (!zoek || zoek.raw !== raw) zoek = { raw, ev: new Set(), si: new Set() };
  if (!zoek.naam) for (const a of [A, O]) for (const [bi, c, k] of a) { const i = evAt(bi, ...naarSv(bi, c, k)); if (i !== undefined) zoek.ev.add(i); }
  zoek.key = 'z' + v + raw; toonZoek(true);
  if (!n) { el.innerHTML = $('.inh .kaartje') ? '' : `<p class="leeg">${T('Geen resultaten. Zoek op een plaats, een naam of een vers, bijvoorbeeld Johannes 3:16.', 'No results. Search for a place, a name or a verse, for example John 3:16.')}</p>`; return; }
  const mark = t => { let h = esc(t); w.filter(x => x.length > 2).forEach(x => { h = h.replace(new RegExp('(^|[^\\p{L}&])(' + x.replace(/[^a-z0-9]/g, '') + '\\p{L}*)', 'giu'), '$1<mark>$2</mark>'); }); return h; };
  el.innerHTML = `<div class="lab">${nf(n)} ${n === 1 ? T('vers', 'verse') : T('verzen', 'verses')} ${T('in de', 'in the')} ${VERS[v][0]}${n > 40 ? T(', de eerste 40', ', the first 40') : ''}</div>` + box([...A, ...O].slice(0, 40).map(([bi, c, k, t]) => { const i = evAt(bi, ...naarSv(bi, c, k)); return `<button type="button" class="regel" ${i === undefined ? 'disabled' : `data-e="${i}"`}><span class="ic n">${ic('boek')}</span><span><b>${esc(bn(bi))} ${c}:${k}</b><small class="t">${mark(t)}</small>${i === undefined ? '' : `<small class="ge">${ic(E[i][7].length ? 'pin' : 'boek')}${esc(et(i))}</small>`}</span></button>`; }).join(''));
}
function search(raw) {
  IX ||= { e: E.map(e => nrm(e[4] + ' ' + e[5] + ' ' + D.groups[e[1]][0] + ' ' + D.groups[e[1]][1])), s: S.map(s => nrm(s.p.map(p => P[p][0] + ' ' + P[p][1] + ' ' + P[p][8]).join(' '))), r: D.routes.map(r => nrm(r[0] + ' ' + r[1])), m: M.map(m => nrm(m[0] + ' ' + m[1])), h: H.map(h => nrm(h[0] + ' ' + h[1])), hi: H.flatMap((h, k) => h[2].map(x => [nrm(x[0] + ' ' + x[1]), x, k])) };
  const q = nrm(raw), w = q.replace(/:/g, ' ').split(' ').filter(Boolean), hit = t => w.every(x => (' ' + t).includes(' ' + x)); let h = ''; const pr = parseRef(q);
  if (pr) { const { b, c, v } = pr, nv = B[b][4]; let r = ''; if (c && c <= nv.length) { const y = v ? naarSv(b, c, v) : 0; if (y && y[1] <= nv[y[0] - 1]) { if (evAt(b, ...y) !== undefined) r = evsAt(b, ...y).map(i => evRow(i)).join(''); r += `<a class="regel" data-tl="${y ? evAt(b, ...y) ?? '' : ''}" href="${readUrl(b, c, v)}"><span class="ic n">${ic('boek')}</span><span><b>${T('Lees', 'Read')} ${esc(bn(b))} ${c}:${v}</b><small>${T('Open dit vers in de Bijbel', 'Open this verse in the Bible')}</small></span></a>`; } else if (!v) r = byBook[b].filter(i => rg(i).some(x => x[0] === c)).map(i => evRow(i)).join(''); } if (!c) r = row(`data-b="${b}"`, ic('boek'), 'd', bn(b), cnt(byBook[b].length, 'gebeurtenis', 'gebeurtenissen', 'event', 'events')); if (r) h += `<div class="lab">${c ? esc(bn(b) + ' ' + c + (v ? ':' + v : '')) : T('Bijbelboek', 'Bible book')}</div>` + box(r); }
  const s = S.map((_, i) => i).filter(i => hit(IX.s[i])).sort((a, b) => S[b].ev.length - S[a].ev.length || S[b].n - S[a].n), e = E.map((_, i) => i).filter(i => hit(IX.e[i])), r = D.routes.map((_, i) => i).filter(i => hit(IX.r[i]));
  const mm = M.map((_, i) => i).filter(i => hit(IX.m[i])).sort((a, b) => M[b][5].length - M[a][5].length), hh = H.map((_, k) => k).filter(k => hit(IX.h[k])), hi = IX.hi.filter(x => hit(x[0]) && (w.length > 1 || w[0].length > 3)).filter((x, k, a) => a.findIndex(y => y[1][2][0][0] === x[1][2][0][0]) === k).slice(0, 6);
  if (mm.length) h += `<div class="lab">${T('Personen', 'People')}</div>` + box(mm.slice(0, 6).map(mRow).join(''));
  if (LV) { const g = LV.t.map((_, k) => k).filter(k => hit(nrm('stam tribe ' + LV.t[k][0] + ' ' + LV.t[k][1]))), l = Object.keys(LV.l).filter(k => k[0] !== 'm' && hit(nrm(LV.n[k][0] + ' ' + LV.n[k][1]))); if (g.length || l.length) h += (mm.length ? '<div style="height:10px"></div>' : `<div class="lab">${T('Personen', 'People')}</div>`) + box(l.slice(0, 8).map(lRow).join('') + g.map(gRow).join('')); }
  if (hh.length || hi.length) h += `<div class="lab">${T("Thema's", 'Subjects')}</div>` + box(hh.map(k => row(`data-h2="${k}"`, ic('thema'), 'b', H[k][L()], H[k][2].length + ' ' + T('gebeurtenissen en gedeelten', 'events and passages'))).join('') + hi.map(([, x, k]) => row(`data-e="${x[2][0][0]}"`, ic('thema'), 'b', x[L()], H[k][L()] + '. ' + bn(x[2][0][1]) + ' ' + vl(...x[2][0].slice(1)))).join(''));
  if (s.length) h += `<div class="lab">${T('Plaatsen', 'Places')}</div>` + box(s.slice(0, 8).map(i => row(`data-s="${i}"`, ic('pin'), S[i].ev.length ? 'd' : 'g', pn(S[i].main), (hit(nrm(pn(S[i].main))) ? '' : S[i].p.filter(p => hit(nrm(P[p][0] + ' ' + P[p][1] + ' ' + P[p][8]))).map(pn)[0] + '. ') + siteSub(i))).join(''));
  if (r.length) h += `<div class="lab">${T('Reizen', 'Journeys')}</div>` + box(r.map(i => row(`data-r="${i}"`, ic('weg'), 'b', D.routes[i][L()], cnt(D.routes[i][2].length, 'halte', 'haltes', 'stop', 'stops'))).join(''));
  if (e.length) h += `<div class="lab">${cnt(e.length, 'gebeurtenis', 'gebeurtenissen', 'event', 'events')}</div>` + box(e.slice(0, 60).map(i => evRow(i)).join(''));
  /* the same results on the map; when the word is exactly a place name, verses that only mention it stay in the list */
  const pe = new Set(e), nk = x => nrm(x).replace(/ /g, ''), more = q.length > 2 && !(pr && pr.c); if (pr) { const y = pr.c && pr.v ? naarSv(pr.b, pr.c, pr.v) : 0; if (y) evsAt(pr.b, ...y).forEach(i => pe.add(i)); else if (pr.c) byBook[pr.b].filter(i => rg(i).some(x => x[0] === pr.c)).forEach(i => pe.add(i)); else if ([B[pr.b][1], B[pr.b][2]].some(x => nk(x) === nk(q))) byBook[pr.b].forEach(i => pe.add(i)); }
  clearTimeout(zkT); if (!more || pe.size || s.length) { zoek = { raw, key: 'y' + raw, ev: pe, si: new Set(s), naam: s.some(i => S[i].p.some(p => [P[p][0], P[p][1], P[p][8]].some(x => x && nrm(x) === q))) }; zkT = setTimeout(() => toonZoek(!more), 200); }
  clearTimeout(vzT); if (more) { vzT = setTimeout(() => verseHits(raw), 220); return h + `<div id="vzk"><p class="leeg">${T('Bijbelverzen doorzoeken…', 'Searching Bible verses…')}</p></div>`; }
  return h || `<p class="leeg">${T('Geen resultaten. Zoek op een plaats, een naam of een vers, bijvoorbeeld Johannes 3:16.', 'No results. Search for a place, a name or a verse, for example John 3:16.')}</p>`;
}

/* ---------- suggestions: well-known events, another one every day ---------- */
const TOP = 'GEN.2.8 GEN.8.4 GEN.11.4 GEN.12.1 GEN.19.24 GEN.22.9 GEN.28.12 GEN.32.24 GEN.37.28 GEN.41.41 EXO.3.2 EXO.14.21 EXO.16.15 EXO.20.1 NUM.13.23 NUM.21.8 NUM.22.28 DEU.34.5 JOS.3.16 JOS.6.20 JOS.10.12 JDG.4.14 JDG.7.20 JDG.16.3 JDG.16.29 RUT.2.3 1SA.3.4 1SA.16.13 1SA.17.49 1SA.24.4 2SA.5.7 2SA.6.14 1KI.3.5 1KI.6.1 1KI.10.1 1KI.17.6 1KI.18.38 1KI.19.12 2KI.2.11 2KI.4.35 2KI.5.14 2KI.6.17 2KI.19.35 2KI.25.9 EZR.3.11 NEH.6.15 EST.5.2 ISA.6.1 JER.38.6 EZK.1.1 EZK.37.4 DAN.3.25 DAN.5.5 DAN.6.22 JON.1.17 JON.3.5 MAT.2.11 MAT.3.16 MAT.4.1 MAT.5.3 MAT.14.29 MAT.17.2 MAT.21.9 LUK.1.28 LUK.2.7 LUK.7.14 LUK.19.4 LUK.24.31 JHN.2.9 JHN.4.14 JHN.5.8 JHN.9.7 JHN.11.43 JHN.19.18 JHN.20.16 JHN.21.6 ACT.1.9 ACT.2.4 ACT.8.38 ACT.9.4 ACT.9.40 ACT.10.44 ACT.12.7 ACT.16.14 ACT.16.26 ACT.17.23 ACT.27.41 ACT.28.5 REV.1.9'.split(' ');
let tip = null;
const topEv = k => { const [b, c, v] = TOP[((k % TOP.length) + TOP.length) % TOP.length].split('.'), bi = B.findIndex(x => x[0] === b); return evsAt(bi, +c, +v).find(i => E[i][7].length) ?? evAt(bi, +c, +v); };
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) * 37;
function day() { const el = $('#dag'); if (!E) return; const i = topEv(tip ?? today()); el.innerHTML = `<button type="button" class="dk" data-e="${i}"><span class="ic b">${ic('pin')}</span><span><small>${tip === null ? T('Gebeurtenis van de dag', 'Event of the day') : T('Uitgelicht', 'Featured')}</small><b>${esc(et(i))}</b><small>${esc(ref(i))}. ${esc(where(i))}</small></span></button><button type="button" class="rond" data-a="husel" aria-label="${T('Een andere gebeurtenis', 'Another event')}" title="${T('Een andere gebeurtenis', 'Another event')}">${ic('husel')}</button>`; }
const ideas = () => { const t = today(); return `<div class="lab">${T('Ontdek', 'Discover')}</div>` + box([t, t + 11, t + 29].map(k => evRow(topEv(k))).join('')); };

/* ---------- navigation ---------- */
const hist = [];
const push = () => { const b = $('.inh'); view.top = b ? b.scrollTop : 0; hist.push({ v: { ...view }, filter, cur, curSite, route: route && { ...route } }); if (hist.length > 60) hist.shift(); };
function openEvent(i, o = {}) {
  if (!o.keep) push(); cur = i; curSite = -1; const had = route; route = null; const pl = o.pl ?? (view.d === 'e' && o.keep ? view.pl : undefined); view = { tab: 'e', d: 'e', i, ...(pl === undefined ? {} : { pl, vs: o.vs }), ...(o.pe === undefined ? {} : { pe: o.pe }), ...(o.zw ? { zw: o.zw } : {}) }; if (!inF(i)) { filter = null; pins(); } else if (had) pins();
  hash(`e=${B[E[i][0]][0]}.${byBook[E[i][0]].indexOf(i)}`); if (!o.quiet) panel(); else if (!$('#paneel').hidden) panel(); bar(); stops();
  const p = E[i][7]; if (p.length && ready) { const c = [P[p[0]][2], P[p[0]][3]]; let z = Math.max(map.getZoom(), P[p[0]][5] === 'region' ? 5.600 : 7.200); if (z > 11 && !map.getBounds().contains(c)) z = 8; go({ center: c, zoom: Math.min(z, 13), pitch: set.relief && !set.flat ? 38 : 0 }); }
}
function openPerson(i) { push(); play(false); cur = curSite = -1; view = { tab: 'm', d: 'm', i }; $('#paneel').classList.remove('hoog'); hash('m=' + M[i][1].replace(/ /g, '_')); panel(); setFilter('p' + i, true); if (LV && LV.l['m' + i]) lvPast(); }
function openLeven(k) { push(); play(false); cur = curSite = -1; view = { tab: 'm', d: 'l', i: k }; $('#paneel').classList.remove('hoog'); hash('l=' + encodeURIComponent(LV.n[k][2])); route = null; filter = null; panel(); pins(); stops(); bar(); lvPast(); }
function openStam(k) { push(); play(false); cur = curSite = -1; view = { tab: 'm', d: 'g', i: k }; $('#paneel').classList.remove('hoog'); hash('g=' + LV.t[k][1]); route = null; filter = null; panel(); pins(); stops(); bar(); lvPast(); }
function openTheme(i) { push(); play(false); cur = curSite = -1; view = { tab: 'e', d: 'h', i }; groep = 'h'; hash('h=' + i); panel(); setFilter('h' + i, true); }
function openSite(i) { push(); curSite = i; cur = -1; const had = route; route = null; if (had) pins(); view = { tab: 'p', d: 's', i }; hash('p=' + P[S[i].main][1].replace(/ /g, '_') + '.' + S[i].main); panel(); stops(); go({ center: S[i].c, zoom: Math.max(map.getZoom(), 7.500) }); }
function openRoute(i, k = -1) { push(); play(false); cur = curSite = -1; route = { r: i, i: k }; view = { tab: 'r', d: 'r', i }; hash('r=' + i); panel(); pins(); stops(); bar(); if (k < 0) past(D.routes[i][2].map(s => [P[s[0]][2], P[s[0]][3]]), 9); }
function openStop(k) { const s = D.routes[route.r][2][k], from = route.i; if (ready) travel(from >= 0 && Math.abs(from - k) === 1 ? D.routes[route.r][2][from][0] : s[0], s[0]); route.i = k; const t = $('.inh')?.scrollTop; view.top = t; panel(); stops(); bar(); $(`[data-h="${k}"]`)?.scrollIntoView({ block: 'nearest' }); go({ center: [P[s[0]][2], P[s[0]][3]], zoom: Math.max(map.getZoom(), 7) }); }
function goBack() { const h = hist.pop(); if (!h) { view = { tab: view.tab }; cur = curSite = -1; if (/[ph]/.test(soort(filter))) { filter = null; pins(); } if (route) { route = null; pins(); } } else { const r0 = !!route, f0 = filter;({ filter, cur, curSite, route } = h); view = h.v; if (r0 !== !!route || f0 !== filter) pins(); } if (!view.d) hash(''); panel(); stops(); bar(); }
const hash = h => history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : ''));
function fromHash() { const m = location.hash.match(/^#(e|p|r|t|v|q|plek|m|h|l|g)=(.+)$/); if (!m) return;
  if (m[1] === 'm' || m[1] === 'h') { let t = ''; try { t = decodeURIComponent(m[2]).replace(/_/g, ' '); } catch { } const i = m[1] === 'h' ? +t : M.findIndex(x => nrm(x[1]) === nrm(t) || nrm(x[0]) === nrm(t)); if (m[1] === 'm' ? M[i] : H[i]) (m[1] === 'm' ? openPerson : openTheme)(i); hist.length = 0; return; }
  if (m[1] === 'l' || m[1] === 'g') { if (!LV) return; let t = ''; try { t = decodeURIComponent(m[2]); } catch { } if (m[1] === 'l') { const k = Object.keys(LV.l).find(k => k[0] !== 'm' && LV.n[k][2] === t); if (k) openLeven(k); } else { const k = LV.t.findIndex(x => x[1] === t || x[0] === t); if (k >= 0) openStam(k); } hist.length = 0; return; }
  if (m[1] === 'plek') { // a place tagged in a post, by its own name (columns 12 and 13 of the data)
    let t = ''; try { t = decodeURIComponent(m[2]); } catch { } const n = nrm(t), is = k => P.findIndex(p => nrm(p[12 + k] || p[k]) === n); let i = is(EN ? 1 : 0); if (i < 0) i = is(EN ? 0 : 1);
    if (i >= 0) openSite(siteOf[i]); else if (t) { view = { tab: 'e', q: t }; panel(); } hist.length = 0; return; }
  if (m[1] === 'v' || m[1] === 'q') { let x = null; if (m[1] === 'v') { const [b, c, v] = m[2].split('.'); x = { b: B.findIndex(k => k[0] === b), c: +c, v: +v || 0 }; } else { let t = ''; try { t = decodeURIComponent(m[2]); } catch { } x = parseRef(nrm(t.replace(/(\d+)\s*[-–].*$/, '$1').replace(/,.*$/, ''))); } if (!x || x.b < 0) return; if (x.v) [x.c, x.v] = naarSv(x.b, x.c, x.v); const i = x.v ? (byBook[x.b].find(k => E[k][11] < 0 && E[k][6].some(r => r[0] === x.c && x.v >= r[1] && x.v <= r[2]))) : byBook[x.b].find(k => E[k][6].some(r => r[0] === x.c)); if (i !== undefined) openEvent(i, { keep: 1 }); hist.length = 0; return; } if (m[1] === 't') { const [b, g, j] = m[2].split('.'), bi = B.findIndex(x => x[0] === b), i = bi < 0 ? undefined : byBook[bi].find(k => E[k][11] < 0 && E[k][2] === +g && E[k][3] === +j); if (i !== undefined) openEvent(i, { keep: 1 }); } else if (m[1] === 'e') { const [b, n] = m[2].split('.'), bi = B.findIndex(x => x[0] === b), i = bi < 0 ? undefined : byBook[bi][+n]; if (i !== undefined) openEvent(i, { keep: 1 }); } else if (m[1] === 'p') { const i = +m[2].split('.').pop(); if (P[i]) openSite(siteOf[i]); } else if (D.routes[+m[2]]) openRoute(+m[2]); hist.length = 0; }

/* ---------- timeline bar ---------- */
function step(d) {
  if (lvBar()) { const l = LV.l[view.i], k = (view.k ?? -1) + d; return k >= 0 && k < l.length ? lvStap(k) : play(false); }
  if (route) { const n = D.routes[route.r][2].length, k = route.i + d; if (k >= 0 && k < n) openStop(k); else play(false); return; }
  let k = cur < 0 ? (d > 0 ? -1 : list.length) : list.indexOf(cur); if (k < 0 && cur >= 0) k = list.findIndex(x => x > cur) - (d > 0 ? 1 : 0); k += d; if (timer) while (list[k] !== undefined && !E[list[k]][7].length) k += d; if (list[k] === undefined) return play(false); openEvent(list[k], { quiet: 1, keep: 1 });
}
function play(on) { clearInterval(timer); timer = 0; if (on) { timer = 1; step(1); if (timer) timer = setInterval(() => { if (!document.hidden) step(1); }, 5200); } bar(); }
/* person on the map -> the same person in the family tree (scripts/stamboom); set by hand, names occur more than once */
const STAM = {"Adam en Eva": "Adam", "Kaïn en Abel": "Kain", "Henoch": "Henoch", "Noach": "Noach", "Abraham": "Abraham", "Sara": "Sara", "Hagar": "Hagar", "Lot": "Lot", "Izak": "Izak", "Rebekka": "Rebekka", "Ezau": "Ezau", "Jakob": "Jakob", "Lea": "Lea", "Rachel": "Rachel", "Jozef": "Jozef", "Juda": "Juda", "Mozes": "Mozes", "Aäron": "Aaron", "Mirjam": "Mirjam", "Jozua": "Jozua", "Kaleb": "Kaleb", "Bileam": "Bileam", "Debora en Barak": "Barak", "Gideon": "Gideon", "Jeftha": "Jeftha", "Simson": "Simson", "Ruth en Naomi": "Ruth", "Boaz": "Boaz", "Hanna": "Hanna", "Eli": "Eli", "Samuel": "Samuel", "Saul": "Saul", "Jonathan": "Jonathan", "David": "David", "Michal": "Michal", "Abigaïl": "Abigail", "Abner": "Abner", "Joab": "Joab", "Mefiboseth": "Mefiboseth", "Bathseba": "Bathseba", "Absalom": "Absalom", "Salomo": "Salomo", "Rehabeam": "Rehabeam", "Jerobeam": "Jerobeam", "Achab": "Achab", "Izebel": "Izebel", "Elisa": "Elisa", "Jehu": "Jehu", "Josafat": "Josafat", "Joas": "Joas", "Uzzia": "Azaria", "Hizkia": "Hizkia", "Manasse": "Manasse#koning", "Josia": "Josia", "Zedekia": "Zedekia", "Jona": "Jona", "Hosea": "Hosea", "Jesaja": "Jesaja", "Jeremia": "Jeremia", "Baruch": "Baruch", "Ezechiël": "Ezechiel", "Job": "Job", "Zerubbabel": "Zerubbabel", "Ezra": "Ezra", "Nehemia": "Nehemia", "Esther": "Esther", "Mordechai": "Mordechai", "Haman": "Haman", "Jezus": "Jezus", "Maria, moeder van Jezus": "Maria", "Jozef, man van Maria": "Jozef#Maria", "Zacharias en Elizabet": "Zacharias", "Johannes de Doper": "Johannes de Doper", "Herodes de Grote": "Herodes", "Petrus": "Petrus", "Andreas": "Andreas", "Jakobus, zoon van Zebedeüs": "Jakobus", "Johannes, zoon van Zebedeüs": "Johannes", "Judas Iskariot": "Judas Iskariot", "Paulus": "Paulus", "Jakobus te Jeruzalem": "Jakobus#Heere", "Johannes Markus": "Johannes Markus", "Timotheüs": "Timotheus", "Aquila en Priscilla": "Aquila", "Rachab": "Rachab#Jericho", "Nathan": "Nathan", "Koningin van Scheba": "Koningin van Scheba", "Elia": "Elia", "Naäman": "Naaman#Syrie", "Amos": "Amos", "Nebukadnezar": "Nebukadnezar", "Daniël": "Daniel", "Sadrach, Mesach en Abed-nego": "Sadrach", "Kores": "Kores", "Filippus, de apostel": "Filippus", "Mattheüs": "Mattheus", "Thomas": "Thomas", "Maria Magdalena": "Maria Magdalena", "Martha, Maria en Lazarus": "Martha", "Nicodemus": "Nicodemus", "Zacheüs": "Zacheus", "Herodes, de viervorst": "Herodes#viervorst", "Pilatus": "Pilatus", "Kajafas": "Kajafas", "Stefanus": "Stefanus", "Filippus, de evangelist": "Filippus#evangelist", "Barnabas": "Barnabas", "Cornelius": "Cornelius", "Silas": "Silas", "Lydia": "Lydia", "Apollos": "Apollos", "Felix": "Felix", "Festus": "Festus", "Agrippa": "Agrippa", "Johannes op Patmos": "Johannes op Patmos"};
/* the family tree: of the open person or tribe, else as it was left; never of an event or a place (user, 2026-12-22) */
async function stam() {
  let n = null; if (view.d === 'm') n = STAM[M[view.i][0]]; else if (view.d === 'l') n = LV.n[view.i][2]; else if (view.d === 'g') n = LV.n[LV.t[view.i][2]][2];
  const o = () => window.__onkStam.open(n && n.length ? n : null); if (window.__onkStam) return o(); const s = document.createElement('script'); s.src = new URL('../boektijdlijn/stamboom.js?v=6190c609c5', location.href).href; s.onload = o; document.head.append(s);
}
/* the family tree was open when the page was refreshed: open it again, as it was */
function stamTerug() { try { const o = sessionStorage.getItem('onk-stam-open'); if (!o) return; if ((performance.getEntriesByType('navigation')[0] || {}).type !== 'reload') return sessionStorage.removeItem('onk-stam-open'); const v = view; view = {}; stam(); view = v; } catch { } }
/* the title in the header follows what is open: a passage, a place, a person, a journey */
let kopT = 0;
/* a card that hangs from the header, with the same icon and colour as the row in the list */
function kopIc() {
  const ev = i => [E[i][7].length ? 'pin' : 'boek', !E[i][7].length ? 'x' : E[i][0] < N.ot ? 'd' : 'b'], mens = i => ['mens', M[i][5][0] < byBook[N.ot][0] ? 'd' : 'b'];
  if (!D) return ['aarde', 'b'];
  if (route) return ['weg', D.routes[route.r][2][0][2] < N.ot ? 'd' : 'b'];
  if (view.d === 's') return ['pin', S[view.i].ev.length ? 'd' : 'g'];
  if (view.d === 'e') return ev(view.i);
  if (view.d === 'm') return mens(view.i);
  if (view.d === 'l') return ['mens', lvLijst(view.i)[0][0][2][0] < N.ot ? 'd' : 'b'];
  if (view.d === 'g') return ['', 'x', `<i class="stambol" style="background:${LV.t[view.i][3]}"></i>`];
  if (view.d === 'h') return ['thema', 'b'];
  if (cur >= 0) return ev(cur);
  if (filter === null) return ['aarde', 'b'];
  const f = soort(filter);
  return f === 'p' ? mens(+filter.slice(1)) : f === 'h' ? ['thema', 'b'] : f === 't' ? ['tijd', 'b'] : ['boek', 'b'];
}
function kopje() { cancelAnimationFrame(kopT); kopT = requestAnimationFrame(() => { const el = $('#titel'), t = !D ? '' : route ? D.routes[route.r][L()] : view.d === 's' ? pn(S[view.i].main) : view.d === 'e' ? ref(view.i) : view.d === 'm' ? M[view.i][L()] : view.d === 'l' ? LV.n[view.i][L()] : view.d === 'g' ? gNaam(view.i) : view.d === 'h' ? H[view.i][L()] : cur >= 0 ? ref(cur) : filter !== null ? fnaam(filter) : '', n = (small() ? t.split(/, (?=\p{Ll})| \(/u)[0] : t) || T('Bijbelkaart', 'Bible map'), [i, col, eigen] = kopIc(), h = `<span class="ic ${col}">${eigen || ic(i)}</span><b>${esc(n)}</b>`, key = h + innerWidth; if (el.dataset.k === key) return; const nieuw = el.textContent !== n; el.dataset.k = key; el.innerHTML = h; el.title = n; el.classList.remove('lang', 'wissel'); const b = el.lastElementChild; el.classList.toggle('lang', b.scrollWidth > b.clientWidth); if (nieuw) { void el.offsetWidth; el.classList.add('wissel'); } }); }
addEventListener('resize', () => kopje());
function bar() {
  kopje();
  const o = $('#onder'), lb = lvBar(), n = route ? D.routes[route.r][2].length : lb ? lb.length : list.length, k = route ? route.i : lb ? view.k ?? -1 : cur < 0 ? -1 : list.indexOf(cur), first = !$('.kn', o);
  if (first) o.innerHTML = `<div class="kn"><button type="button" data-a="vor">${ic('vor')}</button><button type="button" class="sp" data-a="speel"></button><button type="button" data-a="vol">${ic('vol')}</button></div><button type="button" class="tk" data-a="toon"><b></b><small></small></button><button type="button" class="fl" data-a="filter"></button><div class="bl"><span></span><div class="mid"><input type="range" min="0" id="schuif"><div id="strook"></div></div><span></span></div>`;
  const a = (s, t) => $(s, o).setAttribute('aria-label', t); a('[data-a=vor]', T('Vorige', 'Previous')); a('[data-a=vol]', T('Volgende', 'Next')); a('.sp', timer ? T('Pauze', 'Pause') : T('Afspelen', 'Play')); a('#schuif', T('Plaats in de Bijbel', 'Position in the Bible'));
  $('.sp', o).innerHTML = ic(timer ? 'pauze' : 'speel');
  const st = route && k >= 0 ? D.routes[route.r][2][k] : null, fn = fnaam(filter);
  const od = orde(), tv = od && cur >= 0 ? D.per[cur] : -1; document.body.classList.toggle('orde', od); $('#strook').innerHTML = od ? D.periods.map((p, i) => `<button type="button" data-j="${i}" class="${i === tv ? 'aan' : ''}" style="flex-grow:${fset('t' + i).size}" title="${esc(p[L()])}" aria-label="${esc(p[L()])}"><span>${esc(p[2 + L()])}</span></button>`).join('') : '';
  $('#alles').innerHTML = ic('x') + `<span>${T('Alles tonen', 'Show everything')}</span>`; $('.tk b', o).textContent = lb ? (k >= 0 ? pn(lb[k][1]) : LV.n[view.i][L()]) : route ? (st ? pn(st[0]) : D.routes[route.r][L()]) : k < 0 && cur < 0 ? (filter !== null ? fn : od ? T('Van de schepping tot de apostelen', 'From the creation to the apostles') : T('Van Genesis tot Openbaring', 'From Genesis to Revelation')) : et(cur);
  $('.tk small', o).textContent = lb ? (k >= 0 ? (LS[lb[k][0]][L()] ? LS[lb[k][0]][L()] + '. ' : '') + lvRefs(lb[k]) : cnt(n, 'plaats', 'plaatsen', 'place', 'places')) : route ? (st ? `${bn(st[2])} ${vl(st[2], st[3], st[4])}` : T('Speel de reis af', 'Play the journey')) : cur < 0 ? cnt(n, 'gebeurtenis', 'gebeurtenissen', 'event', 'events').replace(n, nf(n)) : ref(cur) + '. ' + where(cur);
  $('.fl', o).innerHTML = ic('filter') + `<span>${esc(fn)}</span>`; $('.fl', o).setAttribute('aria-label', T('Kies Bijbelboek: ', 'Choose Bible book: ') + fn);
  const r = $('#schuif'); r.max = Math.max(0, n - 1); if (document.activeElement !== r || !r.dataset.d) r.value = Math.max(0, k); r.style.setProperty('--p', n > 1 ? r.value / (n - 1) * 100 + '%' : '0%');
  const sp = $$('.bl span', o), sh = s => s; sp[0].textContent = route || lb ? '1' : sh(bn(E[list[0]][0])); sp[1].textContent = route || lb ? n : typeof filter === 'number' ? B[filter][4].length : sh(bn(E[list[n - 1]][0]));
}

/* ---------- right buttons, settings, help ---------- */
function right() {
  $('#rechts').innerHTML = `<div class="blok tand"><button type="button" data-a="menu" aria-label="${T('Instellingen', 'Settings')}">${ic('tand')}</button></div><div class="blok"><button type="button" data-a="in" aria-label="${T('Inzoomen', 'Zoom in')}">${ic('plus')}</button><button type="button" data-a="uit" aria-label="${T('Uitzoomen', 'Zoom out')}">${ic('min')}</button><button type="button" data-a="noord" aria-label="${T('Noorden boven', 'North up')}">${ic('kompas')}</button></div><div class="blok dim"><button type="button" class="${set.flat ? '' : 'aan'}" aria-pressed="${!set.flat}" data-a="3d" aria-label="${T('3D-wereldbol', '3D globe')}">3D</button><button type="button" class="${set.flat ? 'aan' : ''}" aria-pressed="${set.flat}" data-a="2d" aria-label="${T('Platte kaart', 'Flat map')}">2D</button></div><div class="blok"><button type="button" data-a="stam" aria-label="${T('Stamboom', 'Family tree')}">${ic('stam')}</button><button type="button" data-a="licht" aria-label="${T('Dag of nacht', 'Day or night')}">${ic(document.body.classList.contains('nacht') ? 'zon' : 'maan')}</button><button type="button" class="${set.web ? 'aan' : ''}" aria-pressed="${set.web}" data-a="web" aria-label="${T('Verbindingen tonen', 'Show connections')}">${ic('web')}</button></div><div class="blok"><button type="button" data-a="wereld" aria-label="${T('Hele wereldbol tonen', 'Show the whole globe')}">${ic('bol')}</button>${document.fullscreenEnabled ? `<button type="button" data-a="heel" aria-label="${T('Volledig scherm', 'Full screen')}">${ic('groot')}</button>` : ''}</div>`;
  $$('#rechts button').forEach(b => b.title = b.getAttribute('aria-label'));
}
function menu() {
  const sw = (k, t, s) => `<button type="button" class="rij" role="switch" aria-checked="${!!set[k]}" data-set="${k}"><span>${t}<small>${s}</small></span><span class="sch"></span></button>`;
  $('#menu').innerHTML = `<h2>${T('Instellingen', 'Settings')}</h2><div class="licht"><div class="seg">${[['dag', 'zon', T('Dag', 'Day')], ['nacht', 'maan', T('Nacht', 'Night')], ['klok', 'klok', T('Klok', 'Clock')]].map(([k, i, t]) => `<button type="button" class="${set.light === k ? 'aan' : ''}" aria-pressed="${set.light === k}" data-li="${k}">${ic(i)}${t}</button>`).join('')}</div>${set.light === 'klok' ? `<div class="klokje"><b id="uur">${clock(set.hour)}</b><span>${T('lokale tijd Jeruzalem', 'local time Jerusalem')}</span><button type="button" class="chip" data-a="nu">${T('Nu', 'Now')}</button><button type="button" class="rond" data-a="dagloop" aria-label="${T('Dagverloop afspelen', 'Play the day')}">${ic(dayRun ? 'pauze' : 'speel')}</button></div><input type="range" id="klok" min="0" max="23.950" step="0.050" value="${set.hour}" style="--p:${set.hour / 24 * 100}%" aria-label="${T('Tijd', 'Time')}"><div class="uren"><i>0</i><i>6</i><i>12</i><i>18</i><i>24</i></div>` : ''}</div><div class="rij"><span>${T('Taal', 'Language')}</span><div class="seg"><button type="button" class="${EN ? '' : 'aan'}" data-l="nl">Nederlands</button><button type="button" class="${EN ? 'aan' : ''}" data-l="en">English</button></div></div><div class="rij"><span>${T('Vertaling', 'Translation')}</span>${kies(1)}</div>` + sw('all', T('Alle Bijbelse plaatsen', 'All biblical places'), T('Zichtbaar bij inzoomen', 'Visible when zoomed in')) + sw('stam', T('Stammen van Israël', 'Tribes of Israel'), T('Naar de steden in Jozua 13 tot 19', 'By the towns in Joshua 13 to 19')) + sw('borders', T('Huidige landen', 'Present-day countries'), T('Landsgrenzen en landnamen', 'Borders and country names')) + sw('relief', T('Reliëf', 'Terrain'), T('Hoogteverschillen in het landschap', 'Elevation of the landscape')) + sw('web', T('Verbindingen', 'Connections'), T('Lijnen tussen plaatsen van dezelfde gebeurtenis', 'Lines between places of the same event')) + sw('spin', T('Automatisch draaien', 'Automatic rotation'), T('Bij het openen van de kaart', 'When the map opens'));
}
function help(open) {
  if (open) { const st = (i, c, t, s) => `<div class="stap"><span class="ic ${c}">${ic(i)}</span><span><b>${t}</b>${s}</span></div>`; $('#venster').innerHTML = `<div role="dialog" aria-modal="true"><h2>${T('Over deze kaart', 'About this map')}<button type="button" class="rond" data-a="hulpdicht" aria-label="${T('Sluiten', 'Close')}">${ic('x')}</button></h2>` + st('bol', 'b', T('Navigeren', 'Navigation'), T('Sleep om de wereldbol te draaien en zoom met twee vingers, het scrolwiel of de knoppen. Wissel met 3D en 2D tussen wereldbol en platte kaart.', 'Drag to rotate the globe and zoom with two fingers, the scroll wheel or the buttons. Switch between globe and flat map with 3D and 2D.')) + st('pin', 'd', T('Spelden', 'Pins'), T('Het getal is het aantal gebeurtenissen op die locatie. Tik op een speld om in te zoomen of te lezen. Donkerblauw: Oude Testament of beide. Lichtblauw: Nieuwe Testament. Groen: je keuze. Geel: een plaats die de Bijbel noemt, zonder gebeurtenis; kies bij Plaatsen welke je ziet. Bij een zoekopdracht of keuze toont de kaart alleen wat daarbij hoort; met Alles tonen zie je weer alles.', 'The number is the number of events at that location. Tap a pin to zoom in or to read. Dark blue: Old Testament or both. Light blue: New Testament. Green: your selection. Yellow: a place the Bible names, without an event; choose under Places which ones you see. With a search or selection the map shows only what belongs to it; Show everything brings all events back.')) + st('mens', 'd', T("Personen, tijdvakken en thema's", 'People, periods and subjects'), T('Volg het leven van een persoon op de kaart, of kies een tijdvak of een thema, zoals de wonderen of de gelijkenissen van Jezus.', 'Follow the life of a person on the map, or choose a period or a subject, such as the miracles or the parables of Jesus.')) + st('speel', 'd', T('Tijdlijn', 'Timeline'), T('Volg alle gebeurtenissen met de afspeelknop of de schuifbalk, in de volgorde van de Bijbelboeken of per tijdvak.', 'Follow all events with the play button or the slider, in the order of the Bible books or by period.')) + st('link', 'b', T('Verbindingen', 'Connections'), T('Blauwe lijnen verbinden de plaatsen van dezelfde gebeurtenis. De knop met drie rondjes toont alle verbindingen.', 'Blue lines connect the places of the same event. The button with three circles shows all connections.')) + st('maan', 'd', T('Dag en nacht', 'Day and night'), T('Kies dag, nacht of een tijdstip om te zien waar het dan licht is.', 'Choose day, night or a time to see where it is light.')) + st('zoek', 'n', T('Zoeken', 'Search'), T('Zoek op plaats, gebeurtenis, vers (Johannes 3:16) of op woorden uit de tekst.', 'Search by place, event, verse (John 3:16) or words from the text.')) + `<div class="lab">${T('Bronnen', 'Sources')}</div>` + box(bron('https://www.openbible.info/geo/', 'OpenBible.info', T('Locaties, CC BY', 'Locations, CC BY')) + bron('https://www.stepbible.org/', 'STEPBible', T('Namenlijst van Tyndale House, CC BY', 'List of names by Tyndale House, CC BY')) + bron('https://www.wikidata.org/', 'Wikidata', T('Traditionele locaties, CC0', 'Traditional locations, CC0'))) + `<p class="uitleg">${T('De locatie van een aantal plaatsen is een benadering.', 'The location of a number of places is approximate.')}</p></div>`; $('#venster').hidden = false; $('#venster .rond').focus(); } else $('#venster').hidden = true;
}
function hint() { $('#hulp').innerHTML = ls.get('onk-3dkaart-hulp') ? '' : `<div><button type="button" class="h" data-a="hulp">${T('Uitleg bij de kaart', 'Map guide')}</button><button type="button" class="x" data-a="hulpweg" aria-label="${T('Sluiten', 'Close')}">${ic('x')}</button></div>`; }
function texts() { document.documentElement.lang = EN ? 'en' : 'nl'; document.title = T('Bijbelkaart', 'Bible map'); kopje(); $('#terug').textContent = T('Naar De Bijbel Online', 'To The Bible Online'); $('.pil').setAttribute('aria-label', $('#terug').textContent); $('#open').innerHTML = ic('zoek') + `<span>${T('Zoek gebeurtenis, plaats of vers', 'Search event, place or verse')}</span>`; $('#laden p').textContent = T('De kaart wordt geladen', 'Loading the map'); right(); hint(); }

const clear = () => { if (set.web && (cur >= 0 || curSite >= 0 || route)) $('[data-a=dicht]')?.click(); };
document.addEventListener('click', ev => { const a = ev.target.closest('a[href*="?ref="]'); if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) geelMee(a), tlKlaar(a.dataset.tl === undefined ? view.i : a.dataset.tl === '' ? -1 : +a.dataset.tl); });
document.addEventListener('click', ev => {
  const t = ev.target.closest('button,a'); if (!t) { if (ev.target.id === 'venster') help(false); return; } const d = t.dataset;
  if (t.id === 'open') { panel(); if (!small()) $('#q').focus(); return; }
  if (d.a !== 'menu' && !t.closest('#menu')) $('#menu').hidden = true;
  if (d.lv) return lvToon(t); if (d.ld) return lvNaar(d.ld); if (d.g) return openStam(+d.g); if (d.ms) { mSoort = d.ms; view.top = 0; return panel(); }
  if (d.m) return openPerson(+d.m); if (d.h2) return openTheme(+d.h2); if (d.gr) { groep = d.gr; view.top = 0; return panel(); } if (d.j) { play(false); const i = list.find(i => D.per[i] === +d.j && E[i][7].length) ?? list.find(i => D.per[i] === +d.j); return openEvent(i, { quiet: 1, keep: 1 }); }
  if (d.e) return openEvent(+d.e, view.d === 's' && t.closest('#paneel') ? { pl: view.i } : t.closest('#paneel') && !view.d && (view.q || '').trim().length > 2 ? gezocht(+d.e, view.q) : {}); if (d.s) return openSite(+d.s); if (d.r) return openRoute(+d.r); if (d.h) return openStop(+d.h);
  if (d.b) { push(); view = { tab: 'e' }; cur = -1; setFilter(+d.b, true); draw(); return panel(); }
  if (d.f) { if (soort(d.f) === 't') { push(); groep = 't'; cur = curSite = -1; view = { tab: 'e' }; hash(''); setFilter(d.f, true); return panel(); } setFilter(d.f === 'null' ? null : d.f); return panel(); }
  if (d.v) { const [b, c, v] = d.v.split(',').map(Number), i = evAt(b, c, v); if (i !== undefined) openEvent(i, view.d === 's' ? { pl: view.i, vs: [b, c, v] } : {}); return; }
  if (d.tab) { const r0 = route; view = { tab: d.tab }; cur = curSite = -1; route = null; hist.length = 0; hash(''); if (/[ph]/.test(soort(filter)) || (soort(filter) && d.tab !== 'e')) { filter = null; pins(); } else if (r0) pins(); panel(); stops(); if (d.tab === 'f') { const k = kring(); if (k && ready) past([...k.m.keys()].map(i => S[i].c), k.m.size > 1 ? 8 : 7); } return bar(); }
  if (d.pl) { setPlek(d.pl); return panel(); }
  if (d.l) { if ((d.l === 'en') === EN) return; EN = d.l === 'en'; ls.set('bible-locale', d.l); ver = eigen(); texts(); names(); menu(); $('#paneel').innerHTML = ''; if (!$('#paneel').hidden) panel(); $('#onder').innerHTML = ''; bar(); day(); return stops(); }
  if (d.li) { runDay(false); setLight(d.li, d.li === 'klok' ? set.hour : undefined); return menu(); }
  if (d.set) { set[d.set] = !set[d.set]; save(); menu(); if (d.set === 'relief') relief(); if (d.set === 'borders') ['grens', 'landnaam'].forEach(l => map.setLayoutProperty(l, 'visibility', set.borders ? 'visible' : 'none')); if (d.set === 'stam') { ['stam', 'stamnaam'].forEach(l => map.setLayoutProperty(l, 'visibility', set.stam ? 'visible' : 'none')); kk = null; draw(); if (set.stam && cur < 0 && curSite < 0 && !route) go({ center: [35.350, 32.100], zoom: 7 }); } if (d.set === 'all') ['stip', 'stipnaam'].forEach(l => map.setLayoutProperty(l, 'visibility', set.all ? 'visible' : 'none')); if (d.set === 'web') { right(); clear(); web(); } if (d.set === 'spin') spin(set.spin && !set.flat && !still); return; }
  const A = {
    stam,
    menu() { const m = $('#menu'); m.hidden = !m.hidden; if (!m.hidden) menu(); }, in() { home = false; spin(false); map.zoomIn(); }, uit() { home = false; spin(false); map.zoomOut(); }, noord() { spin(false); map.easeTo({ bearing: 0, pitch: 0 }); }, '3d'() { flat(false); }, '2d'() { flat(true); }, wereld() { spin(false); home = true; extra = 0; map.flyTo({ center: [35.200, 24], zoom: baseZoom(), pitch: 0, bearing: 0, maxDuration: 2200 }); },
    licht() { runDay(false); setLight(document.body.classList.contains('nacht') ? 'dag' : 'nacht'); }, web() { set.web = !set.web; save(); right(); clear(); web(); }, nu() { runDay(false); const j = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' })); setLight('klok', j.getHours() + j.getMinutes() / 60); }, dagloop() { runDay(!dayRun); menu(); }, heel() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); }, husel() { tip = Math.floor(Math.random() * TOP.length); day(); },
    alles() { play(false); panel(false); cur = curSite = -1; route = null; view = { tab: view.tab }; hist.length = 0; hash(''); plek = 'met'; setFilter(null); }, orde() { set.orde = !set.orde; save(); pins(); bar(); panel(); map && map.setPadding(basePad()); }, dicht() { push(); hist.pop(); panel(false); if (cur >= 0 || curSite >= 0) { cur = curSite = -1; view = { tab: view.tab }; } if (route) { route = null; view = { tab: 'r' }; pins(); } view.q = ''; hash(''); stops(); bar(); }, terug: goBack, alle() { setFilter(null); view = { tab: 'e' }; panel(); }, hoog() { $('#paneel').classList.toggle('hoog'); },
    tl() { toTimeline(view.i); }, fav() { fav(view.i); const on = favs().includes(favKey(view.i)); t.classList.toggle('aan', on); t.setAttribute('aria-pressed', on); }, meer() { $('#tekst').classList.remove('dicht'); t.remove(); },
    vor() { play(false); step(-1); }, vol() { play(false); step(1); }, speel() { play(!timer); }, toon() { if (route || lvBar()) panel(); else if (cur >= 0) { view = { tab: 'e', d: 'e', i: cur }; panel(); } else { view = { tab: 'e' }; panel(); } }, filter() { view = { tab: 'e' }; if (filter !== null) setFilter(null); panel(); },
    hulp() { help(true); }, hulpdicht() { help(false); }, hulpweg() { ls.set('onk-3dkaart-hulp', '1'); hint(); }
  }[d.a]; if (A) A();
});
document.addEventListener('input', ev => { if (ev.target.id === 'q') { view.q = ev.target.value; panel(); } if (ev.target.id === 'klok') { const pl = dayRun; runDay(false); setLight('klok', +ev.target.value); if (pl) $('[data-a=dagloop]').innerHTML = ic('speel'); } if (ev.target.id === 'schuif') { const r = ev.target; r.dataset.d = 1; play(false); if (route) openStop(+r.value); else if (lvBar()) lvStap(+r.value); else { const i = list[+r.value]; cur = i; bar(); clearTimeout(r._t); r._t = setTimeout(() => openEvent(i, { quiet: 1, keep: 1 }), 160); } delete r.dataset.d; } });
document.addEventListener('change', ev => { if (ev.target.dataset.ver !== undefined) setVer(ev.target.value); });
document.addEventListener('keydown', ev => { if (ev.key !== 'Escape') return; if (!$('#venster').hidden) help(false); else if (!$('#menu').hidden) $('#menu').hidden = true; else if (!$('#paneel').hidden) $('[data-a=dicht]').click(); });
document.addEventListener('keydown', ev => { if (/INPUT|SELECT|TEXTAREA|BUTTON|^A$/.test(ev.target.tagName) || ev.metaKey || ev.ctrlKey || ev.altKey) return; if (ev.key === ' ') { ev.preventDefault(); play(!timer); } if (ev.key === '/') { ev.preventDefault(); panel(); $('#q').focus(); } });
/* the button to the site goes back to the page the visitor came from (a post, a reading group), so nothing is lost */
$('.pil').addEventListener('click', ev => { let b = ''; try { b = new URL(document.referrer).origin; } catch { } if (b === location.origin && history.length > 1 && !ev.metaKey && !ev.ctrlKey) { ev.preventDefault(); history.back(); } });
addEventListener('storage', ev => { if (ev.key === 'bible-locale' && (ev.newValue || '').startsWith('en') !== EN) location.reload(); });
addEventListener('hashchange', () => ready && fromHash());
addEventListener('onk-favs', () => { if (ready && view.tab === 'f' && !view.d && !$('#paneel').hidden) panel(); });   // favorieten.js: a change made on another device

document.body.classList.toggle('vlak', set.flat); night(); texts();
Promise.all([load('data/kaart.json?v=25e1d4901c'), load('data/leven.json?v=25e1d4901c').catch(() => null)]).then(([d, l]) => { D = d; LV = l; prep(); pins(); bar(); day(); stamTerug(); try { start(); } catch (e) { console.error(e); $('#laden p').textContent = T('Deze browser ondersteunt de kaart niet. WebGL is vereist.', 'This browser does not support the map. WebGL is required.'); } }).catch(e => { console.error(e); $('#laden p').textContent = T('De kaart is tijdelijk niet beschikbaar.', 'The map is temporarily unavailable.'); });
