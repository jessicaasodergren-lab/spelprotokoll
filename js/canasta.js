(function (App) {
  'use strict';

  const THRESHOLD_MODES = {
    '21k': {
      name: '21 000-gränser (2 500 / 5 000 / 10 000)',
      steps: [
        { min: 10000, req: 150, label: '10 000+ p' },
        { min: 5000, req: 120, label: '5 000 – 9 999 p' },
        { min: 2500, req: 90, label: '2 500 – 4 999 p' },
        { min: -Infinity, req: 50, label: '0 – 2 499 p' }
      ]
    },
    'classic': {
      name: 'Klassiska gränser (1 500 / 3 000 / 5 000)',
      steps: [
        { min: 5000, req: 150, label: '5 000+ p' },
        { min: 3000, req: 120, label: '3 000 – 4 999 p' },
        { min: 1500, req: 90, label: '1 500 – 2 999 p' },
        { min: -Infinity, req: 50, label: '0 – 1 499 p' }
      ]
    }
  };

  let pairPresetIndex = 0;
  let canastaDraft = { matchId: null, players: [] };
  let cardCalcCounts = { jokers: 0, acesTwos: 0, highCards: 0, lowCards: 0 };

  function emptyCanastaDraft() {
    return {
      redCanasta: 0,
      blackCanasta: 0,
      wildCanasta: 0,
      sevensCanasta: 0,
      wentOut: false,
      redThreesPlus: 0,
      tableCardPts: 0,
      threesMinus: 0,
      handCardPts: 0
    };
  }

  function ensureCanastaDraft(match) {
    if (canastaDraft.matchId !== match.id || canastaDraft.players.length !== match.players.length) {
      canastaDraft = {
        matchId: match.id,
        players: match.players.map(() => emptyCanastaDraft())
      };
    }
  }

  function getExactDealCount(match, idx) {
    if (!match || !Array.isArray(match.pendingExactDeals)) return 0;
    return Math.max(0, Number(match.pendingExactDeals[idx]) || 0);
  }

  function getOpeningRequirement(score, mode = '21k') {
    const cfg = THRESHOLD_MODES[mode] || THRESHOLD_MODES['21k'];
    for (const s of cfg.steps) {
      if (score >= s.min) return s.req;
    }
    return 50;
  }

  function calcCanastaDraft(d, exactCount = 0) {
    const bookBonus = (d.redCanasta * 500) + (d.blackCanasta * 300) + (d.wildCanasta * 1500) + (d.sevensCanasta * 2500);
    const hasFullBook = d.redCanasta >= 1 && d.blackCanasta >= 1 && d.wildCanasta >= 1 && d.sevensCanasta >= 1;
    const outBonus = d.wentOut ? 200 : 0;
    const redThreeBonus = d.redThreesPlus * 100;
    const exactDealBonus = Math.max(0, Number(exactCount) || 0) * 100;
    const plusCards = Math.max(0, Number(d.tableCardPts) || 0);
    const minusThrees = d.threesMinus * 100;
    const minusCards = Math.max(0, Number(d.handCardPts) || 0);

    const total = bookBonus + outBonus + redThreeBonus + exactDealBonus + plusCards - minusThrees - minusCards;
    return {
      bookBonus,
      hasFullBook,
      outBonus,
      redThreeBonus,
      exactDealBonus,
      plusCards,
      minusThrees,
      minusCards,
      total
    };
  }

  function formatDraftBreakdown(c) {
    const plus = c.bookBonus + c.outBonus + c.redThreeBonus + c.exactDealBonus + c.plusCards;
    const minus = c.minusThrees + c.minusCards;
    const exactPart = c.exactDealBonus > 0 ? ` (inkl. +${c.exactDealBonus} utdelning)` : '';
    return `Bonus/utlagda: +${plus.toLocaleString('sv-SE')} p${exactPart} • Avdrag hand: −${minus.toLocaleString('sv-SE')} p`;
  }

  function createCanastaMatch(competitors, settings, meta) {
    return {
      id: App.uid(),
      type: 'canasta',
      title: 'Kanasta',
      players: [...competitors],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      settings: Object.assign({
        targetScore: 21000,
        thresholdMode: '21k'
      }, settings || {}),
      meta: Object.assign({
        originalPlayerCount: competitors.length,
        isPairs: false
      }, meta || {}),
      pendingExactDeals: Array(competitors.length).fill(0),
      rounds: []
    };
  }

  function getCanastaStandings(match) {
    const mode = match.settings?.thresholdMode || '21k';
    const stats = match.players.map((name, idx) => ({
      idx,
      name,
      score: 0,
      openingReq: 50
    }));

    match.rounds.forEach(r => {
      match.players.forEach((_, idx) => {
        stats[idx].score += Number(r.scores[idx]) || 0;
      });
    });

    stats.forEach(s => {
      s.openingReq = getOpeningRequirement(s.score, mode);
    });

    const ranked = [...stats].sort((a, b) => b.score - a.score);
    let rank = 1;
    ranked.forEach((s, i) => {
      if (i > 0 && s.score !== ranked[i - 1].score) rank = i + 1;
      s.rank = rank;
    });

    return { byPlayer: stats, ranked };
  }

  function getPairCombinations(p) {
    return [
      [`${p[0]} & ${p[2]}`, `${p[1]} & ${p[3]}`],
      [`${p[0]} & ${p[1]}`, `${p[2]} & ${p[3]}`],
      [`${p[0]} & ${p[3]}`, `${p[1]} & ${p[2]}`]
    ];
  }

  function renderStepperPill(pIdx, field, label, ptsText, val, isDanger) {
    return `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; background:#fff; border:1.5px solid ${val > 0 ? (isDanger ? 'var(--danger)' : 'var(--primary)') : 'var(--border)'}; border-radius:8px; padding:6px 8px;">
        <div style="min-width:0;">
          <div style="font-size:13px; font-weight:700; line-height:1.2;">${App.esc(label)}</div>
          <div style="font-size:11px; color:${isDanger ? 'var(--danger)' : 'var(--text-muted)'}; font-weight:600;">${App.esc(ptsText)} p</div>
        </div>
        <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
          <button class="btn btn-secondary btn-xs" style="min-width:32px; min-height:32px; padding:0;" onclick="window.App.stepCanastaDraft(${pIdx}, '${field}', -1)" ${val <= 0 ? 'disabled' : ''}>−</button>
          <span class="num" style="min-width:18px; text-align:center; font-weight:800; font-size:15px;">${val}</span>
          <button class="btn btn-secondary btn-xs" style="min-width:32px; min-height:32px; padding:0;" onclick="window.App.stepCanastaDraft(${pIdx}, '${field}', 1)">+</button>
        </div>
      </div>
    `;
  }

  function renderCanastaRoundForm(match) {
    ensureCanastaDraft(match);
    const esc = App.esc;
    const isThree = !match.meta?.isPairs && (match.meta?.originalPlayerCount === 3 || match.players.length === 3);

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Omgång ${match.rounds.length + 1}</h3>
            <span class="muted">Fyll i poäng när någon avslutat omgången ("satt")</span>
          </div>
          ${isThree ? `<span class="badge badge-accent">3 spelare: 5 st 7:or</span>` : ''}
        </div>

        <div class="plump-player-box" style="background:#fffcf6; border-color:var(--accent);">
          <div style="margin-bottom:8px;">
            <div style="font-weight:700; font-size:14px;">🎯 Exakt utdelning (+100 p)</div>
            <div class="muted" style="font-size:12px;">Tryck direkt när ni höftat rätt antal kort till 15- eller 11-högen – sparas under omgången.</div>
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(145px, 1fr)); gap:8px;">
            ${match.players.map((name, idx) => {
              const cnt = getExactDealCount(match, idx);
              return `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; background:#fff; border:1.5px solid ${cnt > 0 ? 'var(--success)' : 'var(--border)'}; border-radius:8px; padding:6px 8px;">
                  <div style="min-width:0;">
                    <div style="font-size:13px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(name)}</div>
                    <div style="font-size:11px; font-weight:700; color:${cnt > 0 ? 'var(--success)' : 'var(--text-muted)'};">
                      ${cnt > 0 ? `+${cnt * 100} p (${cnt}×)` : '0 p'}
                    </div>
                  </div>
                  <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
                    <button type="button" class="btn btn-secondary btn-xs" style="min-width:30px; min-height:32px; padding:0;"
                      onclick="window.App.stepCanastaExactDeal('${match.id}', ${idx}, -1)" ${cnt <= 0 ? 'disabled' : ''}>−</button>
                    <button type="button" class="btn ${cnt > 0 ? 'btn-success' : 'btn-primary'} btn-xs" style="min-height:32px; padding:0 8px;"
                      onclick="window.App.stepCanastaExactDeal('${match.id}', ${idx}, 1)">+100</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        ${match.players.map((name, idx) => {
          const d = canastaDraft.players[idx];
          const exactCnt = getExactDealCount(match, idx);
          const calc = calcCanastaDraft(d, exactCnt);
          const sign = calc.total >= 0 ? '+' : '';

          return `
            <div class="plump-player-box">
              <div class="plump-player-head">
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
                  <strong style="font-size:17px;">${esc(name)}</strong>
                  ${calc.hasFullBook ? `<span class="badge badge-accent">📚 Hela Boken!</span>` : ''}
                  ${calc.exactDealBonus > 0 ? `<span class="badge badge-success">🎯 +${calc.exactDealBonus} p</span>` : ''}
                </div>
                <span id="canastaLiveTotal_${idx}" class="badge ${calc.total > 0 ? 'badge-success' : (calc.total < 0 ? 'badge-danger' : 'badge-neutral')} num" style="font-size:14px;">
                  ${sign}${calc.total.toLocaleString('sv-SE')} p
                </span>
              </div>

              <div id="canastaBreakdown_${idx}" class="muted" style="font-size:12px; margin-bottom:10px;">
                ${esc(formatDraftBreakdown(calc))}
              </div>

              <label class="field-label" style="font-size:11px;">Boken &amp; kanastor</label>
              <div style="margin-bottom:8px;">
                <button type="button" class="btn ${calc.hasFullBook ? 'btn-accent' : 'btn-secondary'} btn-sm btn-block"
                  onclick="window.App.toggleCanastaFullBook(${idx})">
                  ${calc.hasFullBook ? '✓ Hela Boken vald (4 800 p) – tryck för att ta bort' : '📚 Hela Boken på ett klick (+4 800 p)'}
                </button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(145px, 1fr)); gap:8px; margin-bottom:10px;">
                ${renderStepperPill(idx, 'redCanasta', 'Ren kanasta', '+500', d.redCanasta)}
                ${renderStepperPill(idx, 'blackCanasta', 'Oren kanasta', '+300', d.blackCanasta)}
                ${renderStepperPill(idx, 'wildCanasta', 'Hjälpkort', '+1 500', d.wildCanasta)}
                ${renderStepperPill(idx, 'sevensCanasta', isThree ? '7:or (5 st)' : '7:or (7 st)', '+2 500', d.sevensCanasta)}
                ${renderStepperPill(idx, 'redThreesPlus', 'Röda 3:or (bord)', '+100', d.redThreesPlus)}
              </div>

              <div style="margin-bottom:12px;">
                <button class="btn ${d.wentOut ? 'btn-success' : 'btn-secondary'} btn-sm btn-block"
                  onclick="window.App.toggleCanastaWentOut(${idx})">
                  ${d.wentOut ? '✓ Avslutade omgången / "Satte" (+200 p)' : 'Markera: Avslutade omgången (+200 p)'}
                </button>
              </div>

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
                <div>
                  <label class="field-label" style="font-size:11px;">Utlagda kort (+ p)</label>
                  <div class="input-row">
                    <input type="number" min="0" step="5" value="${d.tableCardPts || ''}" placeholder="0"
                      oninput="window.App.inputCanastaField(${idx}, 'tableCardPts', this.value)" />
                    <button class="btn btn-secondary btn-sm" onclick="window.App.openCanastaCardCalc(${idx}, 'tableCardPts')" title="Räkna kort">🧮</button>
                  </div>
                </div>
                <div>
                  <label class="field-label" style="font-size:11px;">Kort på handen (− p)</label>
                  <div class="input-row">
                    <input type="number" min="0" step="5" value="${d.handCardPts || ''}" placeholder="0"
                      oninput="window.App.inputCanastaField(${idx}, 'handCardPts', this.value)" />
                    <button class="btn btn-secondary btn-sm" onclick="window.App.openCanastaCardCalc(${idx}, 'handCardPts')" title="Räkna minuskort">🧮</button>
                  </div>
                </div>
              </div>

              ${renderStepperPill(idx, 'threesMinus', 'Röda / Svarta 3:or kvar på handen (böter)', '−100', d.threesMinus, true)}
            </div>
          `;
        }).join('')}

        <button class="btn btn-primary btn-block" onclick="window.App.saveCanastaRound('${match.id}')">
          ✓ Spara Omgång ${match.rounds.length + 1}
        </button>
      </div>
    `;
  }

  function renderCanastaProtocolTable(match, standings) {
    const esc = App.esc;
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Protokoll</h3>
        </div>
        ${match.rounds.length === 0 ? `<div class="empty-state">Inga avslutade omgångar ännu.</div>` : `
          <div class="table-scroll">
            <table class="proto-table">
              <thead>
                <tr>
                  <th>Omgång</th>
                  ${match.players.map(p => `<th>${esc(p)}</th>`).join('')}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${match.rounds.map((r, rIdx) => `
                  <tr>
                    <td>Omgång ${rIdx + 1}</td>
                    ${match.players.map((_, pIdx) => {
                      const val = Number(r.scores[pIdx]) || 0;
                      return `
                        <td class="${val > 0 ? 'plump-cell-ok' : (val < 0 ? 'plump-cell-miss' : 'muted')}">
                          ${val > 0 ? '+' + val.toLocaleString('sv-SE') : val.toLocaleString('sv-SE')}
                        </td>
                      `;
                    }).join('')}
                    <td>
                      <button class="btn btn-danger-soft btn-xs" onclick="window.App.deleteCanastaRound('${match.id}', ${rIdx})" title="Ta bort omgång">✕</button>
                    </td>
                  </tr>
                `).join('')}
                <tr class="summary-row">
                  <td>Totalt</td>
                  ${standings.byPlayer.map(p => `<td>${p.score.toLocaleString('sv-SE')} p</td>`).join('')}
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function renderCanastaRulesTab(match, standings) {
    const mode = match.settings?.thresholdMode || '21k';
    const steps = (THRESHOLD_MODES[mode] || THRESHOLD_MODES['21k']).steps;
    const isThree = !match.meta?.isPairs && (match.meta?.originalPlayerCount === 3 || match.players.length === 3);

    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">📖 Regler &amp; Poänglathund</h3>
          <span class="badge badge-primary">4 kortlekar • 8 jokrar</span>
        </div>

        <div class="info-box">
          <h4>1. Giv &amp; "Högen"</h4>
          <ul>
            <li><strong>4 kortlekar + 8 jokrar</strong> används.</li>
            <li>Varje spelare börjar med <strong>15 kort på handen</strong> och <strong>11 kort i sin extra hög</strong> ("högen" / foten).</li>
            <li><strong>Exakt utdelning (+100 p):</strong> Om den som delar ut till 15-högarna eller 11-högarna höftar fram exakt rätt antal kort blir det <strong>+100 poäng</strong>.</li>
            <li>Man får ta upp sin 11-kortshög först när laget/spelaren har <strong>avslutat sin första kanasta</strong>.</li>
            <li><strong>2 spelare:</strong> Spelas var för sig med samma regler som för 4 spelare (minst 7 kort i varje kanasta).</li>
            <li><strong>3 spelare:</strong> Spelas var för sig. Specialregel: det räcker med <strong>5 st 7:or</strong> till 7:or-kanastan!</li>
            <li><strong>4 spelare:</strong> Spelas i 2 par (partners sitter mittemot varandra).</li>
          </ul>
        </div>

        <div class="info-box">
          <h4>2. Öppningskrav (läggas ut första gången i omgången)</h4>
          <p style="margin-bottom:6px;">Poängen i det första utlägget beror på lagets/spelarens totalpoäng före omgången:</p>
          <ul>
            ${[...steps].reverse().map(s => `<li><strong>${App.esc(s.label)}:</strong> minst <strong>${s.req} poäng</strong></li>`).join('')}
          </ul>
          <div style="margin-top:8px; font-size:13px;">
            <strong>Just nu krävs:</strong>
            ${standings.byPlayer.map(p => `<span class="badge badge-primary" style="margin:2px 4px 2px 0;">${App.esc(p.name)}: ${p.openingReq} p</span>`).join('')}
          </div>
        </div>

        <div class="info-box">
          <h4>3. Boken &amp; Kanastor</h4>
          <ul>
            <li><strong>Ren kanasta (utan hjälpkort):</strong> 500 p</li>
            <li><strong>Oren kanasta (max ETT hjälpkort – 2:a eller joker):</strong> 300 p</li>
            <li><strong>Hjälpkort-kanasta (jokrar och 2:or blandat):</strong> 1 500 p</li>
            <li><strong>7:or-kanasta (${isThree ? 'minst 5 st på 3 spelare' : 'minst 7 st'}):</strong> 2 500 p</li>
            <li><strong>Avslut / "Sätta" (göra slut):</strong> +200 p</li>
            <li><strong>Hela Boken (alla fyra ovan + avslut):</strong> <strong>5 000 p</strong> <em>(4 800 p utan avslut)</em></li>
            <li><strong>Viktigt:</strong> Till <em>Boken</em> får man <strong>inte</strong> bygga på extra kort. Kanastor utanför boken får fyllas på med fler kort.</li>
          </ul>
        </div>

        <div class="info-box">
          <h4>4. Kortens värde &amp; Treor</h4>
          <ul>
            <li><strong>Joker:</strong> 50 p</li>
            <li><strong>Ess &amp; 2:a:</strong> 20 p</li>
            <li><strong>8, 9, 10, Kn, D, K:</strong> 10 p</li>
            <li><strong>4, 5, 6, 7:</strong> 5 p</li>
            <li><strong>Röda 3:or:</strong> Dras nytt kort för (<em>inte</em> om de låg i extra 11-högen). Upplagd ger <strong>+100 p</strong>. Kvar på handen vid slut = <strong>−100 p</strong>.</li>
            <li><strong>Svarta 3:or:</strong> Stoppkort i kasthögen. Kvar på handen vid slut = <strong>−100 p</strong>.</li>
          </ul>
        </div>
      </div>
    `;
  }

  Object.assign(App, {
    getCanastaStandings,

    renderCanastaGame(match) {
      const standings = getCanastaStandings(match);
      const target = Number(match.settings?.targetScore) || 21000;
      const leader = standings.ranked[0];
      const targetReached = leader && leader.score >= target;
      const view = App.state.ui.canastaView || 'play';
      const esc = App.esc;

      let html = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">📚 Kanasta (Mål: ${target.toLocaleString('sv-SE')} p)</h2>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-secondary btn-xs" onclick="window.App.openCanastaSettingsModal('${match.id}')">⚙ Inställningar</button>
              <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta</button>
            </div>
          </div>

          ${targetReached ? `
            <div class="alert alert-success flex-between">
              <span>🎉 <strong>${esc(leader.name)}</strong> har nått ${target.toLocaleString('sv-SE')} p (${leader.score.toLocaleString('sv-SE')} p)!</span>
              <button class="btn btn-success btn-sm" onclick="window.App.finishMatch('${match.id}')">Avsluta &amp; spara</button>
            </div>
          ` : ''}

          <div class="leaderboard-grid">
            ${standings.ranked.map(p => `
              <div class="lb-card ${p.rank === 1 && match.rounds.length > 0 ? 'leader' : ''}">
                <div class="lb-top">
                  <span class="lb-name">${p.rank}. ${esc(p.name)}</span>
                  ${p.rank === 1 && match.rounds.length > 0 ? '<span>👑</span>' : ''}
                </div>
                <div class="lb-score num">${p.score.toLocaleString('sv-SE')} p</div>
                <div class="lb-meta">
                  <span class="badge badge-primary" style="font-size:11px;">Öppning: ${p.openingReq} p</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${view === 'play' ? 'active' : ''}" onclick="window.App.setCanastaView('play')">Ny omgång</button>
          <button class="tab-btn ${view === 'table' ? 'active' : ''}" onclick="window.App.setCanastaView('table')">Protokoll (${match.rounds.length})</button>
          <button class="tab-btn ${view === 'rules' ? 'active' : ''}" onclick="window.App.setCanastaView('rules')">📖 Regler</button>
        </div>
      `;

      if (view === 'play') html += renderCanastaRoundForm(match);
      else if (view === 'table') html += renderCanastaProtocolTable(match, standings);
      else html += renderCanastaRulesTab(match, standings);

      return html;
    },

    openStartCanastaModal() {
      const players = App.state.lobbyPlayers;
      if (players.length < 2) return;
      const isTwo = players.length === 2;
      const isThree = players.length === 3;
      const isFour = players.length === 4;
      const combos = isFour ? getPairCombinations(players) : [];
      const curPair = isFour ? combos[pairPresetIndex % 3] : [];

      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">📚 Starta Kanasta</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
        </div>

        ${isTwo ? `
          <div class="alert alert-accent">
            <strong>2 spelare:</strong> Spelas var för sig med samma regler som för 4 spelare (minst <strong>7 kort</strong> i varje kanasta, även 7:orna).
          </div>
        ` : ''}

        ${isThree ? `
          <div class="alert alert-accent">
            <strong>3 spelare:</strong> Alla spelar mot alla. Specialregel aktiverad: det krävs endast <strong>5 st 7:or</strong> till 7:or-kanastan!
          </div>
        ` : ''}

        ${isFour ? `
          <div class="alert alert-accent" style="margin-bottom:10px;">
            <strong>4 spelare:</strong> Spelas alltid i <strong>2 par</strong> (partners sitter mittemot varandra).
          </div>
          <div id="canPairsBox" class="info-box" style="margin-bottom:12px;">
            <label class="field-label" style="font-size:11px; margin-bottom:6px;">
              Välj partner till ${App.esc(players[0])} (Lag 1):
            </label>
            <div class="chip-wrap" style="margin-bottom:10px;">
              ${[
                { pIdx: 1, comboIdx: 1 },
                { pIdx: 2, comboIdx: 0 },
                { pIdx: 3, comboIdx: 2 }
              ].map(opt => {
                const active = (pairPresetIndex % 3) === opt.comboIdx;
                return `
                  <button type="button" class="btn ${active ? 'btn-primary' : 'btn-secondary'} btn-xs"
                    onclick="window.App.selectCanastaPairPreset(${opt.comboIdx})">
                    ${active ? '✓ ' : ''}${App.esc(players[opt.pIdx])}
                  </button>
                `;
              }).join('')}
            </div>
            <div style="font-size:13px; line-height:1.5;">
              <strong>Lag 1:</strong> ${App.esc(curPair[0])}<br>
              <strong>Lag 2:</strong> ${App.esc(curPair[1])}
            </div>
          </div>
        ` : ''}

        <div style="margin-bottom:12px;">
          <label class="field-label">Öppningsgränser (50 / 90 / 120 / 150)</label>
          <select id="canThresholdMode">
            <option value="21k" selected>21 000-gränser (2 500 / 5 000 / 10 000 p)</option>
            <option value="classic">Klassiska gränser (1 500 / 3 000 / 5 000 p)</option>
          </select>
        </div>

        <div style="margin-bottom:14px;">
          <label class="field-label">Målpoäng</label>
          <input type="number" id="canTarget" value="21000" min="1000" step="500" />
        </div>

        <button class="btn btn-primary btn-block" onclick="window.App.startCanastaGame()">Starta Kanasta!</button>
      `);
    },

    selectCanastaPairPreset(idx) {
      pairPresetIndex = idx;
      App.openStartCanastaModal();
    },

    startCanastaGame() {
      const players = App.state.lobbyPlayers;
      const isFour = players.length === 4;
      const isPairs = isFour;
      const competitors = isPairs ? getPairCombinations(players)[pairPresetIndex % 3] : [...players];

      const targetScore = Math.max(1000, Number(document.getElementById('canTarget')?.value) || 21000);
      const thresholdMode = document.getElementById('canThresholdMode')?.value || '21k';

      const match = createCanastaMatch(competitors, { targetScore, thresholdMode }, {
        originalPlayerCount: players.length,
        isPairs
      });

      App.state.ongoingMatches.unshift(match);
      App.state.activeMatchId = match.id;
      App.state.ui.canastaView = 'play';
      App.saveState();
      App.closeModal();
      App.render();
    },

    setCanastaView(v) {
      App.state.ui.canastaView = v;
      App.saveState();
      App.render();
    },

    stepCanastaDraft(idx, field, delta) {
      const d = canastaDraft.players[idx];
      if (!d) return;
      d[field] = Math.max(0, (Number(d[field]) || 0) + delta);
      App.render();
    },

    toggleCanastaFullBook(idx) {
      const d = canastaDraft.players[idx];
      if (!d) return;
      const hasFullBook = d.redCanasta >= 1 && d.blackCanasta >= 1 && d.wildCanasta >= 1 && d.sevensCanasta >= 1;
      if (hasFullBook) {
        d.redCanasta = Math.max(0, d.redCanasta - 1);
        d.blackCanasta = Math.max(0, d.blackCanasta - 1);
        d.wildCanasta = Math.max(0, d.wildCanasta - 1);
        d.sevensCanasta = Math.max(0, d.sevensCanasta - 1);
      } else {
        d.redCanasta = Math.max(1, d.redCanasta);
        d.blackCanasta = Math.max(1, d.blackCanasta);
        d.wildCanasta = Math.max(1, d.wildCanasta);
        d.sevensCanasta = Math.max(1, d.sevensCanasta);
        App.showToast('📚 Hela Boken (+4 800 p) vald!');
      }
      App.render();
    },

    stepCanastaExactDeal(matchId, idx, delta) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      if (!Array.isArray(match.pendingExactDeals) || match.pendingExactDeals.length !== match.players.length) {
        match.pendingExactDeals = Array(match.players.length).fill(0);
      }
      const next = Math.max(0, (Number(match.pendingExactDeals[idx]) || 0) + delta);
      match.pendingExactDeals[idx] = next;
      match.updatedAt = Date.now();
      App.saveState();
      if (delta > 0) {
        App.showToast(`🎯 ${match.players[idx]}: +${next * 100} p för exakt utdelning`);
      }
      App.render();
    },

    toggleCanastaWentOut(idx) {
      const wasOut = canastaDraft.players[idx].wentOut;
      canastaDraft.players.forEach(d => { d.wentOut = false; });
      canastaDraft.players[idx].wentOut = !wasOut;
      App.render();
    },

    inputCanastaField(idx, field, raw) {
      const d = canastaDraft.players[idx];
      if (!d) return;
      d[field] = Math.max(0, parseInt(raw, 10) || 0);
      const match = App.getActiveMatch();
      const calc = calcCanastaDraft(d, getExactDealCount(match, idx));
      const totalEl = document.getElementById(`canastaLiveTotal_${idx}`);
      const breakEl = document.getElementById(`canastaBreakdown_${idx}`);
      if (totalEl) {
        const sign = calc.total >= 0 ? '+' : '';
        totalEl.textContent = `${sign}${calc.total.toLocaleString('sv-SE')} p`;
        totalEl.className = `badge ${calc.total > 0 ? 'badge-success' : (calc.total < 0 ? 'badge-danger' : 'badge-neutral')} num`;
      }
      if (breakEl) {
        breakEl.textContent = formatDraftBreakdown(calc);
      }
    },

    openCanastaCardCalc(pIdx, targetField) {
      cardCalcCounts = { jokers: 0, acesTwos: 0, highCards: 0, lowCards: 0 };
      const isMinus = targetField === 'handCardPts';
      const match = App.getActiveMatch();
      const playerName = match ? match.players[pIdx] : '';

      const renderCalcModal = () => {
        const sum = (cardCalcCounts.jokers * 50) + (cardCalcCounts.acesTwos * 20) + (cardCalcCounts.highCards * 10) + (cardCalcCounts.lowCards * 5);
        App.openModal(`
          <div class="modal-header">
            <h3 class="modal-title">🧮 ${isMinus ? 'Kort på hand (−)' : 'Utlagda kort (+)'} – ${App.esc(playerName)}</h3>
            <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
          </div>
          <p class="muted" style="margin-top:0;">Klicka in antal kort av varje värde (4:or–7:or = 5 p, 8–K = 10 p, Ess/2 = 20 p, Joker = 50 p):</p>

          <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
            ${[
              { key: 'jokers', label: 'Jokrar (50 p)' },
              { key: 'acesTwos', label: 'Ess & 2:or (20 p)' },
              { key: 'highCards', label: '8, 9, 10, Kn, D, K (10 p)' },
              { key: 'lowCards', label: '4, 5, 6, 7 (5 p)' }
            ].map(row => `
              <div class="player-item">
                <strong>${row.label}</strong>
                <div style="display:flex; align-items:center; gap:6px;">
                  <button class="btn btn-secondary btn-xs" onclick="window.App._stepCalc('${row.key}', -1)">−</button>
                  <span class="num" style="min-width:24px; text-align:center; font-weight:800;">${cardCalcCounts[row.key]}</span>
                  <button class="btn btn-secondary btn-xs" onclick="window.App._stepCalc('${row.key}', 1)">+1</button>
                  <button class="btn btn-secondary btn-xs" onclick="window.App._stepCalc('${row.key}', 5)">+5</button>
                </div>
              </div>
            `).join('')}
          </div>

          <button class="btn btn-primary btn-block" onclick="window.App.applyCanastaCardCalc(${pIdx}, '${targetField}')">
            ✓ Använd summa: ${isMinus ? '−' : '+'}${sum} p
          </button>
        `);
      };

      App._stepCalc = (key, delta) => {
        cardCalcCounts[key] = Math.max(0, cardCalcCounts[key] + delta);
        renderCalcModal();
      };

      App.applyCanastaCardCalc = (idx, field) => {
        const sum = (cardCalcCounts.jokers * 50) + (cardCalcCounts.acesTwos * 20) + (cardCalcCounts.highCards * 10) + (cardCalcCounts.lowCards * 5);
        canastaDraft.players[idx][field] = sum;
        App.closeModal();
        App.render();
      };

      renderCalcModal();
    },

    saveCanastaRound(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      ensureCanastaDraft(match);
      const scores = canastaDraft.players.map((d, idx) =>
        calcCanastaDraft(d, getExactDealCount(match, idx)).total
      );
      match.rounds.push({ scores });
      match.pendingExactDeals = Array(match.players.length).fill(0);
      match.updatedAt = Date.now();
      canastaDraft = { matchId: null, players: [] };
      App.saveState();
      App.showToast(`Omgång ${match.rounds.length} sparad!`);
      App.render();
    },

    deleteCanastaRound(matchId, rIdx) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      if (!confirm(`Ta bort Omgång ${rIdx + 1}?`)) return;
      match.rounds.splice(rIdx, 1);
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    openCanastaSettingsModal(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const s = match.settings || {};
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Kanasta – Inställningar</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <div style="margin-bottom:12px;">
          <label class="field-label">Öppningsgränser</label>
          <select id="editCanThreshold">
            <option value="21k" ${(s.thresholdMode || '21k') === '21k' ? 'selected' : ''}>21 000-gränser (2 500 / 5 000 / 10 000 p)</option>
            <option value="classic" ${s.thresholdMode === 'classic' ? 'selected' : ''}>Klassiska gränser (1 500 / 3 000 / 5 000 p)</option>
          </select>
        </div>
        <div style="margin-bottom:14px;">
          <label class="field-label">Målpoäng</label>
          <input type="number" id="editCanTarget" value="${s.targetScore || 21000}" min="1000" step="500" />
        </div>
        <button class="btn btn-primary btn-block" onclick="window.App.saveCanastaSettings('${matchId}')">Spara</button>
      `);
    },

    saveCanastaSettings(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      match.settings.thresholdMode = document.getElementById('editCanThreshold')?.value || '21k';
      match.settings.targetScore = Math.max(1000, Number(document.getElementById('editCanTarget')?.value) || 21000);
      App.saveState();
      App.closeModal();
      App.render();
    }
  });
})(window.App);