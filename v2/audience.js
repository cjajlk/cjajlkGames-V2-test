(() => {
  'use strict';
  const notice = document.getElementById('audience-preferences');
  if (!notice || !window.fetch) return;
  const endpoint = 'https://cjajlk-hub-compteur.cedricpenet666.workers.dev/count';
  const key = 'cjajlkHubAudienceV1';
  const expiry = 180 * 24 * 60 * 60 * 1000;
  const games = {
    '/cjajlkGames-V2-test/games/attrape': 'attrape',
    '/cjajlkGames-V2-test/games/breaker': 'breaker',
    '/nocturne-farm': 'farm', '/nocturne-velocity': 'velocity',
    '/Nocturne-Shift': 'shift', '/NYR': 'nyr', '/jet-clash': 'jetclash',
    '/neon-nomad': 'lumi', '/nocturne-runner': 'runner', '/lueur-nocturne': 'lueur',
    '/cjajlkGames-V2-test/games/phares': 'phares',
    '/cjajlkGames-V2-test/games/coeur-de-basalte': 'basalte',
  };
  const yes = notice.querySelector('[data-audience="yes"]');
  const no = notice.querySelector('[data-audience="no"]');
  const status = notice.querySelector('[role="status"]');
  const signals = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(value => value === '1' || value === 'yes');
  let choice = null, sent = false;
  function read(value) {
    try {
      const row = JSON.parse(value);
      return row && ['yes', 'no'].includes(row.choice) && Number.isFinite(row.until) && row.until > Date.now() ? row : null;
    } catch { return null; }
  }
  try { choice = read(localStorage.getItem(key)); } catch {}
  const active = () => !signals() && choice?.choice === 'yes' && choice.until > Date.now();
  function count(event, game) {
    if (!active() || location.origin !== 'https://cjajlk.github.io') return;
    if (event === 'visit') {
      if (sent) return;
      sent = true;
    }
    void window.fetch(endpoint, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(game ? { event, game } : { event }),
    }).catch(() => {});
  }
  function refresh() {
    const blocked = signals();
    yes.disabled = blocked;
    yes.setAttribute('aria-pressed', String(active()));
    no.setAttribute('aria-pressed', String(choice?.choice === 'no'));
    status.textContent = blocked ? 'Désactivée par ton navigateur.' : active() ? 'Mesure activée.' : 'Mesure désactivée.';
  }
  function save(value) {
    if (value === 'yes' && signals()) return;
    choice = { choice: value, until: Date.now() + expiry };
    try { localStorage.setItem(key, JSON.stringify(choice)); } catch {}
    refresh();
    count('visit');
  }
  yes.addEventListener('click', () => save('yes'));
  no.addEventListener('click', () => save('no'));
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    choice = read(event.newValue);
    refresh();
    // Une acceptation dans un autre onglet ne crée pas une visite rétroactive ici.
  });
  document.addEventListener('click', event => {
    if (!event.isTrusted || event.defaultPrevented || event.button !== 0 || !active()) return;
    const link = event.target?.closest?.('a.game-card[href]');
    if (!link || link.origin !== location.origin) return;
    const game = games[link.pathname.replace(/(?:\/index\.html|\/)$/, '')];
    if (typeof game === 'string') count('open', game);
  });
  refresh();
  notice.hidden = false;
  count('visit');
})();
