(function (App) {
  'use strict';

  let flip7Draft = { matchId: null, scores: [], flip7s: [] };

  function ensureFlip7Draft(match) {
    if (flip7Draft.matchId !== match.id || flip7Draft.scores.length !== match.players.length) {
      flip7Draft = {
        matchId: match.id,
        scores: Array(match.players.length).fill(0),
        flip7s: Array(match.players.length).fill(false)
      };
    }
  }

  function createFlip7Match(players, targetScore = 200) {
    return {
      id: App.uid(),
      type: 'flip7',
      title: 'Flip7',
      players: [...players],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      settings: { targetScore },
      rounds: []
    };
  }

  function getFlip7Standings(match) {
    const stats = match.players.map((name, idx) => ({
      idx, name, score: 0, flip7Count: 0, bustCount: 0
    }));
    match.rounds.forEach(r => {
      match.players.forEach((_, idx) => {
        const val = Number(r.scores[idx]) || 0;
        stats[idx].score += val;
        if (r.flip7s && r.flip7s[idx]) stats[idx].flip7Count += 1;
        if (val === 0) stats[idx].bustCount += 1;
      });
    });
    const ranked = [...stats].sort((a, b) => b.score - a.score);
    let rank = 1;
    ranked.forEach((s, i) => {
      if (i > 0 && s.score !== ranked[i - 1].score) rank = i + 1;
      s.rank = rank;
    });
    return { byPlayer: stats, ranked };
  }

  function renderFlip7NewRoundForm(match) {
    ensureFlip7Draft(match);
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Runda ${match.rounds.length + 1}</h3>
          <span class="muted">Ange poäng per spelare</span>
        </div>

        ${match.players.map((pName, idx) => {
          const sc = flip7Draft.scores[idx];
          const isF7 = flip7Draft.flip7s[idx];
          return `
            <div class="plump-player-box">
              <div class="plump-player-head">
                <strong>${App.esc(pName)}</strong>
                <div style="display:flex; gap:6px; align-items:center;">
                  ${isF7 ? `<span class="badge badge-success">Flip7 (+15)</span>` : ''}
                  <span class="badge ${sc > 0 ? 'badge-primary' : 'badge-neutral'} num">${sc} p</span>
                </div>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
                <button class="btn btn-danger-soft btn-xs" onclick="window.App.setFlip7DraftBust(${idx})">Tjock (0)</button>
                <button class="btn ${isF7 ? 'btn-success' : 'btn-secondary'} btn-xs" onclick="window.App.toggleFlip7DraftBonus(${idx})">+15 Flip 7</button>
                <button class="btn btn-secondary btn-xs" onclick="window.App.addFlip7Draft(${idx}, 5)">+5</button>
                <button class="btn btn-secondary btn-xs" onclick="window.App.addFlip7Draft(${idx}, 10)">+10</button>
                <button class="btn btn-secondary btn-xs" onclick="window.App.addFlip7Draft(${idx}, 20)">+20</button>
              </div>
              <div class="stepper-row">
                <button class="btn btn-secondary btn-sm" onclick="window.App.addFlip7Draft(${idx}, -1)">−</button>
                <input type="number" min="0" value="${sc}" oninput="window.App.inputFlip7Draft(${idx}, this.value)" />
                <button class="btn btn-secondary btn-sm" onclick="window.App.addFlip7Draft(${idx}, 1)">+</button>
                <button class="btn btn-ghost btn-sm" onclick="window.App.setFlip7DraftBust(${idx})">Nollställ</button>
              </div>
            </div>
          `;
        }).join('')}

        <button class="btn btn-primary btn-block" onclick="window.App.saveFlip7Round('${match.id}')">✓ Spara runda ${match.rounds.length + 1}</button>
      </div>
    `;
  }

  function renderFlip7Table(match, standings) {
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Rundprotokoll (klicka på ruta för att ändra)</h3>
        </div>
        ${match.rounds.length === 0 ? `<div class="empty-state">Inga rundor registrerade ännu.</div>` : `
          <div class="table-scroll">
            <table class="proto-table">
              <thead>
                <tr>
                  <th>Runda</th>
                  ${match.players.map(p => `<th>${App.esc(p)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${match.rounds.map((r, rIdx) => `
                  <tr>
                    <td>Runda ${rIdx + 1}</td>
                    ${match.players.map((_, pIdx) => {
                      const val = r.scores[pIdx];
                      const f7 = r.flip7s && r.flip7s[pIdx];
                      return `
                        <td>
                          <button class="cell-btn ${val === 0 ? 'struck' : ''}" onclick="window.App.openEditFlip7CellModal('${match.id}', ${rIdx}, ${pIdx})">
                            ${val}${f7 ? ' ★' : ''}
                          </button>
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `).join('')}
                <tr class="summary-row">
                  <td>Totalt</td>
                  ${standings.byPlayer.map(p => `<td>${p.score} p</td>`).join('')}
                </tr>
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  Object.assign(App, {
    getFlip7Standings,

    renderFlip7Game(match) {
      const standings = getFlip7Standings(match);
      const target = Number(match.settings.targetScore) || 200;
      const leader = standings.ranked[0];
      const targetReached = leader && leader.score >= target;
      const view = App.state.ui.flip7View || 'play';

      let html = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🏆 Ställning (Mål: ${target} p)</h2>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-secondary btn-xs" onclick="window.App.openFlip7TargetModal('${match.id}')">Ändra mål</button>
              <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta</button>
            </div>
          </div>

          ${targetReached ? `
            <div class="alert alert-success flex-between">
              <span>🎉 <strong>${App.esc(leader.name)}</strong> har nått målpoängen (${leader.score} p)!</span>
              <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta & spara</button>
            </div>
          ` : ''}

          <div class="leaderboard-grid">
            ${standings.ranked.map(p => `
              <div class="lb-card ${p.rank === 1 && match.rounds.length > 0 ? 'leader' : ''}">
                <div class="lb-top">
                  <span class="lb-name">${p.rank}. ${App.esc(p.name)}</span>
                  ${p.rank === 1 && match.rounds.length > 0 ? '<span>👑</span>' : ''}
                </div>
                <div class="lb-score num">${p.score} p</div>
                <div class="lb-meta">Kvar: ${Math.max(0, target - p.score)} p • Flip7: ${p.flip7Count}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${view === 'play' ? 'active' : ''}" onclick="window.App.setFlip7View('play')">Ny runda</button>
          <button class="tab-btn ${view === 'table' ? 'active' : ''}" onclick="window.App.setFlip7View('table')">Alla rundor (${match.rounds.length})</button>
        </div>
      `;

      html += view === 'play' ? renderFlip7NewRoundForm(match) : renderFlip7Table(match, standings);
      return html;
    },

    openStartFlip7Modal() {
      if (App.state.lobbyPlayers.length < 2) return;
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">7️⃣ Starta Flip7</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
        </div>
        <label class="field-label">Målpoäng att spela till</label>
        <input type="number" id="flip7TargetInput" value="200" min="50" step="10" />
        <button class="btn btn-primary btn-block" style="margin-top:16px;" onclick="window.App.startFlip7Game()">Starta Flip7!</button>
      `);
    },

    startFlip7Game() {
      const target = Number(document.getElementById('flip7TargetInput')?.value) || 200;
      const match = createFlip7Match(App.state.lobbyPlayers, target);
      App.state.ongoingMatches.unshift(match);
      App.state.activeMatchId = match.id;
      App.state.ui.flip7View = 'play';
      App.saveState();
      App.closeModal();
      App.render();
    },

    setFlip7View(v) {
      App.state.ui.flip7View = v;
      App.saveState();
      App.render();
    },

    setFlip7DraftBust(idx) {
      flip7Draft.scores[idx] = 0;
      flip7Draft.flip7s[idx] = false;
      App.render();
    },

    toggleFlip7DraftBonus(idx) {
      if (flip7Draft.flip7s[idx]) {
        flip7Draft.flip7s[idx] = false;
        flip7Draft.scores[idx] = Math.max(0, flip7Draft.scores[idx] - 15);
      } else {
        flip7Draft.flip7s[idx] = true;
        flip7Draft.scores[idx] = Math.max(0, flip7Draft.scores[idx]) + 15;
      }
      App.render();
    },

    addFlip7Draft(idx, delta) {
      flip7Draft.scores[idx] = Math.max(0, Number(flip7Draft.scores[idx]) + delta);
      App.render();
    },

    inputFlip7Draft(idx, val) {
      flip7Draft.scores[idx] = Math.max(0, parseInt(val, 10) || 0);
    },

    saveFlip7Round(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      match.rounds.push({
        scores: flip7Draft.scores.map(v => Math.max(0, Number(v) || 0)),
        flip7s: [...flip7Draft.flip7s]
      });
      match.updatedAt = Date.now();
      flip7Draft = { matchId: null, scores: [], flip7s: [] };
      App.saveState();
      App.showToast(`Runda ${match.rounds.length} sparad!`);
      App.render();
    },

    openFlip7TargetModal(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Ändra målpoäng</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <label class="field-label">Målpoäng</label>
        <input type="number" id="editFlip7Target" value="${match.settings.targetScore}" min="50" step="10" />
        <button class="btn btn-primary btn-block" style="margin-top:14px;" onclick="window.App.saveFlip7Target('${matchId}')">Spara</button>
      `);
    },

    saveFlip7Target(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      match.settings.targetScore = Math.max(10, Number(document.getElementById('editFlip7Target').value) || 200);
      App.saveState();
      App.closeModal();
      App.render();
    },

    openEditFlip7CellModal(matchId, rIdx, pIdx) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const curScore = match.rounds[rIdx].scores[pIdx];
      const curF7 = !!(match.rounds[rIdx].flip7s && match.rounds[rIdx].flip7s[pIdx]);
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Ändra Runda ${rIdx + 1} – ${App.esc(match.players[pIdx])}</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <label class="field-label">Poäng</label>
        <input type="number" id="editFlip7CellScore" value="${curScore}" min="0" />
        <label style="display:flex; align-items:center; gap:8px; margin-top:12px; font-weight:600; cursor:pointer;">
          <input type="checkbox" id="editFlip7CellBonus" ${curF7 ? 'checked' : ''} style="width:20px; height:20px; min-height:auto;" />
          Fick Flip 7 (+15) denna runda
        </label>
        <div style="display:flex; gap:8px; margin-top:16px;">
          <button class="btn btn-danger-soft" onclick="document.getElementById('editFlip7CellScore').value=0; document.getElementById('editFlip7CellBonus').checked=false;">Tjock (0)</button>
          <button class="btn btn-primary" style="flex:1;" onclick="window.App.saveFlip7Cell('${matchId}', ${rIdx}, ${pIdx})">Spara</button>
        </div>
      `);
    },

    saveFlip7Cell(matchId, rIdx, pIdx) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const val = Math.max(0, Number(document.getElementById('editFlip7CellScore').value) || 0);
      const f7 = document.getElementById('editFlip7CellBonus').checked;
      match.rounds[rIdx].scores[pIdx] = val;
      if (!match.rounds[rIdx].flip7s) match.rounds[rIdx].flip7s = Array(match.players.length).fill(false);
      match.rounds[rIdx].flip7s[pIdx] = f7;
      match.updatedAt = Date.now();
      App.saveState();
      App.closeModal();
      App.render();
    }
  });
})(window.App);
