/*
 * Prezidox Academy — shared mobile bottom navigation.
 * Include on any student page: <script src="/js/bottom-nav.js"></script>
 * Exam-aware: GST students get a GST nav (Home -> GST dashboard, Materials,
 * Ranks, Profile); everyone else gets the Post-UTME nav. The focus is read from
 * a localStorage cache for an instant correct render, then refreshed from the
 * server so it self-corrects on first load.
 */
(function () {
  if (window.__pxBottomNav) return;
  window.__pxBottomNav = true;

  var IC = {
    home:  '<path stroke-linecap="round" stroke-linejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"/>',
    modes: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"/>',
    hall:  '<path stroke-linecap="round" stroke-linejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z"/>',
    prog:  '<path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"/>',
    rank:  '<path stroke-linecap="round" stroke-linejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3m9 0v-3.375c0-.621-.504-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 0 1-.982-3.172M9.497 14.25a7.454 7.454 0 0 0 .981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 0 0 7.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 0 0 2.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 0 1 2.916.52 6.003 6.003 0 0 1-5.395 4.972m0 0a6.726 6.726 0 0 1-2.749 1.35m0 0a6.772 6.772 0 0 1-3.044 0"/>',
    user:  '<path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"/>',
    clock: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>',
    bolt:  '<path stroke-linecap="round" stroke-linejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z"/>',
    battle:'<path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21 3 3l7.5 4.5L12 3l1.5 4.5L21 3l-.75 18-8.25-4.5L3.75 21Z"/>',
    book:  '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292"/>',
    bell:  '<path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"/>'
  };

  // GST sidebar drawer (.sb-nav) contents — replaces the hardcoded Post-UTME drawer for GST users.
  var GST_SIDEBAR = [
    { lbl: 'Main' },
    { page: 'gst-dashboard.html', label: 'Dashboard',   icon: IC.home },
    { page: 'performance.html',   label: 'Performance',  icon: IC.prog },
    { lbl: 'Study Modes' },
    { page: 'gst-cbt-setup.html', label: 'CBT Exam',     icon: IC.clock },
    { page: 'topic-drill.html',   label: 'Topic Drill',  icon: IC.modes },
    { page: 'speed-burst.html',   label: 'Speed Burst',  icon: IC.bolt },
    { page: 'battle.html',        label: 'Battle Mode',  icon: IC.battle },
    { lbl: 'More' },
    { page: 'gst-materials.html', label: 'Materials',    icon: IC.book },
    { page: 'leaderboard.html',   label: 'Leaderboard',  icon: IC.rank },
    { page: 'notifications.html', label: 'Notifications', icon: IC.bell }
  ];

  var PU_ITEMS = [
    { page: 'dashboard.html',   label: 'Home',     icon: IC.home },
    { page: 'study-modes.html', label: 'Modes',    icon: IC.modes },
    { page: 'study-hall.html',  label: 'Hall',     icon: IC.hall },
    { page: 'performance.html', label: 'Progress', icon: IC.prog },
    { page: 'profile.html',     label: 'Profile',  icon: IC.user }
  ];
  var PU_ACTIVE = {
    'dashboard.html': 'dashboard.html', 'performance.html': 'performance.html',
    'leaderboard.html': 'study-hall.html', 'notifications.html': 'profile.html',
    'profile.html': 'profile.html', 'study-modes.html': 'study-modes.html', 'study-hall.html': 'study-hall.html',
    'topic-drill.html': 'study-modes.html', 'flash-cbt.html': 'study-modes.html', 'year-vault.html': 'study-modes.html',
    'speed-burst.html': 'study-modes.html', 'battle.html': 'study-modes.html', 'cbt.html': 'study-modes.html',
    'custom-setup.html': 'study-modes.html', 'results.html': 'performance.html'
  };

  var GST_ITEMS = [
    { page: 'gst-dashboard.html', label: 'Home',      icon: IC.home },
    { page: 'gst-materials.html', label: 'Materials', icon: IC.modes },
    { page: 'leaderboard.html',   label: 'Ranks',     icon: IC.rank },
    { page: 'profile.html',       label: 'Profile',   icon: IC.user }
  ];
  var GST_ACTIVE = {
    'gst-dashboard.html': 'gst-dashboard.html', 'gst-materials.html': 'gst-materials.html',
    'leaderboard.html': 'leaderboard.html', 'profile.html': 'profile.html', 'notifications.html': 'profile.html',
    'topic-drill.html': 'gst-dashboard.html', 'flash-cbt.html': 'gst-dashboard.html', 'speed-burst.html': 'gst-dashboard.html',
    'battle.html': 'gst-dashboard.html', 'cbt.html': 'gst-dashboard.html', 'custom-setup.html': 'gst-dashboard.html',
    'results.html': 'gst-dashboard.html'
  };

  var FOCUS = (function () { try { return (localStorage.getItem('pzExamFocus') || '').toLowerCase(); } catch (e) { return ''; } })();

  var css =
    '.px-bottomnav{position:fixed;left:0;right:0;bottom:0;z-index:300;display:none;' +
    'background:#0B1F3A;border-top:1px solid rgba(255,255,255,.08);' +
    'box-shadow:0 -2px 16px rgba(11,31,58,.20);padding-bottom:env(safe-area-inset-bottom)}' +
    '@media(max-width:960px){.px-bottomnav{display:flex}' +
    'body{padding-bottom:calc(58px + env(safe-area-inset-bottom))!important}}' +
    'body.exam-active .px-bottomnav{display:none!important}' +
    '@media(max-width:960px){body.exam-active{padding-bottom:0!important}}' +
    '.px-bn-item{flex:1 1 0;min-width:0;min-height:56px;display:flex;flex-direction:column;' +
    'align-items:center;justify-content:center;gap:3px;padding:8px 4px 7px;text-decoration:none;' +
    'color:rgba(255,255,255,.56);transition:color .15s;-webkit-tap-highlight-color:transparent;position:relative}' +
    '.px-bn-item:active{background:rgba(255,255,255,.05)}' +
    '.px-bn-item.active{color:#F5B800}' +
    '.px-bn-item.active::before{content:"";position:absolute;top:0;left:50%;transform:translateX(-50%);' +
    'width:26px;height:3px;border-radius:0 0 3px 3px;background:#E5A100}' +
    '.px-bn-ic{width:23px;height:23px;display:flex;align-items:center;justify-content:center}' +
    '.px-bn-ic svg{width:23px;height:23px;display:block}' +
    '.px-bn-lbl{font-size:10px;font-weight:600;letter-spacing:.01em;line-height:1}' +
    '.px-bn-item:focus-visible{outline:2.5px solid #E5A100;outline-offset:-3px;border-radius:6px}' +
    '@media(prefers-reduced-motion:reduce){.px-bn-item{transition:none}}';
  var style = document.createElement('style');
  style.id = 'px-bottomnav-style';
  style.textContent = css;
  document.head.appendChild(style);

  // Rewrite the hardcoded Post-UTME sidebar drawer (.sb-nav) for GST users.
  function rebuildSidebar(isGst) {
    if (!isGst) return;
    var nav = document.querySelector('.sb-nav');
    if (!nav || nav.getAttribute('data-px-gst') === '1') return;
    var current = (location.pathname.split('/').pop() || '').toLowerCase();
    // map mode/sub pages onto a sensible active item
    var activeMap = { 'cbt.html': 'gst-cbt-setup.html', 'custom-setup.html': 'gst-cbt-setup.html',
      'results.html': 'performance.html', 'flash-cbt.html': 'gst-cbt-setup.html' };
    var active = activeMap[current] || current;
    nav.innerHTML = GST_SIDEBAR.map(function (it) {
      if (it.lbl) return '<div class="sb-lbl">' + it.lbl + '</div>';
      var isActive = it.page === active;
      return '<a href="' + it.page + '" class="sb-item' + (isActive ? ' active' : '') + '"' +
        ' onclick="try{closeSidebar()}catch(e){}">' +
        '<span class="sb-ic"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">' +
        it.icon + '</svg></span>' + it.label + '</a>';
    }).join('');
    nav.setAttribute('data-px-gst', '1');
  }

  function render() {
    var isGst = FOCUS === 'gst';
    rebuildSidebar(isGst);
    var ITEMS = isGst ? GST_ITEMS : PU_ITEMS;
    var ACTIVE = isGst ? GST_ACTIVE : PU_ACTIVE;
    var current = (location.pathname.split('/').pop() || 'dashboard.html').toLowerCase();
    var activePage = ACTIVE[current] || '';
    var existing = document.querySelector('.px-bottomnav');
    if (existing) existing.remove();
    var nav = document.createElement('nav');
    nav.className = 'px-bottomnav';
    nav.setAttribute('aria-label', 'Primary');
    nav.innerHTML = ITEMS.map(function (it) {
      var isActive = it.page === activePage;
      return '<a class="px-bn-item' + (isActive ? ' active' : '') + '" href="' + it.page + '"' +
        (isActive ? ' aria-current="page"' : '') + '>' +
        '<span class="px-bn-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">' +
        it.icon + '</svg></span><span class="px-bn-lbl">' + it.label + '</span></a>';
    }).join('');
    if (document.body) document.body.appendChild(nav);
  }

  if (document.body) render();
  else document.addEventListener('DOMContentLoaded', render);

  // Refresh focus from the server so the nav self-corrects (and caches it).
  fetch('/api/auth/me', { credentials: 'include' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (d && d.user && d.user.examFocus) {
        var f = String(d.user.examFocus).toLowerCase();
        try { localStorage.setItem('pzExamFocus', f); } catch (e) {}
        if (f !== FOCUS) { FOCUS = f; render(); }
      }
    }).catch(function () {});
})();
