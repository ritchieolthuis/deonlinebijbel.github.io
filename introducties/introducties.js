/* Toelichting per boek en hoofdstuk. Teksten: data/introducties/<nl|en>/<CODE>.json
   (gemaakt met claude-capabilities/scripts/introducties/build.py).
   window.OnkIntro.open({code, ch (0 = boek), lang, onRead}) */
(function () {
  if (window.OnkIntro) return;
  var cache = {}, el = null, prevFocus = null;
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M12 11v5.5"/><path d="M12 7.6h.01"/></svg>';
  var CSS = '.onk-info{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:transparent;color:#29546C;cursor:pointer}' +
    '.onk-info:hover{background:#eaeef0}.onk-info svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}' +
    '.onk-in-scrim{position:fixed;inset:0;z-index:100000;background:rgba(29,43,51,.38);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.onk-in-card{display:flex;flex-direction:column;width:100%;max-width:520px;max-height:min(80vh,640px);background:#fff;color:#1d2b33;border:1px solid rgba(29,43,51,.1);border-radius:18px;box-shadow:0 8px 30px rgba(0,0,0,.16);font-family:Inter,system-ui,sans-serif;text-align:left}' +
    '.onk-in-kop{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px 10px 20px;border-bottom:1px solid rgba(29,43,51,.1)}' +
    '.onk-in-kop h2{margin:0;font:600 1.15rem "DM Sans",Inter,system-ui,sans-serif}' +
    '.onk-in-x{flex:none;width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:#eaeef0;color:#29546C;cursor:pointer}' +
    '.onk-in-x svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}' +
    '.onk-in-tekst{overflow-y:auto;overscroll-behavior:contain;padding:14px 20px;font-size:15px;line-height:1.7}.onk-in-tekst p{margin:0 0 .8em}.onk-in-tekst p:last-child{margin:0}' +
    '.onk-in-voet{display:flex;flex-direction:column;gap:6px;padding:10px 16px calc(14px + env(safe-area-inset-bottom))}.onk-in-voet:empty{padding-top:0}' +
    '.onk-in-voet button{min-height:42px;border-radius:10px;border:0;cursor:pointer;font:600 14px Inter,system-ui,sans-serif}' +
    '.onk-in-lees{background:#29546C;color:#fff}.onk-in-boek{background:transparent;color:#29546C}' +
    '@media (max-width:520px){.onk-in-scrim{align-items:flex-end;padding:0}.onk-in-card{max-width:none;max-height:85dvh;border-radius:18px 18px 0 0}}';
  CSS += '.onk-in-sub{margin:18px 0 6px;font:700 11px Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#6b7a83}' +
    '.onk-in-vers{display:flex;gap:10px;width:100%;text-align:left;padding:9px 4px;border:0;border-top:1px solid rgba(29,43,51,.1);background:transparent;cursor:pointer;font:14px/1.45 Inter,system-ui,sans-serif;color:#1d2b33}' +
    '.onk-in-vers:hover{background:#f4f6f7}.onk-in-vers b{flex:none;min-width:116px;color:#29546C;font-weight:600}.onk-in-vers span{color:#1f6fb2;text-decoration:underline;text-underline-offset:3px}' +
    '.onk-in-link{display:inline;padding:0;border:0;background:none;font:inherit;color:#1f6fb2;text-decoration:underline;text-underline-offset:3px;cursor:pointer}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  function load(lang, code) {
    var key = lang + '/' + code;
    if (!cache[key]) {
      cache[key] = fetch('/data/introducties/' + key + '.json').then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
      cache[key].catch(function () { delete cache[key]; });
    }
    return cache[key];
  }
  function node(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function close() {
    if (!el) return;
    el.remove(); el = null;
    window.removeEventListener('keydown', onKey, true);
    if (prevFocus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  }
  function openVers(o, ch, a, z, lang) {
    close();
    var v = new URLSearchParams(location.search).get('v') || localStorage.getItem('bible-default-version') || (lang === 'en' ? 'kjv' : 'sv');
    if (o.base) { window.top.location.href = o.base + ch + '/' + (a ? '?ref=' + o.code + '.' + ch + '.' + a + (z > a ? '-' + z : '') + '&v=' + v : ''); return; }
    var achter = document.querySelector('.onk-pk');
    if (achter && achter.previousElementSibling) achter.previousElementSibling.click();
    window.dispatchEvent(new CustomEvent('openBibleVerse', { detail: a ? { code: o.code, chapter: ch, verseStart: a, verseEnd: z, version: v } : { code: o.code, chapter: ch, version: v } }));
  }
  /* Hoofdstukken en verzen in de tekst blauw en klikbaar: "(1 tot 2)", "Hoofdstuk 7 tot en met 12", "7:6-11". */
  var REF = /(\d+):(\d+)(?:-(\d+))?|([Hh]oofdstuk(?:ken)? |[Cc]hapters? )(\d+)(?:(?: tot en met | tot | en | to | through | and |-)\d+)*|\((\d+)(?:(?: tot en met | tot | en | to | through | and |-|, )\d+)*\)/g;
  function metLinks(p, t, o, max, lang) {
    var last = 0, m;
    REF.lastIndex = 0;
    while ((m = REF.exec(t))) {
      var ch = +(m[1] || m[5] || m[6]), v = m[1] ? +m[2] : 0, z = m[1] ? +(m[3] || m[2]) : 0;
      if (ch < 1 || ch > max) continue;
      var haak = m[6] ? 1 : 0, van = m.index + haak, tot = m.index + m[0].length - haak;
      p.appendChild(document.createTextNode(t.slice(last, van)));
      p.appendChild(link(t.slice(van, tot), o, ch, v, z, lang));
      last = tot;
    }
    p.appendChild(document.createTextNode(t.slice(last)));
    return p;
  }
  function link(text, o, ch, v, z, lang) {
    var b = node('button', 'onk-in-link', text);
    b.type = 'button';
    b.onclick = function () { openVers(o, ch, v, z, lang); };
    return b;
  }
  function open(o) {
    var en = o.lang === 'en', lang = en ? 'en' : 'nl';
    var again = !!el;
    if (!again) prevFocus = document.activeElement;
    close();
    el = node('div', 'onk-in-scrim');
    var card = node('div', 'onk-in-card');
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
    var kop = node('div', 'onk-in-kop'), h = node('h2', '', ' '), x = node('button', 'onk-in-x');
    x.type = 'button'; x.setAttribute('aria-label', en ? 'Close' : 'Sluiten');
    x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    x.onclick = close;
    var body = node('div', 'onk-in-tekst', en ? 'Loading…' : 'Laden…'), foot = node('div', 'onk-in-voet');
    kop.appendChild(h); kop.appendChild(x);
    card.appendChild(kop); card.appendChild(body); card.appendChild(foot);
    el.appendChild(card);
    el.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === el) close(); });
    document.body.appendChild(el);
    window.addEventListener('keydown', onKey, true);
    x.focus({ preventScroll: true });
    var mine = el;
    load(lang, o.code).then(function (d) {
      if (el !== mine) return;
      var ch = o.ch || 0, naam = ch ? d.n + ' ' + ch : d.n;
      h.textContent = naam; card.setAttribute('aria-label', naam);
      body.textContent = '';
      String(ch ? d.c[ch - 1] : d.b).split(/\n\s*\n/).forEach(function (p) { body.appendChild(metLinks(node('p'), p, o, d.c.length, lang)); });
      var ev = ch && d.e ? d.e[ch - 1] : [];
      if (ev.length) {
        body.appendChild(node('h3', 'onk-in-sub', en ? 'In this chapter' : 'In dit hoofdstuk'));
        ev.forEach(function (x) {
          var b = node('button', 'onk-in-vers');
          b.type = 'button';
          b.appendChild(node('b', '', (en ? (x[1] > x[0] ? 'verses ' : 'verse ') : (x[1] > x[0] ? 'vers ' : 'vers ')) + x[0] + (x[1] > x[0] ? '-' + x[1] : '')));
          b.appendChild(node('span', '', x[2]));
          b.onclick = function () { openVers(o, ch, x[0], x[1], lang); };
          body.appendChild(b);
        });
      }
      if (!ch && d.g && d.g.length) {
        body.appendChild(node('h3', 'onk-in-sub', en ? 'In this book' : 'In dit boek'));
        d.g.forEach(function (x) {
          var b = node('button', 'onk-in-vers');
          b.type = 'button';
          b.appendChild(node('b', '', (en ? (x[1] > x[0] ? 'chapters ' : 'chapter ') : 'hoofdst. ') + x[0] + (x[1] > x[0] ? '-' + x[1] : '')));
          b.appendChild(node('span', '', x[2]));
          b.onclick = function () { openVers(o, x[0], 0, 0, lang); };
          body.appendChild(b);
        });
      }
      if (ch && o.onRead) {
        var lees = node('button', 'onk-in-lees', (en ? 'Read ' : 'Lees ') + naam);
        lees.type = 'button'; lees.onclick = function () { close(); o.onRead(); };
        foot.appendChild(lees);
      }
      if (ch) {
        var boek = node('button', 'onk-in-boek', (en ? 'About the book ' : 'Over het boek ') + d.n);
        boek.type = 'button'; boek.onclick = function () { open({ code: o.code, ch: 0, lang: lang, base: o.base }); };
        foot.appendChild(boek);
      }
    }, function () {
      if (el !== mine) return;
      body.textContent = en ? 'The introduction could not be loaded. Check your connection.' : 'De toelichting kon niet worden geladen. Controleer je verbinding.';
    });
  }
  window.OnkIntro = { open: open, icon: ICON };
})();
