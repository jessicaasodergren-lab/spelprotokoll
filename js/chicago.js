(function (App) {
  'use strict';

  const selectedSlotPlayer = {
    buy1: 0,
    buy2: 0,
    buy3: 0,
    chicago: 0,
    extra: 0
  };

  let chicagoExpanded = false;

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

  function renderPokerSlotBlock(match, standings, slot, stepTitle, subtitle) {
    const esc = App.esc;
    const s = match.settings || {};
    const buyStop = Number(s.buyStop) || 0;
    const fkPts = Number(s.fourKindPoints) || 7;
    const sfPts = Number(s.straightFlushPoints) || 8;
    const events = match.currentRound?.events || [];
    const existing = events.find(e => e.slot === slot);

    if (existing) {
      const text = existing.pIdx === -1
        ? 'Ingen fick poäng (0 p)'
        : `${esc(match.players[existing.pIdx])} – ${esc(existing.label)} (+${existing.pts} p)`;
      return `
        <div class="plump-player-box" style="border-color:var(--success); background:var(--success-light);">
          <div class="flex-between">
            <div>
              <div style="font-size:12px; font-weight:700; color:var(--success); text-transform:uppercase;">${esc(stepTitle)}</div>
              <div style="font-weight:700; font-size:15px;">✓ ${text}</div>
            </div>
            <button class="btn btn-secondary btn-xs" onclick="window.App.removeChicagoEventById('${existing.id}')">Ändra</button>
          </div>
        </div>
      `;
    }

    if (selectedSlotPlayer[slot] >= match.players.length) selectedSlotPlayer[slot] = 0;
    const selIdx = selectedSlotPlayer[slot];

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
      <div class="plump-player-box">
        <div style="margin-bottom:8px;">
          <div style="font-weight:700; font-size:15px;">${esc(stepTitle)}</div>
          <div class="muted" style="font-size:13px;">${esc(subtitle)}</div>
        </div>

        <div class="chip-wrap" style="margin-bottom:8px;">
          ${match.players.map((pName, idx) => {
            const pStat = standings.byPlayer[idx];
            const hasStop = buyStop > 0 && pStat.score >= buyStop;
            const isSel = idx === selIdx;
            return `
              <button class="btn ${isSel ? 'btn-primary' : 'btn-secondary'} btn-xs"
                onclick="window.App.selectChicagoSlotPlayer('${slot}', ${idx})">
                ${esc(pName)}${hasStop ? ' 🛑' : ''}
              </button>
            `;
          }).join('')}
          <button class="btn btn-ghost btn-xs" onclick="window.App.setChicagoSlotNone('${slot}')">
            Ingen poäng
          </button>
        </div>

        <div class="quick-num-grid">
          ${hands.map(h => `
            <button class="btn btn-secondary btn-xs"
              onclick="window.App.setChicagoPokerSlot('${slot}', ${selIdx}, '${esc(h.label)}', ${h.pts}, ${!!h.isFourKind})">
              ${esc(h.label)} (+${h.pts})
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderStickBlock(match) {
    const esc = App.esc;
    const events = match.currentRound?.events || [];
    const sistanEv = events.find(e => e.slot === 'sistan');
    const chicagoEvents = events.filter(e => e.slot === 'chicago');
    const hasChicagoWin = chicagoEvents.some(e => e.isChicagoWin);

    if (hasChicagoWin || (sistanEv && !chicagoExpanded)) {
      const parts = [];
      chicagoEvents.forEach(ev => {
        parts.push(`${esc(match.players[ev.pIdx])}: ${esc(ev.label)} (${ev.pts >= 0 ? '+' + ev.pts : ev.pts} p)`);
      });
      if (sistanEv) {
        parts.push(`${esc(match.players[sistanEv.pIdx])} tog Sistan (+5 p)`);
      }
      return `
        <div class="plump-player-box" style="border-color:var(--success); background:var(--success-light);">
          <div class="flex-between">
            <div>
              <div style="font-size:12px; font-weight:700; color:var(--success); text-transform:uppercase;">Steg 3A: Stickspelet</div>
              <div style="font-weight:700; font-size:15px;">✓ ${parts.join(' • ')}</div>
            </div>
            <button class="btn btn-secondary btn-xs" onclick="window.App.resetChicagoStickStep()">Ändra</button>
          </div>
        </div>
      `;
    }

    if (selectedSlotPlayer.chicago >= match.players.length) selectedSlotPlayer.chicago = 0;
    const chiIdx = selectedSlotPlayer.chicago;

    return `
      <div class="plump-player-box">
        <div class="flex-between" style="margin-bottom:8px;">
          <div>
            <div style="font-weight:700; font-size:15px;">Steg 3A: Stickspelet ("Sistan")</div>
            <div class="muted" style="font-size:13px;">Efter 3:e köpet spelar ni ut de 5 korten</div>
          </div>
          ${!chicagoExpanded && chicagoEvents.length === 0 ? `<span class="badge badge-neutral">Ingen ropade Chicago</span>` : ''}
        </div>

        ${chicagoEvents.length > 0 ? `
          <div class="chip-wrap" style="margin-bottom:10px;">
            ${chicagoEvents.map(ev => `
              <div class="fav-chip">
                <span style="font-size:13px; font-weight:700;">
                  ${esc(match.players[ev.pIdx])}: ${esc(ev.label)} (${ev.pts >= 0 ? '+' + ev.pts : ev.pts} p)
                </span>
                <button class="fav-chip-del" onclick="window.App.removeChicagoEventById('${ev.id}')">✕</button>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${!sistanEv ? `
          <label class="field-label" style="font-size:11px;">Vem tog sista sticket ("Sistan" +5 p)?</label>
          <div class="chip-wrap" style="margin-bottom:10px;">
            ${match.players.map((pName, idx) => `
              <button class="btn btn-primary btn-sm" onclick="window.App.setChicagoSistan(${idx})">
                ${esc(pName)} (+5)
              </button>
            `).join('')}
          </div>
        ` : ''}

        ${!chicagoExpanded ? `
          <button class="btn btn-ghost btn-xs" style="color:var(--text-muted); padding-left:0;" onclick="window.App.toggleChicagoCallBox(true)">
            📣 Ropade någon Chicago? (alla 5 stick) →
          </button>
        ` : `
          <div class="divider" style="margin:10px 0;"></div>
          <div class="flex-between" style="margin-bottom:6px;">
            <label class="field-label" style="font-size:11px; margin:0;">Vem ropade Chicago?</label>
            <button class="btn btn-ghost btn-xs" onclick="window.App.toggleChicagoCallBox(false)">← Ingen ropade Chicago</button>
          </div>
          <div class="chip-wrap" style="margin-bottom:8px;">
            ${match.players.map((pName, idx) => `
              <button class="btn ${idx === chiIdx ? 'btn-primary' : 'btn-secondary'} btn-xs"
                onclick="window.App.selectChicagoSlotPlayer('chicago', ${idx})">
                ${esc(pName)}
              </button>
            `).join('')}
          </div>
          <div class="quick-num-grid">
            <button class="btn btn-success btn-xs" onclick="window.App.addChicagoCall(${chiIdx}, true)">
              ✓ Klarade Chicago (+15)
            </button>
            <button class="btn btn-danger-soft btn-xs" onclick="window.App.addChicagoCall(${chiIdx}, false)">
              ✕ Missade Chicago (−15)
            </button>
          </div>
        `}
      </div>
    `;
  }

  function renderExtraBlock(match) {
    const esc = App.esc;
    const events = match.currentRound?.events || [];
    const extras = events.filter(e => e.slot === 'extra');
    if (selectedSlotPlayer.extra >= match.players.length) selectedSlotPlayer.extra = 0;
    const exIdx = selectedSlotPlayer.extra;

    return `
      <div class="plump-player-box" style="background:#fff;">
        <div style="font-weight:700; font-size:14px; margin-bottom:6px;">Övrigt / justering (frivilligt, t.ex. utspel på tvåa)</div>
        ${extras.length > 0 ? `
          <div class="chip-wrap" style="margin-bottom:8px;">
            ${extras.map(ev => `
              <div class="fav-chip">
                <span style="font-size:13px; font-weight:600;">
                  ${esc(match.players[ev.pIdx])}: ${ev.pts >= 0 ? '+' + ev.pts : ev.pts} p
                </span>
                <button class="fav-chip-del" onclick="window.App.removeChicagoEventById('${ev.id}')">✕</button>
              </div>
            `).join('')}
          </div>
        ` : ''}
        <div class="chip-wrap" style="margin-bottom:8px;">
          ${match.players.map((pName, idx) => `
            <button class="btn ${idx === exIdx ? 'btn-primary' : 'btn-secondary'} btn-xs"
              onclick="window.App.selectChicagoSlotPlayer('extra', ${idx})">
              ${esc(pName)}
            </button>
          `).join('')}
        </div>
        <div class="quick-num-grid">
          <button class="btn btn-secondary btn-xs" onclick="window.App.addChicagoExtra(${exIdx}, 2)">+2</button>
          <button class="btn btn-secondary btn-xs" onclick="window.App.addChicagoExtra(${exIdx}, 1)">+1</button>
          <button class="btn btn-secondary btn-xs" onclick="window.App.addChicagoExtra(${exIdx}, -1)">−1</button>
          <button class="btn btn-secondary btn-xs" onclick="window.App.addChicagoExtra(${exIdx}, -5)">−5</button>
        </div>
      </div>
    `;
  }

  function renderChicagoActiveRound(match, standings) {
    const esc = App.esc;
    const givNumber = match.rounds.length + 1;

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Giv ${givNumber}</h3>
            <span class="muted">Givare: <strong>${esc(match.players[match.currentDealerIdx % match.players.length])}</strong></span>
          </div>
          <span class="badge badge-primary">3 steg per giv</span>
        </div>

        ${renderPokerSlotBlock(match, standings, 'buy1', 'Steg 1: Efter 1:a köpet (Pokerpoäng)', 'Vem hade bäst pokerhand efter första köpet?')}
        ${renderPokerSlotBlock(match, standings, 'buy2', 'Steg 2: Efter 2:a köpet (Pokerpoäng)', 'Vem hade bäst pokerhand efter andra köpet?')}
        ${renderStickBlock(match)}
        ${renderPokerSlotBlock(match, standings, 'buy3', 'Steg 3B: Efter 3:e köpet (Pokerpoäng)', 'Vem hade bäst pokerhand efter sticken?')}
        ${renderExtraBlock(match)}

        <button class="btn btn-primary btn-block" onclick="window.App.finishChicagoRound('${match.id}')">
          ✓ Spara Giv ${givNumber} &amp; gå till nästa →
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
                  const summaryText = (r.events || [])
                    .filter(ev => ev.pIdx >= 0)
                    .map(ev => `${match.players[ev.pIdx]}: ${ev.label} (${ev.pts >= 0 ? '+' + ev.pts : ev.pts})`)
                    .join(', ');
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

  function renderChicagoRulesTab(match) {
    const s = match.settings || {};
    const target = Number(s.targetScore) || 52;
    const buyStop = Number(s.buyStop) || 0;
    const fkPts = Number(s.fourKindPoints) || 7;
    const sfPts = Number(s.straightFlushPoints) || 8;

    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">📖 Regler – Chicago</h3>
          <span class="badge badge-primary">Mål: ${target} p</span>
        </div>

        <div class="info-box">
          <h4>1. En giv i 3 steg</h4>
          <ul>
            <li>Alla får 5 kort.</li>
            <li><strong>1:a köpet:</strong> Byt kort – den med bäst pokerhand får pokerpoäng.</li>
            <li><strong>2:a köpet:</strong> Byt kort igen – bäst pokerhand får pokerpoäng.</li>
            <li><strong>3:e köpet &amp; stickspelet:</strong> Byt kort en sista gång, spela sedan ut de 5 korten om stick (måste följa färg, högst kort vinner sticket). Den som tar <strong>sista sticket ("Sistan")</strong> får <strong>+5 p</strong>. Efter sticken får den med bäst hand pokerpoäng för 3:e köpet!</li>
          </ul>
        </div>

        <div class="info-box">
          <h4>2. Pokerpoäng</h4>
          <ul>
            <li><strong>Par:</strong> 1 p • <strong>Två par:</strong> 2 p • <strong>Triss:</strong> 3 p</li>
            <li><strong>Stege:</strong> 4 p • <strong>Färg:</strong> 5 p • <strong>Kåk:</strong> 6 p</li>
            <li><strong>Fyrtal:</strong> ${fkPts} p${s.fourKindResetsOthers ? ' <em>(nollar övriga spelare!)</em>' : ''}</li>
            <li><strong>Färgstege:</strong> ${sfPts} p • <strong>Royal Straight Flush:</strong> 52 p (vinst direkt!)</li>
          </ul>
        </div>

        <div class="info-box">
          <h4>3. Chicago &amp; Köpstopp</h4>
          <ul>
            <li><strong>Chicago:</strong> Den som vågar ropa <em>"Chicago!"</em> före stickspelet måste ta alla 5 sticken. Lyckas det ger det <strong>+15 p</strong>; misslyckas det blir det <strong>−15 p</strong>.</li>
            <li><strong>Köpstopp:</strong> ${buyStop > 0 ? `Vid <strong>${buyStop} poäng</strong> eller mer får spelaren inte byta kort längre i resten av matchen.` : 'Avstängt enligt era inställningar.'}</li>
            <li>Först till <strong>${target} poäng</strong> vinner!</li>
          </ul>
        </div>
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
              <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta &amp; spara</button>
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
          <button class="tab-btn ${view === 'rules' ? 'active' : ''}" onclick="window.App.setChicagoView('rules')">📖 Regler</button>
        </div>
      `;

      if (view === 'play') html += renderChicagoActiveRound(match, standings);
      else if (view === 'table') html += renderChicagoProtocolTable(match, standings);
      else html += renderChicagoRulesTab(match);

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
      selectedSlotPlayer.buy1 = 0;
      selectedSlotPlayer.buy2 = 0;
      selectedSlotPlayer.buy3 = 0;
      selectedSlotPlayer.chicago = 0;
      selectedSlotPlayer.extra = 0;
      chicagoExpanded = false;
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

    selectChicagoSlotPlayer(slot, idx) {
      selectedSlotPlayer[slot] = idx;
      App.render();
    },

    toggleChicagoCallBox(open) {
      chicagoExpanded = !!open;
      App.render();
    },

    resetChicagoStickStep() {
      const match = App.getActiveMatch();
      if (!match || !match.currentRound) return;
      match.currentRound.events = match.currentRound.events.filter(e => e.slot !== 'sistan' && e.slot !== 'chicago');
      chicagoExpanded = false;
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    setChicagoSlotNone(slot) {
      const match = App.getActiveMatch();
      if (!match) return;
      if (!match.currentRound) match.currentRound = { events: [] };
      match.currentRound.events = match.currentRound.events.filter(e => e.slot !== slot);
      match.currentRound.events.push({
        id: App.uid(),
        slot,
        pIdx: -1,
        label: 'Ingen poäng',
        pts: 0
      });
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    setChicagoPokerSlot(slot, pIdx, label, pts, isFourKind) {
      const match = App.getActiveMatch();
      if (!match) return;
      if (!match.currentRound) match.currentRound = { events: [] };
      match.currentRound.events = match.currentRound.events.filter(e => e.slot !== slot);
      match.currentRound.events.push({
        id: App.uid(),
        slot,
        pIdx,
        label,
        pts: Number(pts),
        resetsOthers: !!isFourKind,
        isChicagoWin: false
      });
      match.updatedAt = Date.now();
      App.saveState();
      if (isFourKind && match.settings?.fourKindResetsOthers) {
        App.showToast(`${match.players[pIdx]} fick Fyrtal! Övriga nollas!`);
      }
      App.render();
    },

    setChicagoSistan(pIdx) {
      const match = App.getActiveMatch();
      if (!match) return;
      if (!match.currentRound) match.currentRound = { events: [] };
      match.currentRound.events = match.currentRound.events.filter(e => e.slot !== 'sistan');
      match.currentRound.events.push({
        id: App.uid(),
        slot: 'sistan',
        pIdx,
        label: 'Sistan',
        pts: 5
      });
      chicagoExpanded = false;
      match.updatedAt = Date.now();
      App.saveState();
      App.showToast(`${match.players[pIdx]} tog Sistan (+5 p)`);
      App.render();
    },

    addChicagoCall(pIdx, won) {
      const match = App.getActiveMatch();
      if (!match) return;
      if (!match.currentRound) match.currentRound = { events: [] };
      if (won) {
        match.currentRound.events = match.currentRound.events.filter(e => e.slot !== 'sistan');
        chicagoExpanded = false;
      }
      match.currentRound.events.push({
        id: App.uid(),
        slot: 'chicago',
        pIdx,
        label: won ? 'Chicago ✓' : 'Chicago ✕',
        pts: won ? 15 : -15,
        isChicagoWin: !!won
      });
      match.updatedAt = Date.now();
      App.saveState();
      App.showToast(`${match.players[pIdx]}: ${won ? 'Chicago (+15 p)' : 'Missade Chicago (−15 p)'}`);
      App.render();
    },

    addChicagoExtra(pIdx, pts) {
      const match = App.getActiveMatch();
      if (!match) return;
      if (!match.currentRound) match.currentRound = { events: [] };
      match.currentRound.events.push({
        id: App.uid(),
        slot: 'extra',
        pIdx,
        label: 'Justering',
        pts: Number(pts)
      });
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    removeChicagoEventById(evId) {
      const match = App.getActiveMatch();
      if (!match || !match.currentRound) return;
      match.currentRound.events = match.currentRound.events.filter(e => e.id !== evId);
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
      chicagoExpanded = false;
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
