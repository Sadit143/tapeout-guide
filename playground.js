/* NAND playground — teaching toy. Everything runs locally; nothing is sent anywhere. */
(function () {
  var svg = document.getElementById('pg-svg');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var T = function (k) { return window.TO ? window.TO.t(k) : k; };

  /* Gate: {id, a, b, x, y} where a/b name an input id or gate id. x,y = centre. */
  var PRESETS = {
    not: {
      H: 170, W: 520,
      inputs: [{ id: 'A', label: 'A', x: 46, y: 85 }],
      gates: [{ id: 'g1', a: 'A', b: 'A', x: 230, y: 85 }],
      outs: [{ from: 'g1', label: 'Y', x: 470, y: 85 }]
    },
    and: {
      H: 200, W: 520,
      inputs: [{ id: 'A', label: 'A', x: 46, y: 60 }, { id: 'B', label: 'B', x: 46, y: 140 }],
      gates: [{ id: 'g1', a: 'A', b: 'B', x: 190, y: 100 }, { id: 'g2', a: 'g1', b: 'g1', x: 340, y: 100 }],
      outs: [{ from: 'g2', label: 'Y', x: 470, y: 100 }]
    },
    or: {
      H: 200, W: 520,
      inputs: [{ id: 'A', label: 'A', x: 46, y: 52 }, { id: 'B', label: 'B', x: 46, y: 148 }],
      gates: [
        { id: 'g1', a: 'A', b: 'A', x: 180, y: 52 },
        { id: 'g2', a: 'B', b: 'B', x: 180, y: 148 },
        { id: 'g3', a: 'g1', b: 'g2', x: 340, y: 100 }
      ],
      outs: [{ from: 'g3', label: 'Y', x: 470, y: 100 }]
    },
    xor: {
      H: 230, W: 520,
      inputs: [{ id: 'A', label: 'A', x: 40, y: 56 }, { id: 'B', label: 'B', x: 40, y: 174 }],
      gates: [
        { id: 'g1', a: 'A', b: 'B', x: 150, y: 115 },
        { id: 'g2', a: 'A', b: 'g1', x: 280, y: 62 },
        { id: 'g3', a: 'g1', b: 'B', x: 280, y: 168 },
        { id: 'g4', a: 'g2', b: 'g3', x: 400, y: 115 }
      ],
      outs: [{ from: 'g4', label: 'Y', x: 482, y: 115 }]
    },
    half: {
      H: 310, W: 520,
      inputs: [{ id: 'A', label: 'A', x: 40, y: 60 }, { id: 'B', label: 'B', x: 40, y: 190 }],
      gates: [
        { id: 'g1', a: 'A', b: 'B', x: 150, y: 125 },
        { id: 'g2', a: 'A', b: 'g1', x: 280, y: 66 },
        { id: 'g3', a: 'g1', b: 'B', x: 280, y: 184 },
        { id: 'g4', a: 'g2', b: 'g3', x: 400, y: 125 },
        { id: 'g5', a: 'g1', b: 'g1', x: 280, y: 268 }
      ],
      outs: [{ from: 'g4', label: 'SUM', x: 482, y: 125 }, { from: 'g5', label: 'CARRY', x: 482, y: 268 }]
    },
    latch: {
      H: 250, W: 520,
      inputs: [{ id: 'S', label: 'S̄', x: 46, y: 62, init: 1 }, { id: 'R', label: 'R̄', x: 46, y: 192, init: 1 }],
      gates: [
        { id: 'g1', a: 'S', b: 'g2', x: 250, y: 66 },
        { id: 'g2', a: 'g1', b: 'R', x: 250, y: 188 }
      ],
      outs: [{ from: 'g1', label: 'Q', x: 474, y: 66 }, { from: 'g2', label: 'Q̄', x: 474, y: 188 }]
    }
  };
  var ORDER = ['not', 'and', 'or', 'xor', 'half', 'latch'];
  var GW = 76, GH = 44, IR = 18;

  var state = { preset: 'not', inputs: {}, gates: {} };

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function evaluate(p, st) {
    var changed = true, guard = 0;
    while (changed && guard < 24) {
      changed = false; guard++;
      p.gates.forEach(function (g) {
        var a = val(g.a, st), b = val(g.b, st);
        var out = (a && b) ? 0 : 1;
        if (st.gates[g.id] !== out) { st.gates[g.id] = out; changed = true; }
      });
    }
  }
  function val(id, st) { return id in st.inputs ? st.inputs[id] : (st.gates[id] || 0); }

  function resetState() {
    var p = PRESETS[state.preset];
    state.inputs = {}; state.gates = {};
    p.inputs.forEach(function (i) { state.inputs[i.id] = i.init != null ? i.init : 0; });
    p.gates.forEach(function (g) { state.gates[g.id] = 0; });
    evaluate(p, state);
  }

  function srcPoint(p, id) {
    var i = p.inputs.filter(function (x) { return x.id === id; })[0];
    if (i) return { x: i.x + IR, y: i.y };
    var g = p.gates.filter(function (x) { return x.id === id; })[0];
    return { x: g.x + GW / 2, y: g.y };
  }
  function wirePath(x1, y1, x2, y2) {
    var dx = Math.max(34, Math.abs(x2 - x1) * 0.5);
    if (x2 < x1) dx = Math.max(dx, 70);
    return 'M' + x1 + ' ' + y1 + ' C' + (x1 + dx) + ' ' + y1 + ' ' + (x2 - dx) + ' ' + y2 + ' ' + x2 + ' ' + y2;
  }

  var wireNodes = [], gateNodes = {}, inputNodes = {}, outNodes = [];

  function build() {
    var p = PRESETS[state.preset];
    svg.setAttribute('viewBox', '0 0 ' + p.W + ' ' + p.H);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    wireNodes = []; gateNodes = {}; inputNodes = {}; outNodes = [];

    var gWires = el('g', { 'class': 'pg-wires' }, svg);
    p.gates.forEach(function (g) {
      [['a', -11], ['b', 11]].forEach(function (pin) {
        var s = srcPoint(p, g[pin[0]]);
        var path = el('path', { d: wirePath(s.x, s.y, g.x - GW / 2, g.y + pin[1]), 'class': 'pg-wire' }, gWires);
        wireNodes.push({ node: path, src: g[pin[0]] });
      });
    });
    p.outs.forEach(function (o) {
      var s = srcPoint(p, o.from);
      var path = el('path', { d: wirePath(s.x, s.y, o.x - 20, o.y), 'class': 'pg-wire' }, gWires);
      wireNodes.push({ node: path, src: o.from });
    });

    p.gates.forEach(function (g) {
      var grp = el('g', { 'class': 'pg-gate', transform: 'translate(' + (g.x - GW / 2) + ' ' + (g.y - GH / 2) + ')' }, svg);
      el('rect', { width: GW, height: GH, rx: 8 }, grp);
      var tx = el('text', { x: GW / 2, y: GH / 2 + 5, 'text-anchor': 'middle' }, grp);
      tx.textContent = 'NAND';
      el('circle', { cx: GW, cy: GH / 2, r: 4, 'class': 'pg-bubble' }, grp);
      gateNodes[g.id] = grp;
    });

    p.inputs.forEach(function (i) {
      var grp = el('g', { 'class': 'pg-input', tabindex: 0, role: 'button', transform: 'translate(' + i.x + ' ' + i.y + ')' }, svg);
      el('circle', { r: IR + 8, 'class': 'pg-hit' }, grp);
      el('circle', { r: IR, 'class': 'pg-dot' }, grp);
      var v = el('text', { 'text-anchor': 'middle', y: 6, 'class': 'pg-val' }, grp);
      var lb = el('text', { 'text-anchor': 'middle', y: -IR - 8, 'class': 'pg-lbl' }, grp);
      lb.textContent = i.label;
      inputNodes[i.id] = { grp: grp, val: v };
      var toggle = function () { state.inputs[i.id] = state.inputs[i.id] ? 0 : 1; evaluate(p, state); paint(); };
      grp.addEventListener('click', toggle);
      grp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });

    p.outs.forEach(function (o) {
      var grp = el('g', { 'class': 'pg-out', transform: 'translate(' + o.x + ' ' + o.y + ')' }, svg);
      el('circle', { r: 16, 'class': 'pg-lamp' }, grp);
      var v = el('text', { 'text-anchor': 'middle', y: 5, 'class': 'pg-val' }, grp);
      var lb = el('text', { x: 0, y: -24, 'text-anchor': 'middle', 'class': 'pg-lbl' }, grp);
      lb.textContent = o.label;
      outNodes.push({ grp: grp, val: v, from: o.from, label: o.label });
    });
    paint();
  }

  function paint() {
    var p = PRESETS[state.preset];
    wireNodes.forEach(function (w) { w.node.setAttribute('class', 'pg-wire' + (val(w.src, state) ? ' on' : '')); });
    p.gates.forEach(function (g) { gateNodes[g.id].setAttribute('class', 'pg-gate' + (state.gates[g.id] ? ' on' : '')); });
    p.inputs.forEach(function (i) {
      var on = state.inputs[i.id];
      var n = inputNodes[i.id];
      n.grp.setAttribute('class', 'pg-input' + (on ? ' on' : ''));
      n.grp.setAttribute('aria-pressed', on ? 'true' : 'false');
      n.grp.setAttribute('aria-label', i.label + ' = ' + on + ' — ' + T(on ? 'pg.off' : 'pg.on'));
      n.val.textContent = on;
    });
    outNodes.forEach(function (o) {
      var on = state.gates[o.from];
      o.grp.setAttribute('class', 'pg-out' + (on ? ' on' : ''));
      o.val.textContent = on;
    });
    highlightRow();
  }

  /* truth table */
  function combos(n) {
    var rows = [];
    for (var i = 0; i < (1 << n); i++) {
      var r = [];
      for (var b = n - 1; b >= 0; b--) r.push((i >> b) & 1);
      rows.push(r);
    }
    return rows;
  }
  function tableRows() {
    var p = PRESETS[state.preset];
    if (state.preset === 'latch') {
      return [
        { ins: [0, 1], outs: [1, 0], note: 'pg.set' },
        { ins: [1, 0], outs: [0, 1], note: 'pg.rst' },
        { ins: [1, 1], outs: ['Q', 'Q̄'], note: 'pg.hold' },
        { ins: [0, 0], outs: [1, 1], note: 'pg.invalid' }
      ];
    }
    return combos(p.inputs.length).map(function (ins) {
      var st = { inputs: {}, gates: {} };
      p.inputs.forEach(function (i, k) { st.inputs[i.id] = ins[k]; });
      p.gates.forEach(function (g) { st.gates[g.id] = 0; });
      evaluate(p, st);
      return { ins: ins, outs: p.outs.map(function (o) { return st.gates[o.from]; }) };
    });
  }
  var rowsCache = [];
  function buildTable() {
    var p = PRESETS[state.preset];
    var table = document.getElementById('pg-table');
    rowsCache = tableRows();
    var hasNote = state.preset === 'latch';
    var h = '<thead><tr>';
    p.inputs.forEach(function (i) { h += '<th class="in">' + i.label + '</th>'; });
    p.outs.forEach(function (o) { h += '<th class="out">' + o.label + '</th>'; });
    if (hasNote) h += '<th></th>';
    h += '</tr></thead><tbody>';
    rowsCache.forEach(function (r, idx) {
      h += '<tr data-row="' + idx + '">';
      r.ins.forEach(function (v) { h += '<td class="in">' + v + '</td>'; });
      r.outs.forEach(function (v) { h += '<td class="out">' + v + '</td>'; });
      if (hasNote) h += '<td class="note-c">' + T(r.note) + '</td>';
      h += '</tr>';
    });
    table.innerHTML = h + '</tbody>';
  }
  function highlightRow() {
    var p = PRESETS[state.preset];
    var cur = p.inputs.map(function (i) { return state.inputs[i.id]; });
    var table = document.getElementById('pg-table');
    if (!table) return;
    Array.prototype.forEach.call(table.querySelectorAll('tbody tr'), function (tr) {
      var r = rowsCache[+tr.getAttribute('data-row')];
      var match = r && r.ins.every(function (v, k) { return v === cur[k]; });
      tr.className = match ? 'cur' : '';
    });
  }

  function describe() {
    var p = PRESETS[state.preset];
    document.getElementById('pg-count').textContent = p.gates.length;
    document.getElementById('pg-desc').textContent = T('pg.desc.' + state.preset);
    var tip = document.getElementById('pg-tip');
    tip.textContent = state.preset === 'latch' ? T('pg.tip.latch') : '';
    tip.style.display = state.preset === 'latch' ? '' : 'none';
    var label = T('pg.preset.' + state.preset);
    svg.setAttribute('aria-label', 'NAND circuit — ' + label);
  }

  function select(name) {
    if (!PRESETS[name]) name = 'not';
    state.preset = name;
    Array.prototype.forEach.call(document.querySelectorAll('.pg-tabs button'), function (b) {
      var on = b.getAttribute('data-preset') === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.className = on ? 'on' : '';
    });
    resetState(); build(); buildTable(); describe(); paint();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.pg-tabs button'), function (b) {
    b.addEventListener('click', function () { select(b.getAttribute('data-preset')); });
  });
  document.getElementById('pg-reset').addEventListener('click', function () { resetState(); paint(); });
  document.addEventListener('langchange', function () { buildTable(); describe(); paint(); });

  /* expose a tiny test hook (read-only data) for local verification */
  window.__pgTest = {
    presets: ORDER,
    run: function (name, inputs) {
      var p = PRESETS[name];
      var st = { inputs: {}, gates: {} };
      p.inputs.forEach(function (i, k) { st.inputs[i.id] = inputs[k]; });
      p.gates.forEach(function (g) { st.gates[g.id] = 0; });
      evaluate(p, st);
      return p.outs.map(function (o) { return st.gates[o.from]; });
    },
    count: function (name) { return PRESETS[name].gates.length; },
    latchSeq: function (seq) {
      var p = PRESETS.latch;
      var st = { inputs: { S: 1, R: 1 }, gates: { g1: 0, g2: 0 } };
      evaluate(p, st);
      var res = [];
      seq.forEach(function (s) { st.inputs.S = s[0]; st.inputs.R = s[1]; evaluate(p, st); res.push([st.gates.g1, st.gates.g2]); });
      return res;
    }
  };

  select('not');
})();
