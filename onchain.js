/* Live BEM stats + fake token checker. Read-only public JSON-RPC (eth_call / eth_blockNumber) from the browser.
   No wallet, no API keys, no backend. */
(function () {
  var T = function (k, v) { return window.TO ? window.TO.t(k, v) : k; };
  var BEM = '0x5ce033B2bFCa3Af30b3e8C8457DeaF776A8b695A';
  var BEM_LC = BEM.toLowerCase();
  var RPCS = [
    'https://bsc-dataseed.bnbchain.org',
    'https://bsc-dataseed1.defibit.io',
    'https://bsc-dataseed1.ninicoin.io',
    'https://bsc-rpc.publicnode.com'
  ];
  var SEL = { totalSupply: '0x18160ddd', decimals: '0x313ce567', name: '0x06fdde03', symbol: '0x95d89b41' };
  var MAX_SUPPLY_UNITS = 21000000n;

  function hostOf(u) { return u.replace(/^https?:\/\//, ''); }

  function post(rpc, body, ms) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 8000) : null;
    return fetch(rpc, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined,
      cache: 'no-store'
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }

  /* batch request across fallback RPCs; returns {results: {id: result}, rpc} */
  async function rpcBatch(calls) {
    var body = calls.map(function (c, i) { return { jsonrpc: '2.0', id: i + 1, method: c.method, params: c.params }; });
    var lastErr;
    for (var i = 0; i < RPCS.length; i++) {
      try {
        var data = await post(RPCS[i], body, 8000);
        if (!Array.isArray(data)) throw new Error('bad batch');
        var out = {};
        data.forEach(function (d) { out[d.id] = d; });
        return { results: calls.map(function (c, k) { return out[k + 1]; }), rpc: RPCS[i] };
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('no rpc');
  }
  /* single call with fallback; resolves to hex result or null when the call reverts (not a network error) */
  async function ethCall(to, data) {
    var lastErr;
    for (var i = 0; i < RPCS.length; i++) {
      try {
        var d = await post(RPCS[i], { jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: to, data: data }, 'latest'] }, 8000);
        if (d.error) return null;
        return d.result;
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('no rpc');
  }

  function fmtUnits(raw, decimals, maxFrac) {
    var base = 10n ** BigInt(decimals);
    var whole = raw / base;
    var frac = (raw % base).toString().padStart(decimals, '0').slice(0, maxFrac);
    var w = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return maxFrac > 0 ? w + '.' + frac : w;
  }

  /* ---------- live stats ---------- */
  var box = document.getElementById('live-box');
  var lastStats = null;
  function setText(id, v) { var n = document.getElementById(id); if (n) n.textContent = v; }
  function fmtTime(d) {
    try { return d.toLocaleString(window.TO && window.TO.lang()==='zh' ? 'zh-CN' : 'en-GB', { dateStyle: 'medium', timeStyle: 'medium' }); } catch (e) { return d.toString(); }
  }
  function renderStats() {
    if (!lastStats) return;
    var s = lastStats;
    setText('live-supply', fmtUnits(s.supply, s.decimals, 4) + ' BEM');
    var bp = Number((s.supply * 1000000n) / (MAX_SUPPLY_UNITS * (10n ** BigInt(s.decimals)))) / 10000; // percent, 4 decimals
    setText('live-pct', bp.toFixed(2) + '%');
    var fill = document.getElementById('live-fill');
    if (fill) fill.style.width = Math.max(0.6, Math.min(100, bp)) + '%';
    var bar = document.getElementById('live-bar');
    if (bar) bar.setAttribute('aria-valuenow', bp.toFixed(2));
    setText('live-block', s.block.toLocaleString('en-US'));
    setText('live-time', fmtTime(s.time) + ' (' + T('js.localtime') + ')');
    setText('live-rpc', hostOf(s.rpc));
    setText('live-ident', s.ident);
  }
  var busy = false;
  async function loadStats() {
    if (!box || busy) return;
    busy = true;
    var msg = document.getElementById('live-msg');
    if (!lastStats) { box.setAttribute('data-state', 'loading'); msg.setAttribute('data-i18n', 'live.loading'); msg.textContent = T('live.loading'); }
    try {
      var r = await rpcBatch([
        { method: 'eth_call', params: [{ to: BEM, data: SEL.totalSupply }, 'latest'] },
        { method: 'eth_blockNumber', params: [] },
        { method: 'eth_call', params: [{ to: BEM, data: SEL.decimals }, 'latest'] },
        { method: 'eth_call', params: [{ to: BEM, data: SEL.symbol }, 'latest'] }
      ]);
      var rs = r.results;
      if (!rs[0] || !rs[0].result || !rs[1] || !rs[1].result || !rs[2] || !rs[2].result) throw new Error('bad result');
      var supply = BigInt(rs[0].result);
      var block = parseInt(rs[1].result, 16);
      var decimals = Number(BigInt(rs[2].result));
      if (!(decimals >= 0 && decimals <= 36)) throw new Error('bad decimals');
      var sym = rs[3] && rs[3].result ? decodeString(rs[3].result) : null;
      lastStats = { supply: supply, block: block, decimals: decimals, time: new Date(), rpc: r.rpc, ident: (sym || '?') + ' · decimals ' + decimals };
      box.setAttribute('data-state', 'ok');
      msg.removeAttribute('data-i18n');
      msg.textContent = '';
      renderStats();
    } catch (e) {
      if (!lastStats) {
        box.setAttribute('data-state', 'error');
        msg.setAttribute('data-i18n', 'live.error');
        msg.textContent = T('live.error');
      } else {
        box.setAttribute('data-state', 'stale');
        msg.setAttribute('data-i18n', 'live.error');
        msg.textContent = T('live.error');
      }
    }
    busy = false;
  }

  /* ---------- ABI string decode ---------- */
  function hexToBytes(h) {
    h = h.replace(/^0x/, '');
    var out = [];
    for (var i = 0; i + 1 < h.length; i += 2) out.push(parseInt(h.substr(i, 2), 16));
    return out;
  }
  function decodeString(hex) {
    if (!hex || hex === '0x') return null;
    var b = hexToBytes(hex);
    var dec = new TextDecoder('utf-8', { fatal: false });
    var clean = function (arr) { return dec.decode(new Uint8Array(arr)).replace(/\u0000/g, '').trim(); };
    if (b.length === 32) { var s = clean(b); return s || null; }            // bytes32 style
    if (b.length >= 96) {
      var len = 0;
      for (var i = 56; i < 64; i++) len = len * 256 + b[i];
      if (len > 0 && len <= b.length - 64) { var s2 = clean(b.slice(64, 64 + len)); return s2 || null; }
    }
    return null;
  }

  /* ---------- fake token checker ---------- */
  var form = document.getElementById('chk-form');
  var input = document.getElementById('chk-input');
  var out = document.getElementById('chk-result');
  var KNOWN = ['0xb8e8c5fc8aa497599eaa8520b017630c5ca73ef1'];
  var token = 0;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function normalize(raw) {
    var s = (raw || '').replace(/[\s\u200b-\u200d\ufeff]/g, '');
    var added = false;
    if (/^0X/.test(s)) s = '0x' + s.slice(2);
    if (/^[0-9a-fA-F]{40}$/.test(s)) { s = '0x' + s; added = true; }
    if (!/^0x[0-9a-fA-F]{40}$/.test(s)) return null;
    return { addr: s, added: added };
  }

  function show(state, html) { out.setAttribute('data-state', state); out.innerHTML = html; }

  var lastCheck = null;
  async function runCheck() {
    var my = ++token;
    var raw = input.value;
    if (!raw.trim()) { lastCheck = null; show('idle', '<p>' + esc(T('chk.empty')) + '</p>'); return; }
    var n = normalize(raw);
    if (!n) { lastCheck = { bad: true }; show('bad', '<p><strong>✕</strong> ' + esc(T('chk.bad')) + '</p>'); return; }
    var lc = n.addr.toLowerCase();
    lastCheck = { addr: n.addr, added: n.added };
    var extra = n.added ? '<p class="chk-small">' + esc(T('chk.added0x')) + '</p>' : '';
    var addrHtml = '<code class="addr" translate="no">' + esc(n.addr) + '</code>';
    if (lc === BEM_LC) {
      show('official', '<p class="chk-title">✓ ' + esc(T('chk.official')) + '</p>' + addrHtml + '<p>' + esc(T('chk.official.p')) + '</p>' + extra);
      return;
    }
    var known = KNOWN.indexOf(lc) !== -1;
    var base = '<p class="chk-title">⚠ ' + esc(T('chk.notofficial')) + '</p>' + addrHtml + '<p>' + esc(T('chk.notofficial.p')) + '</p>' +
      (known ? '<p>' + esc(T('chk.knownex')) + '</p>' : '') + extra;
    show('warn', base + '<p class="chk-small" data-reading="1">' + esc(T('chk.reading')) + '</p>');
    try {
      var rs = await Promise.all([ethCall(n.addr, SEL.name), ethCall(n.addr, SEL.symbol)]);
      if (my !== token) return;
      var name = decodeString(rs[0]), sym = decodeString(rs[1]);
      var tail;
      if (name || sym) {
        tail = '<p>' + esc(T('chk.claims')) + '</p><ul class="chk-claims">' +
          '<li><span>' + esc(T('chk.name')) + '</span> <code translate="no">' + esc(name || '—') + '</code></li>' +
          '<li><span>' + esc(T('chk.symbol')) + '</span> <code translate="no">' + esc(sym || '—') + '</code></li></ul>';
        if (/tape\s*out|\bbem\b|tapeout/i.test((name || '') + ' ' + (sym || ''))) tail += '<p class="chk-flag">' + esc(T('chk.namealike')) + '</p>';
      } else {
        tail = '<p class="chk-small">' + esc(T('chk.noinfo')) + '</p>';
      }
      show('warn', base + tail);
    } catch (e) {
      if (my !== token) return;
      show('warn', base + '<p class="chk-small">' + esc(T('chk.rpcfail')) + '</p>');
    }
  }

  if (form && input) {
    form.addEventListener('submit', function (e) { e.preventDefault(); runCheck(); });
    document.getElementById('chk-clear').addEventListener('click', function () { input.value = ''; token++; lastCheck = null; show('idle', ''); input.focus(); });
    Array.prototype.forEach.call(document.querySelectorAll('.chk-try'), function (b) {
      b.addEventListener('click', function () { input.value = b.getAttribute('data-addr'); runCheck(); input.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    });
  }

  var refresh = document.getElementById('live-refresh');
  if (refresh) refresh.addEventListener('click', loadStats);

  document.addEventListener('langchange', function () {
    if (lastStats) renderStats();
    if (lastCheck && input && input.value.trim()) runCheck();
    var msg = document.getElementById('live-msg');
    if (msg && msg.getAttribute('data-i18n')) msg.textContent = T(msg.getAttribute('data-i18n'));
  });

  window.__toDecode = decodeString;
  window.__toNormalize = normalize;
  loadStats();
  setInterval(function () { if (!document.hidden) loadStats(); }, 60000);
})();
