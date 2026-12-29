(function (App) {
  'use strict';

  function createBelgiskYatzyMatch(players) {
    return {
      id: App.uid(),
      type: 'belgisk_yatzy',
      title: 'Belgisk Yatzy',
      players: [...players],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      counts: players.map(() => Array(12).fill(0)) // index 0..11 => siffra 1..12
    };
  }

  function getBelgiskYatzyStandings(match) {
    const stats = match.players.map((name, idx) => {
      const arr = match.counts[idx] || Array(12).fill(0);
      let totalMarks = 0;
      let closedCount = 0;
      arr.forEach(c => {
        const val = Math.max(0, Math.min(6, Number(c) || 0));
        totalMarks += val;
        if (val === 6) closedCount += 1;
      });
      return {
        idx,
        name,
        totalMarks,
        closedCount,
        score: totalMarks,
        allClosed: closedCount === 12
      };
    });

    const ranked = [...stats].sort((a, b) => b.totalMarks - a.totalMarks || b.closedCount - a.closedCount);
    let rank = 1;
    ranked.forEach((s, i) => {
      if (i > 0 && (s.totalMarks !== ranked[i - 1].totalMarks || s.closedCount !== ranked[i - 1].closedCount)) {
        rank = i + 1;
      }
      s.rank = rank;
    });

    return { byPlayer: stats, ranked };
  }

  function renderMiniBoxes(count) {
    let html = '<div class="by-grid">';
    for (let i = 0; i < 6; i++) {
      html += `<span class="by-box ${i < count ? 'filled' : ''}"></span>`;
    }
    html += '</div>';
    return html;
  }

  function renderBelgiskProtocol(match) {
    const esc = App.esc;
    return `
      <div class="card" style="padding:12px;">
        <div class="table-scroll">
          <table class="proto-table">
            <thead>
              <tr>
                <th style="width:42px;">Nr</th>
                ${match.players.map(p => `<th>${esc(p)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${Array.from({ length: 12 }, (_, numIdx) => {
                const num = numIdx + 1;
                return `
                  <tr>
                    <td style="text-align:center; font-weight:800;">${num}</td>
                    ${match.players.map((_, pIdx) => {
                      const val = Math.max(0, Math.min(6, Number(match.counts[pIdx][numIdx]) || 0));
                      const closed = val === 6;
                      return `
                        <td style="padding:4px;">
                          <button class="by-cell ${closed ? 'closed' : ''}"
                            onclick="window.App.openBelgiskYatzyCellModal('${match.id}', ${pIdx}, ${numIdx})">
                            ${renderMiniBoxes(val)}
                            <span class="by-count num">${closed ? '★' : `${val}/6`}</span>
                          </button>
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderBelgiskRulesTab() {
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">📖 Regler – Belgisk Yatzy</h3>
          <span class="badge badge-primary">6 tärningar • 1–12</span>
        </div>

        <div class="info-box">
          <h4>1. Målet med spelet</h4>
          <p>Det gäller att samla <strong>6 stycken</strong> av varje siffra från <strong>1 till 12</strong> (totalt 72 rutor). Den som först lyckas stänga alla 12 siffror vinner!</p>
        </div>

        <div class="info-box">
          <h4>2. Så går en omgång till</h4>
          <ul>
            <li>Du spelar med <strong>6 tärningar</strong> och har <strong>3 slag</strong> per omgång.</li>
            <li><strong>Välj siffra efter 1:a kastet:</strong> Efter ditt första slag bestämmer du vilken <em>enda</em> siffra (1–12) du samlar på under den här omgången. Du får <strong>inte</strong> byta siffra mellan slagen!</li>
            <li>Du får spara de tärningar som passar din siffra och slå om resten i slag 2 och 3.</li>
            <li><strong>Siffrorna 1–6:</strong> Varje tärning som visar siffran räknas (enligt vissa husregler får man även slå ihop max två tärningar, t.ex. 2+3 för 5).</li>
            <li><strong>Siffrorna 7–12:</strong> Du får addera <strong>max två tärningar</strong> per markering – t.ex. för 7 går <code>3+4</code>, <code>2+5</code> eller <code>1+6</code> bra. För 12 krävs <code>6+6</code>.</li>
            <li><strong>Flera omgångar på samma siffra:</strong> Fick du bara 3 sexor nu? Då fyller du i 3 rutor på 6:an och samlar de sista 3 när det passar i en senare omgång.</li>
          </ul>
        </div>

        <div class="info-box">
          <h4>3. Extra omgång (Bonusomgång!)</h4>
          <p>Du får slå en <strong>hel extra omgång</strong> direkt om något av detta händer:</p>
          <ul>
            <li><strong>Du "stänger" en siffra:</strong> När du når 6 av 6 på en siffra.</li>
            <li><strong>"Yatzy" (alla 6 tärningar använda):</strong> Om du under din omgång lyckas använda upp <em>alla 6 tärningarna</em> till siffran du samlar på (t.ex. sex 4:or, eller tre par som alla blir 9:or).</li>
          </ul>
        </div>
      </div>
    `;
  }

  Object.assign(App, {
    getBelgiskYatzyStandings,

    renderBelgiskYatzyGame(match) {
      const standings = getBelgiskYatzyStandings(match);
      const winner = standings.ranked.find(p => p.allClosed);
      const view = App.state.ui.belgiskYatzyView || 'play';
      const esc = App.esc;

      let html = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">🎲 Belgisk Yatzy</h2>
            <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta match</button>
          </div>

          ${winner ? `
            <div class="alert alert-success flex-between">
              <span>🎉 <strong>${esc(winner.name)}</strong> har stängt alla 12 siffror (72/72)!</span>
              <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta &amp; spara</button>
            </div>
          ` : ''}

          <div class="leaderboard-grid">
            ${standings.ranked.map(p => `
              <div class="lb-card ${p.rank === 1 && p.totalMarks > 0 ? 'leader' : ''}">
                <div class="lb-top">
                  <span class="lb-name">${p.rank}. ${esc(p.name)}</span>
                  ${p.rank === 1 && p.totalMarks > 0 ? '<span>👑</span>' : ''}
                </div>
                <div class="lb-score num">${p.totalMarks}/72</div>
                <div class="lb-meta">${p.closedCount}/12 stängda</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${view === 'play' ? 'active' : ''}" onclick="window.App.setBelgiskYatzyView('play')">Protokoll</button>
          <button class="tab-btn ${view === 'rules' ? 'active' : ''}" onclick="window.App.setBelgiskYatzyView('rules')">📖 Regler</button>
        </div>
      `;

      html += view === 'play' ? renderBelgiskProtocol(match) : renderBelgiskRulesTab();
      return html;
    },

    setBelgiskYatzyView(v) {
      App.state.ui.belgiskYatzyView = v;
      App.saveState();
      App.render();
    },

    startBelgiskYatzyGame() {
      if (App.state.lobbyPlayers.length < 1) return;
      const match = createBelgiskYatzyMatch(App.state.lobbyPlayers);
      App.state.ongoingMatches.unshift(match);
      App.state.activeMatchId = match.id;
      App.state.ui.belgiskYatzyView = 'play';
      App.saveState();
      App.render();
    },

    openBelgiskYatzyCellModal(matchId, pIdx, numIdx) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const num = numIdx + 1;
      const cur = Math.max(0, Math.min(6, Number(match.counts[pIdx][numIdx]) || 0));
      const remaining = 6 - cur;

      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${App.esc(match.players[pIdx])} – Siffra ${num} (${cur}/6)</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>

        ${remaining > 0 ? `
          <div style="margin-bottom:14px;">
            <label class="field-label">Lägg till från detta slag</label>
            <div class="quick-num-grid">
              ${Array.from({ length: remaining }, (_, i) => i + 1).map(add => `
                <button class="btn btn-primary" style="min-width:52px;"
                  onclick="window.App.setBelgiskYatzyCount('${matchId}', ${pIdx}, ${numIdx}, ${cur + add})">
                  +${add}
                </button>
              `).join('')}
            </div>
            ${num >= 7 ? `<div class="muted" style="font-size:12px; margin-top:6px;">Tips: Siffra ${num} kräver 2 tärningar per markering (max +3 i ett slag).</div>` : ''}
          </div>
        ` : `
          <div class="alert alert-success">★ Siffra ${num} är redan stängd (6/6)!</div>
        `}

        <div>
          <label class="field-label">Eller välj totalt antal i rutan</label>
          <div class="quick-num-grid">
            ${[0, 1, 2, 3, 4, 5, 6].map(v => `
              <button class="num-pill ${cur === v ? 'selected' : ''}"
                onclick="window.App.setBelgiskYatzyCount('${matchId}', ${pIdx}, ${numIdx}, ${v})">
                ${v}
              </button>
            `).join('')}
          </div>
        </div>
      `);
    },

    setBelgiskYatzyCount(matchId, pIdx, numIdx, val) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const oldVal = Number(match.counts[pIdx][numIdx]) || 0;
      const newVal = Math.max(0, Math.min(6, Number(val) || 0));
      match.counts[pIdx][numIdx] = newVal;
      match.updatedAt = Date.now();
      App.saveState();
      App.closeModal();

      if (newVal === 6 && oldVal < 6) {
        App.showToast(`🎉 ${match.players[pIdx]} stängde ${numIdx + 1}:an! Extra omgång!`);
      }
      App.render();
    }
  });
})(window.App);
