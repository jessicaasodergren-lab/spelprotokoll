(function (App) {
  'use strict';

  function renderLobbyPlayersCard() {
    const players = App.state.lobbyPlayers;
    const favs = App.state.favorites;
    const esc = App.esc;
    const icons = App.icons;

    const favChips = favs.length ? favs.map((name, i) => {
      const inMatch = players.includes(name);
      return `
        <div class="fav-chip ${inMatch ? 'active' : ''}">
          <button class="fav-chip-btn" onclick="window.App.toggleFavInMatch(${i})" title="${inMatch ? 'Ta bort från matchen' : 'Lägg till i matchen'}">
            ${inMatch ? '✓ ' : '+ '}${esc(name)}
          </button>
          <button class="fav-chip-del" onclick="window.App.editFavoriteModal(${i})" title="Ändra eller ta bort snabbprofil" aria-label="Redigera ${esc(name)}">
            ${icons.edit}
          </button>
        </div>
      `;
    }).join('') : `<span class="muted">Inga sparade snabbprofiler ännu.</span>`;

    const playerRows = players.length ? players.map((p, idx) => `
      <div class="player-item">
        <div class="player-item-left">
          <span class="player-order-badge">${idx + 1}</span>
          <span class="player-name-text">${esc(p)}</span>
        </div>
        <div class="player-item-actions">
          <button class="btn btn-secondary btn-icon-sq" onclick="window.App.moveLobbyPlayer(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} title="Flytta upp" aria-label="Flytta upp">
            ${icons.up}
          </button>
          <button class="btn btn-secondary btn-icon-sq" onclick="window.App.moveLobbyPlayer(${idx}, 1)" ${idx === players.length - 1 ? 'disabled' : ''} title="Flytta ner" aria-label="Flytta ner">
            ${icons.down}
          </button>
          <button class="btn btn-danger-soft btn-icon-sq" onclick="window.App.removeLobbyPlayer(${idx})" title="Ta bort spelare" aria-label="Ta bort">
            ${icons.close}
          </button>
        </div>
      </div>
    `).join('') : `<div class="empty-state">Lägg till minst 2 spelare (eller klicka på snabbprofilerna ovan) för att börja spela.</div>`;

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">1. Spelare i matchen (${players.length})</h2>
          ${players.length > 0 ? `<button class="btn btn-ghost btn-sm" onclick="window.App.clearLobbyPlayers()">Rensa</button>` : ''}
        </div>

        <div style="margin-bottom: 12px;">
          <label class="field-label">Lägg till ny spelare</label>
          <form class="input-row" onsubmit="window.App.addLobbyPlayerFromForm(event)">
            <input type="text" id="newPlayerName" placeholder="T.ex. Anna..." maxlength="24" />
            <button type="submit" class="btn btn-primary">Lägg till</button>
          </form>
          <label style="display:inline-flex; align-items:center; gap:6px; margin-top:7px; font-size:13px; color:var(--text-muted); cursor:pointer;">
            <input type="checkbox" id="saveAsFavCheck" checked style="width:18px; height:18px; min-height:auto;" />
            Spara även som snabbprofil/favorit
          </label>
        </div>

        <div style="margin-bottom: 14px;">
          <label class="field-label">Snabbprofiler (tryck på namn för att välja, penna för att ändra)</label>
          <div class="chip-wrap">${favChips}</div>
        </div>

        <div class="divider"></div>

        <label class="field-label">Turordning runt bordet (pilarna ändrar ordning • ev. par väljs i spelet)</label>
        <div class="player-list">${playerRows}</div>
      </div>
    `;
  }

  function renderLobbyGameSelectCard() {
    const count = App.state.lobbyPlayers.length;
    const canStartMulti = count >= 2;
    const canStartBackgammon = count === 2;
    const canStartKasino = count >= 2 && count <= 4;
    const canStartYatzy = count >= 1;
    const plumpMax = count >= 2 ? App.getPlumpMaxCards(count) : '—';
    const esc = App.esc;
    const icons = App.icons;

    const customTiles = App.state.customTemplates.map(tpl => `
      <button class="game-tile" onclick="window.App.startCustomGame('${tpl.id}')" ${!canStartYatzy ? 'disabled' : ''}>
        <div class="game-tile-head">
          <div class="game-icon-box">${icons.custom}</div>
          <div class="game-tile-title">${esc(tpl.name)}</div>
        </div>
        <div class="game-tile-desc">
          ${tpl.mode === 'categories' ? `${tpl.categories.length} kategorier` : (tpl.maxRounds > 0 ? `${tpl.maxRounds} rundor` : 'Fria rundor')} •
          ${tpl.winCondition === 'lowest' ? 'Lägst vinner' : 'Högst vinner'}
        </div>
      </button>
    `).join('');

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">2. Välj spel</h2>
          <span class="badge ${canStartMulti ? 'badge-success' : 'badge-neutral'}">${count} spelare valda</span>
        </div>
        ${!canStartMulti ? `<div class="alert alert-accent">Plump, Flip7, Chicago och Kanasta kräver minst 2 spelare. Yatzy kan spelas från 1 spelare.</div>` : ''}

        <div class="game-grid">
          <button class="game-tile" onclick="window.App.openStartPlumpModal()" ${!canStartMulti ? 'disabled' : ''}>
            <div class="game-tile-head">
              <div class="game-icon-box">${icons.plump}</div>
              <div class="game-tile-title">Plump</div>
            </div>
            <div class="game-tile-desc">Strikt bud- &amp; stickvalidering. Max ${plumpMax} kort.</div>
          </button>

          <button class="game-tile" onclick="window.App.openStartFlip7Modal()" ${!canStartMulti ? 'disabled' : ''}>
            <div class="game-tile-head">
              <div class="game-icon-box">${icons.flip7}</div>
              <div class="game-tile-title">Flip7</div>
            </div>
            <div class="game-tile-desc">Korträknare med Tjock (0) &amp; Flip 7 (+15). Först till 200 p.</div>
          </button>

          <button class="game-tile" onclick="window.App.openStartChicagoModal()" ${!canStartMulti ? 'disabled' : ''}>
            <div class="game-tile-head">
              <div class="game-icon-box">${icons.chicago}</div>
              <div class="game-tile-title">Chicago</div>
            </div>
            <div class="game-tile-desc">Pokerhänder, Sistan (+5), Chicago (±15) &amp; köpstopp.</div>
          </button>

          <button class="game-tile" onclick="window.App.openStartCanastaModal()" ${!canStartMulti ? 'disabled' : ''}>
            <div class="game-tile-head">
              <div class="game-icon-box">${icons.canasta}</div>
              <div class="game-tile-title">Kanasta</div>
            </div>
            <div class="game-tile-desc">
              ${count === 4
                ? '4 spelare • Spelas i 2 par (par väljer du i nästa steg).'
                : '2, 3 eller 4 spelare • Boken (5 000 p) &amp; regelguide.'}
            </div>
          </button>

          <button class="game-tile" onclick="window.App.startYatzyGame()" ${!canStartYatzy ? 'disabled' : ''}>
            <div class="game-tile-head">
              <div class="game-icon-box">${icons.yatzy}</div>
              <div class="game-tile-title">Svenskt Yatzy</div>
            </div>
            <div class="game-tile-desc">Klassiskt protokoll med automatisk +50 bonus vid 63 p.</div>
          </button>

          <button class="game-tile" onclick="window.App.startBelgiskYatzyGame()" ${!canStartYatzy ? 'disabled' : ''}>
            <div class="game-tile-head">
              <div class="game-icon-box">${icons.belgiskYatzy}</div>
              <div class="game-tile-title">Belgisk Yatzy</div>
            </div>
            <div class="game-tile-desc">6 tärningar • Samla 6 st av varje siffra 1–12.</div>
          </button>

          <button class="game-tile" onclick="window.App.openStartBackgammonModal()" ${!canStartBackgammon ? 'disabled' : ''}>
            <div class="game-tile-head">
              <div class="game-icon-box">${icons.backgammon}</div>
              <div class="game-tile-title">Backgammon</div>
            </div>
            <div class="game-tile-desc">
              ${canStartBackgammon
                ? '2 spelare • Valfri målpoäng, insats &amp; dubblingskub.'
                : `Kräver exakt 2 spelare (${count} valda just nu).`}
            </div>
          </button>

          <button class="game-tile" onclick="window.App.openStartKasinoModal()" ${!canStartKasino ? 'disabled' : ''}>
            <div class="game-tile-head">
              <div class="game-icon-box">${icons.kasino}</div>
              <div class="game-tile-title">Kasino</div>
            </div>
            <div class="game-tile-desc">
              ${canStartKasino
                ? 'Vanlig &amp; Avig • Storan, Lillan, Ess &amp; Tabbar till 21 p.'
                : `Kräver 2–4 spelare (${count} valda just nu).`}
            </div>
          </button>

          ${customTiles}

          <button class="game-tile" style="border-style:dashed; justify-content:center; align-items:center; text-align:center;" onclick="window.App.openTemplateBuilder()">
            <div class="game-icon-box" style="background:var(--accent-light); border-color:#f0d2a2; color:var(--accent);">${icons.plus}</div>
            <div class="game-tile-title">Skapa eget spel</div>
            <div class="game-tile-desc">Bygg egen poängmall</div>
          </button>
        </div>
      </div>
    `;
  }

  function renderShareAppCard() {
    const canShare = !!navigator.share;
    return `
      <div class="card" style="background:var(--surface-alt);">
        <div class="flex-between">
          <div>
            <strong style="font-size:15px;">Dela appen med vänner</strong>
            <div class="muted" style="font-size:13px;">Skicka länken så andra också kan lägga in den på mobilen.</div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${canShare ? `<button class="btn btn-primary btn-sm" onclick="window.App.shareAppLink()">${App.icons.share} Dela länk</button>` : ''}
            <button class="btn btn-secondary btn-sm" onclick="window.App.copyAppLink()">Kopiera länk</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderOngoingTab() {
    if (App.state.ongoingMatches.length === 0) {
      return `<div class="card"><div class="empty-state">Inga pågående matcher just nu. Starta ett nytt spel under fliken "Nytt spel"!</div></div>`;
    }
    return App.state.ongoingMatches.map(m => `
      <div class="card">
        <div class="flex-between" style="margin-bottom:8px;">
          <div>
            <h3 style="margin:0; font-size:17px;">${App.esc(m.title)}</h3>
            <div class="muted">${App.esc(m.players.join(', '))}</div>
            <div class="muted" style="font-size:12px;">Uppdaterad: ${App.formatDate(m.updatedAt || m.createdAt)}</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary btn-sm" onclick="window.App.resumeMatch('${m.id}')">Fortsätt</button>
            <button class="btn btn-danger-soft btn-sm" onclick="window.App.deleteOngoingMatch('${m.id}')">Radera</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  function renderHistoryTab() {
    if (App.state.history.length === 0) {
      return `<div class="card"><div class="empty-state">Ingen spelhistorik ännu. Avslutade matcher sparas här automatiskt.</div></div>`;
    }
    return App.state.history.map(m => {
      let winnerText = '';
      if (m.type === 'plump') winnerText = App.getPlumpStandings(m).ranked[0]?.name + ' vann (' + App.getPlumpStandings(m).ranked[0]?.score + ' p)';
      else if (m.type === 'flip7') winnerText = App.getFlip7Standings(m).ranked[0]?.name + ' vann (' + App.getFlip7Standings(m).ranked[0]?.score + ' p)';
      else if (m.type === 'chicago') winnerText = App.getChicagoStandings(m).ranked[0]?.name + ' vann (' + App.getChicagoStandings(m).ranked[0]?.score + ' p)';
      else if (m.type === 'canasta') winnerText = App.getCanastaStandings(m).ranked[0]?.name + ' vann (' + (App.getCanastaStandings(m).ranked[0]?.score || 0).toLocaleString('sv-SE') + ' p)';
      else if (m.type === 'yatzy') winnerText = App.getYatzyStandings(m).ranked[0]?.name + ' vann (' + App.getYatzyStandings(m).ranked[0]?.score + ' p)';
      else if (m.type === 'belgisk_yatzy') {
        const top = App.getBelgiskYatzyStandings(m).ranked[0];
        winnerText = top?.name + ' vann (' + top?.totalMarks + '/72 rutor)';
      }
      else if (m.type === 'backgammon') {
        const ranked = App.getBackgammonStandings(m).ranked;
        winnerText = ranked[0]?.name + ' vann (' + (ranked[0]?.score ?? 0) + '–' + (ranked[1]?.score ?? 0) + ')';
      }
      else if (m.type === 'kasino') {
        const ranked = App.getKasinoStandings(m).ranked;
        winnerText = ranked[0]?.name + ' vann (' + (ranked[0]?.score ?? 0) + ' p)';
      }
      else if (m.type === 'custom') winnerText = App.getCustomStandings(m).ranked[0]?.name + ' vann (' + App.getCustomStandings(m).ranked[0]?.score + ' p)';

      return `
        <div class="card">
          <div class="flex-between">
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <strong style="font-size:17px;">${App.esc(m.title)}</strong>
                <span class="badge badge-success">🏆 ${App.esc(winnerText)}</span>
              </div>
              <div class="muted" style="margin-top:4px;">Spelare: ${App.esc(m.players.join(', '))}</div>
              ${m.type === 'backgammon' && m.settings?.stake ? `<div class="muted" style="font-size:13px;">🎁 Spelade om: <strong>${App.esc(m.settings.stake)}</strong></div>` : ''}
              <div class="muted" style="font-size:12px;">${App.formatDate(m.finishedAt || m.updatedAt)}</div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" onclick="window.App.viewHistoryModal('${m.id}')">Visa / Dela</button>
              <button class="btn btn-danger-soft btn-icon-sq" style="min-width:36px; min-height:36px;" onclick="window.App.deleteHistoryMatch('${m.id}')" title="Ta bort">${App.icons.close}</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderTemplatesTab() {
    const list = App.state.customTemplates.length ? App.state.customTemplates.map(tpl => `
      <div class="card">
        <div class="flex-between">
          <div>
            <h3 style="margin:0; font-size:17px;">${App.esc(tpl.name)}</h3>
            <div class="muted">
              ${tpl.mode === 'categories' ? `Kategorier (${tpl.categories.length} st): ${App.esc(tpl.categories.join(', '))}` : (tpl.maxRounds > 0 ? `Fast antal rundor: ${tpl.maxRounds}` : 'Obegränsat antal rundor')}
              • ${tpl.winCondition === 'lowest' ? 'Lägst poäng vinner' : 'Högst poäng vinner'}
            </div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-secondary btn-sm" onclick="window.App.openTemplateBuilder('${tpl.id}')">Redigera</button>
            <button class="btn btn-danger-soft btn-sm" onclick="window.App.deleteTemplate('${tpl.id}')">Ta bort</button>
          </div>
        </div>
      </div>
    `).join('') : `<div class="card"><div class="empty-state">Du har inga egna spelmallar ännu. Skapa t.ex. 500, Golf, Uno eller Canasta!</div></div>`;

    return `
      <div style="margin-bottom:12px;">
        <button class="btn btn-primary btn-block" onclick="window.App.openTemplateBuilder()">+ Skapa nytt eget spel</button>
      </div>
      ${list}
    `;
  }

  Object.assign(App, {
    renderLobby() {
      const tab = App.state.ui.lobbyTab || 'new';
      const ongoingCount = App.state.ongoingMatches.length;
      const historyCount = App.state.history.length;

      let html = `
      <div class="tabs">
        <button class="tab-btn ${tab === 'new' ? 'active' : ''}" onclick="window.App.setLobbyTab('new')"><span>Nytt spel</span></button>
        <button class="tab-btn ${tab === 'ongoing' ? 'active' : ''}" onclick="window.App.setLobbyTab('ongoing')"><span>Pågående</span>${ongoingCount ? `<span class="tab-count num">${ongoingCount}</span>` : ''}</button>
        <button class="tab-btn ${tab === 'history' ? 'active' : ''}" onclick="window.App.setLobbyTab('history')"><span>Historik</span>${historyCount ? `<span class="tab-count num">${historyCount}</span>` : ''}</button>
        <button class="tab-btn ${tab === 'templates' ? 'active' : ''}" onclick="window.App.setLobbyTab('templates')"><span>Egna spel</span></button>
      </div>
    `;

      if (tab === 'new') {
        if (ongoingCount > 0) {
          const latest = App.state.ongoingMatches[0];
          html += `
            <div class="alert alert-accent flex-between">
              <span>Pågående match: <strong>${App.esc(latest.title)}</strong> (${latest.players.length} spelare)</span>
              <button class="btn btn-accent btn-sm" onclick="window.App.resumeMatch('${latest.id}')">Återuppta</button>
            </div>
          `;
        }
        html += renderLobbyPlayersCard();
        html += renderLobbyGameSelectCard();
        html += renderShareAppCard();
      } else if (tab === 'ongoing') {
        html += renderOngoingTab();
      } else if (tab === 'history') {
        html += renderHistoryTab();
      } else if (tab === 'templates') {
        html += renderTemplatesTab();
      }

      return html;
    },

    addLobbyPlayerFromForm(e) {
      e.preventDefault();
      const input = document.getElementById('newPlayerName');
      const saveFav = document.getElementById('saveAsFavCheck')?.checked;
      const name = input.value.trim();
      if (!name) return;
      if (App.state.lobbyPlayers.some(p => p.toLowerCase() === name.toLowerCase())) {
        App.showToast('Spelaren finns redan i matchen.');
        return;
      }
      App.state.lobbyPlayers.push(name);
      if (saveFav && !App.state.favorites.some(f => f.toLowerCase() === name.toLowerCase())) {
        App.state.favorites.push(name);
      }
      App.saveState();
      App.render();
    },

    toggleFavInMatch(favIdx) {
      const name = App.state.favorites[favIdx];
      if (!name) return;
      const idx = App.state.lobbyPlayers.indexOf(name);
      if (idx >= 0) App.state.lobbyPlayers.splice(idx, 1);
      else App.state.lobbyPlayers.push(name);
      App.saveState();
      App.render();
    },

    editFavoriteModal(favIdx) {
      const name = App.state.favorites[favIdx];
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Redigera snabbprofil</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <label class="field-label">Namn</label>
        <input type="text" id="editFavInput" value="${App.esc(name)}" maxlength="24" />
        <div style="display:flex; gap:8px; margin-top:14px;">
          <button class="btn btn-danger-soft" onclick="window.App.deleteFavorite(${favIdx})">Ta bort</button>
          <button class="btn btn-primary" style="flex:1;" onclick="window.App.saveFavoriteEdit(${favIdx})">Spara ändring</button>
        </div>
      `);
    },

    saveFavoriteEdit(favIdx) {
      const oldName = App.state.favorites[favIdx];
      const newName = document.getElementById('editFavInput').value.trim();
      if (!newName) return;
      App.state.favorites[favIdx] = newName;
      const lobbyIdx = App.state.lobbyPlayers.indexOf(oldName);
      if (lobbyIdx >= 0) App.state.lobbyPlayers[lobbyIdx] = newName;
      App.saveState();
      App.closeModal();
      App.render();
    },

    deleteFavorite(favIdx) {
      App.state.favorites.splice(favIdx, 1);
      App.saveState();
      App.closeModal();
      App.render();
    },

    moveLobbyPlayer(idx, dir) {
      const target = idx + dir;
      const arr = App.state.lobbyPlayers;
      if (target < 0 || target >= arr.length) return;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      App.saveState();
      App.render();
    },

    removeLobbyPlayer(idx) {
      App.state.lobbyPlayers.splice(idx, 1);
      App.saveState();
      App.render();
    },

    clearLobbyPlayers() {
      App.state.lobbyPlayers = [];
      App.saveState();
      App.render();
    }
  });
})(window.App);
