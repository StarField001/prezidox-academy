/* ============================================================
   Prezidox — Recurring Social Popups
   Slides in a small branded card bottom-right, first at 15s,
   then every 60s, rotating through the 4 social handles.
   Self-contained: injects its own CSS + markup, dark-mode aware,
   respects reduced-motion, and honours a "don't show again" opt-out.
   Include once per page:  <script src="/js/social-popups.js" defer></script>
   ============================================================ */
(function () {
  'use strict';

  var FIRST_DELAY = 15000;   // first popup after 15s
  var INTERVAL    = 60000;   // then every 60s
  var VISIBLE_MS  = 9000;    // auto-dismiss after 9s on screen
  var MUTE_KEY    = 'pzSocialMuted';

  // Honour opt-out
  try { if (localStorage.getItem(MUTE_KEY) === '1') return; } catch (e) {}

  var SOCIALS = [
    {
      key: 'whatsapp',
      brand: '#25D366',
      title: 'Join our WhatsApp community',
      sub: 'Over 25,000 students sharing tips, past questions & updates.',
      cta: 'Join community',
      href: 'https://whatsapp.com/channel/0029Vb6OrmE3GJOtlKo57A3I',
      icon: '<path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.69.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.78h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41" fill="currentColor" stroke="none"/>',
      fill: true
    },
    {
      key: 'instagram',
      brand: '#E1306C',
      title: 'Follow us on Instagram',
      sub: 'Study wins, campus life & exam reminders in your feed.',
      cta: 'Follow us',
      href: 'https://www.instagram.com/prezidox001',
      icon: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" stroke-width="2.4"/>',
      fill: false
    },
    {
      key: 'tiktok',
      brand: '#111111',
      title: 'Follow us on TikTok',
      sub: 'Quick exam hacks & study motivation in 60 seconds.',
      cta: 'Follow us',
      href: 'https://www.tiktok.com/@prezidox_edu_consult',
      icon: '<path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" fill="currentColor" stroke="none"/>',
      fill: true
    },
    {
      key: 'x',
      brand: '#111111',
      title: 'Follow us on X',
      sub: 'Breaking JAMB, Post-UTME & scholarship news first.',
      cta: 'Follow us',
      href: 'https://x.com/Prezidox001',
      icon: '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="currentColor" stroke="none"/>',
      fill: true
    }
  ];

  var order = [0, 1, 2, 3]; // whatsapp first (strongest CTA), then rotate
  var idx = 0;
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  // ---- Styles ----
  var css = '' +
    '#pz-social-pop{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;' +
      'padding:20px;box-sizing:border-box;font-family:Inter,system-ui,-apple-system,sans-serif;' +
      'background:rgba(8,18,32,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);' +
      'opacity:0;transition:opacity .3s ease;pointer-events:none}' +
    '#pz-social-pop.show{opacity:1;pointer-events:auto}' +
    '#pz-social-pop .pz-card{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;' +
      'width:460px;max-width:100%;box-sizing:border-box;background:#fff;border:1px solid #E4E1DC;border-radius:22px;' +
      'padding:40px 38px 30px;box-shadow:0 30px 90px rgba(8,18,32,.45);transform:scale(.92) translateY(10px);opacity:0;' +
      'transition:transform .42s cubic-bezier(.16,1,.3,1),opacity .35s ease}' +
    '#pz-social-pop.show .pz-card{transform:scale(1) translateY(0);opacity:1}' +
    '#pz-social-pop .pz-ic{flex-shrink:0;width:76px;height:76px;border-radius:20px;display:flex;' +
      'align-items:center;justify-content:center;color:#fff;margin-bottom:20px;box-shadow:0 10px 26px rgba(8,18,32,.18)}' +
    '#pz-social-pop .pz-ic svg{width:40px;height:40px}' +
    '#pz-social-pop .pz-body{width:100%}' +
    '#pz-social-pop .pz-title{font-family:"DM Serif Display",Georgia,serif;font-size:25px;font-weight:400;' +
      'color:#0B1F3A;line-height:1.2;margin:0 0 9px;letter-spacing:-.01em}' +
    '#pz-social-pop .pz-sub{font-size:15px;color:#5C5854;line-height:1.5;margin:0 auto 24px;max-width:34ch}' +
    '#pz-social-pop .pz-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-size:15.5px;' +
      'font-weight:700;color:#fff;text-decoration:none;padding:14px 30px;border-radius:12px;width:100%;box-sizing:border-box;' +
      'transition:filter .18s,transform .18s}' +
    '#pz-social-pop .pz-cta:hover{filter:brightness(1.08);transform:translateY(-2px)}' +
    '#pz-social-pop .pz-cta svg{width:16px;height:16px}' +
    '#pz-social-pop .pz-x{position:absolute;top:14px;right:14px;width:34px;height:34px;border:none;background:transparent;' +
      'color:#9B9790;cursor:pointer;border-radius:9px;display:flex;align-items:center;justify-content:center;' +
      'transition:background .15s,color .15s}' +
    '#pz-social-pop .pz-x:hover{background:#F5F4F1;color:#2E2C29}' +
    '#pz-social-pop .pz-x svg{width:19px;height:19px}' +
    '#pz-social-pop .pz-mute{display:block;margin:16px auto 0;font-size:12px;color:#9B9790;background:none;border:none;' +
      'cursor:pointer;padding:0;text-decoration:underline;text-underline-offset:2px}' +
    '#pz-social-pop .pz-mute:hover{color:#5C5854}' +
    '@media (max-width:640px){#pz-social-pop .pz-card{padding:34px 24px 26px;border-radius:20px}' +
      '#pz-social-pop .pz-title{font-size:22px}#pz-social-pop .pz-sub{font-size:14px}}' +
    // dark mode (applied via a shared [dark] body class so it matches either theme hook)
    '.pz-dark #pz-social-pop .pz-card{background:#132c52;border-color:rgba(255,255,255,.12);box-shadow:0 12px 40px rgba(0,0,0,.5)}' +
    '.pz-dark #pz-social-pop .pz-title{color:#fff}' +
    '.pz-dark #pz-social-pop .pz-sub{color:#B9C4D4}' +
    '.pz-dark #pz-social-pop .pz-x{color:#8FA2BC}' +
    '.pz-dark #pz-social-pop .pz-x:hover{background:rgba(255,255,255,.08);color:#fff}' +
    '.pz-dark #pz-social-pop .pz-mute{color:#7E8FA8}' +
    '.pz-dark #pz-social-pop .pz-mute:hover{color:#B9C4D4}' +
    '@media (prefers-reduced-motion:reduce){#pz-social-pop{transition:opacity .3s ease}}';

  // ---- Build DOM ----
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var wrap = document.createElement('div');
  wrap.id = 'pz-social-pop';
  wrap.setAttribute('role', 'complementary');
  wrap.setAttribute('aria-live', 'polite');
  wrap.innerHTML =
    '<div class="pz-card">' +
      '<button class="pz-x" type="button" aria-label="Dismiss">' +
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
      '</button>' +
      '<span class="pz-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"></svg></span>' +
      '<div class="pz-body">' +
        '<p class="pz-title"></p>' +
        '<p class="pz-sub"></p>' +
        '<a class="pz-cta" target="_blank" rel="noopener noreferrer">' +
          '<span class="pz-cta-txt"></span>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>' +
        '</a>' +
        '<button class="pz-mute" type="button">Don’t show these again</button>' +
      '</div>' +
    '</div>';

  var elIc    = wrap.querySelector('.pz-ic');
  var elIcSvg = wrap.querySelector('.pz-ic svg');
  var elTitle = wrap.querySelector('.pz-title');
  var elSub   = wrap.querySelector('.pz-sub');
  var elCta   = wrap.querySelector('.pz-cta');
  var elCtaTx = wrap.querySelector('.pz-cta-txt');

  var hideTimer = null;
  var nextTimer = null;
  var shown = false;

  function render(s) {
    elIc.style.background = s.brand;
    elCta.style.background = s.brand;
    elIcSvg.innerHTML = s.icon;
    elIcSvg.setAttribute('stroke-width', s.fill ? '0' : '1.7');
    elTitle.textContent = s.title;
    elSub.textContent = s.sub;
    elCta.href = s.href;
    elCtaTx.textContent = s.cta;
  }

  function show() {
    if (document.hidden) { scheduleNext(); return; } // don't fire on hidden tab
    render(SOCIALS[order[idx % order.length]]);
    idx++;
    wrap.classList.add('show');
    shown = true;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, VISIBLE_MS);
  }

  function hide() {
    wrap.classList.remove('show');
    clearTimeout(hideTimer);
    if (shown) scheduleNext();
    shown = false;
  }

  function scheduleNext() {
    clearTimeout(nextTimer);
    nextTimer = setTimeout(show, INTERVAL);
  }

  function mute() {
    try { localStorage.setItem(MUTE_KEY, '1'); } catch (e) {}
    clearTimeout(hideTimer); clearTimeout(nextTimer);
    wrap.classList.remove('show');
    setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 500);
  }

  wrap.querySelector('.pz-x').addEventListener('click', hide);
  wrap.querySelector('.pz-mute').addEventListener('click', mute);
  elCta.addEventListener('click', hide); // dismiss once they engage
  wrap.addEventListener('click', function (e) { if (e.target === wrap) hide(); }); // backdrop click

  // Keep popup theme in sync with the page (data-theme attr or OS preference)
  var mqDark = null;
  try { mqDark = window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) {}
  function syncTheme() {
    var attr = document.documentElement.getAttribute('data-theme');
    var dark = attr === 'dark' || (attr !== 'light' && mqDark && mqDark.matches);
    document.body.classList.toggle('pz-dark', !!dark);
  }

  function start() {
    document.body.appendChild(wrap);
    syncTheme();
    try {
      new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      if (mqDark && mqDark.addEventListener) mqDark.addEventListener('change', syncTheme);
    } catch (e) {}
    nextTimer = setTimeout(show, FIRST_DELAY);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
