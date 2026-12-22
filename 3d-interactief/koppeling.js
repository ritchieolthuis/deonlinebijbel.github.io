/* Bible map: links the app to the map (/3d-interactief/). Loaded by bible.js and onk-tabs.js.
 * 1. The menu Meer (row "Bijbelkaart" under Onderwerpen), the saved timeline favourites on Bewaard (pin next to the star), the view chooser ("Kaart"), the events view (button in the bar below) and the panel (pin next to a title).
 * 2. window.__onkPlek: the place picker and the link of a place, used by posts, replies (community-nieuw.js) and reading groups (bible.js). */
(function () {
  if (window.__onkKaart) return; window.__onkKaart = 1;
  var fs = document.createElement("script"); fs.async = true; fs.src = "/3d-interactief/favorieten.js?v=0284950cd8"; document.head.appendChild(fs);   // favourites per account
  var en = function () { return (window.__onkLocale || document.documentElement.lang || "nl").toLowerCase().indexOf("en") === 0; };
  var T = function (n, e) { return en() ? e : n; };
  var PIN = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>';
  var go = function (h) { var v = (new URLSearchParams(location.search).get("v") || "").toLowerCase(); location.href = "/3d-interactief/" + (/^(sv|hsv|nbg51|kjv)$/.test(v) ? "?v=" + v : "") + (h ? "#" + h : ""); };
  function here() { // the chapter being read
    var m = (new URLSearchParams(location.search).get("ref") || "").match(/^([0-9A-Z]{3})\.(\d+)(?:\.(\d+))?/); return m ? "v=" + m[1] + "." + m[2] + (m[3] ? "." + m[3] : "") : "";
  }
  var st = document.createElement("style");
  st.textContent = ".otl-choose .otl-opts{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))!important}.onk-kp{border:0;background:none;padding:0;width:30px;height:30px;border-radius:50%;display:inline-grid;place-items:center;color:var(--header,#29546c);cursor:pointer;flex:none}.onk-kp:hover{background:var(--paper-deep,#eaeef0)}.onk-bw-row>button.onk-kpb{width:34px!important;min-width:34px!important;height:34px!important;margin:0!important;padding:0!important;color:rgb(41,84,108)!important}.onk-kb{display:inline-flex!important;align-items:center;gap:6px}@media(max-width:519px){.otl-choose .otl-opts{grid-template-columns:1fr!important}}";
  document.head.appendChild(st);
  /* the name of the place or person that was opened on the map is marked in the Bible text. No change to the text itself: CSS highlights. */
  var gl = null, glR = [], glOn = 0, glN = -1; try { gl = JSON.parse(sessionStorage.getItem("onk-kaart-geel")); sessionStorage.removeItem("onk-kaart-geel"); } catch (e) { }
  if (!window.Highlight || !window.CSS || !CSS.highlights) gl = null;
  if (gl) st.textContent += "::highlight(onk-naam){background-color:#ffd84d;color:#1d2b33}";
  function geel() {
    if (!gl) return; var on = 0; try { on = localStorage.getItem("onk-tl-on") === "1"; } catch (e) { } if (on) glOn = 1; else if (glOn) { CSS.highlights.delete("onk-naam"); gl = null; return; }   // timeline switched off: the yellow goes too
    var aantal = document.querySelectorAll("[data-v],[data-pv]").length, zelfde = aantal === glN; glN = aantal;   // more verses on the page (whole chapter): look again
    if (zelfde && glR.length && glR.every(function (r) { return r.startContainer.isConnected && !r.collapsed; })) return; glR = [];
    var ref = new URLSearchParams(location.search).get("ref") || "";
    Object.keys(gl.v).forEach(function (k) {
      var c = k.split("."), sec = document.querySelector('section[data-onk-sec="' + gl.n + ":" + c[0] + '"]'), hier = ref.indexOf(gl.b + "." + c[0] + ".") === 0 || ref === gl.b + "." + c[0] || location.pathname.indexOf("/" + gl.s + "/" + c[0] + "/") === 0;
      if (!sec && (!hier || document.querySelector("section[data-onk-sec]"))) return;
      var top = function (l) { l = [].slice.call(l); return l.filter(function (x) { return !l.some(function (y) { return y !== x && y.contains(x); }); }); }, root = sec || document.querySelector(".onk-read-top") || document;
      var a = top(root.querySelectorAll('[data-v="' + c[1] + '"]:not(sup):not(button)')), groups = top(root.querySelectorAll('[data-pv="' + c[1] + '"]')).map(function (x) { return [x]; }); if (a.length) groups.push(a);
      groups.forEach(function (g) {
        var N = [], t = ""; g.forEach(function (x) { var w = document.createTreeWalker(x, 4), n; while ((n = w.nextNode())) if (!n.parentNode.closest("sup,button")) { N.push([t.length, n]); t += n.data; } });
        gl.v[k].forEach(function (m) { var i = -1; for (var j = 0; j <= m[1]; j++) { i = t.indexOf(m[0], i + 1); if (i < 0) return; }
          var at = function (p, e) { for (var q = N.length - 1; q >= 0; q--) if (N[q][0] < p || (!e && N[q][0] === p)) return [N[q][1], p - N[q][0]]; }, s = at(i), z = at(i + m[0].length, 1), r = document.createRange(); r.setStart(s[0], s[1]); r.setEnd(z[0], z[1]); glR.push(r); });
      });
    });
    if (glR.length) { var H = new Highlight(); glR.forEach(function (r) { H.add(r); }); H.priority = 5; CSS.highlights.set("onk-naam", H); }
  }
  /* the family tree of the people in an event: an icon next to the pin */
  var BOOM = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><circle cx="12" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M12 7.500V12M6 16.500V12h12v4.500"/></svg>', WIE = null, wieL = 0;
  function wie(f) { if (WIE) return true; if (wieL || !window.__onkTLStam) return false; wieL = 1; var s = document.querySelector('script[src*="boektijdlijn.js"]'), q = s && s.src.split("?")[1]; fetch("/boektijdlijn/stam-wie.json" + (q ? "?" + q : "")).then(function (r) { return r.json(); }).then(function (d) { WIE = d; }).catch(function () { }); return false; }
  function boom(n, cl) { var p = document.createElement("button"); p.type = "button"; p.className = cl; p.innerHTML = BOOM; p.setAttribute("data-boom", ""); p.title = T("Stamboom", "Family tree"); p.setAttribute("aria-label", p.title); p.onclick = function (e) { e.preventDefault(); e.stopPropagation(); window.__onkTLStam(n); }; return p; }
  function echt(l) { return l.filter(function (x) { return x[0] !== "~"; }); }   // "~": nobody in the event itself, so no family tree button
  function bomen() {
    var c = document.querySelectorAll(".otl-panel .otl-chips .onk-kp:not([data-boom]):not([data-bk])"), o = document.querySelectorAll("[data-otl-open] ~ .onk-kpb:not([data-boom]):not([data-bk])"), b = document.querySelector("#oev-det .oev-btns [data-kaart]:not([data-bk])");
    if (!c.length && !o.length && !b || !wie()) return;
    [].forEach.call(c, function (p) { p.setAttribute("data-bk", ""); var f = p.parentNode.querySelector(".otl-chip[data-code]"), n = WIE[f.getAttribute("data-code") + "." + f.getAttribute("data-i") + "." + f.getAttribute("data-j")]; if (n && echt(n).length) p.insertAdjacentElement("afterend", boom(echt(n), "onk-kp")); });
    [].forEach.call(o, function (p) { p.setAttribute("data-bk", ""); var f = p.parentNode.querySelector("[data-otl-open]"), n = WIE[f.getAttribute("data-otl-open").replace(/:/g, ".")]; if (n && echt(n).length) p.insertAdjacentElement("afterend", boom(echt(n), p.className)); });
    if (b) { b.setAttribute("data-bk", ""); var k = window.__onkTLNode ? window.__onkTLNode() : [], n = []; k.forEach(function (x) { (WIE["@" + x] || []).forEach(function (y) { if (n.indexOf(y) < 0) n.push(y); }); }); n = echt(n).slice(0, 8); if (n.length) { var e = boom(n, "oev-b2 onk-kb"); e.insertAdjacentHTML("beforeend", "<span>" + T("Stamboom", "Family tree") + "</span>"); b.insertAdjacentElement("afterend", e); } }
  }
  function tick() {
    geel(); bomen();
    var o = document.querySelector(".otl-choose .otl-opts");
    if (o && !o.querySelector("[data-kaart]")) {
      o.insertAdjacentHTML("beforeend", '<button type="button" class="otl-opt" data-kaart=""><div class="otl-ill"><svg viewBox="0 0 220 78"><circle cx="110" cy="39" r="31"/><path d="M79 39h62M110 8c11 10 14 21 14 31s-3 21-14 31c-11-10-14-21-14-31s3-21 14-31z" stroke="#9aa7af" stroke-width="1.600"/><path d="M122 38s9-8 9-15a9 9 0 0 0-18 0c0 7 9 15 9 15z" fill="#fff"/><circle cx="122" cy="23" r="3"/></svg></div><b>' + T("Kaart", "Map") + "</b><span>" + T("Alle gebeurtenissen op de wereldkaart, met locaties en verwante gedeelten.", "All events on the world map, with locations and related passages.") + "</span></button>");
      o.querySelector("[data-kaart]").addEventListener("click", function (e) { e.stopPropagation(); go(here()); });
      var sub = document.querySelector(".otl-choose p.sub"); if (sub) sub.textContent = T("Kies hoe je de Bijbel wilt bekijken.", "Choose how you want to see the Bible.");
    }
    var b = document.querySelector("#oev-det .oev-btns");
    if (b && !b.querySelector("[data-kaart]")) {
      var rd = b.querySelector("#oev-rd"), k = document.createElement("button"); k.type = "button"; k.className = "oev-b2 onk-kb"; k.setAttribute("data-kaart", ""); k.innerHTML = PIN + "<span>" + T("Kaart", "Map") + "</span>"; k.title = T("Toon op de kaart", "Show on the map");
      k.onclick = function () { var s = document.querySelector(".oev-n.sel .oev-star,.oev-n.sel .r"), r = document.querySelector(".oev-n.sel .r"); go("q=" + encodeURIComponent(r ? r.textContent.split(";")[0].trim() : "")); };
      b.insertBefore(k, rd || null);
    }
    [].forEach.call(document.querySelectorAll(".otl-panel .otl-chips"), function (c) {
      if (c.querySelector(".onk-kp")) return; var f = c.querySelector(".otl-chip[data-code]"); if (!f) return;
      var p = document.createElement("button"); p.type = "button"; p.className = "onk-kp"; p.innerHTML = PIN; p.title = T("Toon op de kaart", "Show on the map"); p.setAttribute("aria-label", p.title);
      p.onclick = function (e) { e.stopPropagation(); go("t=" + f.getAttribute("data-code") + "." + f.getAttribute("data-i") + "." + f.getAttribute("data-j")); }; c.appendChild(p);
    });
    [].forEach.call(document.querySelectorAll("[data-otl-open]"), function (o) {
      var r = o.parentNode; if (!r || r.querySelector(".onk-kp")) return;
      var p = document.createElement("button"); p.type = "button"; p.className = "onk-kp onk-kpb flex-none rounded-full p-1.5"; p.innerHTML = PIN; p.title = T("Toon op de kaart", "Show on the map"); p.setAttribute("aria-label", p.title);
      p.onclick = function (e) { e.preventDefault(); e.stopPropagation(); go("t=" + o.getAttribute("data-otl-open").replace(/:/g, ".")); }; o.insertAdjacentElement("afterend", p);
    });
  }
  setInterval(tick, 350);
  /* menu Meer: the row under Onderwerpen, a copy of that row so it always has the look of the menu */
  function meer() {
    var m = document.querySelector(".onk-more"); if (!m) return;
    var own = m.querySelector("[data-onk-kaart]"), o = [].find.call(m.querySelectorAll(".onk-more-row"), function (r) { return !r.hasAttribute("data-onk-kaart") && r.querySelector('path[d="M4 18h10"]'); });
    if (!o) { if (own) own.remove(); return; }
    if (own && own.previousElementSibling === o) return; if (own) own.remove();
    var k = o.cloneNode(true), t = k.querySelector(".onk-more-t"), g = k.querySelector(".onk-more-ic svg"); k.setAttribute("data-onk-kaart", "");
    t.textContent = t.textContent.trim() === "Topics" ? "Bible map" : "Bijbelkaart";
    g.innerHTML = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.300 6.400-3.900 9c-2.600-2.600-3.900-5.600-3.900-9S9.400 5.600 12 3z"/>';
    k.onclick = function () { go(""); }; o.insertAdjacentElement("afterend", k);
  }
  /* ---------- place picker ---------- */
  var esc = function (x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var nrm = function (x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
  var DATA = null, self = (document.currentScript || {}).src || "", ver = (self.match(/[?&]v=([\w]+)/) || [])[1];
  function data() { return DATA || (DATA = fetch("/3d-interactief/data/kaart.json" + (ver ? "?v=" + ver : "")).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).catch(function (e) { DATA = null; throw e; })); }
  var url = function (n) { return "/3d-interactief/#plek=" + encodeURIComponent(n); };
  st.textContent += ".onk-plk{position:fixed;inset:0;z-index:2147483200;background:rgba(20,30,36,.4);display:flex;align-items:center;justify-content:center;padding:12px}.onk-plk *{box-sizing:border-box}.onk-plk-k{width:100%;max-width:520px;height:min(620px,calc(100vh - 24px));height:min(620px,calc(100dvh - 24px));display:flex;flex-direction:column;background:var(--paper,#f4f6f7);border-radius:24px;padding:18px;box-shadow:0 8px 30px rgba(0,0,0,.2);color:var(--ink,#1d2b33);font:500 15px/1.4 Inter,system-ui,sans-serif}.onk-plk-h{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px}.onk-plk-h b{font:600 20px/1.2 'DM Sans',Inter,system-ui,sans-serif}.onk-plk-x{flex:none;width:34px;height:34px;border:0;border-radius:50%;background:var(--paper-deep,#eaeef0);color:var(--ink-soft,#29546c);display:grid;place-items:center;cursor:pointer;padding:0}.onk-plk-k input{flex:none;width:100%;height:46px;padding:0 14px;border:1px solid rgba(29,43,51,.15);border-radius:12px;background:var(--surface,#fff);color:inherit;font:400 16px Inter,system-ui,sans-serif;outline:0}.onk-plk-k input:focus{border-color:rgba(41,84,108,.5);box-shadow:0 0 0 3px rgba(41,84,108,.18)}.onk-plk-l{flex:1;min-height:0;overflow:auto;margin-top:10px;overscroll-behavior:contain}.onk-plk-l p{margin:10px 2px 6px;font-size:12.5px;color:var(--ink-muted,#9aa7af)}.onk-plk-r{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:8px 12px;border:0;border-bottom:1px solid var(--line,#eef1f3);background:var(--surface,#fff);color:var(--header,#29546c);text-align:left;cursor:pointer;font:inherit}.onk-plk-r:first-of-type{border-radius:12px 12px 0 0}.onk-plk-r:last-of-type{border-bottom:0;border-radius:0 0 12px 12px}.onk-plk-r:only-of-type{border-radius:12px}.onk-plk-r:hover,.onk-plk-r:focus-visible{background:var(--paper-deep,#eaeef0);outline:0}.onk-plk-r span{min-width:0}.onk-plk-r b{display:block;font-weight:600;color:var(--ink,#1d2b33);overflow-wrap:anywhere}.onk-plk-r small{display:block;font-size:12.5px;color:#66747c}"
    + ".onk-plek-rij{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}.onk-plek{display:inline-flex;align-items:center;gap:7px;max-width:100%;padding:7px 12px;border-radius:999px;background:var(--paper-deep,#eaeef0);color:var(--header,#29546c)!important;font:600 13.5px/1.3 Inter,system-ui,sans-serif;text-decoration:none;white-space:normal}.onk-plek span{min-width:0;overflow-wrap:anywhere}.onk-plek button{display:grid;place-items:center;flex:none;width:22px;height:22px;margin:-3px -6px -3px 0;padding:0;border:0;background:none;color:inherit;cursor:pointer}a.onk-plek:hover{background:var(--line-strong,#d2d9dd)}";
  /* pick({refs:["MAT.2.1-6"]}) resolves to {nl,en,name,url} or null. The places of those verses come first. */
  function pick(o) {
    return new Promise(function (done) {
      var bg = document.createElement("div"), e = en() ? 1 : 0, D = null, rows = [], prev = document.activeElement; bg.className = "onk-plk";
      bg.innerHTML = '<div class="onk-plk-k" role="dialog" aria-modal="true" aria-label="' + T("Locatie toevoegen", "Add location") + '"><div class="onk-plk-h"><b>' + T("Locatie toevoegen", "Add location") + '</b><button type="button" class="onk-plk-x" aria-label="' + T("Sluiten", "Close") + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><input type="search" autocomplete="off" placeholder="' + T("Zoek een plaats uit de Bijbel", "Search a place in the Bible") + '" aria-label="' + T("Zoek een plaats uit de Bijbel", "Search a place in the Bible") + '"><div class="onk-plk-l"><p>' + T("Laden...", "Loading...") + "</p></div></div>";
      var inp = bg.querySelector("input"), L = bg.querySelector(".onk-plk-l");
      function shut(v) { removeEventListener("keydown", key, true); bg.remove(); try { prev && prev.focus && prev.focus({ preventScroll: true }); } catch (x) { } done(v || null); }
      function key(ev) { if (ev.key === "Escape") { ev.preventDefault(); ev.stopImmediatePropagation(); shut(); } else if (ev.key === "Enter" && ev.target === inp) { ev.preventDefault(); ev.stopImmediatePropagation(); if (inp.value.trim() && rows[0] !== undefined) choose(rows[0]); } }
      function choose(i) { var p = D.places[i], n = p[12] || p[0], g = p[13] || p[1]; shut({ nl: n, en: g, name: e ? g : n, url: url(e ? g : n) }); }
      function near() { // the places named in the chosen verses, then the places of the events around them
        var a = [], b = []; (o && o.refs || []).forEach(function (r) {
          var m = String(r || "").replace(/:/g, ".").match(/^([0-9A-Z]{3})\.(\d+)(?:\.(\d+)(?:-(\d+))?)?$/); if (!m) return; var bi = D.books.findIndex(function (x) { return x[0] === m[1]; }), c = +m[2], v = +m[3] || 1, z = +m[4] || +m[3] || 999;
          D.places.forEach(function (p, i) { if (p[7].some(function (q) { return q[0] === bi && q[1] === c && q[2] >= v && q[2] <= z; })) a.push(i); });
          D.events.forEach(function (x) { if (x[0] === bi && x[6].some(function (q) { return q[0] === c && q[1] <= z && q[2] >= v; })) b = b.concat(x[7]); });
        }); return a.concat(b).filter(function (x, i, l) { return l.indexOf(x) === i; }).slice(0, 12);
      }
      function row(i) { var p = D.places[i], n = p[7].length, f = p[7][0], s = n ? D.books[f[0]][1 + e] + " " + f[1] + ", " + n + (n === 1 ? T(" vers", " verse") : T(" verzen", " verses")) : T("Traditionele locatie", "Traditional location"); return '<button type="button" class="onk-plk-r" data-i="' + i + '">' + PIN + "<span><b>" + esc(p[12 + e] || p[e]) + "</b><small>" + esc(s) + "</small></span></button>"; }
      function draw() {
        if (!D) return; var q = nrm(inp.value), h = "", many = function (a, b) { return D.places[b][7].length - D.places[a][7].length; };
        if (q) {
          rows = D.places.map(function (_, i) { return i; }).filter(function (i) { var p = D.places[i]; return (" " + nrm([p[0], p[1], p[12], p[13], p[8], p[6]].join(" "))).indexOf(" " + q) >= 0; });
          var st0 = function (i) { var p = D.places[i]; return nrm(p[e]).indexOf(q) === 0 ? 0 : nrm(p[1 - e]).indexOf(q) === 0 ? 1 : 2; };
          rows.sort(function (a, b) { return st0(a) - st0(b) || many(a, b); }); rows = rows.slice(0, 60);
          h = rows.length ? rows.map(row).join("") : "<p>" + T("Geen plaats gevonden.", "No place found.") + "</p>";
        } else {
          var nb = near(), rest = D.places.map(function (_, i) { return i; }).sort(many).filter(function (i) { return nb.indexOf(i) < 0; }).slice(0, 30); rows = nb.concat(rest);
          h = (nb.length ? "<p>" + T("Bij dit Bijbelgedeelte", "With this passage") + "</p><div>" + nb.map(row).join("") + "</div>" : "") + "<p>" + T("Vaak genoemd in de Bijbel", "Often named in the Bible") + "</p><div>" + rest.map(row).join("") + "</div>";
        }
        L.innerHTML = h; L.scrollTop = 0;
      }
      bg.addEventListener("click", function (ev) { ev.stopPropagation(); var r = ev.target.closest(".onk-plk-r"); if (r) choose(+r.getAttribute("data-i")); else if (ev.target === bg || ev.target.closest(".onk-plk-x")) shut(); });
      inp.addEventListener("input", draw); addEventListener("keydown", key, true); document.body.appendChild(bg);
      if (matchMedia("(pointer:fine)").matches) inp.focus();
      data().then(function (d) { D = d; draw(); }, function () { L.innerHTML = "<p>" + T("De plaatsen konden niet worden geladen. Controleer de verbinding.", "The places could not be loaded. Check the connection.") + "</p>"; });
    });
  }
  window.__onkPlek = { pick: pick, url: url, pin: PIN };
  new MutationObserver(meer).observe(document.documentElement, { childList: true, subtree: true }); meer();
})();
