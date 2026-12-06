(function () {
  'use strict';

  function storageGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function storageSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  /* ---------- Analytics consent ---------- */
  (function () {
    var CONSENT_KEY = 'analytics-consent';
    var banner = document.getElementById('consent');
    var reopen = document.getElementById('consent-reopen');
    if (!banner) return;

    function clearGaCookies() {
      var host = location.hostname;
      document.cookie.split(';').forEach(function (cookie) {
        var name = cookie.split('=')[0].trim();
        if (name === '_ga' || name.indexOf('_ga_') === 0) {
          document.cookie = name + '=; Max-Age=0; path=/';
          document.cookie = name + '=; Max-Age=0; path=/; domain=' + host;
          document.cookie = name + '=; Max-Age=0; path=/; domain=.' + host;
        }
      });
    }

    function setConsent(value) {
      var previous = storageGet(CONSENT_KEY);
      storageSet(CONSENT_KEY, value);
      banner.hidden = true;

      if (value === 'granted') {
        gtag('consent', 'update', { analytics_storage: 'granted' });
        window.loadAnalytics();
      } else if (previous === 'granted') {
        // Consent withdrawn: remove GA cookies and reload so the tag is gone.
        gtag('consent', 'update', { analytics_storage: 'denied' });
        clearGaCookies();
        location.reload();
      }
    }

    if (!storageGet(CONSENT_KEY)) banner.hidden = false;

    banner.addEventListener('click', function (event) {
      var button = event.target.closest('[data-consent]');
      if (button) setConsent(button.getAttribute('data-consent'));
    });

    if (reopen) {
      reopen.addEventListener('click', function () {
        banner.hidden = false;
        banner.querySelector('[data-consent]').focus();
      });
    }
  })();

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

    // Follow system changes until the visitor picks a theme themselves.
    if (window.matchMedia) {
      var query = window.matchMedia('(prefers-color-scheme: light)');
      var onChange = function (event) {
        if (!storageGet('theme')) applyTheme(event.matches ? 'light' : 'dark');
      };
      if (query.addEventListener) query.addEventListener('change', onChange);
    }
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
