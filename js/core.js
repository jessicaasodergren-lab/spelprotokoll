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
    plump: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="12" height="16" rx="2" fill="#fff"/><rect x="9" y="2" width="12" height="16" rx="2" fill="#fdf2e2"/><polyline points="12.5 10.5 14.5 12.5 18 8.5" stroke="#c77815" stroke-width="2.2"/></svg>`,
    flip7: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5" fill="#fff"/><path d="M9.5 8.5h5L11 16" stroke="#c77815" stroke-width="2.4"/></svg>`,
    chicago: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5" fill="#fff"/><path d="M12 7.5C12 7.5 8.5 10.8 8.5 13C8.5 14.4 9.6 15.2 10.7 15.2C11.4 15.2 11.8 14.8 12 14.4C12.2 14.8 12.6 15.2 13.3 15.2C14.4 15.2 15.5 14.4 15.5 13C15.5 10.8 12 7.5 12 7.5Z" fill="#1b4d3e"/><line x1="12" y1="14.5" x2="12" y2="17" stroke="#1b4d3e" stroke-width="2"/></svg>`,
    yatzy: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5" fill="#fff"/><circle cx="8.5" cy="8.5" r="1.3" fill="#1b4d3e" stroke="none"/><circle cx="15.5" cy="8.5" r="1.3" fill="#1b4d3e" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="#c77815" stroke="none"/><circle cx="8.5" cy="15.5" r="1.3" fill="#1b4d3e" stroke="none"/><circle cx="15.5" cy="15.5" r="1.3" fill="#1b4d3e" stroke="none"/></svg>`,
    custom: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2" fill="#fff"/><path d="M9 4.5h6v-2H9v2z" fill="#fdf2e2"/><line x1="8.5" y1="10" x2="15.5" y2="10"/><line x1="8.5" y1="14" x2="15.5" y2="14"/><line x1="8.5" y1="17.5" x2="12.5" y2="17.5"/></svg>`,
    plus: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`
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
        chicagoView: 'play'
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
      App.showToast('Resultat kopierat till urklipp!');
    } catch (e) {
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Kopiera resultat</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <p class="muted">Markera och kopiera texten nedan:</p>
        <textarea rows="10" readonly onclick="this.select()">${esc(text)}</textarea>
      `);
    }
    document.body.removeChild(ta);
  }

  App.copyText = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        App.showToast('Kopierat till urklipp!');
      }).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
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
    } else if (match.type === 'yatzy') {
      ranked = App.getYatzyStandings(match).ranked;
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
      } else {
        lines.push(`${prefix} ${p.name}: ${p.score} p`);
      }
    });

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
      headerTitle.textContent = 'Spelprotokoll';
      headerSub.textContent = 'Spelbord & spelglädje';
      headerActions.innerHTML = `
        <button class="btn btn-header btn-header-icon" onclick="window.App.openInfoModal()" title="Om appen & lägg på hemskärmen" aria-label="Om appen">
          ${App.icons.info}
        </button>
        <button class="btn btn-header" onclick="window.App.openBackupModal()" title="Spara eller flytta din spelhistorik">
          Backup
        </button>
      `;
      appEl.innerHTML = App.renderLobby();
    } else {
      headerTitle.textContent = active.title;
      headerSub.textContent = `${active.players.length} spelare: ${active.players.join(', ')}`;
      headerActions.innerHTML = `
        <button class="btn btn-header" onclick="window.App.openShareResultModal('${active.id}')" title="Dela eller kopiera ställningen">
          ${App.icons.share} Dela
        </button>
        <button class="btn btn-header" onclick="window.App.goToLobby()">Lobby</button>
      `;

      if (active.type === 'plump') appEl.innerHTML = App.renderPlumpGame(active);
      else if (active.type === 'flip7') appEl.innerHTML = App.renderFlip7Game(active);
      else if (active.type === 'chicago') appEl.innerHTML = App.renderChicagoGame(active);
      else if (active.type === 'yatzy') appEl.innerHTML = App.renderYatzyGame(active);
      else if (active.type === 'custom') appEl.innerHTML = App.renderCustomGame(active);
    }
  };

  Object.assign(App, {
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
      App.copyText(App.buildResultText(match));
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
      App.copyText(App.buildResultText(match));
    },

    viewHistoryModal(matchId) {
      App.openShareResultModal(matchId);
    },

    openInfoModal() {
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Om Spelprotokoll</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>

        <div class="info-box">
          <h4>Spelbord &amp; spelglädje</h4>
          <p>En enkel, reklamfri app för att slippa papper och penna under spelkvällen. Appen är skapad av en spelglad lekman med hjälp av AI – säg till om ni kör med någon egen husregel som borde läggas till!</p>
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

        <button class="btn btn-primary btn-block" style="margin-top:6px;" onclick="window.App.openBackupModal()">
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
