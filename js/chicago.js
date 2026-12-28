(function (App) {
  'use strict';

  let selectedPlayerIdx = 0;

  function createChicagoMatch(players, settings) {
    return {
      id: App.uid(),
      type: 'chicago',
      title: 'Chicago',
      players: [...players],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      settings: Object.assign({
        targetScore: 52,
        buyStop: 46,
        fourKindPoints: 7,
        straightFlushPoints: 8,
        fourKindResetsOthers: false
      }, settings || {}),
      currentDealerIdx: 0,
      rounds: [],
      currentRound: {
        events: []
      }
    };
  }

  function applyRoundEvents(events, scores, chicagoHits, settings) {
    events.forEach(ev => {
      if (ev.pIdx < 0 || ev.pIdx >= scores.length) return;
      scores[ev.pIdx] += Number(ev.pts) || 0;
      if (ev.isChicagoWin) {
        chicagoHits[ev.pIdx] += 1;
      }
      if (ev.resetsOthers && settings.fourKindResetsOthers) {
        for (let i = 0; i < scores.length; i++) {
          if (i !== ev.pIdx) scores[i] = 0;
        }
      }
    });
  }

  function getChicagoStandings(match, includeCurrentRound = true) {
    const n = match.players.length;
    const scores = Array(n).fill(0);
    const chicagoHits = Array(n).fill(0);
    const settings = match.settings || {};

    match.rounds.forEach(r => {
      applyRoundEvents(r.events || [], scores, chicagoHits, settings);
    });

    if (includeCurrentRound && match.currentRound && Array.isArray(match.currentRound.events)) {
      applyRoundEvents(match.currentRound.events, scores, chicagoHits, settings);
    }

    const stats = match.players.map((name, idx) => ({
      idx,
      name,
      score: scores[idx],
      chicagoHits: chicagoHits[idx]
    }));

    const ranked = [...stats].sort((a, b) => b.score - a.score);
    let rank = 1;
    ranked.forEach((s, i) => {
      if (i > 0 && s.score !== ranked[i - 1].score) rank = i + 1;
      s.rank = rank;
    });

    return { byPlayer: stats, ranked };
  }

  function getRoundPlayerTotals(events, numPlayers) {
    const totals = Array(numPlayers).fill(0);
    (events || []).forEach(ev => {
      if (ev.pIdx >= 0 && ev.pIdx < numPlayers) {
        totals[ev.pIdx] += Number(ev.pts) || 0;
      }
    });
    return totals;
  }

  function renderChicagoActiveRound(match, standings) {
    const esc = App.esc;
    const s = match.settings || {};
    const buyStop = Number(s.buyStop) || 0;
    const fkPts = Number(s.fourKindPoints) || 7;
    const sfPts = Number(s.straightFlushPoints) || 8;
    const events = match.currentRound?.events || [];
    const givNumber = match.rounds.length + 1;

    if (selectedPlayerIdx >= match.players.length) selectedPlayerIdx = 0;
    const activePlayerName = match.players[selectedPlayerIdx];

    const hands = [
      { label: 'Par', pts: 1 },
      { label: 'Två par', pts: 2 },
      { label: 'Triss', pts: 3 },
      { label: 'Stege', pts: 4 },
      { label: 'Färg', pts: 5 },
      { label: 'Kåk', pts: 6 },
      { label: 'Fyrtal', pts: fkPts, isFourKind: true },
      { label: 'Färgstege', pts: sfPts },
      { label: 'Royal', pts: 52 }
    ];

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Giv ${givNumber}</h3>
            <span class="muted">Givare: <strong>${esc(match.players[match.currentDealerIdx % match.players.length])}</strong></span>
          </div>
          <span class="badge badge-primary">${events.length} händelser i given</span>
        </div>

        <label class="field-label">1. Välj vem som fick poäng</label>
        <div class="chip-wrap" style="margin-bottom:14px;">
          ${match.players.map((pName, idx) => {
            const pStat = standings.byPlayer[idx];
            const hasStop = buyStop > 0 && pStat.score >= buyStop;
            const isSel = idx === selectedPlayerIdx;
            return `
              <button class="btn ${isSel ? 'btn-primary' : 'btn-secondary'} btn-sm"
                onclick="window.App.selectChicagoPlayer(${idx})">
                ${esc(pName)} (${pStat.score} p)${hasStop ? ' 🛑' : ''}
              </button>
            `;
          }).join('')}
        </div>

        <div class="plump-player-box" style="border-color:var(--primary); background:#f9fcfb;">
          <div style="margin-bottom:8px;">
            <strong>Lägg till poäng för ${esc(activePlayerName)}:</strong>
          </div>

          <label class="field-label" style="font-size:11px;">Pokerhänder (Köp 1, Köp 2 & efter stick)</label>
          <div class="quick-num-grid" style="margin-bottom:10px;">
            ${hands.map(h => `
              <button class="btn btn-secondary btn-sm"
                onclick="window.App.addChicagoEvent(${selectedPlayerIdx}, '${esc(h.label)}', ${h.pts}, ${!!h.isFourKind}, false)">
                ${esc(h.label)} (+${h.pts})
              </button>
            `).join('')}
          </div>

          <label class="field-label" style="font-size:11px;">Stickspelet & justering</label>
          <div class="quick-num-grid">
            <button class="btn btn-primary btn-sm"
              onclick="window.App.addChicagoEvent(${selectedPlayerIdx}, 'Sista sticket', 5, false, false)">
              Sista sticket (+5)
            </button>
            <button class="btn btn-success btn-sm"
              onclick="window.App.addChicagoEvent(${selectedPlayerIdx}, 'Chicago ✓', 15, false, true)">
              Chicago ✓ (+15)
            </button>
            <button class="btn btn-danger-soft btn-sm"
              onclick="window.App.addChicagoEvent(${selectedPlayerIdx}, 'Chicago ✕', -15, false, false)">
              Chicago ✕ (-15)
            </button>
            <button class="btn btn-secondary btn-sm"
              onclick="window.App.addChicagoEvent(${selectedPlayerIdx}, 'Utspel/Bonus', 2, false, false)">
              +2
            </button>
            <button class="btn btn-secondary btn-sm"
              onclick="window.App.addChicagoEvent(${selectedPlayerIdx}, 'Justering', 1, false, false)">
              +1
            </button>
            <button class="btn btn-secondary btn-sm"
              onclick="window.App.addChicagoEvent(${selectedPlayerIdx}, 'Justering', -1, false, false)">
              −1
            </button>
          </div>
        </div>

        <label class="field-label" style="margin-top:12px;">2. Registrerat i Giv ${givNumber} (tryck ✕ för att ta bort)</label>
        ${events.length === 0 ? `
          <div class="empty-state" style="padding:12px;">Inga poäng utdelade i denna giv ännu.</div>
        ` : `
          <div class="chip-wrap" style="margin-bottom:14px;">
            ${events.map((ev, eIdx) => `
              <div class="fav-chip ${ev.pts < 0 ? '' : 'active'}">
                <span style="font-size:13px; font-weight:600;">
                  ${esc(match.players[ev.pIdx])}: ${esc(ev.label)} (${ev.pts >= 0 ? '+' + ev.pts : ev.pts})
                </span>
                <button class="fav-chip-del" onclick="window.App.removeChicagoEvent(${eIdx})" title="Ta bort">✕</button>
              </div>
            `).join('')}
          </div>
        `}

        <button class="btn btn-primary btn-block" onclick="window.App.finishChicagoRound('${match.id}')">
          ✓ Avsluta Giv ${givNumber} & gå till nästa →
        </button>
      </div>
    `;
  }

  function renderChicagoProtocolTable(match, standings) {
    const esc = App.esc;
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Protokoll (Giv för giv)</h3>
        </div>
        ${match.rounds.length === 0 ? `<div class="empty-state">Inga avslutade givar ännu.</div>` : `
          <div class="table-scroll">
            <table class="proto-table">
              <thead>
                <tr>
                  <th>Giv</th>
                  ${match.players.map(p => `<th>${esc(p)}</th>`).join('')}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${match.rounds.map((r, rIdx) => {
                  const totals = getRoundPlayerTotals(r.events, match.players.length);
                  const summaryText = (r.events || []).map(ev => `${match.players[ev.pIdx]}: ${ev.label}`).join(', ');
                  return `
                    <tr title="${esc(summaryText)}">
                      <td>Giv ${rIdx + 1}</td>
                      ${totals.map(val => `
                        <td class="${val > 0 ? 'plump-cell-ok' : (val < 0 ? 'plump-cell-miss' : 'muted')}">
                          ${val > 0 ? '+' + val : (val === 0 ? '—' : val)}
                        </td>
                      `).join('')}
                      <td>
                        <button class="btn btn-danger-soft btn-xs" onclick="window.App.deleteChicagoRound('${match.id}', ${rIdx})" title="Ta bort giv">✕</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
                <tr class="summary-row">
                  <td>Totalt</td>
                  ${standings.byPlayer.map(p => `<td>${p.score} p</td>`).join('')}
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  Object.assign(App, {
    getChicagoStandings,

    renderChicagoGame(match) {
      const standings = getChicagoStandings(match, true);
      const target = Number(match.settings?.targetScore) || 52;
      const buyStop = Number(match.settings?.buyStop) || 0;
      const leader = standings.ranked[0];
      const targetReached = leader && leader.score >= target;
      const view = App.state.ui.chicagoView || 'play';
      const esc = App.esc;

      let html = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">♠️ Chicago (Mål: ${target} p)</h2>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-secondary btn-xs" onclick="window.App.openChicagoSettingsModal('${match.id}')">⚙ Husregler</button>
              <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta</button>
            </div>
          </div>

          ${targetReached ? `
            <div class="alert alert-success flex-between">
              <span>🎉 <strong>${esc(leader.name)}</strong> har nått ${target} poäng (${leader.score} p)!</span>
              <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta & spara</button>
            </div>
          ` : ''}

          <div class="leaderboard-grid">
            ${standings.ranked.map(p => {
              const hasStop = buyStop > 0 && p.score >= buyStop;
              return `
                <div class="lb-card ${p.rank === 1 && p.score > 0 ? 'leader' : ''}">
                  <div class="lb-top">
                    <span class="lb-name">${p.rank}. ${esc(p.name)}</span>
                    ${p.rank === 1 && p.score > 0 ? '<span>👑</span>' : ''}
                  </div>
                  <div class="lb-score num">${p.score} p</div>
                  <div class="lb-meta">
                    ${hasStop
                      ? `<span class="badge badge-danger" style="font-size:11px;">🛑 KÖPSTOPP (≥${buyStop})</span>`
                      : `Kvar: ${Math.max(0, target - p.score)} p`}
                    ${p.chicagoHits > 0 ? ` • ★${p.chicagoHits}` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${view === 'play' ? 'active' : ''}" onclick="window.App.setChicagoView('play')">Spela giv ${match.rounds.length + 1}</button>
          <button class="tab-btn ${view === 'table' ? 'active' : ''}" onclick="window.App.setChicagoView('table')">Protokoll (${match.rounds.length})</button>
        </div>
      `;

      html += view === 'play' ? renderChicagoActiveRound(match, standings) : renderChicagoProtocolTable(match, standings);
      return html;
    },

    openStartChicagoModal() {
      if (App.state.lobbyPlayers.length < 2) return;
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">♠️ Starta Chicago</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
        </div>
        <div style="margin-bottom:12px;">
          <label class="field-label">Målpoäng</label>
          <input type="number" id="chiTarget" value="52" min="10" />
        </div>
        <div style="margin-bottom:12px;">
          <label class="field-label">Köpstopp vid</label>
          <select id="chiBuyStop">
            <option value="46" selected>46 poäng (Standard)</option>
            <option value="41">41 poäng</option>
            <option value="0">Inget köpstopp</option>
          </select>
        </div>
        <div style="margin-bottom:12px;">
          <label class="field-label">Poäng för Fyrtal / Färgstege</label>
          <select id="chiFourKind">
            <option value="7-8" selected>Fyrtal 7 p • Färgstege 8 p (Standard)</option>
            <option value="8-11">Fyrtal 8 p • Färgstege 11 p</option>
          </select>
        </div>
        <label style="display:flex; align-items:center; gap:8px; margin-bottom:14px; font-weight:600; cursor:pointer;">
          <input type="checkbox" id="chiResetOthers" style="width:20px; height:20px; min-height:auto;" />
          Fyrtal nollar övriga spelares poäng
        </label>
        <button class="btn btn-primary btn-block" onclick="window.App.startChicagoGame()">Starta Chicago!</button>
      `);
    },

    startChicagoGame() {
      const targetScore = Math.max(10, Number(document.getElementById('chiTarget')?.value) || 52);
      const buyStop = Number(document.getElementById('chiBuyStop')?.value) || 0;
      const pair = (document.getElementById('chiFourKind')?.value || '7-8').split('-');
      const fourKindResetsOthers = !!document.getElementById('chiResetOthers')?.checked;

      const match = createChicagoMatch(App.state.lobbyPlayers, {
        targetScore,
        buyStop,
        fourKindPoints: Number(pair[0]) || 7,
        straightFlushPoints: Number(pair[1]) || 8,
        fourKindResetsOthers
      });
      selectedPlayerIdx = 0;
      App.state.ongoingMatches.unshift(match);
      App.state.activeMatchId = match.id;
      App.state.ui.chicagoView = 'play';
      App.saveState();
      App.closeModal();
      App.render();
    },

    setChicagoView(v) {
      App.state.ui.chicagoView = v;
      App.saveState();
      App.render();
    },

    selectChicagoPlayer(idx) {
      selectedPlayerIdx = idx;
      App.render();
    },

    addChicagoEvent(pIdx, label, pts, isFourKind, isChicagoWin) {
      const match = App.getActiveMatch();
      if (!match) return;
      if (!match.currentRound) match.currentRound = { events: [] };
      match.currentRound.events.push({
        id: App.uid(),
        pIdx,
        label,
        pts: Number(pts),
        resetsOthers: !!isFourKind,
        isChicagoWin: !!isChicagoWin
      });
      match.updatedAt = Date.now();
      App.saveState();

      if (isFourKind && match.settings?.fourKindResetsOthers) {
        App.showToast(`${match.players[pIdx]} fick Fyrtal! Övriga nollas!`);
      } else {
        App.showToast(`${match.players[pIdx]}: ${label} (${pts >= 0 ? '+' + pts : pts} p)`);
      }
      App.render();
    },

    removeChicagoEvent(evIdx) {
      const match = App.getActiveMatch();
      if (!match || !match.currentRound) return;
      match.currentRound.events.splice(evIdx, 1);
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    finishChicagoRound(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const events = match.currentRound?.events || [];
      match.rounds.push({
        dealerIdx: match.currentDealerIdx,
        events: [...events]
      });
      match.currentRound = { events: [] };
      match.currentDealerIdx = (match.currentDealerIdx + 1) % match.players.length;
      match.updatedAt = Date.now();
      App.saveState();
      App.showToast(`Giv ${match.rounds.length} sparad!`);
      App.render();
    },

    deleteChicagoRound(matchId, rIdx) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      if (!confirm(`Ta bort Giv ${rIdx + 1}?`)) return;
      match.rounds.splice(rIdx, 1);
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    openChicagoSettingsModal(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const s = match.settings || {};
      const fkVal = `${s.fourKindPoints || 7}-${s.straightFlushPoints || 8}`;
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Chicago – Husregler</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <div style="margin-bottom:12px;">
          <label class="field-label">Målpoäng</label>
          <input type="number" id="editChiTarget" value="${s.targetScore || 52}" min="10" />
        </div>
        <div style="margin-bottom:12px;">
          <label class="field-label">Köpstopp vid</label>
          <select id="editChiBuyStop">
            <option value="46" ${Number(s.buyStop) === 46 ? 'selected' : ''}>46 poäng (Standard)</option>
            <option value="41" ${Number(s.buyStop) === 41 ? 'selected' : ''}>41 poäng</option>
            <option value="0" ${Number(s.buyStop) === 0 ? 'selected' : ''}>Inget köpstopp</option>
          </select>
        </div>
        <div style="margin-bottom:12px;">
          <label class="field-label">Poäng för Fyrtal / Färgstege</label>
          <select id="editChiFourKind">
            <option value="7-8" ${fkVal === '7-8' ? 'selected' : ''}>Fyrtal 7 p • Färgstege 8 p</option>
            <option value="8-11" ${fkVal === '8-11' ? 'selected' : ''}>Fyrtal 8 p • Färgstege 11 p</option>
          </select>
        </div>
        <label style="display:flex; align-items:center; gap:8px; margin-bottom:14px; font-weight:600; cursor:pointer;">
          <input type="checkbox" id="editChiResetOthers" ${s.fourKindResetsOthers ? 'checked' : ''} style="width:20px; height:20px; min-height:auto;" />
          Fyrtal nollar övriga spelares poäng
        </label>
        <button class="btn btn-primary btn-block" onclick="window.App.saveChicagoSettings('${matchId}')">Spara</button>
      `);
    },

    saveChicagoSettings(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const pair = (document.getElementById('editChiFourKind')?.value || '7-8').split('-');
      match.settings.targetScore = Math.max(10, Number(document.getElementById('editChiTarget').value) || 52);
      match.settings.buyStop = Number(document.getElementById('editChiBuyStop').value) || 0;
      match.settings.fourKindPoints = Number(pair[0]) || 7;
      match.settings.straightFlushPoints = Number(pair[1]) || 8;
      match.settings.fourKindResetsOthers = !!document.getElementById('editChiResetOthers').checked;
      App.saveState();
      App.closeModal();
      App.render();
    }
  });
})(window.App);
