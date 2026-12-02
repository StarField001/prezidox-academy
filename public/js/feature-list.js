/**
 * Prezidox — public feature renderer.
 * Renders any admin-managed module (opportunities, resources, housing…) into a
 * container, with category filters, search and a graceful empty state.
 *
 * Usage on a pillar page:
 *   <div id="featureList" data-module="opportunities"
 *        data-empty="No opportunities posted yet. Check back soon."></div>
 *   <script src="/js/feature-list.js" defer></script>
 */
(function () {
  'use strict';
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function money(n) { return '₦' + Number(n).toLocaleString('en-NG'); }
  function fmtDate(iso) { if (!iso) return ''; var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function daysLeft(iso) {
    if (!iso) return null;
    var d = Math.ceil((new Date(iso) - new Date()) / 86400000);
    return isNaN(d) ? null : d;
  }

  function card(it, reg) {
    var link = it.link ? esc(it.link) : '';
    var cover = it.coverImage
      ? '<div class="fl-cover" style="background-image:url(\'' + esc(it.coverImage) + '\')"></div>'
      : '<div class="fl-cover fl-cover-blank"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"/></svg></div>';
    var meta = [];
    if (it.location) meta.push('<span class="fl-meta-i">● ' + esc(it.location) + '</span>');
    if (it.price != null) meta.push('<span class="fl-meta-i">' + (it.price > 0 ? money(it.price) : 'Free') + '</span>');
    if (it.startsAt) meta.push('<span class="fl-meta-i">' + fmtDate(it.startsAt) + '</span>');
    var dl = '';
    if (it.deadline) {
      var d = daysLeft(it.deadline);
      var cls = d != null && d <= 7 ? ' fl-dl-soon' : '';
      dl = '<span class="fl-dl' + cls + '">' + (d != null && d >= 0 ? (d === 0 ? 'Closes today' : d + ' day' + (d === 1 ? '' : 's') + ' left') : 'Deadline ' + fmtDate(it.deadline)) + '</span>';
    }
    var action = link
      ? '<a class="fl-btn" href="' + link + '" target="_blank" rel="noopener">' + esc(reg.linkLabel || 'Open') + ' <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg></a>'
      : '';
    return '<article class="fl-card">' + cover +
      '<div class="fl-body">' +
        (it.category ? '<span class="fl-cat">' + esc(it.category) + '</span>' : '') +
        '<h3 class="fl-title">' + esc(it.title) + '</h3>' +
        (it.summary ? '<p class="fl-sum">' + esc(it.summary) + '</p>' : '') +
        (meta.length ? '<div class="fl-meta">' + meta.join('') + '</div>' : '') +
        '<div class="fl-foot">' + dl + action + '</div>' +
      '</div></article>';
  }

  function render(host, module, reg, items, emptyMsg) {
    if (!items.length) {
      host.innerHTML = '<div class="fl-empty"><div class="fl-empty-ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg></div><p>' + esc(emptyMsg || 'Nothing here yet. Check back soon.') + '</p></div>';
      return;
    }
    host.innerHTML = '<div class="fl-grid">' + items.map(function (it) { return card(it, reg); }).join('') + '</div>';
  }

  function init(host) {
    var module = host.getAttribute('data-module');
    if (!module) return;
    var emptyMsg = host.getAttribute('data-empty');
    host.innerHTML = '<div class="fl-loading">Loading…</div>';
    var reg = { linkLabel: 'Open' };
    var pReg = fetch('/api/features/registry').then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.modules && d.modules[module]) reg = d.modules[module]; }).catch(function () {});
    var pItems = fetch('/api/features/' + module + '?limit=100').then(function (r) { return r.ok ? r.json() : { items: [] }; }).catch(function () { return { items: [] }; });
    Promise.all([pReg, pItems]).then(function (vals) {
      render(host, module, reg, (vals[1] && vals[1].items) || [], emptyMsg);
    }).catch(function () { render(host, module, reg, [], emptyMsg); });
  }

  function boot() {
    document.querySelectorAll('[data-module]').forEach(init);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
