(function (App) {
    'use strict';
  
    const WIN_TYPES = [
      { key: 'single', label: 'Enkel', pts: 1 },
      { key: 'gammon', label: 'Gammon', pts: 2 },
      { key: 'backgammon', label: 'Backgammon', pts: 3 }
    ];
    const CUBES = [1, 2, 4, 8, 16];
    const TARGET_PRESETS = [5, 7, 15, 25, 50, 100];
    const STAKE_SUGGESTIONS = ['Lunch', 'Fika', 'Middag', 'Glass', '100 kr', 'Disken'];
  
    let bgDraft = {
      matchId: null,
      winnerIdx: null,
      basePoints: 1,
      winTypeLabel: 'Enkel',
      cube: 1,
      manualScore: null
    };
  
    function ensureBgDraft(match, isCrawfordNow) {
      if (bgDraft.matchId !== match.id) {
        bgDraft = {
          matchId: match.id,
          winnerIdx: null,
          basePoints: 1,
          winTypeLabel: 'Enkel',
          cube: 1,
          manualScore: null
        };
      }
      if (isCrawfordNow) {
        bgDraft.cube = 1;
      }
    }
  
    function getDraftPoints(draft) {
      if (draft.manualScore !== null && draft.manualScore !== '') {
        return Math.max(1, Number(draft.manualScore) || 1);
      }
      return (Number(draft.basePoints) || 1) * (Number(draft.cube) || 1);
    }
  
    function getDraftReasonText(draft) {
      if (draft.manualScore !== null && draft.manualScore !== '') {
        return 'Manuell poäng';
      }
      const cubeText = draft.cube > 1 ? ` ×${draft.cube}` : '';
      return `${draft.winTypeLabel}${cubeText}`;
    }
  
    function createBackgammonMatch(players, settings) {
      return {
        id: App.uid(),
        type: 'backgammon',
        title: 'Backgammon',
        players: [players[0], players[1]],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        settings: {
          targetScore: Math.max(1, Number(settings.targetScore) || 7),
          stake: String(settings.stake || '').trim(),
          crawfordRule: !!settings.crawfordRule
        },
        rounds: []
      };
    }
  
    function getBackgammonCrawfordStatus(match) {
      const target = Math.max(1, Number(match.settings?.targetScore) || 7);
      const enabled = !!match.settings?.crawfordRule;
      if (!enabled || target <= 1) {
        return { isCrawfordNow: false, crawfordRoundIdx: null };
      }
      let s0 = 0;
      let s1 = 0;
      let crawfordRoundIdx = null;
  
      for (let i = 0; i <= match.rounds.length; i++) {
        if (s0 < target && s1 < target && (s0 === target - 1 || s1 === target - 1)) {
          crawfordRoundIdx = i;
          break;
        }
        if (i < match.rounds.length) {
          const r = match.rounds[i];
          if (r.winnerIdx === 0) s0 += Number(r.points) || 0;
          else if (r.winnerIdx === 1) s1 += Number(r.points) || 0;
        }
      }
  
      return {
        isCrawfordNow: crawfordRoundIdx === match.rounds.length,
        crawfordRoundIdx
      };
    }
  
    function getBackgammonStandings(match) {
      const stats = match.players.map((name, idx) => ({
        idx,
        name,
        score: 0,
        wins: 0
      }));
  
      match.rounds.forEach(r => {
        if (r.winnerIdx === 0 || r.winnerIdx === 1) {
          const pts = Number(r.points) || 0;
          stats[r.winnerIdx].score += pts;
          stats[r.winnerIdx].wins += 1;
        }
      });
  
      const ranked = [...stats].sort((a, b) => b.score - a.score || b.wins - a.wins);
      let rank = 1;
      ranked.forEach((s, i) => {
        if (i > 0 && s.score !== ranked[i - 1].score) rank = i + 1;
        s.rank = rank;
      });
  
      return { byPlayer: stats, ranked };
    }
  
    function renderBackgammonPlayTab(match, crawford) {
      ensureBgDraft(match, crawford.isCrawfordNow);
      const esc = App.esc;
      const pts = getDraftPoints(bgDraft);
      const hasWinner = bgDraft.winnerIdx === 0 || bgDraft.winnerIdx === 1;
      const winnerName = hasWinner ? match.players[bgDraft.winnerIdx] : '';
      const reason = getDraftReasonText(bgDraft);
      const isManual = bgDraft.manualScore !== null && bgDraft.manualScore !== '';
  
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Parti ${match.rounds.length + 1}</h3>
              <span class="muted">Välj vem som vann partiet och hur många poäng</span>
            </div>
            <span class="badge ${hasWinner ? 'badge-primary' : 'badge-neutral'} num" id="bgPreviewBadge">
              ${hasWinner ? `+${pts} p (${esc(reason)})` : `${pts} p`}
            </span>
          </div>
  
          ${crawford.isCrawfordNow ? `
            <div class="alert alert-accent" style="margin-bottom:12px;">
              ⚠️ <strong>Crawford-parti!</strong> Någon är 1 poäng från vinst – dubblingstärningen är låst på ×1 detta parti.
            </div>
          ` : ''}
  
          <label class="field-label">1. Vem vann partiet?</label>
          <div class="bg-winner-grid">
            ${match.players.map((pName, idx) => `
              <button class="bg-winner-btn ${bgDraft.winnerIdx === idx ? 'selected' : ''}"
                onclick="window.App.selectBgWinner(${idx})">
                ${bgDraft.winnerIdx === idx ? '✓ ' : ''}${esc(pName)}
              </button>
            `).join('')}
          </div>
  
          <label class="field-label">2. Snabbval – Vinsttyp</label>
          <div class="bg-type-grid">
            ${WIN_TYPES.map(t => {
              const active = !isManual && bgDraft.basePoints === t.pts;
              return `
                <button class="bg-type-btn ${active ? 'selected' : ''}"
                  data-pts="${t.pts}"
                  onclick="window.App.selectBgWinType(${t.pts}, '${t.label}')">
                  <strong>${t.label}</strong>
                  <span>${t.pts} p</span>
                </button>
              `;
            }).join('')}
          </div>
  
          <label class="field-label">3. Dubblingstärning (valfritt)</label>
          <div class="quick-num-grid" style="margin-bottom:12px;">
            ${CUBES.map(c => {
              const active = !isManual && bgDraft.cube === c;
              const locked = crawford.isCrawfordNow && c > 1;
              return `
                <button class="num-pill bg-cube-pill ${active ? 'selected' : ''}"
                  data-cube="${c}"
                  style="min-width:48px; height:40px; font-size:15px;"
                  ${locked ? 'disabled title="Låst under Crawford-parti"' : ''}
                  onclick="window.App.selectBgCube(${c})">
                  ×${c}
                </button>
              `;
            }).join('')}
          </div>
  
          <div class="stepper-row" style="margin-bottom:14px;">
            <span class="muted" style="font-size:13px;">Eller skriv poäng direkt:</span>
            <input type="number" id="bgManualInput" min="1" max="99"
              value="${isManual ? bgDraft.manualScore : ''}"
              placeholder="${pts}"
              oninput="window.App.inputBgManual(this.value)"
              style="width:86px; min-height:40px; font-size:16px;" />
          </div>
  
          <button class="btn btn-primary btn-block" id="bgSaveBtn"
            ${!hasWinner ? 'disabled' : ''}
            onclick="window.App.saveBackgammonRound('${match.id}')">
            ${hasWinner
              ? `✓ Spara Parti ${match.rounds.length + 1}: ${esc(winnerName)} +${pts} p`
              : 'Välj vinnare av partiet ovan'}
          </button>
        </div>
      `;
    }
  
    function renderBackgammonTableTab(match, standings) {
      const esc = App.esc;
      let run0 = 0;
      let run1 = 0;
      return `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Protokoll (tryck på parti för att ändra)</h3>
          </div>
          ${match.rounds.length === 0 ? `<div class="empty-state">Inga partier registrerade ännu.</div>` : `
            <div class="table-scroll">
              <table class="proto-table">
                <thead>
                  <tr>
                    <th>Parti</th>
                    <th>${esc(match.players[0])}</th>
                    <th>${esc(match.players[1])}</th>
                    <th>Info</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  ${match.rounds.map((r, rIdx) => {
                    const pts = Number(r.points) || 0;
                    if (r.winnerIdx === 0) run0 += pts;
                    else if (r.winnerIdx === 1) run1 += pts;
                    return `
                      <tr>
                        <td>Parti ${rIdx + 1}</td>
                        <td>
                          <button class="cell-btn ${r.winnerIdx === 0 ? 'plump-cell-ok' : 'muted'}"
                            onclick="window.App.openEditBgRoundModal('${match.id}', ${rIdx})">
                            ${r.winnerIdx === 0 ? `+${pts} (${run0})` : `— (${run0})`}
                          </button>
                        </td>
                        <td>
                          <button class="cell-btn ${r.winnerIdx === 1 ? 'plump-cell-ok' : 'muted'}"
                            onclick="window.App.openEditBgRoundModal('${match.id}', ${rIdx})">
                            ${r.winnerIdx === 1 ? `+${pts} (${run1})` : `— (${run1})`}
                          </button>
                        </td>
                        <td class="muted" style="font-size:12px;">
                          ${esc(r.note || '')}${r.isCrawford ? (r.note ? ' • Crawford' : 'Crawford') : ''}
                        </td>
                        <td>
                          <button class="btn btn-danger-soft btn-xs" onclick="window.App.deleteBgRound('${match.id}', ${rIdx})" title="Ta bort parti">✕</button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                  <tr class="summary-row">
                    <td>Totalt</td>
                    <td>${standings.byPlayer[0].score} p</td>
                    <td>${standings.byPlayer[1].score} p</td>
                    <td colspan="2">${match.rounds.length} partier</td>
                  </tr>
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;
    }
  
    function renderBackgammonRulesTab(match) {
      const esc = App.esc;
      const target = Number(match.settings?.targetScore) || 7;
      const stake = match.settings?.stake;
      const crawford = !!match.settings?.crawfordRule;
  
      return `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📖 Regler – Backgammon</h3>
            <span class="badge badge-primary">Mål: ${target} p</span>
          </div>
  
          <div class="info-box">
            <h4>1. Match till målpoäng${stake ? ` (${esc(stake)})` : ''}</h4>
            <p>Ni spelar parti efter parti tills någon av er når minst <strong>${target} poäng</strong>. Den som först når målpoängen vinner hela matchen${stake ? ` (och vinner: <strong>${esc(stake)}</strong>)` : ''}.</p>
          </div>
  
          <div class="info-box">
            <h4>2. Poäng per parti</h4>
            <ul>
              <li><strong>Enkel vinst (1 p):</strong> Du plockar ut alla dina 15 brickor först och motståndaren har hunnit plocka ut minst en bricka.</li>
              <li><strong>Gammon (2 p):</strong> Du vinner innan motståndaren har plockat ut en enda bricka.</li>
              <li><strong>Backgammon (3 p):</strong> Du vinner innan motståndaren plockat ut någon bricka <em>och</em> motståndaren har minst en bricka kvar på ribban (mitten) eller i ditt bo.</li>
            </ul>
          </div>
  
          <div class="info-box">
            <h4>3. Dubblingstärningen (Kuben)</h4>
            <ul>
              <li>Kuben startar i mitten på <strong>×1</strong>. Innan du slår tärningarna på din tur kan du erbjuda en dubbling (×2).</li>
              <li>Motståndaren väljer: <strong>Ge upp partiet</strong> (du vinner nuvarande poäng) eller <strong>Ta emot</strong> (partiet spelas nu om ×2 och motståndaren äger kuben för eventuell vidare dubbling till ×4, ×8...).</li>
              <li>Partiets totalpoäng blir: <strong>Vinsttyp (1, 2 eller 3) × Kubens värde</strong>.</li>
            </ul>
          </div>
  
          <div class="info-box" style="${crawford ? 'border-color:var(--primary); background:var(--primary-light);' : ''}">
            <h4>4. Crawford-regeln (${crawford ? 'Aktiv i denna match' : 'Valfri – avstängd'})</h4>
            <p>En klassisk turneringsregel: Första gången en spelare är exakt <strong>1 poäng från vinst</strong> (t.ex. ${Math.max(1, target - 1)} poäng i en match till ${target}) får ingen använda dubblingstärningen i <em>nästa parti</em>. Efter det partiet får man dubbla igen som vanligt om matchen fortsätter.</p>
          </div>
        </div>
      `;
    }
  
    Object.assign(App, {
      getBackgammonStandings,
  
      renderBackgammonGame(match) {
        const esc = App.esc;
        const standings = getBackgammonStandings(match);
        const target = Number(match.settings?.targetScore) || 7;
        const stake = match.settings?.stake || '';
        const crawford = getBackgammonCrawfordStatus(match);
        const leader = standings.ranked[0];
        const loser = standings.ranked[1];
        const targetReached = leader && leader.score >= target;
        const view = App.state.ui.backgammonView || 'play';
  
        let html = `
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">🎲 Backgammon (Mål: ${target} p)</h2>
                ${stake ? `<div class="muted" style="font-size:13px; margin-top:2px;">🎁 Spelar om: <strong>${esc(stake)}</strong></div>` : ''}
              </div>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-secondary btn-xs" onclick="window.App.openBgSettingsModal('${match.id}')">⚙ Ändra</button>
                <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta</button>
              </div>
            </div>
  
            ${targetReached ? `
              <div class="alert alert-success flex-between">
                <div>
                  <div>🎉 <strong>${esc(leader.name)}</strong> har vunnit matchen (${leader.score}–${loser.score})!</div>
                  ${stake ? `<div style="font-size:13px; margin-top:3px;">🎁 <strong>${esc(loser.name)}</strong> står för: <strong>${esc(stake)}</strong>!</div>` : ''}
                </div>
                <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta &amp; spara</button>
              </div>
            ` : ''}
  
            <div class="leaderboard-grid">
              ${standings.byPlayer.map(p => {
                const isLeader = match.rounds.length > 0 && p.score > 0 && p.score === leader.score && leader.score !== loser.score;
                const remaining = Math.max(0, target - p.score);
                return `
                  <div class="lb-card ${isLeader ? 'leader' : ''}">
                    <div class="lb-top">
                      <span class="lb-name">${esc(p.name)}</span>
                      ${isLeader ? '<span>👑</span>' : ''}
                    </div>
                    <div class="lb-score num">${p.score} <span style="font-size:14px; font-weight:600; opacity:0.75;">/ ${target} p</span></div>
                    <div class="lb-meta">
                      ${remaining === 0 ? '🏆 Mål nått!' : `Kvar: ${remaining} p`} • Vinster: ${p.wins}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
  
          <div class="tabs">
            <button class="tab-btn ${view === 'play' ? 'active' : ''}" onclick="window.App.setBgView('play')"><span>Parti ${match.rounds.length + 1}</span></button>
            <button class="tab-btn ${view === 'table' ? 'active' : ''}" onclick="window.App.setBgView('table')"><span>Protokoll</span>${match.rounds.length ? `<span class="tab-count num">${match.rounds.length}</span>` : ''}</button>
            <button class="tab-btn ${view === 'rules' ? 'active' : ''}" onclick="window.App.setBgView('rules')"><span>📖 Regler</span></button>
          </div>
        `;
  
        if (view === 'play') html += renderBackgammonPlayTab(match, crawford);
        else if (view === 'table') html += renderBackgammonTableTab(match, standings);
        else html += renderBackgammonRulesTab(match);
  
        return html;
      },
  
      openStartBackgammonModal() {
        if (App.state.lobbyPlayers.length !== 2) {
          App.showToast('Backgammon kräver exakt 2 spelare.');
          return;
        }
        const esc = App.esc;
        App.openModal(`
          <div class="modal-header">
            <h3 class="modal-title">🎲 Starta Backgammon</h3>
            <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
          </div>
          <p class="muted" style="margin-top:0;">
            Spelare: <strong>${esc(App.state.lobbyPlayers[0])}</strong> vs <strong>${esc(App.state.lobbyPlayers[1])}</strong>
          </p>
  
          <div style="margin-bottom:12px;">
            <label class="field-label">Målpoäng att spela till</label>
            <div class="quick-num-grid" style="margin-bottom:8px;">
              ${TARGET_PRESETS.map(n => `
                <button type="button" class="num-pill" style="min-width:42px; height:38px; font-size:15px;"
                  onclick="document.getElementById('bgTargetInput').value=${n}">
                  ${n}
                </button>
              `).join('')}
            </div>
            <input type="number" id="bgTargetInput" value="50" min="1" max="999" />
          </div>
  
          <div style="margin-bottom:12px;">
            <label class="field-label">Vad spelar ni om? (valfritt)</label>
            <input type="text" id="bgStakeInput" placeholder="T.ex. Lunch, Fika, Restaurang, 100 kr..." maxlength="40" style="margin-bottom:8px;" />
            <div class="quick-num-grid">
              ${STAKE_SUGGESTIONS.map(s => `
                <button type="button" class="btn btn-secondary btn-xs"
                  onclick="document.getElementById('bgStakeInput').value='${esc(s)}'">
                  ${esc(s)}
                </button>
              `).join('')}
            </div>
          </div>
  
          <label style="display:flex; align-items:flex-start; gap:8px; margin-bottom:16px; cursor:pointer;">
            <input type="checkbox" id="bgCrawfordCheck" style="width:20px; height:20px; min-height:auto; margin-top:2px;" />
            <div>
              <div style="font-weight:600;">Använd Crawford-regeln (valfritt)</div>
              <div class="muted" style="font-size:12px;">Första partiet då ledaren är 1 p från seger får ingen dubbla.</div>
            </div>
          </label>
  
          <button class="btn btn-primary btn-block" onclick="window.App.startBackgammonGame()">Starta Backgammon!</button>
        `);
      },
  
      startBackgammonGame() {
        if (App.state.lobbyPlayers.length !== 2) return;
        const targetScore = Math.max(1, Number(document.getElementById('bgTargetInput')?.value) || 7);
        const stake = document.getElementById('bgStakeInput')?.value || '';
        const crawfordRule = !!document.getElementById('bgCrawfordCheck')?.checked;
  
        const match = createBackgammonMatch(App.state.lobbyPlayers, {
          targetScore,
          stake,
          crawfordRule
        });
        bgDraft = { matchId: null, winnerIdx: null, basePoints: 1, winTypeLabel: 'Enkel', cube: 1, manualScore: null };
        App.state.ongoingMatches.unshift(match);
        App.state.activeMatchId = match.id;
        App.state.ui.backgammonView = 'play';
        App.saveState();
        App.closeModal();
        App.render();
      },
  
      setBgView(v) {
        App.state.ui.backgammonView = v;
        App.saveState();
        App.render();
      },
  
      selectBgWinner(idx) {
        bgDraft.winnerIdx = idx;
        App.render();
      },
  
      selectBgWinType(pts, label) {
        bgDraft.basePoints = pts;
        bgDraft.winTypeLabel = label;
        bgDraft.manualScore = null;
        App.render();
      },
  
      selectBgCube(c) {
        bgDraft.cube = c;
        bgDraft.manualScore = null;
        App.render();
      },
  
      inputBgManual(raw) {
        const trimmed = String(raw).trim();
        if (trimmed === '') {
          bgDraft.manualScore = null;
        } else {
          bgDraft.manualScore = Math.max(1, parseInt(trimmed, 10) || 1);
        }
        const isManual = bgDraft.manualScore !== null;
        const pts = getDraftPoints(bgDraft);
        const reason = getDraftReasonText(bgDraft);
        const hasWinner = bgDraft.winnerIdx === 0 || bgDraft.winnerIdx === 1;
        const match = App.getActiveMatch();
  
        document.querySelectorAll('.bg-type-btn').forEach(btn => {
          const val = Number(btn.getAttribute('data-pts'));
          btn.classList.toggle('selected', !isManual && bgDraft.basePoints === val);
        });
        document.querySelectorAll('.bg-cube-pill').forEach(btn => {
          const val = Number(btn.getAttribute('data-cube'));
          btn.classList.toggle('selected', !isManual && bgDraft.cube === val);
        });
  
        const badge = document.getElementById('bgPreviewBadge');
        if (badge) {
          badge.textContent = hasWinner ? `+${pts} p (${reason})` : `${pts} p`;
        }
        const saveBtn = document.getElementById('bgSaveBtn');
        if (saveBtn && match && hasWinner) {
          saveBtn.textContent = `✓ Spara Parti ${match.rounds.length + 1}: ${match.players[bgDraft.winnerIdx]} +${pts} p`;
        }
      },
  
      saveBackgammonRound(matchId) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match) return;
        if (bgDraft.winnerIdx !== 0 && bgDraft.winnerIdx !== 1) {
          App.showToast('Välj vem som vann partiet först.');
          return;
        }
        const crawford = getBackgammonCrawfordStatus(match);
        const pts = getDraftPoints(bgDraft);
        const note = getDraftReasonText(bgDraft);
  
        match.rounds.push({
          winnerIdx: bgDraft.winnerIdx,
          points: pts,
          note,
          isCrawford: crawford.isCrawfordNow
        });
        match.updatedAt = Date.now();
        const winnerName = match.players[bgDraft.winnerIdx];
        bgDraft = { matchId: null, winnerIdx: null, basePoints: 1, winTypeLabel: 'Enkel', cube: 1, manualScore: null };
        App.saveState();
        App.showToast(`${winnerName} fick +${pts} p!`);
        App.render();
      },
  
      openEditBgRoundModal(matchId, rIdx) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match || !match.rounds[rIdx]) return;
        const esc = App.esc;
        const r = match.rounds[rIdx];
        App.openModal(`
          <div class="modal-header">
            <h3 class="modal-title">Ändra Parti ${rIdx + 1}</h3>
            <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
          </div>
          <label class="field-label">Vinnare av partiet</label>
          <select id="editBgWinner" style="margin-bottom:12px;">
            <option value="0" ${r.winnerIdx === 0 ? 'selected' : ''}>${esc(match.players[0])}</option>
            <option value="1" ${r.winnerIdx === 1 ? 'selected' : ''}>${esc(match.players[1])}</option>
          </select>
          <label class="field-label">Poäng</label>
          <input type="number" id="editBgPoints" value="${r.points}" min="1" max="999" style="margin-bottom:12px;" />
          <label class="field-label">Notering (valfritt)</label>
          <input type="text" id="editBgNote" value="${esc(r.note || '')}" maxlength="30" />
          <div style="display:flex; gap:8px; margin-top:16px;">
            <button class="btn btn-danger-soft" onclick="window.App.closeModal(); window.App.deleteBgRound('${matchId}', ${rIdx})">Ta bort</button>
            <button class="btn btn-primary" style="flex:1;" onclick="window.App.saveEditBgRound('${matchId}', ${rIdx})">Spara ändring</button>
          </div>
        `);
      },
  
      saveEditBgRound(matchId, rIdx) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match || !match.rounds[rIdx]) return;
        match.rounds[rIdx].winnerIdx = Number(document.getElementById('editBgWinner').value) === 1 ? 1 : 0;
        match.rounds[rIdx].points = Math.max(1, Number(document.getElementById('editBgPoints').value) || 1);
        match.rounds[rIdx].note = document.getElementById('editBgNote').value.trim();
        match.updatedAt = Date.now();
        App.saveState();
        App.closeModal();
        App.render();
      },
  
      deleteBgRound(matchId, rIdx) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match) return;
        if (!confirm(`Ta bort Parti ${rIdx + 1}?`)) return;
        match.rounds.splice(rIdx, 1);
        match.updatedAt = Date.now();
        App.saveState();
        App.render();
      },
  
      openBgSettingsModal(matchId) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match) return;
        const esc = App.esc;
        App.openModal(`
          <div class="modal-header">
            <h3 class="modal-title">Ändra matchinställningar</h3>
            <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
          </div>
          <div style="margin-bottom:12px;">
            <label class="field-label">Målpoäng</label>
            <input type="number" id="editBgTarget" value="${match.settings.targetScore}" min="1" max="99" />
          </div>
          <div style="margin-bottom:12px;">
            <label class="field-label">Vad spelar ni om?</label>
            <input type="text" id="editBgStake" value="${esc(match.settings.stake || '')}" placeholder="T.ex. Lunch, Fika, 100 kr..." maxlength="40" />
          </div>
          <label style="display:flex; align-items:center; gap:8px; margin-bottom:16px; font-weight:600; cursor:pointer;">
            <input type="checkbox" id="editBgCrawford" ${match.settings.crawfordRule ? 'checked' : ''} style="width:20px; height:20px; min-height:auto;" />
            Använd Crawford-regeln
          </label>
          <button class="btn btn-primary btn-block" onclick="window.App.saveBgSettings('${matchId}')">Spara</button>
        `);
      },
  
      saveBgSettings(matchId) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match) return;
        match.settings.targetScore = Math.max(1, Number(document.getElementById('editBgTarget').value) || 7);
        match.settings.stake = document.getElementById('editBgStake').value.trim();
        match.settings.crawfordRule = !!document.getElementById('editBgCrawford').checked;
        match.updatedAt = Date.now();
        App.saveState();
        App.closeModal();
        App.render();
      }
    });
  })(window.App);