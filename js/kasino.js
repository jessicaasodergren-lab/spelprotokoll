(function (App) {
    'use strict';
  
    let kasinoDraft = {
      matchId: null,
      manualMode: false,
      storan: null,
      lillan: null,
      mostCards: null,
      mostSpades: null,
      sistan: null,
      aces: [],
      tabbar: [],
      manualScores: []
    };
  
    function resetDraft(match) {
      const n = match.players.length;
      kasinoDraft = {
        matchId: match.id,
        manualMode: false,
        storan: null,
        lillan: null,
        mostCards: null,
        mostSpades: null,
        sistan: null,
        aces: Array(n).fill(0),
        tabbar: Array(n).fill(0),
        manualScores: Array(n).fill(0)
      };
    }
  
    function ensureKasinoDraft(match) {
      if (kasinoDraft.matchId !== match.id || kasinoDraft.aces.length !== match.players.length) {
        resetDraft(match);
      }
    }
  
    function calcDraftScores(match) {
      const n = match.players.length;
      if (kasinoDraft.manualMode) {
        return kasinoDraft.manualScores.map(v => Math.max(0, Number(v) || 0));
      }
      const scores = Array(n).fill(0);
      const s = match.settings || {};
      const spadePts = Number(s.spadesPoints) || 2;
  
      if (kasinoDraft.storan !== null && kasinoDraft.storan >= 0 && kasinoDraft.storan < n) {
        scores[kasinoDraft.storan] += 2;
      }
      if (kasinoDraft.lillan !== null && kasinoDraft.lillan >= 0 && kasinoDraft.lillan < n) {
        scores[kasinoDraft.lillan] += 1;
      }
      if (kasinoDraft.mostCards !== null && kasinoDraft.mostCards >= 0 && kasinoDraft.mostCards < n) {
        scores[kasinoDraft.mostCards] += 1;
      }
      if (kasinoDraft.mostSpades !== null && kasinoDraft.mostSpades >= 0 && kasinoDraft.mostSpades < n) {
        scores[kasinoDraft.mostSpades] += spadePts;
      }
      if (s.sistanPoint && kasinoDraft.sistan !== null && kasinoDraft.sistan >= 0 && kasinoDraft.sistan < n) {
        scores[kasinoDraft.sistan] += 1;
      }
      for (let i = 0; i < n; i++) {
        scores[i] += (Number(kasinoDraft.aces[i]) || 0) + (Number(kasinoDraft.tabbar[i]) || 0);
      }
      return scores;
    }
  
    function createKasinoMatch(players, settings) {
      const variant = settings?.variant === 'avig' ? 'avig' : 'normal';
      return {
        id: App.uid(),
        type: 'kasino',
        title: variant === 'avig' ? 'Avig Kasino' : 'Kasino',
        players: [...players],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        settings: {
          variant,
          targetScore: Math.max(1, Number(settings?.targetScore) || 21),
          spadesPoints: Number(settings?.spadesPoints) === 1 ? 1 : 2,
          sistanPoint: settings?.sistanPoint !== false,
          specialHandValues: !!settings?.specialHandValues
        },
        rounds: []
      };
    }
  
    function getKasinoStandings(match) {
      const isAvig = match.settings?.variant === 'avig';
      const stats = match.players.map((name, idx) => ({
        idx,
        name,
        score: 0,
        tabbar: 0
      }));
  
      match.rounds.forEach(r => {
        match.players.forEach((_, idx) => {
          stats[idx].score += Number(r.scores?.[idx]) || 0;
          stats[idx].tabbar += Number(r.tabbar?.[idx]) || 0;
        });
      });
  
      const ranked = [...stats].sort((a, b) => (isAvig ? a.score - b.score : b.score - a.score));
      let rank = 1;
      ranked.forEach((s, i) => {
        if (i > 0 && s.score !== ranked[i - 1].score) rank = i + 1;
        s.rank = rank;
      });
  
      const maxScore = stats.reduce((max, s) => Math.max(max, s.score), 0);
      return { byPlayer: stats, ranked, maxScore, isAvig };
    }
  
    function renderAssignRow(label, field, currentVal, players, allowTie) {
      const esc = App.esc;
      return `
        <div class="plump-player-box" style="padding:10px 12px;">
          <div style="font-weight:700; font-size:14px; margin-bottom:7px;">${label}</div>
          <div class="chip-wrap">
            ${players.map((pName, idx) => `
              <button type="button" class="btn ${currentVal === idx ? 'btn-primary' : 'btn-secondary'} btn-xs"
                onclick="window.App.setKasinoField('${field}', ${idx})">
                ${currentVal === idx ? '✓ ' : ''}${esc(pName)}
              </button>
            `).join('')}
            ${allowTie ? `
              <button type="button" class="btn ${currentVal === -1 ? 'btn-accent' : 'btn-ghost'} btn-xs"
                onclick="window.App.setKasinoField('${field}', -1)">
                Lika (0 p)
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }
  
    function renderKasinoPlayTab(match) {
      ensureKasinoDraft(match);
      const esc = App.esc;
      const s = match.settings || {};
      const spadePts = Number(s.spadesPoints) || 2;
      const draftScores = calcDraftScores(match);
      const totalAces = kasinoDraft.aces.reduce((a, b) => a + b, 0);
  
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Giv ${match.rounds.length + 1}</h3>
              <span class="muted">${kasinoDraft.manualMode ? 'Skriv varje spelares totalpoäng för given' : 'Bocka av korten & tabbar efter given'}</span>
            </div>
            <button type="button" class="btn btn-secondary btn-xs" onclick="window.App.toggleKasinoInputMode()">
              ${kasinoDraft.manualMode ? '🃏 Klicka kort' : '✍️ Skriv direkt'}
            </button>
          </div>
  
          ${kasinoDraft.manualMode ? `
            ${match.players.map((pName, idx) => `
              <div class="plump-player-box" style="padding:10px 12px;">
                <div class="flex-between">
                  <strong style="font-size:16px;">${esc(pName)}</strong>
                  <input type="number" min="0" max="99"
                    value="${kasinoDraft.manualScores[idx] || ''}"
                    placeholder="0"
                    oninput="window.App.inputKasinoManual(${idx}, this.value)"
                    style="width:88px; min-height:40px; text-align:center; font-weight:700;" />
                </div>
              </div>
            `).join('')}
          ` : `
            ${renderAssignRow('♦️ Storan (Ruter 10 • 2 p)', 'storan', kasinoDraft.storan, match.players, false)}
            ${renderAssignRow('♠️ Lillan (Spader 2 • 1 p)', 'lillan', kasinoDraft.lillan, match.players, false)}
            ${renderAssignRow('🃏 Flest kort (1 p)', 'mostCards', kasinoDraft.mostCards, match.players, true)}
            ${renderAssignRow(`♠️ Flest spader (${spadePts} p)`, 'mostSpades', kasinoDraft.mostSpades, match.players, true)}
            ${s.sistanPoint ? renderAssignRow('🏁 Sistan – sista sticket (1 p)', 'sistan', kasinoDraft.sistan, match.players, false) : ''}
  
            <div class="plump-player-box" style="padding:10px 12px;">
              <div class="flex-between" style="margin-bottom:8px;">
                <strong style="font-size:14px;">🅰️ Ess (1 p/st)</strong>
                <span class="badge ${totalAces === 4 ? 'badge-success' : 'badge-accent'} num">
                ${totalAces === 4 ? '✓ 4 / 4 ess' : `${totalAces} / 4 ess (krävs)`}
              </span>
              </div>
              ${match.players.map((pName, idx) => `
                <div class="flex-between" style="margin-bottom:6px;">
                  <span style="font-weight:600;">${esc(pName)}</span>
                  <div class="stepper-row">
                    <button type="button" class="btn btn-secondary btn-xs" style="min-width:36px;"
                      onclick="window.App.adjustKasinoAces(${idx}, -1)" ${kasinoDraft.aces[idx] <= 0 ? 'disabled' : ''}>−</button>
                    <strong class="num" style="min-width:22px; text-align:center;">${kasinoDraft.aces[idx]}</strong>
                    <button type="button" class="btn btn-secondary btn-xs" style="min-width:36px;"
                      onclick="window.App.adjustKasinoAces(${idx}, 1)" ${totalAces >= 4 ? 'disabled' : ''}>+</button>
                  </div>
                </div>
              `).join('')}
            </div>
  
            <div class="plump-player-box" style="padding:10px 12px;">
              <div style="font-weight:700; font-size:14px; margin-bottom:8px;">✨ Tabbar (1 p/st – rensa bordet)</div>
              ${match.players.map((pName, idx) => `
                <div class="flex-between" style="margin-bottom:6px;">
                  <span style="font-weight:600;">${esc(pName)}</span>
                  <div class="stepper-row">
                    <button type="button" class="btn btn-secondary btn-xs" style="min-width:36px;"
                      onclick="window.App.adjustKasinoTabbar(${idx}, -1)" ${kasinoDraft.tabbar[idx] <= 0 ? 'disabled' : ''}>−</button>
                    <strong class="num" style="min-width:22px; text-align:center;">${kasinoDraft.tabbar[idx]}</strong>
                    <button type="button" class="btn btn-secondary btn-xs" style="min-width:36px;"
                      onclick="window.App.adjustKasinoTabbar(${idx}, 1)">+</button>
                  </div>
                </div>
              `).join('')}
            </div>
  
            <div class="info-box" style="display:flex; flex-wrap:wrap; gap:8px 14px; align-items:center;">
              <strong style="font-size:13px; color:var(--primary);">Denna giv:</strong>
              ${match.players.map((pName, idx) => `
                <span style="font-size:14px;"><strong>${esc(pName)}:</strong> <span class="num">${draftScores[idx]} p</span></span>
              `).join('')}
            </div>
          `}
  
          <button class="btn btn-primary btn-block"
          ${!kasinoDraft.manualMode && totalAces !== 4 ? 'disabled' : ''}
          onclick="window.App.saveKasinoRound('${match.id}')">
          ${!kasinoDraft.manualMode && totalAces !== 4
            ? `Fördela alla 4 ess först (${totalAces}/4)`
            : `✓ Spara Giv ${match.rounds.length + 1}`}
        </button>
        </div>
      `;
    }
  
    function renderKasinoTableTab(match, standings) {
      const esc = App.esc;
      return `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Protokoll (tryck på ruta för att ändra)</h3>
          </div>
          ${match.rounds.length === 0 ? `<div class="empty-state">Inga givar registrerade ännu.</div>` : `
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
                  ${match.rounds.map((r, rIdx) => `
                    <tr>
                      <td>Giv ${rIdx + 1}</td>
                      ${match.players.map((_, pIdx) => {
                        const val = Number(r.scores?.[pIdx]) || 0;
                        const tab = Number(r.tabbar?.[pIdx]) || 0;
                        return `
                          <td>
                            <button class="cell-btn" onclick="window.App.openEditKasinoRoundModal('${match.id}', ${rIdx})">
                              ${val}${tab > 0 ? ` <span class="muted" style="font-size:11px;">(${tab}t)</span>` : ''}
                            </button>
                          </td>
                        `;
                      }).join('')}
                      <td>
                        <button class="btn btn-danger-soft btn-xs" onclick="window.App.deleteKasinoRound('${match.id}', ${rIdx})" title="Ta bort giv">✕</button>
                      </td>
                    </tr>
                  `).join('')}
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
  
    function renderKasinoRulesTab(match) {
      const s = match.settings || {};
      const target = Number(s.targetScore) || 21;
      const isAvig = s.variant === 'avig';
      const spadePts = Number(s.spadesPoints) || 2;
  
      return `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📖 Regler – ${isAvig ? 'Avig Kasino' : 'Kasino'}</h3>
            <span class="badge badge-primary">Mål: ${target} p</span>
          </div>
  
          <div class="info-box" style="${isAvig ? 'border-color:var(--accent); background:var(--accent-light);' : ''}">
            <h4>1. Målet (${isAvig ? 'Avig Kasino – lägst vinner!' : 'Vanlig Kasino – högst vinner!'})</h4>
            ${isAvig ? `
              <p>I <strong>Avig Kasino</strong> gäller det att undvika poängkort och ta så <strong>få poäng som möjligt</strong>. När någon spelare når <strong>${target} poäng</strong> tar matchen slut, och den som har <strong>lägst totalpoäng</strong> vinner!</p>
            ` : `
              <p>I <strong>Vanlig Kasino</strong> gäller det att samla så <strong>mycket poäng som möjligt</strong>. Först till <strong>${target} poäng</strong> vinner!</p>
            `}
          </div>
  
          <div class="info-box">
            <h4>2. Så spelas en giv (2–4 spelare)</h4>
            <ul>
              <li>Alla får <strong>4 kort</strong> var och <strong>4 kort</strong> läggs öppet på bordet.</li>
              <li>På din tur tar du in kort från bordet som matchar ett handkort (samma valör eller flera kort vars <em>summa</em> blir samma, t.ex. Dam=12 tar 8+4) – eller lägger ut ett kort på bordet.</li>
              <li>När allas 4 kort är spelade delas 4 nya ut tills kortleken är slut.</li>
              <li>Den som tog in kort <strong>sist</strong> ("Sistan") får alla kort som ligger kvar på bordet.</li>
            </ul>
          </div>
  
          <div class="info-box">
            <h4>3. Kortens värden</h4>
            <ul>
              <li><strong>2–10:</strong> Sitt siffervärde</li>
              <li><strong>Knekt = 11</strong> • <strong>Dam = 12</strong> • <strong>Kung = 13</strong></li>
              <li><strong>Ess:</strong> 1 på bordet / 14 på hand (eller valfritt 1/14)</li>
              <li><strong>Lillan (♠2) &amp; Storan (♦10):</strong> ${s.specialHandValues
                ? '<strong>Klassisk regel aktiv:</strong> Värda 2 resp. 10 på bordet, men <strong>15 resp. 16 på hand</strong>!'
                : 'Värda <strong>2</strong> resp. <strong>10</strong> (vanlig regel). <em>(15/16 på hand kan slås på under ⚙ Inställningar.)</em>'}</li>
            </ul>
          </div>
  
          <div class="info-box">
            <h4>4. Poängräkning per giv</h4>
            <ul>
              <li><strong>Storan (♦10):</strong> 2 poäng</li>
              <li><strong>Lillan (♠2):</strong> 1 poäng</li>
              <li><strong>Varje Ess:</strong> 1 poäng (4 st totalt)</li>
              <li><strong>Flest kort:</strong> 1 poäng <em>(ingen får om det är lika)</em></li>
              <li><strong>Flest spader:</strong> ${spadePts} ${spadePts === 1 ? 'poäng' : 'poäng'} <em>(ingen får om det är lika)</em></li>
              <li><strong>Sistan (sista sticket):</strong> ${s.sistanPoint ? '1 poäng' : 'Avstängt (0 p)'}</li>
              <li><strong>Tabbe:</strong> 1 poäng varje gång du rensar hela bordet på en gång</li>
            </ul>
          </div>
        </div>
      `;
    }
  
    Object.assign(App, {
      getKasinoStandings,
  
      renderKasinoGame(match) {
        const esc = App.esc;
        const standings = getKasinoStandings(match);
        const s = match.settings || {};
        const target = Number(s.targetScore) || 21;
        const winner = standings.ranked[0];
        const targetReached = standings.maxScore >= target;
        const view = App.state.ui.kasinoView || 'play';
  
        let html = `
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">🃏 ${standings.isAvig ? 'Avig Kasino' : 'Kasino'} (Mål: ${target} p)</h2>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-secondary btn-xs" onclick="window.App.openKasinoSettingsModal('${match.id}')">⚙ Inställningar</button>
                <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta</button>
              </div>
            </div>
  
            <div class="muted" style="font-size:13px; margin-top:-6px; margin-bottom:10px;">
              ${standings.isAvig ? 'Lägst poäng vinner' : 'Högst poäng vinner'} • Spader: ${s.spadesPoints || 2} p • Sistan: ${s.sistanPoint ? '1 p' : 'Av'}
            </div>
  
            ${targetReached ? `
              <div class="alert alert-success flex-between">
                <span>🎉 ${standings.isAvig
                  ? `Målpoängen (${target} p) nådd – <strong>${esc(winner.name)}</strong> leder med lägst poäng (${winner.score} p)!`
                  : `<strong>${esc(winner.name)}</strong> har nått ${target} poäng (${winner.score} p)!`}</span>
                <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta &amp; spara</button>
              </div>
            ` : ''}
  
            <div class="leaderboard-grid">
              ${standings.ranked.map(p => {
                const isLeader = match.rounds.length > 0 && p.rank === 1;
                const hitLimit = standings.isAvig && p.score >= target;
                return `
                  <div class="lb-card ${isLeader ? 'leader' : ''}">
                    <div class="lb-top">
                      <span class="lb-name">${p.rank}. ${esc(p.name)}</span>
                      ${isLeader ? '<span>👑</span>' : ''}
                    </div>
                    <div class="lb-score num">${p.score} p</div>
                    <div class="lb-meta">
                      ${hitLimit
                        ? `<span class="badge badge-danger" style="font-size:11px;">Nådde ${target} p</span>`
                        : `Kvar till ${target}: ${Math.max(0, target - p.score)} p`}
                      ${p.tabbar > 0 ? ` • ${p.tabbar}t` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
  
          <div class="tabs">
            <button class="tab-btn ${view === 'play' ? 'active' : ''}" onclick="window.App.setKasinoView('play')"><span>Giv ${match.rounds.length + 1}</span></button>
            <button class="tab-btn ${view === 'table' ? 'active' : ''}" onclick="window.App.setKasinoView('table')"><span>Protokoll</span>${match.rounds.length ? `<span class="tab-count num">${match.rounds.length}</span>` : ''}</button>
            <button class="tab-btn ${view === 'rules' ? 'active' : ''}" onclick="window.App.setKasinoView('rules')"><span>📖 Regler</span></button>
          </div>
        `;
  
        if (view === 'play') html += renderKasinoPlayTab(match);
        else if (view === 'table') html += renderKasinoTableTab(match, standings);
        else html += renderKasinoRulesTab(match);
  
        return html;
      },
  
      openStartKasinoModal() {
        const count = App.state.lobbyPlayers.length;
        if (count < 2 || count > 4) {
          App.showToast('Kasino spelas med 2–4 spelare.');
          return;
        }
        App.openModal(`
          <div class="modal-header">
            <h3 class="modal-title">🃏 Starta Kasino</h3>
            <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
          </div>
  
          <div style="margin-bottom:12px;">
            <label class="field-label">Variant</label>
            <select id="kasinoVariantInput">
              <option value="normal" selected>Vanlig Kasino (Högst poäng vinner)</option>
              <option value="avig">Avig Kasino (Lägst poäng vinner)</option>
            </select>
          </div>
  
          <div style="margin-bottom:12px;">
            <label class="field-label">Målpoäng</label>
            <input type="number" id="kasinoTargetInput" value="21" min="5" max="200" />
          </div>
  
          <div style="margin-bottom:12px;">
            <label class="field-label">Poäng för flest spader</label>
            <select id="kasinoSpadesInput">
              <option value="2" selected>2 poäng (Standard)</option>
              <option value="1">1 poäng</option>
            </select>
          </div>
  
          <label style="display:flex; align-items:center; gap:8px; margin-bottom:10px; font-weight:600; cursor:pointer;">
            <input type="checkbox" id="kasinoSistanCheck" checked style="width:20px; height:20px; min-height:auto;" />
            Sistan (sista sticket) ger +1 poäng
          </label>
  
          <label style="display:flex; align-items:flex-start; gap:8px; margin-bottom:16px; cursor:pointer;">
            <input type="checkbox" id="kasinoSpecialHandCheck" style="width:20px; height:20px; min-height:auto; margin-top:2px;" />
            <div>
              <div style="font-weight:600;">Lillan = 15 &amp; Storan = 16 på hand</div>
              <div class="muted" style="font-size:12px;">Avstängt = vanliga värden (2 och 10).</div>
            </div>
          </label>
  
          <button class="btn btn-primary btn-block" onclick="window.App.startKasinoGame()">Starta Kasino!</button>
        `);
      },
  
      startKasinoGame() {
        const count = App.state.lobbyPlayers.length;
        if (count < 2 || count > 4) return;
        const variant = document.getElementById('kasinoVariantInput')?.value === 'avig' ? 'avig' : 'normal';
        const targetScore = Math.max(5, Number(document.getElementById('kasinoTargetInput')?.value) || 21);
        const spadesPoints = Number(document.getElementById('kasinoSpadesInput')?.value) === 1 ? 1 : 2;
        const sistanPoint = !!document.getElementById('kasinoSistanCheck')?.checked;
        const specialHandValues = !!document.getElementById('kasinoSpecialHandCheck')?.checked;
  
        const match = createKasinoMatch(App.state.lobbyPlayers, {
          variant,
          targetScore,
          spadesPoints,
          sistanPoint,
          specialHandValues
        });
        resetDraft(match);
        App.state.ongoingMatches.unshift(match);
        App.state.activeMatchId = match.id;
        App.state.ui.kasinoView = 'play';
        App.saveState();
        App.closeModal();
        App.render();
      },
  
      setKasinoView(v) {
        App.state.ui.kasinoView = v;
        App.saveState();
        App.render();
      },
  
      toggleKasinoInputMode() {
        const match = App.getActiveMatch();
        if (!match) return;
        ensureKasinoDraft(match);
        kasinoDraft.manualMode = !kasinoDraft.manualMode;
        App.render();
      },
  
      setKasinoField(field, val) {
        kasinoDraft[field] = kasinoDraft[field] === val ? null : val;
        App.render();
      },
  
      adjustKasinoAces(pIdx, delta) {
        const cur = kasinoDraft.aces[pIdx] || 0;
        const total = kasinoDraft.aces.reduce((a, b) => a + b, 0);
        if (delta > 0 && total >= 4) return;
        if (cur + delta < 0) return;
        kasinoDraft.aces[pIdx] = cur + delta;
        App.render();
      },
  
      adjustKasinoTabbar(pIdx, delta) {
        const cur = kasinoDraft.tabbar[pIdx] || 0;
        if (cur + delta < 0) return;
        kasinoDraft.tabbar[pIdx] = cur + delta;
        App.render();
      },
  
      inputKasinoManual(pIdx, raw) {
        kasinoDraft.manualScores[pIdx] = raw === '' ? 0 : Math.max(0, parseInt(raw, 10) || 0);
      },
  
      saveKasinoRound(matchId) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match) return;
        ensureKasinoDraft(match);
        const scores = calcDraftScores(match);
        if (!kasinoDraft.manualMode) {
          const totalAces = kasinoDraft.aces.reduce((a, b) => a + b, 0);
          if (totalAces !== 4) {
            App.showToast(`Fördela alla 4 ess innan du sparar (${totalAces}/4 valda).`);
            return;
          }
        }
        match.rounds.push({
          scores,
          tabbar: kasinoDraft.manualMode ? Array(match.players.length).fill(0) : [...kasinoDraft.tabbar]
        });
        match.updatedAt = Date.now();
        resetDraft(match);
        App.saveState();
        App.showToast(`Giv ${match.rounds.length} sparad!`);
        App.render();
      },
  
      openEditKasinoRoundModal(matchId, rIdx) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match || !match.rounds[rIdx]) return;
        const esc = App.esc;
        const r = match.rounds[rIdx];
        App.openModal(`
          <div class="modal-header">
            <h3 class="modal-title">Ändra Giv ${rIdx + 1}</h3>
            <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
          </div>
          ${match.players.map((pName, pIdx) => `
            <div style="margin-bottom:10px;">
              <label class="field-label">${esc(pName)} (poäng)</label>
              <input type="number" id="editKasinoScore_${pIdx}" value="${Number(r.scores?.[pIdx]) || 0}" min="0" max="99" />
            </div>
          `).join('')}
          <div style="display:flex; gap:8px; margin-top:14px;">
            <button class="btn btn-danger-soft" onclick="window.App.closeModal(); window.App.deleteKasinoRound('${matchId}', ${rIdx})">Ta bort</button>
            <button class="btn btn-primary" style="flex:1;" onclick="window.App.saveEditKasinoRound('${matchId}', ${rIdx})">Spara ändring</button>
          </div>
        `);
      },
  
      saveEditKasinoRound(matchId, rIdx) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match || !match.rounds[rIdx]) return;
        match.rounds[rIdx].scores = match.players.map((_, pIdx) =>
          Math.max(0, Number(document.getElementById(`editKasinoScore_${pIdx}`)?.value) || 0)
        );
        match.updatedAt = Date.now();
        App.saveState();
        App.closeModal();
        App.render();
      },
  
      deleteKasinoRound(matchId, rIdx) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match) return;
        if (!confirm(`Ta bort Giv ${rIdx + 1}?`)) return;
        match.rounds.splice(rIdx, 1);
        match.updatedAt = Date.now();
        App.saveState();
        App.render();
      },
  
      openKasinoSettingsModal(matchId) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match) return;
        const s = match.settings || {};
        App.openModal(`
          <div class="modal-header">
            <h3 class="modal-title">Kasino – Inställningar</h3>
            <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
          </div>
          <div style="margin-bottom:12px;">
            <label class="field-label">Variant</label>
            <select id="editKasinoVariant">
              <option value="normal" ${s.variant !== 'avig' ? 'selected' : ''}>Vanlig Kasino (Högst vinner)</option>
              <option value="avig" ${s.variant === 'avig' ? 'selected' : ''}>Avig Kasino (Lägst vinner)</option>
            </select>
          </div>
          <div style="margin-bottom:12px;">
            <label class="field-label">Målpoäng</label>
            <input type="number" id="editKasinoTarget" value="${s.targetScore || 21}" min="5" max="200" />
          </div>
          <div style="margin-bottom:12px;">
            <label class="field-label">Poäng för flest spader</label>
            <select id="editKasinoSpades">
              <option value="2" ${Number(s.spadesPoints) !== 1 ? 'selected' : ''}>2 poäng</option>
              <option value="1" ${Number(s.spadesPoints) === 1 ? 'selected' : ''}>1 poäng</option>
            </select>
          </div>
          <label style="display:flex; align-items:center; gap:8px; margin-bottom:10px; font-weight:600; cursor:pointer;">
            <input type="checkbox" id="editKasinoSistan" ${s.sistanPoint !== false ? 'checked' : ''} style="width:20px; height:20px; min-height:auto;" />
            Sistan ger +1 poäng
          </label>
          <label style="display:flex; align-items:center; gap:8px; margin-bottom:16px; font-weight:600; cursor:pointer;">
            <input type="checkbox" id="editKasinoSpecialHand" ${s.specialHandValues ? 'checked' : ''} style="width:20px; height:20px; min-height:auto;" />
            Lillan = 15 &amp; Storan = 16 på hand
          </label>
          <button class="btn btn-primary btn-block" onclick="window.App.saveKasinoSettings('${matchId}')">Spara</button>
        `);
      },
  
      saveKasinoSettings(matchId) {
        const match = App.state.ongoingMatches.find(m => m.id === matchId);
        if (!match) return;
        const variant = document.getElementById('editKasinoVariant')?.value === 'avig' ? 'avig' : 'normal';
        match.settings.variant = variant;
        match.title = variant === 'avig' ? 'Avig Kasino' : 'Kasino';
        match.settings.targetScore = Math.max(5, Number(document.getElementById('editKasinoTarget')?.value) || 21);
        match.settings.spadesPoints = Number(document.getElementById('editKasinoSpades')?.value) === 1 ? 1 : 2;
        match.settings.sistanPoint = !!document.getElementById('editKasinoSistan')?.checked;
        match.settings.specialHandValues = !!document.getElementById('editKasinoSpecialHand')?.checked;
        match.updatedAt = Date.now();
        App.saveState();
        App.closeModal();
        App.render();
      }
    });
  })(window.App);