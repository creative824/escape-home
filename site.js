/* Ads HQ site generator - runtime for every generated site.
   window.SITE = {gtm, ga4, pixel, wa, name} is written into the page by sitegen.py.
   One event vocabulary for all tools: view_item, select_item, begin_checkout, generate_lead, contact, puzzle_solved.
   With GTM: events go to dataLayer only (the container forwards them). Without GTM: straight to GA4 (gtag) and the Meta pixel (fbq). */
(function () {
  'use strict';
  var C = window.SITE || {};
  window.dataLayer = window.dataLayer || [];

  // ---- campaign source: keep the last ad click (UTM / fbclid / gclid) so an order can be traced to its ad
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];
  var src = {};
  try { src = JSON.parse(localStorage.getItem('site-src') || '{}'); } catch (e) { src = {}; }
  try {
    var q = new URLSearchParams(location.search), fresh = {};
    KEYS.forEach(function (k) { if (q.get(k)) fresh[k] = q.get(k).slice(0, 120); });
    if (Object.keys(fresh).length) { src = fresh; localStorage.setItem('site-src', JSON.stringify(src)); }
  } catch (e) { /* storage blocked */ }

  var FB = { view_item: 'ViewContent', begin_checkout: 'InitiateCheckout', generate_lead: 'Lead', contact: 'Contact' };
  function track(name, p) {
    p = p || {};
    window.dataLayer.push(Object.assign({ event: name }, p));
    if (C.gtm) return;
    if (window.gtag && C.ga4) window.gtag('event', name, p);
    if (window.fbq && C.pixel) {
      var d = { content_name: p.item_name || '' };
      if (p.value) { d.value = p.value; d.currency = 'ILS'; }
      if (FB[name]) window.fbq('track', FB[name], d); else window.fbq('trackCustom', name, d);
    }
  }
  window.siteTrack = track;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  // ---- cookie note (measurement runs unless the visitor turns it off)
  var note = $('.cookie');
  if (note) {
    var seen = null;
    try { seen = localStorage.getItem('site-consent'); } catch (e) { /* blocked */ }
    if (!seen && (C.gtm || C.ga4 || C.pixel)) note.hidden = false;
    $$('button', note).forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-v');
        try { localStorage.setItem('site-consent', v); } catch (e) { /* blocked */ }
        note.hidden = true;
        if (v === 'no') location.reload();
      });
    });
  }

  // ---- product page
  var item = document.body.getAttribute('data-item');
  if (item) track('view_item', { item_name: item });
  $$('[data-select]').forEach(function (a) {
    a.addEventListener('click', function () { track('select_item', { item_name: a.getAttribute('data-select') }); });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me"], a[href^="tel:"], a[href^="mailto:"]');
    if (a && !a.hasAttribute('data-order-link')) track('contact', { method: a.href.split(':')[0] === 'https' ? 'whatsapp' : a.href.split(':')[0] });
  });

  // ---- accessibility menu: choices live in localStorage and as classes on <html> (the inline script in <head> applies them before first paint)
  var fab = $('.fab-a11y'), panel = $('.a11y-panel');
  if (fab && panel) {
    var root = document.documentElement, st = { text: 0, contrast: 0, links: 0, font: 0, still: 0 };
    try { var saved = JSON.parse(localStorage.getItem('site-a11y') || '{}'); Object.keys(st).forEach(function (k) { st[k] = +saved[k] || 0; }); } catch (e) { /* blocked */ }
    if (st.text > 2) st.text = 0;
    var SIZES = ['100%', '115%', '130%'];
    var applyA11y = function () {
      root.classList.toggle('a11y-text-1', st.text === 1);
      root.classList.toggle('a11y-text-2', st.text === 2);
      ['contrast', 'links', 'font', 'still'].forEach(function (k) { root.classList.toggle('a11y-' + k, !!st[k]); });
      $$('[data-a11y]', panel).forEach(function (b) {
        var k = b.getAttribute('data-a11y'), v = $('small', b);
        if (!v) return;
        b.setAttribute('aria-pressed', st[k] ? 'true' : 'false');
        v.textContent = k === 'text' ? SIZES[st.text] : st[k] ? 'פעיל' : 'כבוי';
      });
      try { localStorage.setItem('site-a11y', JSON.stringify(st)); } catch (e) { /* blocked */ }
    };
    var openPanel = function () { panel.hidden = false; fab.setAttribute('aria-expanded', 'true'); var f = $('button', panel); if (f) f.focus(); };
    var closePanel = function (back) { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); if (back) fab.focus(); };
    fab.addEventListener('click', function () { if (panel.hidden) openPanel(); else closePanel(true); });
    panel.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a11y]');
      if (!b) return;
      var k = b.getAttribute('data-a11y');
      if (k === 'close') { closePanel(true); return; }
      if (k === 'reset') Object.keys(st).forEach(function (x) { st[x] = 0; });
      else if (k === 'text') st.text = (st.text + 1) % 3;
      else st[k] = st[k] ? 0 : 1;
      applyA11y();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); closePanel(true); } });
    document.addEventListener('click', function (e) {
      if (panel.hidden || panel.contains(e.target) || fab.contains(e.target)) return;
      closePanel(false);      // a click elsewhere keeps the focus where the visitor put it
    });
    panel.addEventListener('focusout', function (e) {      // tabbing past the last control closes it, so it never lingers over the page
      var to = e.relatedTarget;
      if (to && !panel.contains(to) && to !== fab) closePanel(false);
    });
    applyA11y();
  }

  // ---- gallery lightbox
  var lb = $('dialog.lb');
  if (lb) {
    $$('.gallery button').forEach(function (b) {
      b.addEventListener('click', function () {
        var im = $('img', b), big = $('img', lb);
        big.src = im.currentSrc || im.src; big.alt = im.alt;
        if (lb.showModal) lb.showModal();
      });
    });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  }

  // ---- order form -> WhatsApp (payment happens outside the site)
  var form = $('form[data-order]');
  if (form) {
    var started = false, err = $('.err', form), done = $('.done', form.parentNode);
    form.addEventListener('focusin', function () {
      if (started) return; started = true;
      var o = $('input[name=opt]:checked', form);
      track('begin_checkout', { item_name: item, value: o ? +o.getAttribute('data-price') : 0, currency: 'ILS' });
    });
    var shipRow = $('[data-ship]', form);
    function syncShip() {
      var o = $('input[name=opt]:checked', form);
      if (shipRow) shipRow.hidden = !(o && o.getAttribute('data-ship') === '1');
    }
    $$('input[name=opt]', form).forEach(function (r) { r.addEventListener('change', syncShip); });
    syncShip();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, o = $('input[name=opt]:checked', form);
      var name = f.name.value.trim(), phone = f.phone.value.replace(/[^\d+]/g, '');
      err.hidden = true;
      if (!o) { err.textContent = 'בחרו גרסה: להדפסה בבית או ערכה מודפסת.'; err.hidden = false; return; }
      if (name.length < 2) { err.textContent = 'חסר שם.'; err.hidden = false; f.name.focus(); return; }
      if (!/^(\+?972|0)\d{8,9}$/.test(phone)) { err.textContent = 'מספר הטלפון לא תקין. לדוגמה: 0501234567.'; err.hidden = false; f.phone.focus(); return; }
      var ship = o.getAttribute('data-ship') === '1';
      if (ship && f.city && f.city.value.trim().length < 2) { err.textContent = 'לאיזו עיר לשלוח את הערכה?'; err.hidden = false; f.city.focus(); return; }
      if (!C.wa) { err.textContent = 'ההזמנות באתר ייפתחו בקרוב.'; err.hidden = false; return; }
      var price = +o.getAttribute('data-price');
      var lines = ['היי, אני רוצה להזמין את המשחק "' + item + '"',
        'גרסה: ' + o.getAttribute('data-name') + ' (₪' + price + (ship ? ' + משלוח' : '') + ')',
        'שם: ' + name, 'טלפון: ' + phone];
      if (f.date && f.date.value) lines.push('תאריך יום ההולדת: ' + f.date.value.split('-').reverse().join('.'));
      if (f.kids && f.kids.value) lines.push('מספר ילדים: ' + f.kids.value);
      if (ship && f.city) lines.push('עיר למשלוח: ' + f.city.value.trim());
      if (f.note && f.note.value.trim()) lines.push('הערה: ' + f.note.value.trim());
      var s = [src.utm_source, src.utm_campaign, src.utm_content].filter(Boolean).join(' / ') || (src.fbclid ? 'facebook' : src.gclid ? 'google' : '');
      if (s) lines.push('(הגעתי דרך: ' + s + ')');
      track('generate_lead', { item_name: item, option: o.value, value: price, currency: 'ILS' });
      var url = 'https://wa.me/' + C.wa + '?text=' + encodeURIComponent(lines.join('\n'));
      var w = window.open(url, '_blank');
      if (!w) location.href = url;
      if (done) { done.hidden = false; var l = $('a', done); if (l) l.href = url; done.scrollIntoView({ block: 'nearest' }); }
    });
  }
})();
