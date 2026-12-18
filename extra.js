/* sample puzzle on the home page: click the four symbols in the legend, in order. The word is not one of the game's answers. */
(function () {
  var box = document.querySelector('.teaser'); if (!box) return;
  var hits = box.querySelector('.tz-hits'), slots = [].slice.call(box.querySelectorAll('.tz-slots span')), wrap = box.querySelector('.tz-slots');
  var msg = box.querySelector('.tz-msg'), reset = box.querySelector('.tz-reset'), go = box.querySelector('.tz-go');
  var rows = [['א', 'ב', 'ג', 'ד', 'ה', 'ו'], ['ז', 'ח', 'ט', 'י', 'כ', 'ל'], ['מ', 'נ', 'ס', 'ע', 'פ', 'צ'], [null, 'ק', 'ר', 'ש', 'ת', null]];
  var X = [0.9, 17.9, 34.8, 51.3, 67.4, 83.8], Y = [1.6, 26.3, 51.3, 76.1], got = [], done = false;
  rows.forEach(function (r, y) { r.forEach(function (ch, x) {
    if (!ch) return;
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'האות ' + ch);
    b.style.left = X[x] + '%'; b.style.top = Y[y] + '%';       // the legend image reads left to right
    b.addEventListener('click', function () { pick(ch); }); hits.appendChild(b);
  }); });
  function draw() { slots.forEach(function (s, i) { s.textContent = got[i] === 'פ' && i === 3 ? 'ף' : (got[i] || ''); s.className = got[i] ? 'on' : ''; }); reset.hidden = !got.length || done; }
  function pick(ch) {
    if (done) return;
    if (got.length >= 4) got = [];
    wrap.classList.remove('bad'); got.push(ch); draw();
    if (got.length < 4) { msg.textContent = got.length === 3 ? 'עוד סמל אחד.' : 'עוד ' + (4 - got.length) + ' סמלים.'; return; }
    if (got.join('') === 'שריפ') {
      done = true; wrap.classList.add('win'); go.hidden = false; reset.hidden = true;
      msg.textContent = 'נכון, כתוב שם "שריף". במשחק המלא מחכות לילדים שש חידות, וכל אחת מסוג אחר.';
      if (window.siteTrack) window.siteTrack('puzzle_solved', { item_name: 'teaser' });
    } else { wrap.classList.add('bad'); msg.textContent = 'לא בדיוק. בדקו כל סמל מול המקרא ונסו שוב, מימין לשמאל.'; }
  }
  reset.addEventListener('click', function () { got = []; wrap.classList.remove('bad'); msg.textContent = 'הסמל הראשון מימין הוא חבילת הדינמיט.'; draw(); });
})();

