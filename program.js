// The 30-day program: progress and answers are kept on this device only.
(function () {
  var KEY = 'rx-program', main = document.getElementById('program');
  if (!main) return;
  var $ = function (id) { return document.getElementById(id); };
  var st = { done: {}, f: {} };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && raw.done && raw.f) st = raw; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; } }
  var days = [].slice.call(main.querySelectorAll('.day')), squares = [].slice.call(document.querySelectorAll('#squares .sq'));
  function next() { for (var i = 1; i <= 30; i++) if (!st.done[i]) return i; return 0; }
  function count() { return Object.keys(st.done).length; }

  function paint() {
    var n = next(), c = count();
    days.forEach(function (d) {
      var i = +d.dataset.day, on = !!st.done[i];
      d.classList.toggle('is-done', on); d.classList.toggle('is-now', i === n);
      var b = d.querySelector('.day-done'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? 'Done. Undo?' : 'Mark day ' + i + ' as done'; b.classList.toggle('quiet', on);
    });
    squares.forEach(function (s) {
      var i = +s.dataset.day, on = !!st.done[i];
      s.classList.toggle('is-done', on); s.classList.toggle('is-now', i === n);
      s.setAttribute('aria-label', 'Day ' + i + ': ' + s.dataset.title + (on ? ', done' : i === n ? ', next' : ''));
    });
    $('count').textContent = c + ' of 30 days done';
    var go = $('go');
    go.textContent = c === 0 ? 'Start day 1' : n ? 'Continue with day ' + n : 'Look back at day 30';
    go.href = '#day-' + (n || 30);
    $('finished').hidden = c < 30;
    $('reset').hidden = c === 0 && !Object.keys(st.f).some(function (k) { return st.f[k]; });
    plan();
  }

  var LABELS = [['sentence', 'Product'], ['name', 'Name'], ['cost', 'Cost of one'], ['price', 'Price'], ['budget', 'Launch budget'], ['breakeven', 'Sales to break even'], ['link', 'Link'], ['sold', 'Sold']];
  function planRows() { return LABELS.filter(function (l) { return (st.f[l[0]] || '').trim(); }); }
  function plan() {
    var dl = $('plan-list'), rows = planRows(); dl.textContent = '';
    rows.forEach(function (l) { var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = l[1]; dd.textContent = st.f[l[0]]; dl.appendChild(dt); dl.appendChild(dd); });
    $('plan-empty').hidden = rows.length > 0; $('plan-copy').hidden = rows.length === 0;
  }

  function open(i, scroll) {
    var d = $('day-' + i); if (!d) return;
    d.querySelector('details').open = true;
    // Focus goes to the row itself (no visible ring), so Tab carries on from here
    if (scroll) { d.tabIndex = -1; d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  }
  main.addEventListener('click', function (e) {
    var b = e.target.closest('.day-done');
    if (b) {
      var d = b.closest('.day'), i = +d.dataset.day;
      if (st.done[i]) delete st.done[i];
      else { st.done[i] = 1; d.querySelector('details').open = false; }
      if (!save()) $('save-note').textContent = 'Your browser is blocking storage, so progress is lost when you close this page.';
      paint();
      if (st.done[i]) { var n = next(); if (n) open(n, true); else $('finished').scrollIntoView({ block: 'center' }); }
      return;
    }
    var c = e.target.closest('.copy-btn');
    if (c) copy(c.previousElementSibling.textContent, c);
  });
  function copy(text, btn) {
    var old = btn.dataset.label || (btn.dataset.label = btn.textContent);
    function ok(t) { btn.textContent = t; clearTimeout(btn._t); btn._t = setTimeout(function () { btn.textContent = old; }, 1800); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { ok('Copied'); }, function () { ok('Select the text to copy it'); });
    else ok('Select the text to copy it');
  }
  main.querySelectorAll('[data-field]').forEach(function (el) {
    var k = el.dataset.field; el.value = st.f[k] || '';
    el.addEventListener('input', function () { st.f[k] = el.value; save(); plan(); $('reset').hidden = false; });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#day-"]'); if (!a) return;
    e.preventDefault(); var i = +a.getAttribute('href').slice(5); open(i, true); history.replaceState(null, '', '#day-' + i);
  });
  $('plan-copy').addEventListener('click', function () { copy(planRows().map(function (l) { return l[1] + ': ' + st.f[l[0]]; }).join('\n'), this); });

  // Start over: asks once, in place
  var reset = $('reset'), armed = false;
  reset.addEventListener('click', function () {
    if (!armed) { armed = true; reset.textContent = 'Delete everything? Tap again'; setTimeout(function () { armed = false; reset.textContent = 'Start over'; }, 4000); return; }
    st = { done: {}, f: {} }; save(); armed = false; reset.textContent = 'Start over';
    main.querySelectorAll('[data-field]').forEach(function (el) { el.value = ''; }); paint();
  });

  // Calendar file: 30 events, one per day, made in the browser
  var date = $('cal-date'), time = $('cal-time');
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  var t = new Date(); t.setDate(t.getDate() + 1);
  date.value = t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate());
  function esc(s) { return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function fold(l) { var out = ''; while (l.length > 70) { out += l.slice(0, 70) + '\r\n '; l = l.slice(70); } return out + l; }
  $('cal').addEventListener('submit', function (e) {
    e.preventDefault();
    var d = date.value.split('-'), h = time.value.split(':');
    if (d.length < 3 || h.length < 2) { $('cal-msg').textContent = 'Pick a start date and a time first.'; return; }
    var now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rexyd//30 days//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Rexyd 30 days'];
    days.forEach(function (el, i) {
      var s = new Date(+d[0], +d[1] - 1, +d[2] + i, +h[0], +h[1]), n = i + 1;
      var title = 'Day ' + n + ': ' + el.dataset.title;
      L.push('BEGIN:VEVENT', 'UID:day' + n + '-' + d.join('') + '@rexyd.com', 'DTSTAMP:' + now,
        'DTSTART:' + s.getFullYear() + p2(s.getMonth() + 1) + p2(s.getDate()) + 'T' + p2(s.getHours()) + p2(s.getMinutes()) + '00',
        'DURATION:PT' + el.dataset.min + 'M', fold('SUMMARY:' + esc(title)), fold('DESCRIPTION:' + esc('https://rexyd.com/program/#day-' + n)), 'URL:https://rexyd.com/program/#day-' + n,
        'BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + esc(title)), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    var url = URL.createObjectURL(new Blob([L.join('\r\n') + '\r\n'], { type: 'text/calendar' })), a = document.createElement('a');
    a.href = url; a.download = 'rexyd-30-days.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    $('cal-msg').textContent = 'Downloaded. Open the file to add all 30 days to your calendar.';
  });

  paint();
  var m = /^#day-(\d+)$/.exec(location.hash);
  if (m) open(+m[1], true); else open(next() || 30, false);
})();
