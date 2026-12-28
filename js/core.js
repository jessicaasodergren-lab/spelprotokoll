(function () {
  'use strict';

  const STORAGE_KEY = 'spelprotokoll_v1_state';
  const DEFAULT_FAVORITES = ['Jessica', 'Niklas'];
  const OLD_DEFAULT_FAVORITES = ['Jessica', 'Niklas', 'Inger', 'Mona', 'Uffe'];

  const App = (window.App = window.App || {});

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
        App.showToast('Resultat kopierat till urklipp!');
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
      headerSub.textContent = 'Plump • Flip7 • Chicago • Yatzy • Egna spel';
      headerActions.innerHTML = `
        <button class="btn btn-header" onclick="window.App.openBackupModal()">Backup</button>
      `;
      appEl.innerHTML = App.renderLobby();
    } else {
      headerTitle.textContent = active.title;
      headerSub.textContent = `${active.players.length} spelare: ${active.players.join(', ')}`;
      headerActions.innerHTML = `
        <button class="btn btn-header" onclick="window.App.copyMatchResult('${active.id}')">Kopiera</button>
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

    copyHistoryResult(matchId) {
      const match = App.state.history.find(m => m.id === matchId);
      if (!match) return;
      App.copyText(App.buildResultText(match));
    },

    viewHistoryModal(matchId) {
      const match = App.state.history.find(m => m.id === matchId);
      if (!match) return;
      const text = App.buildResultText(match);
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${esc(match.title)}</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <pre style="white-space:pre-wrap; font-family:inherit; background:var(--surface-alt); padding:12px; border-radius:10px; border:1px solid var(--border); margin:0 0 14px;">${esc(text)}</pre>
        <button class="btn btn-primary btn-block" onclick="window.App.copyHistoryResult('${match.id}')">📋 Kopiera resultat</button>
      `);
    },

    openBackupModal() {
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Backup (Import & Export)</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <p class="muted" style="margin-top:0;">
          Exportera all sparad data (snabbprofiler, egna spelmallar, pågående matcher och historik) som en JSON-fil, eller importera en säkerhetskopia.
        </p>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <button class="btn btn-primary btn-block" onclick="window.App.exportJSONFile()">⬇ Ladda ner JSON-backup</button>
          <button class="btn btn-secondary btn-block" onclick="window.App.copyJSONBackup()">📋 Kopiera JSON till urklipp</button>
          <div class="divider"></div>
          <label class="field-label">Importera från JSON-fil</label>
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
      App.showToast('Backup nedladdad!');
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
          if (!confirm('Vill du ersätta din nuvarande data med denna backup?')) return;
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
