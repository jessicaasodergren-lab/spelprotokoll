(function () {
  'use strict';

  const STORAGE_KEY = 'spelprotokoll_v1_state';
  const DEFAULT_FAVORITES = ['Jessica', 'Niklas'];
  const OLD_DEFAULT_FAVORITES = ['Jessica', 'Niklas', 'Inger', 'Mona', 'Uffe'];

  const App = (window.App = window.App || {});

  App.icons = {
    info: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    share: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
    edit: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    up: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>`,
    down: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`,
    close: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    plump: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <g transform="rotate(-10 14 18)">
        <rect x="4.5" y="5" width="16" height="22" rx="3" fill="#ffffff" stroke="#2c3530" stroke-width="1.5"/>
        <path d="M12.5 13.2 C11.3 11.4 8.7 11.7 8.7 14 C8.7 16 12.5 18.7 12.5 18.7 C12.5 18.7 16.3 16 16.3 14 C16.3 11.7 13.7 11.4 12.5 13.2 Z" fill="#c92a2a"/>
      </g>
      <g transform="rotate(8 22 19)">
        <rect x="14.5" y="6" width="16" height="22" rx="3" fill="#fffdf8" stroke="#1b4d3e" stroke-width="1.6"/>
        <circle cx="22.5" cy="17" r="5.2" fill="#1d7a46"/>
        <polyline points="20 17 21.8 18.8 25.3 15.2" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </svg>`,
    flip7: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="9.5" y="5.5" width="19.5" height="26.5" rx="3.5" fill="#e6c48a"/>
      <rect x="7.5" y="3.5" width="19.5" height="26.5" rx="3.5" fill="#fff8eb" stroke="#c77815" stroke-width="1.8"/>
      <path d="M12.2 10.5 H22.2 L15.8 24.2" fill="none" stroke="#d9480f" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M27.5 3.5 L28.5 6.5 L31.5 7.5 L28.5 8.5 L27.5 11.5 L26.5 8.5 L23.5 7.5 L26.5 6.5 Z" fill="#f08c00"/>
    </svg>`,
    chicago: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="9.5" y="5.5" width="19.5" height="26.5" rx="3.5" fill="#d9d0c1"/>
      <rect x="7.5" y="3.5" width="19.5" height="26.5" rx="3.5" fill="#ffffff" stroke="#2c3530" stroke-width="1.6"/>
      <path d="M17.25 9.2 C17.25 9.2 11.2 14.3 11.2 18.1 C11.2 20.4 13 21.7 14.7 21.7 C15.8 21.7 16.6 21.1 17.25 20.3 C17.9 21.1 18.7 21.7 19.8 21.7 C21.5 21.7 23.3 20.4 23.3 18.1 C23.3 14.3 17.25 9.2 17.25 9.2 Z" fill="#1b221e"/>
      <path d="M17.25 19.4 L14.8 24.4 L19.7 24.4 Z" fill="#1b221e"/>
    </svg>`,
    canasta: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="12" y="7.5" width="18" height="23.5" rx="3" fill="#e6c48a" stroke="#8f5207" stroke-width="1.3"/>
      <rect x="9" y="5.5" width="18" height="23.5" rx="3" fill="#fdf2e2" stroke="#c77815" stroke-width="1.4"/>
      <rect x="6" y="3.5" width="18" height="23.5" rx="3" fill="#ffffff" stroke="#1b4d3e" stroke-width="1.6"/>
      <path d="M15 9.8 C13.8 8.1 11.4 8.4 11.4 10.6 C11.4 12.5 15 15.1 15 15.1 C15 15.1 18.6 12.5 18.6 10.6 C18.6 8.4 16.2 8.1 15 9.8 Z" fill="#c92a2a"/>
      <rect x="9.5" y="18" width="11" height="4.2" rx="2" fill="#1b4d3e"/>
    </svg>`,
    yatzy: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <polygon points="18,4 31,11 18,18 5,11" fill="#ffffff" stroke="#2c3530" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="5,11 18,18 18,32 5,25" fill="#f2ece0" stroke="#2c3530" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="18,18 31,11 31,25 18,32" fill="#ded5c3" stroke="#2c3530" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="18" cy="11" r="2.2" fill="#c92a2a"/>
      <circle cx="8.6" cy="16.5" r="1.5" fill="#1b221e"/>
      <circle cx="11.5" cy="21.5" r="1.5" fill="#1b221e"/>
      <circle cx="14.4" cy="26.5" r="1.5" fill="#1b221e"/>
      <circle cx="21.8" cy="26" r="1.5" fill="#1b221e"/>
      <circle cx="27.2" cy="17" r="1.5" fill="#1b221e"/>
    </svg>`,
    belgiskYatzy: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <polygon points="14.5,4.5 25.5,10 14.5,15.5 3.5,10" fill="#ffffff" stroke="#2c3530" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="3.5,10 14.5,15.5 14.5,27.5 3.5,22" fill="#f2ece0" stroke="#2c3530" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="14.5,15.5 25.5,10 25.5,22 14.5,27.5" fill="#ded5c3" stroke="#2c3530" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="14.5" cy="10" r="1.9" fill="#c92a2a"/>
      <circle cx="7" cy="15.5" r="1.2" fill="#1b221e"/>
      <circle cx="11" cy="22" r="1.2" fill="#1b221e"/>
      <circle cx="20" cy="19" r="1.2" fill="#1b221e"/>
      <rect x="16" y="19" width="17" height="13" rx="3.5" fill="#1b4d3e" stroke="#ffffff" stroke-width="1.4"/>
      <text x="24.5" y="28.5" text-anchor="middle" font-family="sans-serif" font-size="9.5" font-weight="800" fill="#fdf6e7">12</text>
    </svg>`,
    backgammon: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="4" y="6" width="28" height="24" rx="3.5" fill="#fdf2e2" stroke="#8f5207" stroke-width="1.8"/>
      <line x1="18" y1="6" x2="18" y2="30" stroke="#8f5207" stroke-width="1.8"/>
      <polygon points="7,7.2 10.5,7.2 8.75,16.5" fill="#1b4d3e"/>
      <polygon points="11.5,7.2 15,7.2 13.25,16.5" fill="#c53030"/>
      <polygon points="21,7.2 24.5,7.2 22.75,16.5" fill="#1b4d3e"/>
      <polygon points="25.5,7.2 29,7.2 27.25,16.5" fill="#c53030"/>
      <polygon points="7,28.8 10.5,28.8 8.75,19.5" fill="#c53030"/>
      <polygon points="11.5,28.8 15,28.8 13.25,19.5" fill="#1b4d3e"/>
      <polygon points="21,28.8 24.5,28.8 22.75,19.5" fill="#c53030"/>
      <polygon points="25.5,28.8 29,28.8 27.25,19.5" fill="#1b4d3e"/>
      <circle cx="8.8" cy="25.2" r="2.7" fill="#ffffff" stroke="#2c3530" stroke-width="1.1"/>
      <circle cx="27.2" cy="10.8" r="2.7" fill="#1b221e" stroke="#ffffff" stroke-width="0.9"/>
    </svg>`,
    kasino: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <g transform="rotate(-9 13 18)">
        <rect x="4.5" y="5" width="16.5" height="23" rx="3" fill="#ffffff" stroke="#c53030" stroke-width="1.5"/>
        <polygon points="12.75,11 17,16.5 12.75,22 8.5,16.5" fill="#c53030"/>
      </g>
      <g transform="rotate(9 23 18)">
        <rect x="15" y="5.5" width="16.5" height="23" rx="3" fill="#fffdf8" stroke="#1b4d3e" stroke-width="1.6"/>
        <path d="M23.25 11.5 C23.25 11.5 19 15.2 19 17.8 C19 19.4 20.3 20.3 21.5 20.3 C22.3 20.3 22.9 19.9 23.25 19.3 C23.6 19.9 24.2 20.3 25 20.3 C26.2 20.3 27.5 19.4 27.5 17.8 C27.5 15.2 23.25 11.5 23.25 11.5 Z" fill="#1b221e"/>
        <path d="M23.25 18.6 L21.4 22.2 L25.1 22.2 Z" fill="#1b221e"/>
      </g>
    </svg>`,
    custom: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="6.5" y="5.5" width="23" height="27" rx="3.5" fill="#c77815" stroke="#8f5207" stroke-width="1.3"/>
      <rect x="9.5" y="8.5" width="17" height="21" rx="1.5" fill="#ffffff"/>
      <rect x="13.5" y="3.5" width="9" height="4.5" rx="1.5" fill="#e2b45a" stroke="#8f5207" stroke-width="1.2"/>
      <line x1="12.5" y1="14" x2="23.5" y2="14" stroke="#1b4d3e" stroke-width="2" stroke-linecap="round"/>
      <line x1="12.5" y1="19" x2="23.5" y2="19" stroke="#1b4d3e" stroke-width="2" stroke-linecap="round"/>
      <line x1="12.5" y1="24" x2="19" y2="24" stroke="#1b4d3e" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
    plus: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`
  };

  function uid() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleString('sv-SE', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  }

  function defaultState() {
    return {
      favorites: [...DEFAULT_FAVORITES],
      favV2Migrated: true,
      lobbyPlayers: [],
      customTemplates: [],
      ongoingMatches: [],
      history: [],
      activeMatchId: null,
      ui: {
        lobbyTab: 'new',
        plumpView: 'play',
        flip7View: 'play',
        chicagoView: 'play',
        canastaView: 'play',
        yatzyView: 'play',
        belgiskYatzyView: 'play',
        backgammonView: 'play',
        kasinoView: 'play'
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const def = defaultState();
      let favorites = Array.isArray(parsed.favorites) ? parsed.favorites : def.favorites;

      if (!parsed.favV2Migrated && JSON.stringify(favorites) === JSON.stringify(OLD_DEFAULT_FAVORITES)) {
        favorites = [...DEFAULT_FAVORITES];
      }

      return {
        favorites,
        favV2Migrated: true,
        lobbyPlayers: Array.isArray(parsed.lobbyPlayers) ? parsed.lobbyPlayers : [],
        customTemplates: Array.isArray(parsed.customTemplates) ? parsed.customTemplates : [],
        ongoingMatches: Array.isArray(parsed.ongoingMatches) ? parsed.ongoingMatches : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        activeMatchId: parsed.activeMatchId || null,
        ui: Object.assign({}, def.ui, parsed.ui || {})
      };
    } catch (e) {
      return defaultState();
    }
  }

  App.state = loadState();
  App.uid = uid;
  App.esc = esc;
  App.formatDate = formatDate;

  App.saveState = function () {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(App.state));
    } catch (e) {
      App.showToast('Kunde inte spara lokalt (localStorage fullt?)');
    }
  };

  let wakeLockSentinel = null;
  let wakeLockWanted = false;
  let wakeLockBusy = false;

  function getWakeLockBarAttrs() {
    const active = wakeLockWanted && !!wakeLockSentinel;
    const paused = wakeLockWanted && !wakeLockSentinel;
    return {
      active,
      paused,
      cls: `wake-bar${active ? ' active' : (paused ? ' paused' : '')}`,
      title: active
        ? 'Skärmen hålls tänd'
        : (paused ? 'Skärmlås pausat – tryck för att slå på' : 'Håll skärmen vaken')
    };
  }

  function updateWakeLockBarUI() {
    const bar = document.getElementById('wakeBar');
    const titleEl = document.getElementById('wakeBarTitle');
    if (!bar || !titleEl) return;
    const s = getWakeLockBarAttrs();
    bar.className = s.cls;
    bar.setAttribute('aria-pressed', s.active ? 'true' : 'false');
    titleEl.textContent = s.title;
  }

  async function acquireWakeLock(silent = false) {
    if (!('wakeLock' in navigator)) {
      if (!silent) App.showToast('Din webbläsare stöder tyvärr inte skärmlås.');
      wakeLockWanted = false;
      return false;
    }
    if (wakeLockBusy) return !!wakeLockSentinel;
    wakeLockBusy = true;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) {
          wakeLockSentinel = null;
          updateWakeLockBarUI();
        }
      });
      return true;
    } catch (err) {
      wakeLockSentinel = null;
      if (!silent) {
        wakeLockWanted = false;
        App.showToast('Kunde inte låsa skärmen här (t.ex. strömsparläge på).');
      }
      return false;
    } finally {
      wakeLockBusy = false;
    }
  }

  function releaseWakeLock(resetWanted = true) {
    if (resetWanted) wakeLockWanted = false;
    if (wakeLockSentinel) {
      const s = wakeLockSentinel;
      wakeLockSentinel = null;
      try { s.release(); } catch (_) {}
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wakeLockWanted && !wakeLockSentinel && App.getActiveMatch()) {
      setTimeout(async () => {
        if (document.visibilityState === 'visible' && wakeLockWanted && !wakeLockSentinel && App.getActiveMatch()) {
          await acquireWakeLock(true);
          updateWakeLockBarUI();
        }
      }, 300);
    }
  });

  document.addEventListener('click', async (e) => {
    if (e.target && e.target.closest && e.target.closest('#wakeBar')) return;
    if (wakeLockWanted && !wakeLockSentinel && !wakeLockBusy && App.getActiveMatch()) {
      await acquireWakeLock(true);
      updateWakeLockBarUI();
    }
  });

  function renderWakeLockBar() {
    const s = getWakeLockBarAttrs();
    return `
      <button type="button" id="wakeBar" class="${s.cls}" onclick="window.App.toggleWakeLock()" aria-pressed="${s.active ? 'true' : 'false'}">
        <span class="wake-bar-left">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2"/><path d="M12 20v2"/>
            <path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/>
            <path d="M2 12h2"/><path d="M20 12h2"/>
            <path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
          </svg>
          <span>
            <strong id="wakeBarTitle">${s.title}</strong>
          </span>
        </span>
        <span class="wake-switch" aria-hidden="true"><span class="wake-switch-knob"></span></span>
      </button>
    `;
  }

  let toastTimer = null;
  App.showToast = function (msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };

  App.openModal = function (html) {
    const backdrop = document.getElementById('modalBackdrop');
    const sheet = document.getElementById('modalSheet');
    sheet.innerHTML = html;
    backdrop.classList.add('open');
  };

  App.closeModal = function () {
    document.getElementById('modalBackdrop').classList.remove('open');
  };

  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') App.closeModal();
  });

  App.getActiveMatch = function () {
    if (!App.state.activeMatchId) return null;
    return App.state.ongoingMatches.find(m => m.id === App.state.activeMatchId) || null;
  };

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      App.showToast('Kopierat till urklipp!');
    } catch (e) {
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Kopiera text</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <p class="muted">Markera och kopiera texten nedan:</p>
        <textarea rows="8" readonly onclick="this.select()">${esc(text)}</textarea>
      `);
    }
    document.body.removeChild(ta);
  }

  App.copyText = function (text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        App.showToast(successMsg || 'Kopierat till urklipp!');
      }).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  };

  App.getAppUrl = function () {
    return window.location.href.split('#')[0].split('?')[0];
  };

  App.copyAppLink = function () {
    App.copyText(App.getAppUrl(), 'App-länken kopierad!');
  };

  App.shareAppLink = function () {
    const url = App.getAppUrl();
    if (navigator.share) {
      navigator.share({
        title: 'Ditt digitala spelblock',
        text: 'Här är appen vi använder för att föra spelprotokoll:',
        url
      }).catch((err) => {
        if (err && err.name !== 'AbortError') App.copyAppLink();
      });
    } else {
      App.copyAppLink();
    }
  };

  App.buildResultText = function (match) {
    let ranked = [];
    let extra = '';
    if (match.type === 'plump') {
      ranked = App.getPlumpStandings(match).ranked;
      const completed = match.rounds.filter(r => r.completed).length;
      extra = `Rundor: ${completed}/${match.rounds.length}`;
    } else if (match.type === 'flip7') {
      ranked = App.getFlip7Standings(match).ranked;
      extra = `Omgångar: ${match.rounds.length} (Mål: ${match.settings.targetScore} p)`;
    } else if (match.type === 'chicago') {
      ranked = App.getChicagoStandings(match).ranked;
      extra = `Givar: ${match.rounds.length} (Mål: ${match.settings.targetScore} p)`;
    } else if (match.type === 'canasta') {
      ranked = App.getCanastaStandings(match).ranked;
      extra = `Omgångar: ${match.rounds.length} (Mål: ${(match.settings.targetScore || 21000).toLocaleString('sv-SE')} p)`;
    } else if (match.type === 'yatzy') {
      ranked = App.getYatzyStandings(match).ranked;
    } else if (match.type === 'belgisk_yatzy') {
      ranked = App.getBelgiskYatzyStandings(match).ranked;
    } else if (match.type === 'backgammon') {
      ranked = App.getBackgammonStandings(match).ranked;
      const stakePart = match.settings?.stake ? ` • Spelar om: ${match.settings.stake}` : '';
      extra = `Partier: ${match.rounds.length} (Mål: ${match.settings?.targetScore || 7} p)${stakePart}`;
    } else if (match.type === 'kasino') {
      ranked = App.getKasinoStandings(match).ranked;
      const modeLabel = match.settings?.variant === 'avig' ? 'Avig Kasino (lägst vinner)' : 'Vanlig Kasino (högst vinner)';
      extra = `${modeLabel} • Givar: ${match.rounds.length} (Mål: ${match.settings?.targetScore || 21} p)`;
    } else if (match.type === 'custom') {
      ranked = App.getCustomStandings(match).ranked;
      extra = match.settings.winCondition === 'lowest' ? 'Lägst poäng vinner' : 'Högst poäng vinner';
    }

    const medals = ['🥇', '🥈', '🥉'];
    const lines = [
      `🏆 Resultat: ${match.title}`,
      `📅 ${formatDate(match.finishedAt || match.updatedAt || match.createdAt)}`,
      extra || null,
      '---'
    ].filter(Boolean);

    ranked.forEach((p) => {
      const prefix = medals[p.rank - 1] || `${p.rank}.`;
      if (match.type === 'plump') {
        lines.push(`${prefix} ${p.name}: ${p.score} p (${p.plumps} plump)`);
      } else if (match.type === 'yatzy') {
        lines.push(`${prefix} ${p.name}: ${p.score} p (Bonus: ${p.bonus > 0 ? '+50' : '0'})`);
      } else if (match.type === 'belgisk_yatzy') {
        lines.push(`${prefix} ${p.name}: ${p.totalMarks}/72 rutor (${p.closedCount}/12 stängda)`);
      } else if (match.type === 'canasta') {
        lines.push(`${prefix} ${p.name}: ${p.score.toLocaleString('sv-SE')} p`);
      } else if (match.type === 'backgammon') {
        lines.push(`${prefix} ${p.name}: ${p.score} p (${p.wins} vinster)`);
      } else {
        lines.push(`${prefix} ${p.name}: ${p.score} p`);
      }
    });

    if (match.type === 'backgammon' && match.settings?.stake && ranked.length === 2) {
      const target = Number(match.settings?.targetScore) || 7;
      if (ranked[0].score >= target && ranked[0].score !== ranked[1].score) {
        lines.push('---');
        lines.push(`🎉 ${ranked[0].name} vann – ${ranked[1].name} står för: ${match.settings.stake}!`);
      }
    }

    return lines.join('\n');
  };

  App.finishMatch = function (matchId) {
    const idx = App.state.ongoingMatches.findIndex(m => m.id === matchId);
    if (idx === -1) return;
    const match = App.state.ongoingMatches[idx];
    match.finishedAt = Date.now();
    App.state.ongoingMatches.splice(idx, 1);
    App.state.history.unshift(match);
    App.state.activeMatchId = null;
    App.state.ui.lobbyTab = 'history';
    App.saveState();
    App.showToast('Matchen avslutad och sparad i historiken!');
    App.render();
  };

  App.render = function () {
    const active = App.getActiveMatch();
    const headerTitle = document.getElementById('headerTitle');
    const headerSub = document.getElementById('headerSub');
    const headerActions = document.getElementById('headerActions');
    const appEl = document.getElementById('app');

    if (!active) {
      releaseWakeLock(true);
      headerTitle.textContent = 'Spelprotokoll';
      headerSub.textContent = 'Ditt digitala spelblock';
      headerActions.innerHTML = `
        <button class="btn btn-header btn-header-icon" onclick="window.App.openInfoModal()" title="Om appen, dela & lägg på hemskärmen" aria-label="Om appen">
          ${App.icons.info}
        </button>
        <button class="btn btn-header" onclick="window.App.openBackupModal()" title="Spara eller flytta din spelhistorik">
          Backup
        </button>
      `;
      appEl.innerHTML = App.renderLobby();
    } else {
      headerTitle.textContent = active.title;
      headerSub.textContent = `${active.players.length} ${active.meta?.isPairs ? 'lag' : 'spelare'}: ${active.players.join(', ')}`;
      headerActions.innerHTML = `
        <button class="btn btn-header" onclick="window.App.openShareResultModal('${active.id}')" title="Dela eller kopiera ställningen">
          ${App.icons.share} Dela
        </button>
        <button class="btn btn-header" onclick="window.App.goToLobby()">Lobby</button>
      `;

      let gameHtml = '';
      if (active.type === 'plump') gameHtml = App.renderPlumpGame(active);
      else if (active.type === 'flip7') gameHtml = App.renderFlip7Game(active);
      else if (active.type === 'chicago') gameHtml = App.renderChicagoGame(active);
      else if (active.type === 'canasta') gameHtml = App.renderCanastaGame(active);
      else if (active.type === 'yatzy') gameHtml = App.renderYatzyGame(active);
      else if (active.type === 'belgisk_yatzy') gameHtml = App.renderBelgiskYatzyGame(active);
      else if (active.type === 'backgammon') gameHtml = App.renderBackgammonGame(active);
      else if (active.type === 'kasino') gameHtml = App.renderKasinoGame(active);
      else if (active.type === 'custom') gameHtml = App.renderCustomGame(active);

      appEl.innerHTML = renderWakeLockBar() + gameHtml;
    }
  };

  Object.assign(App, {
    async toggleWakeLock() {
      if (wakeLockWanted && wakeLockSentinel) {
        releaseWakeLock(true);
        App.showToast('Skärmlåset avstängt');
        updateWakeLockBarUI();
      } else {
        wakeLockWanted = true;
        const ok = await acquireWakeLock(false);
        if (ok) App.showToast('☀️ Skärmen hålls tänd medan ni spelar!');
        updateWakeLockBarUI();
      }
    },
    setLobbyTab(tab) {
      App.state.ui.lobbyTab = tab;
      App.saveState();
      App.render();
    },

    goToLobby() {
      App.state.activeMatchId = null;
      App.saveState();
      App.render();
    },

    resumeMatch(id) {
      App.state.activeMatchId = id;
      App.saveState();
      App.render();
    },

    deleteOngoingMatch(id) {
      if (!confirm('Vill du ta bort denna pågående match?')) return;
      App.state.ongoingMatches = App.state.ongoingMatches.filter(m => m.id !== id);
      if (App.state.activeMatchId === id) App.state.activeMatchId = null;
      App.saveState();
      App.render();
    },

    deleteHistoryMatch(id) {
      if (!confirm('Ta bort denna match från historiken?')) return;
      App.state.history = App.state.history.filter(m => m.id !== id);
      App.saveState();
      App.render();
    },

    confirmFinishEarly(matchId) {
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Avsluta match?</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
        </div>
        <p class="muted" style="margin-top:0;">Vill du avsluta matchen nu och spara nuvarande resultat i historiken?</p>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-secondary" style="flex:1;" onclick="window.App.closeModal()">Fortsätt spela</button>
          <button class="btn btn-success" style="flex:1;" onclick="window.App.closeModal(); window.App.finishMatch('${matchId}')">Avsluta & spara</button>
        </div>
      `);
    },

    copyMatchResult(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId) || App.state.history.find(m => m.id === matchId);
      if (!match) return;
      App.copyText(App.buildResultText(match), 'Resultat kopierat till urklipp!');
    },

    openShareResultModal(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId) || App.state.history.find(m => m.id === matchId);
      if (!match) return;
      const text = App.buildResultText(match);
      const canNativeShare = !!navigator.share;

      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Dela ställning / resultat</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <p class="muted" style="margin-top:0;">
          Kopiera poänglistan nedan för att klistra in den i t.ex. WhatsApp, Messenger eller SMS.
        </p>
        <pre style="white-space:pre-wrap; font-family:inherit; background:var(--surface-alt); padding:12px; border-radius:10px; border:1px solid var(--border); margin:0 0 14px; font-size:14px;">${esc(text)}</pre>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <button class="btn btn-primary btn-block" onclick="window.App.copyMatchResult('${match.id}')">📋 Kopiera text till SMS / WhatsApp</button>
          ${canNativeShare ? `<button class="btn btn-secondary btn-block" onclick="window.App.nativeShareMatch('${match.id}')">📤 Skicka via telefonens appar...</button>` : ''}
        </div>
      `);
    },

    nativeShareMatch(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId) || App.state.history.find(m => m.id === matchId);
      if (!match || !navigator.share) return;
      navigator.share({
        title: `Resultat: ${match.title}`,
        text: App.buildResultText(match)
      }).catch(() => {});
    },

    copyHistoryResult(matchId) {
      const match = App.state.history.find(m => m.id === matchId);
      if (!match) return;
      App.copyText(App.buildResultText(match), 'Resultat kopierat till urklipp!');
    },

    viewHistoryModal(matchId) {
      App.openShareResultModal(matchId);
    },

    openInfoModal() {
      const url = App.getAppUrl();
      const canShare = !!navigator.share;
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Om Spelprotokoll</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>

        <div class="info-box" style="border-color:var(--primary); background:var(--primary-light);">
          <h4>Dela appen med vänner</h4>
          <p style="font-size:13px; word-break:break-all; margin-bottom:8px; color:var(--primary); font-weight:600;">${esc(url)}</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${canShare ? `<button class="btn btn-primary btn-sm" style="flex:1;" onclick="window.App.shareAppLink()">${App.icons.share} Dela appen</button>` : ''}
            <button class="btn btn-secondary btn-sm" style="flex:1;" onclick="window.App.copyAppLink()">Kopiera länk</button>
          </div>
        </div>

        <div class="info-box">
          <h4>Ditt digitala spelblock</h4>
          <p>En enkel, reklamfri app för att slippa papper och penna under spelkvällen. Framtagen av spelglad lekman för <strong>JessLab</strong> i samarbete med AI – gratis, enkel och utan garantier. </p>
          <p style="margin-top:8px;"> 
          Hittat ett fel eller saknar du ett spel eller en husregel? Mejla gärna
          <a href="mailto:jessicaasodergren.lab@gmail.com?subject=Spelprotokoll" style="color:var(--primary); font-weight:600; text-decoration:underline;">JessLab</a>!</p>
          </div>

        <div class="info-box">
          <h4>Var sparas mina spel och spelare?</h4>
          <p>Allt (historik, snabbprofiler, egna spelmallar och pågående matcher) sparas <strong>lokalt i webbläsaren på just denna telefon eller dator</strong>. Inget skickas till någon server.</p>
          <p style="margin-top:6px;">Om du öppnar appen på en annan enhet börjar den alltså med tomt blad. Använd knappen <strong>Backup</strong> för att spara eller flytta din historik!</p>
        </div>

        <div class="info-box">
          <h4>Lägg appen på hemskärmen</h4>
          <ul>
            <li><strong>iPhone / iPad (Safari):</strong> Tryck på <strong>Dela-ikonen</strong> (rutan med pil uppåt) → välj <strong>Lägg till på hemskärmen</strong>.</li>
            <li><strong>Android (Chrome):</strong> Tryck på menyn <strong>⋮</strong> uppe till höger → välj <strong>Lägg till på startskärmen</strong> (eller <em>Installera app</em>).</li>
          </ul>
        </div>

        <button class="btn btn-secondary btn-block" style="margin-top:6px;" onclick="window.App.openBackupModal()">
          Säkerhetskopia (Backup / Flytta data)
        </button>
      `);
    },

    openBackupModal() {
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Backup – Spara &amp; flytta data</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <p class="muted" style="margin-top:0;">
          Eftersom allt sparas lokalt i din mobil/dator kan du här skapa en säkerhetskopia eller flytta dina sparade spel, favoriter och egna mallar till en ny telefon.
        </p>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <button class="btn btn-primary btn-block" onclick="window.App.exportJSONFile()">⬇ Ladda ner säkerhetskopia (.json)</button>
          <button class="btn btn-secondary btn-block" onclick="window.App.copyJSONBackup()">📋 Kopiera backup-data till urklipp</button>
          <div class="divider"></div>
          <label class="field-label">Återställ eller hämta från en annan enhet</label>
          <input type="file" accept=".json,application/json" onchange="window.App.importJSONFile(event)" />
        </div>
      `);
    },

    exportJSONFile() {
      const dataStr = JSON.stringify(App.state, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spelprotokoll-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      App.showToast('Säkerhetskopia nedladdad!');
    },

    copyJSONBackup() {
      App.copyText(JSON.stringify(App.state, null, 2));
    },

    importJSONFile(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || typeof parsed !== 'object') throw new Error('Ogiltigt format');
          if (!confirm('Vill du ersätta din nuvarande data med denna säkerhetskopia?')) return;
          const def = defaultState();
          App.state = {
            favorites: Array.isArray(parsed.favorites) ? parsed.favorites : def.favorites,
            favV2Migrated: true,
            lobbyPlayers: Array.isArray(parsed.lobbyPlayers) ? parsed.lobbyPlayers : [],
            customTemplates: Array.isArray(parsed.customTemplates) ? parsed.customTemplates : [],
            ongoingMatches: Array.isArray(parsed.ongoingMatches) ? parsed.ongoingMatches : [],
            history: Array.isArray(parsed.history) ? parsed.history : [],
            activeMatchId: null,
            ui: Object.assign({}, def.ui, parsed.ui || {})
          };
          App.saveState();
          App.closeModal();
          App.showToast('Backup importerad!');
          App.render();
        } catch (err) {
          App.showToast('Kunde inte läsa JSON-filen. Kontrollera formatet.');
        }
      };
      reader.readAsText(file);
    },

    init() {
      App.saveState();
      App.render();
    }
  });
})();
