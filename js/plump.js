(function (App) {
  'use strict';

  function getPlumpMaxCards(numPlayers) {
    return Math.min(10, Math.floor(52 / numPlayers));
  }

  function generatePlumpRounds(numPlayers) {
    const maxCards = getPlumpMaxCards(numPlayers);
    const seq = [];
    for (let c = maxCards; c >= 2; c--) seq.push(c);
    for (let i = 0; i < numPlayers; i++) seq.push(1);
    for (let c = 2; c <= maxCards; c++) seq.push(c);
    return seq;
  }

  function createPlumpMatch(players, zeroBidPoints = 10) {
    const roundCounts = generatePlumpRounds(players.length);
    return {
      id: App.uid(),
      type: 'plump',
      title: 'Plump',
      players: [...players],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      settings: { zeroBidPoints },
      roundSequence: roundCounts,
      currentRoundIndex: 0,
      rounds: roundCounts.map((cards, rIdx) => ({
        cards,
        dealerIdx: rIdx % players.length,
        phase: 'bid',
        bids: Array(players.length).fill(null),
        tricks: Array(players.length).fill(null),
        completed: false
      }))
    };
  }

  function getPlumpStandings(match) {
    const zeroPts = match.settings?.zeroBidPoints ?? 10;
    const stats = match.players.map((name, idx) => ({
      idx, name, score: 0, plumps: 0, hits: 0
    }));

    match.rounds.forEach(r => {
      if (!r.completed) return;
      match.players.forEach((_, idx) => {
        const bid = r.bids[idx];
        const trick = r.tricks[idx];
        if (bid === trick) {
          stats[idx].hits += 1;
          stats[idx].score += (bid === 0 ? zeroPts : 10 + bid);
        } else {
          stats[idx].plumps += 1;
        }
      });
    });

    const sorted = [...stats].sort((a, b) => b.score - a.score || a.plumps - b.plumps);
    let rank = 1;
    sorted.forEach((s, i) => {
      if (i > 0 && (s.score !== sorted[i - 1].score || s.plumps !== sorted[i - 1].plumps)) {
        rank = i + 1;
      }
      s.rank = rank;
    });
    return { byPlayer: stats, ranked: sorted };
  }

  function renderPlumpFinishedCard(match, standings) {
    const winner = standings.ranked[0];
    return `
      <div class="card">
        <div class="alert alert-success">
          🎉 Alla ${match.rounds.length} rundor är klara! <strong>${App.esc(winner.name)}</strong> leder med <strong>${winner.score} poäng</strong>!
        </div>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <button class="btn btn-primary btn-block" onclick="window.App.copyMatchResult('${match.id}')">📋 Kopiera slutresultat</button>
          <button class="btn btn-success btn-block" onclick="window.App.finishMatch('${match.id}')">✓ Avsluta &amp; spara i historik</button>
          <button class="btn btn-secondary btn-block" onclick="window.App.setPlumpView('table')">Visa hela protokollet</button>
        </div>
      </div>
    `;
  }

  function renderPlumpActiveRound(match) {
    const esc = App.esc;
    const rIdx = match.currentRoundIndex;
    const round = match.rounds[rIdx];
    const cards = round.cards;
    const n = match.players.length;

    const order = [];
    for (let i = 1; i <= n; i++) {
      order.push((round.dealerIdx + i) % n);
    }

    if (round.phase === 'bid') {
      const filledBids = round.bids.filter(b => b !== null && b !== undefined && !isNaN(b));
      const bidSum = filledBids.reduce((acc, v) => acc + Number(v), 0);
      const missingIndices = order.filter(pIdx => round.bids[pIdx] === null || round.bids[pIdx] === undefined);

      let onlyMissingIdx = missingIndices.length === 1 ? missingIndices[0] : null;
      let forbiddenForOnlyMissing = null;
      if (onlyMissingIdx !== null) {
        const diff = cards - bidSum;
        if (diff >= 0 && diff <= cards) forbiddenForOnlyMissing = diff;
      }

      const allBidsEntered = missingIndices.length === 0;
      const invalidTotalBid = allBidsEntered && bidSum === cards;

      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Runda ${rIdx + 1}: ${cards} kort</h3>
              <span class="muted">Fas 1 av 2: <strong>Budgivning</strong> • Giv: <strong>${esc(match.players[round.dealerIdx])}</strong> (bjuder sist)</span>
            </div>
            <span class="badge ${invalidTotalBid ? 'badge-danger' : 'badge-accent'} num">Budsumma: ${bidSum} / ${cards}</span>
          </div>

          <div class="alert alert-accent" style="font-weight:500;">
            <strong>Budregel:</strong> Summan av alla bud får <strong>aldrig</strong> bli exakt <strong>${cards}</strong>.
            ${onlyMissingIdx !== null && forbiddenForOnlyMissing !== null ? `<br>För <strong>${esc(match.players[onlyMissingIdx])}</strong> är budet <strong>${forbiddenForOnlyMissing}</strong> förbjudet!` : ''}
          </div>

          ${invalidTotalBid ? `
            <div class="alert alert-danger">
              ❌ Ogiltig budsumma! Summan av buden är exakt ${cards}. Ändra minst ett bud så att summan inte blir ${cards}.
            </div>
          ` : ''}

          ${order.map((pIdx, pos) => {
            const pName = match.players[pIdx];
            const isLast = pos === n - 1;
            const currentBid = round.bids[pIdx];

            const otherFilled = order.filter(id => id !== pIdx).every(id => round.bids[id] !== null && round.bids[id] !== undefined);
            let forbiddenVal = null;
            if (otherFilled) {
              const otherSum = order.filter(id => id !== pIdx).reduce((s, id) => s + Number(round.bids[id]), 0);
              const cand = cards - otherSum;
              if (cand >= 0 && cand <= cards) forbiddenVal = cand;
            }

            const controlsHtml = `<div class="quick-num-grid">` +
              Array.from({ length: cards + 1 }, (_, v) => {
                const isForb = forbiddenVal === v;
                const isSel = currentBid === v;
                return `
                  <button class="num-pill ${isSel ? 'selected' : ''} ${isForb ? 'forbidden' : ''}"
                    ${isForb ? 'disabled title="Förbjudet bud"' : ''}
                    onclick="window.App.setPlumpBid(${pIdx}, ${v})">
                    ${v}
                  </button>
                `;
              }).join('') +
            `</div>`;

            return `
              <div class="plump-player-box ${isLast ? 'last-bidder' : ''}">
                <div class="plump-player-head">
                  <div>
                    <strong>${esc(pName)}</strong>
                    ${isLast ? `<span class="badge badge-accent" style="margin-left:6px;">Giv (bjuder sist)</span>` : ''}
                  </div>
                  <span class="badge ${currentBid !== null ? 'badge-primary' : 'badge-neutral'} num">
                    Bud: ${currentBid !== null ? currentBid : '—'}
                  </span>
                </div>
                ${forbiddenVal !== null ? `<div style="font-size:12px; color:var(--danger); font-weight:700; margin-bottom:6px;">⚠ Bud ${forbiddenVal} är blockerat för ${esc(pName)}</div>` : ''}
                ${controlsHtml}
              </div>
            `;
          }).join('')}

          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
            ${rIdx > 0 ? `<button class="btn btn-secondary" onclick="window.App.undoLastPlumpRound()">← Ändra föregående runda</button>` : ''}
            <button class="btn btn-primary" style="flex:1;"
              ${!allBidsEntered || invalidTotalBid ? 'disabled' : ''}
              onclick="window.App.lockPlumpBids()">
              Lås bud &amp; gå till Stick →
            </button>
          </div>
        </div>
      `;
    }

    const tricks = round.tricks;
    let playerError = null;
    let enteredCount = 0;
    let trickSum = 0;

    order.forEach(pIdx => {
      const t = tricks[pIdx];
      if (t !== null && t !== undefined && t !== '') {
        const numT = Number(t);
        enteredCount++;
        trickSum += numT;
        if (isNaN(numT) || !Number.isInteger(numT) || numT < 0 || numT > cards) {
          playerError = `${match.players[pIdx]} har ett ogiltigt antal stick (${t}). Max är ${cards} i denna runda.`;
        }
      }
    });

    const allEntered = enteredCount === n;
    let sumError = null;
    if (!playerError) {
      if (trickSum > cards) {
        sumError = `För många stick! Totala summan (${trickSum}) överstiger antalet kort i rundan (${cards}).`;
      } else if (allEntered && trickSum !== cards) {
        sumError = `Sticksumman stämmer inte! Inmatade stick summerar till ${trickSum}, men måste vara exakt ${cards}.`;
      }
    }

    const canFinishRound = !playerError && !sumError && allEntered && trickSum === cards;

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Runda ${rIdx + 1}: ${cards} kort</h3>
            <span class="muted">Fas 2 av 2: <strong>Registrera stick</strong></span>
          </div>
          <span class="badge ${trickSum === cards && allEntered ? 'badge-success' : (trickSum > cards ? 'badge-danger' : 'badge-neutral')} num">
            Stick: ${trickSum} / ${cards}
          </span>
        </div>

        ${playerError ? `<div class="alert alert-danger">❌ ${esc(playerError)}</div>` : ''}
        ${sumError ? `<div class="alert alert-danger">❌ ${esc(sumError)}</div>` : ''}

        ${order.map(pIdx => {
          const pName = match.players[pIdx];
          const bid = round.bids[pIdx];
          const trick = round.tricks[pIdx];
          const invalidThis = trick !== null && (isNaN(trick) || trick < 0 || trick > cards);
          const hit = trick !== null && !invalidThis && Number(trick) === Number(bid);

          return `
            <div class="plump-player-box ${invalidThis ? 'has-error' : ''}">
              <div class="plump-player-head">
                <div>
                  <strong>${esc(pName)}</strong>
                  <span class="badge badge-primary" style="margin-left:6px;">Bud: ${bid}</span>
                </div>
                <div>
                  ${trick !== null && !invalidThis ? (
                    hit
                      ? `<span class="badge badge-success">✓ Klarade (+${bid === 0 ? (match.settings.zeroBidPoints ?? 10) : 10 + bid} p)</span>`
                      : `<span class="badge badge-danger">✕ Plump (0 p)</span>`
                  ) : `<span class="badge badge-neutral">Stick: —</span>`}
                </div>
              </div>

              <div class="quick-num-grid" style="margin-bottom:8px;">
                ${Array.from({ length: cards + 1 }, (_, v) => `
                  <button class="num-pill ${trick === v ? 'selected' : ''}"
                    onclick="window.App.setPlumpTrick(${pIdx}, ${v})">
                    ${v}
                  </button>
                `).join('')}
              </div>

              <div class="stepper-row">
                <button class="btn btn-secondary btn-sm" onclick="window.App.stepPlumpTrick(${pIdx}, -1)">−</button>
                <input type="number" min="0" max="${cards}" data-plump-trick-input="${pIdx}"
                  value="${trick === null ? '' : trick}" placeholder="Stick"
                  oninput="window.App.inputPlumpTrick(${pIdx}, this.value)" />
                <button class="btn btn-secondary btn-sm" onclick="window.App.stepPlumpTrick(${pIdx}, 1)">+</button>
                <button class="btn btn-secondary btn-sm" onclick="window.App.setPlumpTrick(${pIdx}, ${bid})">Samma som bud (${bid})</button>
              </div>
            </div>
          `;
        }).join('')}

        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
          <button class="btn btn-secondary" onclick="window.App.backToPlumpBids()">← Ändra bud</button>
          <button class="btn btn-success" style="flex:1;"
            ${!canFinishRound ? 'disabled' : ''}
            onclick="window.App.finishPlumpRound()">
            ✓ Godkänn &amp; avsluta runda
          </button>
        </div>
      </div>
    `;
  }

  function renderPlumpProtocolTable(match, standings) {
    const zeroPts = match.settings?.zeroBidPoints ?? 10;
    const rowsHtml = match.rounds.map((r, rIdx) => {
      const isCurrent = rIdx === match.currentRoundIndex && !r.completed;
      const cells = match.players.map((_, pIdx) => {
        if (!r.completed) {
          return `<td class="muted">${isCurrent && r.bids[pIdx] !== null ? `Bud ${r.bids[pIdx]}` : '—'}</td>`;
        }
        const bid = r.bids[pIdx];
        const trick = r.tricks[pIdx];
        const hit = bid === trick;
        const pts = hit ? (bid === 0 ? zeroPts : 10 + bid) : 0;
        return `
          <td class="${hit ? 'plump-cell-ok' : 'plump-cell-miss'}" title="Bud ${bid}, Stick ${trick}">
            ${bid}/${trick} <span style="font-size:11px; opacity:0.85;">(${hit ? '+' + pts : 'P'})</span>
          </td>
        `;
      }).join('');

      return `
        <tr style="${isCurrent ? 'background:#fff9eb;' : ''}">
          <td>
            R${rIdx + 1}: <strong>${r.cards}k</strong>
            <span class="muted" style="font-size:11px;">(${App.esc(match.players[r.dealerIdx].slice(0, 3))})</span>
          </td>
          ${cells}
        </tr>
      `;
    }).join('');

    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Protokoll (Bud/Stick)</h3>
          <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta match</button>
        </div>
        <div class="table-scroll">
          <table class="proto-table">
            <thead>
              <tr>
                <th>Runda</th>
                ${match.players.map(p => `<th>${App.esc(p)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
              <tr class="summary-row">
                <td>Totalt</td>
                ${standings.byPlayer.map(p => `<td>${p.score} p</td>`).join('')}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderPlumpRulesTab(match) {
    const zeroPts = match.settings?.zeroBidPoints ?? 10;
    const maxC = getPlumpMaxCards(match.players.length);
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">📖 Regler – Plump</h3>
          <span class="badge badge-primary">Max ${maxC} kort</span>
        </div>

        <div class="info-box">
          <h4>1. Rundorna</h4>
          <p>Antal kort börjar på <strong>${maxC}</strong> (högst 10 kort per spelare), går ner till 1, spelas <strong>${match.players.length} gånger med 1 kort</strong> (en gång per givare), och går sedan upp till ${maxC} igen.</p>
        </div>

        <div class="info-box">
          <h4>2. Budgivning (Den viktigaste regeln!)</h4>
          <ul>
            <li>Spelaren till vänster om given bjuder först; <strong>given bjuder sist</strong>.</li>
            <li>Varje spelare gissar hur många stick man kommer ta.</li>
            <li><strong>Obligatorisk regel:</strong> Summan av alla spelares bud får <strong>ALDRIG</strong> bli exakt lika med antalet kort i rundan! Den som bjuder sist får därför ett förbjudet bud.</li>
          </ul>
        </div>

        <div class="info-box">
          <h4>3. Stick &amp; Poäng</h4>
          <ul>
            <li>Man måste följa färg om man kan (inga trumf i vanlig Plump).</li>
            <li><strong>Exakt rätt bud:</strong> Du får <strong>10 + ditt bud</strong> i poäng (just nu ger ett lyckat 0-bud <strong>${zeroPts} p</strong> enligt era inställningar).</li>
            <li><strong>Fel antal stick:</strong> Du får <strong>0 poäng</strong> och en "plump" i protokollet.</li>
            <li>Flest poäng efter sista rundan vinner (vid lika vinner den med färst plumpar).</li>
          </ul>
        </div>
      </div>
    `;
  }

  Object.assign(App, {
    getPlumpMaxCards,
    getPlumpStandings,

    renderPlumpGame(match) {
      const standings = getPlumpStandings(match);
      const view = App.state.ui.plumpView || 'play';
      const completedCount = match.rounds.filter(r => r.completed).length;
      const allFinished = completedCount === match.rounds.length;

      let html = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🏆 Live-topplista</h2>
            <div style="display:flex; gap:6px; align-items:center;">
              <span class="badge badge-primary">Runda ${Math.min(match.currentRoundIndex + 1, match.rounds.length)}/${match.rounds.length}</span>
              <button class="btn btn-secondary btn-xs" onclick="window.App.openPlumpSettingsModal('${match.id}')">⚙ Husregler</button>
              <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta</button>
            </div>
          </div>
          <div class="leaderboard-grid">
            ${standings.ranked.map(p => `
              <div class="lb-card ${p.rank === 1 && completedCount > 0 ? 'leader' : ''}">
                <div class="lb-top">
                  <span class="lb-name">${p.rank}. ${App.esc(p.name)}</span>
                  ${p.rank === 1 && completedCount > 0 ? '<span>👑</span>' : ''}
                </div>
                <div class="lb-score num">${p.score} p</div>
                <div class="lb-meta">${p.plumps} plump • ${p.hits} träff</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${view === 'play' ? 'active' : ''}" onclick="window.App.setPlumpView('play')">Spela runda</button>
          <button class="tab-btn ${view === 'table' ? 'active' : ''}" onclick="window.App.setPlumpView('table')">Protokoll (${completedCount}/${match.rounds.length})</button>
          <button class="tab-btn ${view === 'rules' ? 'active' : ''}" onclick="window.App.setPlumpView('rules')">📖 Regler</button>
        </div>
      `;

      if (view === 'play') {
        html += allFinished ? renderPlumpFinishedCard(match, standings) : renderPlumpActiveRound(match);
      } else if (view === 'table') {
        html += renderPlumpProtocolTable(match, standings);
      } else {
        html += renderPlumpRulesTab(match);
      }

      return html;
    },

    openStartPlumpModal() {
      if (App.state.lobbyPlayers.length < 2) return;
      const maxC = getPlumpMaxCards(App.state.lobbyPlayers.length);
      const totalR = generatePlumpRounds(App.state.lobbyPlayers.length).length;
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">🃏 Starta Plump</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
        </div>
        <p class="muted" style="margin-top:0;">
          <strong>${App.state.lobbyPlayers.length} spelare:</strong> Max ${maxC} kort per spelare (${totalR} rundor totalt, inkl. ${App.state.lobbyPlayers.length} rundor med 1 kort).
        </p>
        <label class="field-label">Husregel för 0-bud som går hem</label>
        <select id="plumpZeroRule">
          <option value="10" selected>10 poäng (Standard: 10 + 0)</option>
          <option value="5">5 poäng (Husregel: 0-bud ger 5 p)</option>
        </select>
        <button class="btn btn-primary btn-block" style="margin-top:16px;" onclick="window.App.startPlumpGame()">Starta Plump!</button>
      `);
    },

    startPlumpGame() {
      const zeroPts = Number(document.getElementById('plumpZeroRule')?.value) || 10;
      const match = createPlumpMatch(App.state.lobbyPlayers, zeroPts);
      App.state.ongoingMatches.unshift(match);
      App.state.activeMatchId = match.id;
      App.state.ui.plumpView = 'play';
      App.saveState();
      App.closeModal();
      App.render();
    },

    setPlumpView(v) {
      App.state.ui.plumpView = v;
      App.saveState();
      App.render();
    },

    setPlumpBid(pIdx, val) {
      const match = App.getActiveMatch();
      if (!match) return;
      const r = match.rounds[match.currentRoundIndex];
      const num = Math.max(0, Math.min(r.cards, Number(val)));

      const others = r.bids.map((b, i) => i === pIdx ? null : b).filter(b => b !== null);
      if (others.length === match.players.length - 1) {
        const sumOthers = others.reduce((a, b) => a + Number(b), 0);
        if (sumOthers + num === r.cards) {
          App.showToast(`Förbjudet! Budsumman får inte bli ${r.cards}.`);
          return;
        }
      }

      r.bids[pIdx] = num;
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    lockPlumpBids() {
      const match = App.getActiveMatch();
      if (!match) return;
      const r = match.rounds[match.currentRoundIndex];
      if (r.bids.some(b => b === null || b === undefined)) {
        App.showToast('Alla spelare måste lägga ett bud.');
        return;
      }
      const sum = r.bids.reduce((a, b) => a + Number(b), 0);
      if (sum === r.cards) {
        App.showToast(`Budsumman får inte vara lika med ${r.cards}!`);
        return;
      }
      r.phase = 'trick';
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    backToPlumpBids() {
      const match = App.getActiveMatch();
      if (!match) return;
      match.rounds[match.currentRoundIndex].phase = 'bid';
      App.saveState();
      App.render();
    },

    setPlumpTrick(pIdx, val) {
      const match = App.getActiveMatch();
      if (!match) return;
      const r = match.rounds[match.currentRoundIndex];
      r.tricks[pIdx] = Number(val);
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    stepPlumpTrick(pIdx, delta) {
      const match = App.getActiveMatch();
      if (!match) return;
      const r = match.rounds[match.currentRoundIndex];
      const cur = r.tricks[pIdx] === null ? 0 : Number(r.tricks[pIdx]);
      const next = Math.max(0, Math.min(r.cards, cur + delta));
      App.setPlumpTrick(pIdx, next);
    },

    inputPlumpTrick(pIdx, raw) {
      const match = App.getActiveMatch();
      if (!match) return;
      const r = match.rounds[match.currentRoundIndex];
      r.tricks[pIdx] = raw === '' ? null : Number(raw);
      App.saveState();
      App.render();
      const el = document.querySelector(`[data-plump-trick-input="${pIdx}"]`);
      if (el) el.focus();
    },

    finishPlumpRound() {
      const match = App.getActiveMatch();
      if (!match) return;
      const r = match.rounds[match.currentRoundIndex];
      const sum = r.tricks.reduce((a, b) => a + Number(b), 0);
      if (r.tricks.some(t => t === null || isNaN(t) || !Number.isInteger(t) || t < 0 || t > r.cards)) {
        App.showToast('Ogiltigt stickantal.');
        return;
      }
      if (sum !== r.cards) {
        App.showToast(`Summan av stick måste vara ${r.cards}.`);
        return;
      }
      r.completed = true;
      if (match.currentRoundIndex < match.rounds.length - 1) {
        match.currentRoundIndex += 1;
      }
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    undoLastPlumpRound() {
      const match = App.getActiveMatch();
      if (!match || match.currentRoundIndex === 0) return;
      match.currentRoundIndex -= 1;
      match.rounds[match.currentRoundIndex].completed = false;
      match.rounds[match.currentRoundIndex].phase = 'trick';
      App.saveState();
      App.render();
    },

    openPlumpSettingsModal(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const cur = match.settings?.zeroBidPoints ?? 10;
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Plump – Inställningar</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <label class="field-label">Poäng för lyckat 0-bud</label>
        <select id="editPlumpZeroRule">
          <option value="10" ${cur === 10 ? 'selected' : ''}>10 poäng (Standard)</option>
          <option value="5" ${cur === 5 ? 'selected' : ''}>5 poäng (Husregel)</option>
        </select>
        <button class="btn btn-primary btn-block" style="margin-top:14px;" onclick="window.App.savePlumpSettings('${matchId}')">Spara</button>
      `);
    },

    savePlumpSettings(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      match.settings.zeroBidPoints = Number(document.getElementById('editPlumpZeroRule').value) || 10;
      App.saveState();
      App.closeModal();
      App.render();
    }
  });
})(window.App);
