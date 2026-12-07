// Token Radar — the dashboard. Reads window.RADAR from ../data.js (written by main.ts from
// the same board) and renders the board, the live-token view and the model. No fetch, no network.
(function () {
  'use strict';
  var D = window.RADAR;
  var $ = function (id) { return document.getElementById(id); };

  if (!D || !Array.isArray(D.rows)) {
    document.body.innerHTML = '<main class="wrap"><h1>Token Radar</h1><p>data.js did not load. Run main.ts first — it writes /output/data.js from the snapshot.</p></main>';
    return;
  }

  function money(n) {
    if (n == null) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n).toLocaleString('en-US');
  }
  function pct(n) {
    if (n == null) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function ageText(days) {
    if (days == null) return '—';
    if (days < 30) return days + 'd';
    if (days < 365) return Math.round(days / 30) + 'mo';
    return (days / 365).toFixed(1) + 'y';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var watch = {};
  D.watchlist.forEach(function (s) { watch[s] = true; });
  var state = { q: '', category: '', chain: '', mintvl: 0, watchonly: false, sort: 'implied', selected: null, view: 'board' };

  // ---- URL state (so a screenshot can open one view: ?view=detail&slug=x, ?category=Dexs …) ----
  var params = new URLSearchParams(location.search);
  if (params.get('view')) state.view = params.get('view');
  if (params.get('q')) state.q = params.get('q');
  if (params.get('category')) state.category = params.get('category');
  if (params.get('chain')) state.chain = params.get('chain');
  if (params.get('mintvl')) state.mintvl = Number(params.get('mintvl')) || 0;
  if (params.get('watchonly') === '1') state.watchonly = true;
  if (params.get('sort')) state.sort = params.get('sort');
  if (params.get('slug')) state.selected = params.get('slug');

  function syncUrl() {
    var p = new URLSearchParams();
    if (state.view !== 'board') p.set('view', state.view);
    if (state.q) p.set('q', state.q);
    if (state.category) p.set('category', state.category);
    if (state.chain) p.set('chain', state.chain);
    if (state.mintvl) p.set('mintvl', String(state.mintvl));
    if (state.watchonly) p.set('watchonly', '1');
    if (state.sort !== 'implied') p.set('sort', state.sort);
    if (state.selected) p.set('slug', state.selected);
    var q = p.toString();
    history.replaceState(null, '', q ? location.pathname + '?' + q : location.pathname);
  }

  // ---- header and stats ----
  var totalImplied = D.rows.reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
  var topCat = {};
  D.rows.forEach(function (r) { topCat[r.category || 'Other'] = (topCat[r.category || 'Other'] || 0) + 1; });
  var topCatName = Object.keys(topCat).sort(function (a, b) { return topCat[b] - topCat[a]; })[0];
  $('meta').textContent = 'Snapshot ' + D.as_of + ' · ' + esc(D.source) + ' · model ' + esc(D.model_version) +
    ' · floor ' + money(D.floor_usd) + ' TVL · ' + D.board_size + ' protocols ranked';
  $('stats').innerHTML = [
    ['Board rows', D.board_size],
    ['Watchlist', D.watchlist_size],
    ['Early radar', D.early_size],
    ['Total implied value', money(totalImplied)],
    ['Largest category', topCatName + ' (' + topCat[topCatName] + ')'],
  ].map(function (s) { return '<div class="stat"><b>' + esc(String(s[1])) + '</b><span>' + esc(s[0]) + '</span></div>'; }).join('');

  // ---- filter options ----
  var cats = [], chains = [];
  D.rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) === -1) cats.push(r.category);
    r.chains.forEach(function (c) { if (chains.indexOf(c) === -1) chains.push(c); });
  });
  cats.sort(); chains.sort();
  cats.forEach(function (c) { $('category').insertAdjacentHTML('beforeend', '<option>' + esc(c) + '</option>'); });
  chains.forEach(function (c) { $('chain').insertAdjacentHTML('beforeend', '<option>' + esc(c) + '</option>'); });

  // ---- filtering and sorting ----
  function isWatch(r) { return !!watch[r.slug]; }
  function filtered() {
    var q = state.q.trim().toLowerCase();
    var rows = D.rows.filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) === -1 && r.slug.toLowerCase().indexOf(q) === -1) return false;
      if (state.category && r.category !== state.category) return false;
      if (state.chain && r.chains.indexOf(state.chain) === -1) return false;
      if (r.tvl_usd < state.mintvl) return false;
      if (state.watchonly && !isWatch(r)) return false;
      return true;
    });
    var s = state.sort;
    rows.sort(function (a, b) {
      if (s === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (s === 'growth') return (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d);
      if (s === 'age') return (a.age_days == null ? 1e9 : a.age_days) - (b.age_days == null ? 1e9 : b.age_days);
      if (s === 'name') return a.name.localeCompare(b.name);
      return a.rank - b.rank;
    });
    return rows;
  }

  function renderBoard() {
    var rows = filtered();
    $('count').textContent = rows.length + ' of ' + D.board_size + ' protocols' +
      (state.watchonly ? ' (watchlist only)' : '') + (state.category ? ' · ' + state.category : '');
    $('rows').innerHTML = rows.map(function (r) {
      var cls = r.change_7d == null ? '' : (r.change_7d >= 0 ? 'up' : 'down');
      var sel = state.selected === r.slug ? ' class="selected"' : '';
      return '<tr data-slug="' + esc(r.slug) + '"' + sel + '>' +
        '<td class="num">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span> <span class="slug">' + esc(r.slug) + '</span>' +
        (isWatch(r) ? '<span class="badge">Watchlist</span>' : '') + '</td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + r.chains.slice(0, 2).map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') +
        (r.chains.length > 2 ? '<span class="chip">+' + (r.chains.length - 2) + '</span>' : '') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + cls + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageText(r.age_days) + '</td>' +
        '<td class="num"><strong>' + money(r.implied_value_usd) + '</strong></td></tr>';
    }).join('');
    document.querySelectorAll('#rows tr').forEach(function (tr) {
      tr.addEventListener('click', function () { select(tr.getAttribute('data-slug')); });
    });
    if (state.selected) renderDetail(false);
  }

  function renderDetail(scroll) {
    var r = null;
    D.rows.forEach(function (x) { if (x.slug === state.selected) r = x; });
    var box = $('detail');
    if (!r) { box.hidden = true; return; }
    var base = r.tvl_usd * D.model.base_multiple;
    var implied = r.implied_value_usd;
    box.hidden = false;
    box.innerHTML =
      '<h2>' + esc(r.name) + ' <span class="slug">#' + r.rank + ' · ' + esc(r.slug) + '</span></h2>' +
      '<p class="sub">' + esc(r.category || 'Uncategorised') + ' · ' + r.chains.map(esc).join(', ') +
      ' · TVL ' + money(r.tvl_usd) + ' · 7-day ' + pct(r.change_7d) + ' · age ' + ageText(r.age_days) + '</p>' +
      '<h3>How its implied value is scored</h3>' +
      '<div class="modelgrid">' +
      '<div><b>' + money(base) + '</b><span>Base — TVL × ' + D.model.base_multiple + '</span></div>' +
      '<div><b>× ' + r.growth_multiplier.toFixed(2) + '</b><span>Growth — 7-day ' + pct(r.change_7d) + '</span></div>' +
      '<div><b>× ' + r.maturity_multiplier.toFixed(2) + '</b><span>Maturity — age ' + ageText(r.age_days) + '</span></div>' +
      '<div><b>× ' + r.chain_multiplier.toFixed(2) + '</b><span>Chains — ' + r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + '</span></div>' +
      '<div><b>× ' + r.category_multiplier.toFixed(2) + '</b><span>Category — ' + esc(r.category || 'other') + '</span></div>' +
      '<div><b>' + money(implied) + '</b><span>Implied value at launch</span></div></div>' +
      '<p class="formula">implied = TVL × ' + D.model.base_multiple + ' × ' + r.growth_multiplier.toFixed(2) +
      ' × ' + r.maturity_multiplier.toFixed(2) + ' × ' + r.chain_multiplier.toFixed(2) + ' × ' + r.category_multiplier.toFixed(2) +
      ' = ' + money(implied) + '</p>' +
      '<h3>Farm plan — six steps</h3>' +
      '<ol class="steps">' + r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<p class="fine">A plan is a way to be counted, not a promise: no protocol here has announced a token.</p>';
    if (scroll) box.scrollIntoView({ behavior: 'auto', block: 'nearest' });
  }

  function select(slug) {
    state.selected = slug;
    syncUrl();
    renderBoard();
    renderDetail(true);
  }

  // ---- live view ----
  $('live-rows').innerHTML = D.live.map(function (p) {
    var ratio = p.mcap_usd && p.tvl_usd ? (p.mcap_usd / p.tvl_usd).toFixed(2) + '×' : '—';
    var cls = p.change_7d == null ? '' : (p.change_7d >= 0 ? 'up' : 'down');
    return '<tr><td><span class="name">' + esc(p.name) + '</span> <span class="slug">' + esc(p.slug) + '</span></td>' +
      '<td>' + esc(p.category || '—') + '</td>' +
      '<td class="num">' + money(p.tvl_usd) + '</td>' +
      '<td class="num"><strong>' + money(p.mcap_usd) + '</strong></td>' +
      '<td class="num">' + ratio + '</td>' +
      '<td class="num ' + cls + '">' + pct(p.change_7d) + '</td></tr>';
  }).join('');

  // ---- model view ----
  $('model-meta').textContent = 'Model ' + D.model_version + ' · snapshot ' + D.as_of + ' · floor ' + money(D.floor_usd) +
    ' · ' + D.board_size + ' rows (' + D.watchlist_size + ' watchlist, ' + D.early_size + ' early) · ' + D.live_size + ' live-token rows.';
  $('foot').textContent = 'Token Radar · model ' + D.model_version + ' · snapshot ' + D.as_of + ' · ' + esc(D.source) +
    ' · data: one sealed snapshot, no live feeds, no accounts.';

  // ---- tabs ----
  function setView(v) {
    state.view = v;
    $('tab-board').classList.toggle('active', v === 'board' || v === 'detail');
    $('tab-live').classList.toggle('active', v === 'live');
    $('tab-model').classList.toggle('active', v === 'model');
    $('view-board').hidden = !(v === 'board' || v === 'detail');
    $('view-live').hidden = v !== 'live';
    $('view-model').hidden = v !== 'model';
    syncUrl();
  }
  $('tab-board').addEventListener('click', function () { setView('board'); });
  $('tab-live').addEventListener('click', function () { setView('live'); });
  $('tab-model').addEventListener('click', function () { setView('model'); });

  // ---- filters ----
  $('q').value = state.q;
  $('category').value = state.category;
  $('chain').value = state.chain;
  $('mintvl').value = String(state.mintvl);
  $('watchonly').checked = state.watchonly;
  $('sort').value = state.sort;
  $('q').addEventListener('input', function () { state.q = $('q').value; syncUrl(); renderBoard(); });
  $('category').addEventListener('change', function () { state.category = $('category').value; syncUrl(); renderBoard(); });
  $('chain').addEventListener('change', function () { state.chain = $('chain').value; syncUrl(); renderBoard(); });
  $('mintvl').addEventListener('change', function () { state.mintvl = Number($('mintvl').value); syncUrl(); renderBoard(); });
  $('watchonly').addEventListener('change', function () { state.watchonly = $('watchonly').checked; syncUrl(); renderBoard(); });
  $('sort').addEventListener('change', function () { state.sort = $('sort').value; syncUrl(); renderBoard(); });
  $('filters').addEventListener('submit', function (e) { e.preventDefault(); });

  setView(state.view === 'detail' ? 'detail' : state.view);
  renderBoard();
})();
