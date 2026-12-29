(function (App) {
  'use strict';

  const MODIFIERS = [2, 4, 6, 8, 10];

  let flip7Draft = { matchId: null, players: [] };

  function emptyPlayerDraft() {
    return {
      numbers: [],
      modifiers: [],
      hasX2: false,
      isFlip7: false,
      busted: false,
      manualScore: null
    };
  }

  function ensureFlip7Draft(match) {
    if (flip7Draft.matchId !== match.id || flip7Draft.players.length !== match.players.length) {
      flip7Draft = {
        matchId: match.id,
        players: match.players.map(() => emptyPlayerDraft())
      };
    }
  }

  function calcDraftScore(d) {
    if (d.busted) return 0;
    if (d.manualScore !== null && d.manualScore !== '') {
      return Math.max(0, Number(d.manualScore) || 0);
    }
    const numSum = d.numbers.reduce((a, b) => a + b, 0);
    const modSum = d.modifiers.reduce((a, b) => a + b, 0);
    const base = d.hasX2 ? numSum * 2 : numSum;
    const bonus = d.isFlip7 ? 15 : 0;
    return base + modSum + bonus;
  }

  function formatBreakdown(d) {
    if (d.busted) return 'Åkte ur / Tjock (0 p)';
    if (d.manualScore !== null && d.manualScore !== '') {
      return `Manuell poäng: ${calcDraftScore(d)} p`;
    }
    const parts = [];
    if (d.numbers.length > 0) {
      const sorted = [...d.numbers].sort((a, b) => a - b);
      const numSum = sorted.reduce((a, b) => a + b, 0);
      let s = `Kort: ${sorted.join('+')} (${numSum})`;
      if (d.hasX2) s += ` × 2 = ${numSum * 2}`;
      parts.push(s);
    } else if (d.hasX2) {
      parts.push('×2 (inga sifferkort)');
    }
    if (d.modifiers.length > 0) {
      const modSum = d.modifiers.reduce((a, b) => a + b, 0);
      parts.push(`Extra: +${modSum}`);
    }
    if (d.isFlip7) {
      parts.push('Flip 7: +15');
    }
    return parts.length ? parts.join(' • ') : 'Välj kort nedan (eller Tjock)';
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
          <div>
            <h3 class="card-title">Omgång ${match.rounds.length + 1}</h3>
            <span class="muted">Tryck på korten varje spelare har kvar när omgången är slut</span>
          </div>
        </div>

        ${match.players.map((pName, idx) => {
          const d = flip7Draft.players[idx];
          const sc = calcDraftScore(d);
          const breakdown = formatBreakdown(d);

          return `
            <div class="plump-player-box ${d.busted ? 'has-error' : ''}">
              <div class="plump-player-head">
                <div>
                  <strong style="font-size:17px;">${App.esc(pName)}</strong>
                  ${d.numbers.length > 0 && !d.busted ? `<span class="muted" style="font-size:12px; margin-left:6px;">(${d.numbers.length}/7 kort)</span>` : ''}
                </div>
                <div style="display:flex; gap:6px; align-items:center;">
                  ${d.isFlip7 && !d.busted ? `<span class="badge badge-success">Flip 7 (+15)</span>` : ''}
                  ${d.busted ? `<span class="badge badge-danger">Tjock: 0 p</span>` : `<span class="badge ${sc > 0 ? 'badge-primary' : 'badge-neutral'} num" style="font-size:14px;">${sc} p</span>`}
                </div>
              </div>

              <div class="muted" style="font-size:13px; margin-bottom:8px;">${App.esc(breakdown)}</div>

              <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
                <button class="btn ${d.busted ? 'btn-danger' : 'btn-danger-soft'} btn-xs" onclick="window.App.toggleFlip7Bust(${idx})">
                  ${d.busted ? '✓ Tjock (0 p)' : 'Tjock (0 p)'}
                </button>
                <button class="btn ${d.isFlip7 ? 'btn-success' : 'btn-secondary'} btn-xs" onclick="window.App.toggleFlip7Bonus(${idx})">
                  Flip 7 (+15)
                </button>
                <button class="btn btn-ghost btn-xs" onclick="window.App.resetFlip7Player(${idx})">Rensa</button>
              </div>

              <label class="field-label" style="font-size:11px;">Sifferkort (0–12)</label>
              <div class="quick-num-grid" style="margin-bottom:10px;">
                ${Array.from({ length: 13 }, (_, n) => {
                  const sel = !d.busted && d.numbers.includes(n);
                  return `
                    <button class="num-pill ${sel ? 'selected' : ''}"
                      style="min-width:40px; height:40px; font-size:15px;"
                      onclick="window.App.toggleFlip7Number(${idx}, ${n})">
                      ${n}
                    </button>
                  `;
                }).join('')}
              </div>

              <label class="field-label" style="font-size:11px;">Extrakort (specialkort)</label>
              <div class="quick-num-grid" style="margin-bottom:10px;">
                <button class="num-pill ${!d.busted && d.hasX2 ? 'selected' : ''}"
                  style="min-width:46px; height:38px; font-size:14px; border-color:var(--accent);"
                  onclick="window.App.toggleFlip7X2(${idx})">
                  ×2
                </button>
                ${MODIFIERS.map(m => {
                  const sel = !d.busted && d.modifiers.includes(m);
                  return `
                    <button class="num-pill ${sel ? 'selected' : ''}"
                      style="min-width:46px; height:38px; font-size:14px;"
                      onclick="window.App.toggleFlip7Modifier(${idx}, ${m})">
                      +${m}
                    </button>
                  `;
                }).join('')}
              </div>

              <div class="stepper-row">
                <span class="muted" style="font-size:12px;">Eller skriv poäng direkt:</span>
                <input type="number" min="0"
                  value="${d.manualScore !== null ? d.manualScore : ''}"
                  placeholder="${sc}"
                  oninput="window.App.inputFlip7Manual(${idx}, this.value)"
                  style="width:88px; min-height:38px; font-size:15px;" />
              </div>
            </div>
          `;
        }).join('')}

        <button class="btn btn-primary btn-block" onclick="window.App.saveFlip7Round('${match.id}')">
          ✓ Spara omgång ${match.rounds.length + 1}
        </button>
      </div>
    `;
  }

  function renderFlip7Table(match, standings) {
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Protokoll (klicka på ruta för att ändra)</h3>
        </div>
        ${match.rounds.length === 0 ? `<div class="empty-state">Inga omgångar registrerade ännu.</div>` : `
          <div class="table-scroll">
            <table class="proto-table">
              <thead>
                <tr>
                  <th>Omgång</th>
                  ${match.players.map(p => `<th>${App.esc(p)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${match.rounds.map((r, rIdx) => `
                  <tr>
                    <td>Omgång ${rIdx + 1}</td>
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

  function renderFlip7RulesTab(match) {
    const target = Number(match.settings.targetScore) || 200;
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">📖 Regler – Flip7</h3>
          <span class="badge badge-primary">Mål: ${target} p</span>
        </div>

        <div class="info-box">
          <h4>1. Så spelas en omgång</h4>
          <ul>
            <li>Alla får ett kort var, sedan turas ni om att välja <strong>”Ett kort till”</strong> eller <strong>”Stanna”</strong>.</li>
            <li><strong>Tjock (dubblett):</strong> Får du ett sifferkort (0–12) som du <em>redan har</em> framför dig åker du ur omgången och får <strong>0 poäng</strong> (om du inte har ett <em>Andra chansen</em>-kort).</li>
            <li><strong>Frys / Stoppad:</strong> Blir du stoppad av ett Frys-kort måste du stanna direkt, men du <strong>behåller</strong> poängen på de kort du redan har framför dig.</li>
            <li><strong>Flip 7 (+15 p):</strong> Samlar någon <strong>7 olika sifferkort (0–12)</strong> tar omgången slut direkt för alla, och den spelaren får <strong>+15 bonuspoäng</strong>.</li>
          </ul>
        </div>

        <div class="info-box">
          <h4>2. Poängräkning i rätt ordning</h4>
          <ul>
            <li><strong>1.</strong> Räkna ihop summan av dina <strong>sifferkort</strong> (0–12).</li>
            <li><strong>2.</strong> Har du kortet <strong>×2</strong>? Då dubblas summan av <em>sifferkorten</em> (inte extrakorten).</li>
            <li><strong>3.</strong> Lägg till dina <strong>extrakort</strong> (+2, +4, +6, +8, +10).</li>
            <li><strong>4.</strong> Lägg till <strong>+15 p</strong> om du fick Flip 7.</li>
          </ul>
        </div>

        <div class="info-box">
          <h4>3. Vinnare</h4>
          <p>När någon når minst <strong>${target} poäng</strong> spelas omgången klart och den som har högst totalpoäng vinner!</p>
        </div>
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
              <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta &amp; spara</button>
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
          <button class="tab-btn ${view === 'play' ? 'active' : ''}" onclick="window.App.setFlip7View('play')">Ny omgång</button>
          <button class="tab-btn ${view === 'table' ? 'active' : ''}" onclick="window.App.setFlip7View('table')">Protokoll (${match.rounds.length})</button>
          <button class="tab-btn ${view === 'rules' ? 'active' : ''}" onclick="window.App.setFlip7View('rules')">📖 Regler</button>
        </div>
      `;

      if (view === 'play') html += renderFlip7NewRoundForm(match);
      else if (view === 'table') html += renderFlip7Table(match, standings);
      else html += renderFlip7RulesTab(match);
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

    toggleFlip7Bust(idx) {
      const d = flip7Draft.players[idx];
      d.busted = !d.busted;
      if (d.busted) {
        d.numbers = [];
        d.modifiers = [];
        d.hasX2 = false;
        d.isFlip7 = false;
        d.manualScore = null;
      }
      App.render();
    },

    toggleFlip7Bonus(idx) {
      const d = flip7Draft.players[idx];
      d.busted = false;
      d.manualScore = null;
      d.isFlip7 = !d.isFlip7;
      App.render();
    },

    toggleFlip7Number(idx, num) {
      const d = flip7Draft.players[idx];
      d.busted = false;
      d.manualScore = null;
      const pos = d.numbers.indexOf(num);
      if (pos >= 0) {
        d.numbers.splice(pos, 1);
        if (d.numbers.length < 7) d.isFlip7 = false;
      } else {
        d.numbers.push(num);
        if (d.numbers.length >= 7) {
          d.isFlip7 = true;
          App.showToast('7 olika kort = Flip 7 (+15 p)!');
        }
      }
      App.render();
    },

    toggleFlip7X2(idx) {
      const d = flip7Draft.players[idx];
      d.busted = false;
      d.manualScore = null;
      d.hasX2 = !d.hasX2;
      App.render();
    },

    toggleFlip7Modifier(idx, mod) {
      const d = flip7Draft.players[idx];
      d.busted = false;
      d.manualScore = null;
      const pos = d.modifiers.indexOf(mod);
      if (pos >= 0) d.modifiers.splice(pos, 1);
      else d.modifiers.push(mod);
      App.render();
    },

    inputFlip7Manual(idx, raw) {
      const d = flip7Draft.players[idx];
      d.busted = false;
      if (raw === '') {
        d.manualScore = null;
      } else {
        d.manualScore = Math.max(0, parseInt(raw, 10) || 0);
      }
      App.render();
      const inputs = document.querySelectorAll('.plump-player-box input[type="number"]');
      if (inputs[idx]) {
        inputs[idx].focus();
        const len = String(inputs[idx].value).length;
        try { inputs[idx].setSelectionRange(len, len); } catch (_) {}
      }
    },

    resetFlip7Player(idx) {
      flip7Draft.players[idx] = emptyPlayerDraft();
      App.render();
    },

    saveFlip7Round(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      match.rounds.push({
        scores: flip7Draft.players.map(d => calcDraftScore(d)),
        flip7s: flip7Draft.players.map(d => !d.busted && d.isFlip7)
      });
      match.updatedAt = Date.now();
      flip7Draft = { matchId: null, players: [] };
      App.saveState();
      App.showToast(`Omgång ${match.rounds.length} sparad!`);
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
          <h3 class="modal-title">Ändra Omgång ${rIdx + 1} – ${App.esc(match.players[pIdx])}</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <label class="field-label">Poäng</label>
        <input type="number" id="editFlip7CellScore" value="${curScore}" min="0" />
        <label style="display:flex; align-items:center; gap:8px; margin-top:12px; font-weight:600; cursor:pointer;">
          <input type="checkbox" id="editFlip7CellBonus" ${curF7 ? 'checked' : ''} style="width:20px; height:20px; min-height:auto;" />
          Fick Flip 7 (+15) denna omgång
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
