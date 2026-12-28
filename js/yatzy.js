(function (App) {
  'use strict';

  const YATZY_UPPER = [
    { id: 'ettor', name: 'Ettor', face: 1, max: 5 },
    { id: 'tvaor', name: 'Tvåor', face: 2, max: 10 },
    { id: 'treor', name: 'Treor', face: 3, max: 15 },
    { id: 'fyror', name: 'Fyror', face: 4, max: 20 },
    { id: 'femmor', name: 'Femmor', face: 5, max: 25 },
    { id: 'sexor', name: 'Sexor', face: 6, max: 30 }
  ];

  const YATZY_LOWER = [
    { id: 'ett_par', name: 'Ett par', quick: [0, 2, 4, 6, 8, 10, 12], max: 12 },
    { id: 'tva_par', name: 'Två par', quick: [0, 6, 8, 10, 12, 14, 16, 18, 20, 22], max: 22 },
    { id: 'tretal', name: 'Tretal', quick: [0, 3, 6, 9, 12, 15, 18], max: 18 },
    { id: 'fyrtal', name: 'Fyrtal', quick: [0, 4, 8, 12, 16, 20, 24], max: 24 },
    { id: 'liten_stege', name: 'Liten stege (15)', quick: [0, 15], max: 15, fixed: 15 },
    { id: 'stor_stege', name: 'Stor stege (20)', quick: [0, 20], max: 20, fixed: 20 },
    { id: 'kak', name: 'Kåk', quick: [0, 7, 13, 17, 19, 21, 22, 24, 25, 28], max: 28 },
    { id: 'chans', name: 'Chans', quick: [0, 10, 15, 18, 20, 22, 24, 25, 27, 30], max: 30 },
    { id: 'yatzy', name: 'Yatzy (50)', quick: [0, 50], max: 50, fixed: 50 }
  ];

  function createYatzyMatch(players) {
    const emptySheet = () => {
      const obj = {};
      YATZY_UPPER.forEach(c => obj[c.id] = null);
      YATZY_LOWER.forEach(c => obj[c.id] = null);
      return obj;
    };
    return {
      id: App.uid(),
      type: 'yatzy',
      title: 'Svenskt Yatzy',
      players: [...players],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      sheets: players.map(() => emptySheet())
    };
  }

  function calcYatzyPlayer(sheet) {
    let upperSum = 0;
    let parTargetFilled = 0;
    let filledCount = 0;
    YATZY_UPPER.forEach(c => {
      const v = sheet[c.id];
      if (v !== null && v !== undefined) {
        upperSum += Number(v);
        parTargetFilled += c.face * 3;
        filledCount++;
      }
    });
    const pace = upperSum - parTargetFilled;
    const bonus = upperSum >= 63 ? 50 : 0;
    const remainingToBonus = Math.max(0, 63 - upperSum);

    let lowerSum = 0;
    YATZY_LOWER.forEach(c => {
      const v = sheet[c.id];
      if (v !== null && v !== undefined) {
        lowerSum += Number(v);
        filledCount++;
      }
    });

    return {
      upperSum,
      bonus,
      pace,
      remainingToBonus,
      lowerSum,
      total: upperSum + bonus + lowerSum,
      filledCount,
      allFilled: filledCount === (YATZY_UPPER.length + YATZY_LOWER.length)
    };
  }

  function getYatzyStandings(match) {
    const stats = match.players.map((name, idx) => {
      const calc = calcYatzyPlayer(match.sheets[idx]);
      return { idx, name, score: calc.total, ...calc };
    });
    const ranked = [...stats].sort((a, b) => b.score - a.score);
    let rank = 1;
    ranked.forEach((s, i) => {
      if (i > 0 && s.score !== ranked[i - 1].score) rank = i + 1;
      s.rank = rank;
    });
    return { byPlayer: stats, ranked };
  }

  Object.assign(App, {
    getYatzyStandings,

    renderYatzyGame(match) {
      const standings = getYatzyStandings(match);
      const allComplete = standings.byPlayer.every(p => p.allFilled);
      const esc = App.esc;

      return `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🎲 Svenskt Yatzy</h2>
            <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta match</button>
          </div>
          ${allComplete ? `
            <div class="alert alert-success flex-between">
              <span>🎉 Alla rutor ifyllda! <strong>${esc(standings.ranked[0].name)}</strong> leder med <strong>${standings.ranked[0].score} p</strong>!</span>
              <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta & spara</button>
            </div>
          ` : ''}
          <div class="leaderboard-grid">
            ${standings.ranked.map(p => `
              <div class="lb-card ${p.rank === 1 && p.filledCount > 0 ? 'leader' : ''}">
                <div class="lb-top">
                  <span class="lb-name">${p.rank}. ${esc(p.name)}</span>
                  ${p.rank === 1 && p.filledCount > 0 ? '<span>👑</span>' : ''}
                </div>
                <div class="lb-score num">${p.score} p</div>
                <div class="lb-meta">
                  Övre: ${p.upperSum}/63
                  (${p.pace >= 0 ? `<span style="color:var(--success);font-weight:700;">+${p.pace}</span>` : `<span style="color:var(--danger);font-weight:700;">${p.pace}</span>`})
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card" style="padding:12px;">
          <div class="table-scroll">
            <table class="proto-table">
              <thead>
                <tr>
                  <th>Kategori</th>
                  ${match.players.map(p => `<th>${esc(p)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${YATZY_UPPER.map(cat => `
                  <tr>
                    <td>${esc(cat.name)} <span class="muted" style="font-size:11px;">(${cat.face * 3})</span></td>
                    ${match.players.map((_, pIdx) => {
                      const v = match.sheets[pIdx][cat.id];
                      const isEmpty = v === null || v === undefined;
                      const isStruck = !isEmpty && Number(v) === 0;
                      return `
                        <td>
                          <button class="cell-btn ${isEmpty ? 'empty' : (isStruck ? 'struck' : '')}"
                            onclick="window.App.openYatzyCellModal('${match.id}', ${pIdx}, '${cat.id}')">
                            ${isEmpty ? '—' : (isStruck ? '0' : v)}
                          </button>
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `).join('')}

                <tr class="subsummary-row">
                  <td>Summa (övre)</td>
                  ${standings.byPlayer.map(p => `
                    <td>
                      ${p.upperSum}
                      <span style="font-size:11px; color:${p.pace >= 0 ? 'var(--success)' : 'var(--danger)'};">
                        (${p.pace >= 0 ? '+' + p.pace : p.pace})
                      </span>
                    </td>
                  `).join('')}
                </tr>
                <tr class="subsummary-row">
                  <td>Bonus (≥63)</td>
                  ${standings.byPlayer.map(p => `
                    <td>
                      ${p.bonus > 0
                        ? `<span style="color:var(--success);">+50</span>`
                        : `<span class="muted" style="font-size:11px;">-${p.remainingToBonus} kvar</span>`}
                    </td>
                  `).join('')}
                </tr>

                ${YATZY_LOWER.map(cat => `
                  <tr>
                    <td>${esc(cat.name)}</td>
                    ${match.players.map((_, pIdx) => {
                      const v = match.sheets[pIdx][cat.id];
                      const isEmpty = v === null || v === undefined;
                      const isStruck = !isEmpty && Number(v) === 0;
                      return `
                        <td>
                          <button class="cell-btn ${isEmpty ? 'empty' : (isStruck ? 'struck' : '')}"
                            onclick="window.App.openYatzyCellModal('${match.id}', ${pIdx}, '${cat.id}')">
                            ${isEmpty ? '—' : (isStruck ? '0' : v)}
                          </button>
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `).join('')}

                <tr class="summary-row">
                  <td>TOTALT</td>
                  ${standings.byPlayer.map(p => `<td>${p.score} p</td>`).join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    },

    startYatzyGame() {
      if (App.state.lobbyPlayers.length < 1) return;
      const match = createYatzyMatch(App.state.lobbyPlayers);
      App.state.ongoingMatches.unshift(match);
      App.state.activeMatchId = match.id;
      App.saveState();
      App.render();
    },

    openYatzyCellModal(matchId, pIdx, catId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const upperCat = YATZY_UPPER.find(c => c.id === catId);
      const lowerCat = YATZY_LOWER.find(c => c.id === catId);
      const cat = upperCat || lowerCat;
      const cur = match.sheets[pIdx][catId];

      const quickVals = upperCat
        ? [0, 1, 2, 3, 4, 5].map(k => k * upperCat.face)
        : lowerCat.quick;

      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${App.esc(match.players[pIdx])} – ${App.esc(cat.name)}</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>

        <div style="margin-bottom:14px;">
          <label class="field-label">Snabbval</label>
          <div class="quick-num-grid">
            ${quickVals.map(v => `
              <button class="num-pill ${cur === v ? 'selected' : ''} ${v === 0 ? 'btn-danger-soft' : ''}"
                onclick="window.App.setYatzyScore('${matchId}', ${pIdx}, '${catId}', ${v})">
                ${v === 0 ? 'Stryk (0)' : v}
              </button>
            `).join('')}
          </div>
        </div>

        ${!cat.fixed ? `
          <div style="margin-bottom:14px;">
            <label class="field-label">Eller ange exakt poäng</label>
            <div class="input-row">
              <input type="number" id="yatzyCustomInput" min="0" max="${cat.max}" value="${cur !== null && cur !== undefined ? cur : ''}" placeholder="0–${cat.max}" />
              <button class="btn btn-primary" onclick="window.App.setYatzyScoreFromInput('${matchId}', ${pIdx}, '${catId}', ${cat.max})">Spara</button>
            </div>
          </div>
        ` : ''}

        ${cur !== null && cur !== undefined ? `
          <button class="btn btn-ghost btn-block" onclick="window.App.setYatzyScore('${matchId}', ${pIdx}, '${catId}', null)">Rensa ruta (ej spelad)</button>
        ` : ''}
      `);
    },

    setYatzyScore(matchId, pIdx, catId, val) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      match.sheets[pIdx][catId] = val;
      match.updatedAt = Date.now();
      App.saveState();
      App.closeModal();
      App.render();
    },

    setYatzyScoreFromInput(matchId, pIdx, catId, maxVal) {
      const raw = document.getElementById('yatzyCustomInput').value;
      if (raw === '') {
        App.setYatzyScore(matchId, pIdx, catId, null);
        return;
      }
      const num = Math.max(0, Math.min(maxVal, Number(raw) || 0));
      App.setYatzyScore(matchId, pIdx, catId, num);
    }
  });
})(window.App);
