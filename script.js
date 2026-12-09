(function () {
  'use strict';

  function storageGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function storageSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  /* ---------- Theme toggle ---------- */
  (function () {
    var button = document.getElementById('theme-toggle');
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    var root = document.documentElement;
    if (!button) return;

    function applyTheme(theme) {
      root.setAttribute('data-theme', theme);
      if (themeMeta) {
        themeMeta.setAttribute('content', theme === 'light' ? '#f7efe3' : '#120d08');
      }
      var label = theme === 'light' ? 'Zapnout tmavý režim' : 'Zapnout světlý režim';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    }

    applyTheme(root.getAttribute('data-theme') || 'dark');

    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      storageSet('theme', next);
      applyTheme(next);
    });

   })();

  /* ---------- Days left until the next year ---------- */
  (function () {
    var card = document.getElementById('countdown');
    if (!card) return;
    var yearEl = document.getElementById('countdown-year');
    var verbEl = document.getElementById('countdown-verb');
    var daysEl = document.getElementById('countdown-days');
    var unitEl = document.getElementById('countdown-unit');
    var DAY = 86400000;

    // Days left after today: 31 Dec → 0, 1 Jan 2027 → 364, 1 Jan 2028 → 365 (leap year).
    // Calendar dates are compared in UTC so summer/winter time never shifts the result.
    function daysLeft(now) {
      var year = now.getFullYear();
      var today = Date.UTC(year, now.getMonth(), now.getDate());
      var lastDay = Date.UTC(year, 11, 31);
      return Math.round((lastDay - today) / DAY);
    }

    // Czech: 1 den (zbývá), 2–4 dny (zbývají), 0 and 5+ dní (zbývá)
    function wording(n) {
      if (n === 1) return { verb: 'zbývá', unit: 'den' };
      if (n >= 2 && n <= 4) return { verb: 'zbývají', unit: 'dny' };
      return { verb: 'zbývá', unit: 'dní' };
    }

    function render() {
      var now = new Date();
      var n = daysLeft(now);
      var w = wording(n);
      yearEl.textContent = String(now.getFullYear() + 1);
      verbEl.textContent = w.verb;
      daysEl.textContent = String(n);
      unitEl.textContent = w.unit;
      card.hidden = false;

      // Page left open overnight: update just after midnight.
      var nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
      setTimeout(render, nextMidnight - now);
    }

    render();
  })();

  /* ---------- Thumbs up/down feedback ---------- */
  (function () {
    var upButton = document.getElementById('feedback-up');
    var downButton = document.getElementById('feedback-down');
    var message = document.getElementById('feedback-message');
    var STORAGE_KEY = 'calendar-site-feedback';
    var messageTimer;
    var submitted = null;
    if (!upButton || !downButton || !message) return;

    function showMessage(text) {
      clearTimeout(messageTimer);
      message.textContent = text;
      messageTimer = setTimeout(function () { message.textContent = ''; }, 3000);
    }

    function markSelected(choice) {
      var isUp = choice === 'up';
      var isDown = choice === 'down';
      upButton.classList.toggle('is-selected', isUp);
      downButton.classList.toggle('is-selected', isDown);
      upButton.setAttribute('aria-pressed', String(isUp));
      downButton.setAttribute('aria-pressed', String(isDown));
    }

    function sendToAnalytics(choice) {
      if (typeof gtag !== 'function') return;
      gtag('event', 'calendar_feedback', { feedback_rating: choice, previous_rating: 'none' });
    }

    function saveFeedback(choice) {
      var previous = storageGet(STORAGE_KEY) || submitted;
      if (previous === 'up' || previous === 'down') {
        submitted = previous;
        markSelected(previous);
        showMessage('Díky, už jsi hodnotil(a)...');
        return;
      }
      submitted = choice;
      storageSet(STORAGE_KEY, choice);
      sendToAnalytics(choice);
      markSelected(choice);
      showMessage(choice === 'up' ? 'Paráda, díky😊' : 'Hmmm...😏');
    }

    upButton.addEventListener('click', function () { saveFeedback('up'); });
    downButton.addEventListener('click', function () { saveFeedback('down'); });

    var saved = storageGet(STORAGE_KEY);
    if (saved === 'up' || saved === 'down') {
      submitted = saved;
      markSelected(saved);
    }
  })();
})();
