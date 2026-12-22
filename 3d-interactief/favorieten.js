/* Timeline and map favourites belong to the account: the same list on phone, tablet and computer (2026-12-22, user).
 * Loaded by the map (index.html) and by koppeling.js in the app. The list itself stays in localStorage "onk-tl-favs" (per account through onk-id.js).
 * Server: bible_settings, key "tl-favs", value {key:[time,1 on | 0 off]}. Per favourite the newest change wins, so removing works on every device too. */
(function () {
  if (window.__onkFav) return; window.__onkFav = 1;
  var URL_ = "https://vodswfyhlwvhhkqewtap.supabase.co/rest/v1/bible_settings", KEY = "sb_publishable_TWZO4LBJZCVPuXG9pAknyA_7gxtFNfu";
  var LIST = "onk-tl-favs", busy = false, again = false, last = 0, tm = 0;
  function json(s, d) { try { var v = JSON.parse(s); return v && typeof v === "object" ? v : d; } catch (e) { return d; } }
  function wie() { try { var s = json(localStorage.getItem("bible-auth-v1"), null); return s && s.user && s.user.id && s.access_token ? { id: s.user.id, tok: s.access_token, ok: !s.expires_at || s.expires_at * 1000 > Date.now() + 15000 } : null; } catch (e) { return null; } }
  function lees() { var a = null; try { a = json(localStorage.getItem(LIST), null); } catch (e) { } return Array.isArray(a) ? a : null; }
  /* what this device knows: the time of every change; a list that is there without times is older than any change */
  function stand(w) {
    var mk = LIST + "-tijd::" + w.id, m = json(localStorage.getItem(mk), null), a = lees(), nu = Date.now(), old = !m, ch = false; m = m || {};
    if (a) {
      a.forEach(function (k, i) { if (!m[k] || !m[k][1]) { m[k] = [old ? 1000 - i : nu - i, 1]; ch = true; } });
      if (!old) Object.keys(m).forEach(function (k) { if (m[k][1] && a.indexOf(k) < 0) { m[k] = [nu, 0]; ch = true; } });
    }
    if (ch) try { localStorage.setItem(mk, JSON.stringify(m)); } catch (e) { }
    return { m: m, mk: mk, ch: ch };
  }
  function kop(w) { return { apikey: KEY, Authorization: "Bearer " + w.tok, "Content-Type": "application/json" }; }
  function sync() {
    var w = wie(); if (!w || !w.ok || !navigator.onLine) return Promise.resolve();
    if (busy) { again = true; return Promise.resolve(); } busy = true; last = Date.now();
    return fetch(URL_ + "?select=value&key=eq.tl-favs&user_id=eq." + w.id, { headers: kop(w), cache: "no-store" }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (rows) {
      var w2 = wie(); if (!w2 || w2.id !== w.id) return;   // another account took over
      var far = json(rows[0] && rows[0].value, {}), s = stand(w), m = s.m, up = false;
      Object.keys(far).forEach(function (k) { var f = far[k]; if (Array.isArray(f) && (!m[k] || f[0] > m[k][0])) m[k] = [f[0], f[1] ? 1 : 0]; });
      Object.keys(m).forEach(function (k) { if (!far[k] || far[k][0] !== m[k][0] || far[k][1] !== m[k][1]) up = true; });
      var nw = Object.keys(m).filter(function (k) { return m[k][1]; }).sort(function (a, b) { return m[b][0] - m[a][0]; }), oud = lees() || [];
      localStorage.setItem(s.mk, JSON.stringify(m));
      if (nw.join() !== oud.join()) { localStorage.setItem(LIST, JSON.stringify(nw)); window.dispatchEvent(new CustomEvent("onk-favs")); }
      if (up) return fetch(URL_ + "?on_conflict=user_id,key", { method: "POST", keepalive: true, headers: Object.assign(kop(w), { Prefer: "resolution=merge-duplicates,return=minimal" }), body: JSON.stringify({ user_id: w.id, key: "tl-favs", value: JSON.stringify(m), updated_at: new Date().toISOString() }) });
    }).catch(function () { }).then(function () { busy = false; if (again) { again = false; return sync(); } });
  }
  /* a star was tapped: save at once; and look for changes of other devices when the page comes back and every minute */
  setInterval(function () {
    if (document.hidden) return; var w = wie(); if (!w) return;
    if (stand(w).ch) { clearTimeout(tm); tm = setTimeout(sync, 300); } else if (Date.now() - last > 60000) sync();
  }, 1000);
  document.addEventListener("visibilitychange", function () { var w = wie(); if (w && (!document.hidden || stand(w).ch)) sync(); });
  window.addEventListener("pagehide", function () { var w = wie(); if (w && stand(w).ch) sync(); });
  window.__onkFavSync = sync; sync();
})();
