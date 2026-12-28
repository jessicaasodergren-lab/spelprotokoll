(function (App) {
  'use strict';

  function createCustomMatch(players, template) {
    const rows = template.mode === 'categories'
      ? template.categories.map(label => ({ label, scores: Array(players.length).fill(null) }))
      : [];
    return {
      id: App.uid(),
      type: 'custom',
      templateId: template.id,
      title: template.name,
      players: [...players],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      settings: {
        mode: template.mode,
        maxRounds: Number(template.maxRounds) || 0,
        winCondition: template.winCondition || 'highest'
      },
      rows
    };
  }

  function getCustomStandings(match) {
    const stats = match.players.map((name, idx) => ({ idx, name, score: 0 }));
    match.rows.forEach(r => {
      match.players.forEach((_, idx) => {
        const v = r.scores[idx];
        if (v !== null && v !== undefined && v !== '') {
          stats[idx].score += Number(v) || 0;
        }
      });
    });
    const dir = match.settings.winCondition === 'lowest' ? 1 : -1;
    const ranked = [...stats].sort((a, b) => (a.score - b.score) * dir);
    let rank = 1;
    ranked.forEach((s, i) => {
      if (i > 0 && s.score !== ranked[i - 1].score) rank = i + 1;
      s.rank = rank;
    });
    return { byPlayer: stats, ranked };
  }

  Object.assign(App, {
    getCustomStandings,

    renderCustomGame(match) {
      const standings = getCustomStandings(match);
      const isRoundsMode = match.settings.mode === 'rounds';
      const maxRounds = Number(match.settings.maxRounds) || 0;
      const canAddRow = isRoundsMode && (maxRounds === 0 || match.rows.length < maxRounds);
      const esc = App.esc;

      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📋 ${esc(match.title)}</h2>
              <span class="muted">${match.settings.winCondition === 'lowest' ? 'Lägst poäng vinner' : 'Högst poäng vinner'}</span>
            </div>
            <button class="btn btn-danger-soft btn-xs" onclick="window.App.confirmFinishEarly('${match.id}')">Avsluta match</button>
          </div>
          <div class="leaderboard-grid">
            ${standings.ranked.map(p => `
              <div class="lb-card ${p.rank === 1 && match.rows.length > 0 ? 'leader' : ''}">
                <div class="lb-top">
                  <span class="lb-name">${p.rank}. ${esc(p.name)}</span>
                  ${p.rank === 1 && match.rows.length > 0 ? '<span>👑</span>' : ''}
                </div>
                <div class="lb-score num">${p.score} p</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Protokoll (tryck på ruta för att ändra)</h3>
            ${canAddRow ? `<button class="btn btn-primary btn-sm" onclick="window.App.addCustomRound('${match.id}')">+ Runda</button>` : ''}
          </div>

          ${match.rows.length === 0 ? `
            <div class="empty-state">
              Tryck på "+ Runda" för att lägga till första rundan.
            </div>
          ` : `
            <div class="table-scroll">
              <table class="proto-table">
                <thead>
                  <tr>
                    <th>Rad</th>
                    ${match.players.map(p => `<th>${esc(p)}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${match.rows.map((r, rIdx) => `
                    <tr>
                      <td>${esc(r.label)}</td>
                      ${match.players.map((_, pIdx) => {
                        const v = r.scores[pIdx];
                        const isEmpty = v === null || v === undefined || v === '';
                        return `
                          <td>
                            <button class="cell-btn ${isEmpty ? 'empty' : ''}" onclick="window.App.openCustomCellModal('${match.id}', ${rIdx}, ${pIdx})">
                              ${isEmpty ? '—' : v}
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

          <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
            ${isRoundsMode && canAddRow ? `<button class="btn btn-secondary" onclick="window.App.openCustomRoundEntryModal('${match.id}')">Fyll i ny runda för alla</button>` : ''}
            <button class="btn btn-success" style="flex:1;" onclick="window.App.finishMatch('${match.id}')">✓ Avsluta & spara match</button>
          </div>
        </div>
      `;
    },

    startCustomGame(templateId) {
      if (App.state.lobbyPlayers.length < 1) return;
      const tpl = App.state.customTemplates.find(t => t.id === templateId);
      if (!tpl) return;
      const match = createCustomMatch(App.state.lobbyPlayers, tpl);
      App.state.ongoingMatches.unshift(match);
      App.state.activeMatchId = match.id;
      App.saveState();
      App.render();
    },

    addCustomRound(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      match.rows.push({
        label: `Runda ${match.rows.length + 1}`,
        scores: Array(match.players.length).fill(null)
      });
      match.updatedAt = Date.now();
      App.saveState();
      App.render();
    },

    openCustomRoundEntryModal(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Ny runda (${match.rows.length + 1})</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
        </div>
        ${match.players.map((p, idx) => `
          <div style="margin-bottom:10px;">
            <label class="field-label">${App.esc(p)}</label>
            <input type="number" id="customRoundP_${idx}" placeholder="0" />
          </div>
        `).join('')}
        <button class="btn btn-primary btn-block" style="margin-top:8px;" onclick="window.App.saveCustomRoundEntry('${matchId}')">Spara runda</button>
      `);
    },

    saveCustomRoundEntry(matchId) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const scores = match.players.map((_, idx) => {
        const v = document.getElementById(`customRoundP_${idx}`).value;
        return v === '' ? 0 : Number(v);
      });
      match.rows.push({ label: `Runda ${match.rows.length + 1}`, scores });
      match.updatedAt = Date.now();
      App.saveState();
      App.closeModal();
      App.render();
    },

    openCustomCellModal(matchId, rIdx, pIdx) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      const cur = match.rows[rIdx].scores[pIdx];
      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${App.esc(match.players[pIdx])} – ${App.esc(match.rows[rIdx].label)}</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Stäng</button>
        </div>
        <label class="field-label">Poäng (negativa tal stöds)</label>
        <input type="number" id="customCellVal" value="${cur !== null && cur !== undefined ? cur : ''}" placeholder="Ange poäng" />
        <div style="display:flex; gap:8px; margin-top:14px;">
          <button class="btn btn-secondary" onclick="window.App.saveCustomCell('${matchId}', ${rIdx}, ${pIdx}, true)">Rensa</button>
          <button class="btn btn-primary" style="flex:1;" onclick="window.App.saveCustomCell('${matchId}', ${rIdx}, ${pIdx}, false)">Spara</button>
        </div>
      `);
    },

    saveCustomCell(matchId, rIdx, pIdx, clear) {
      const match = App.state.ongoingMatches.find(m => m.id === matchId);
      if (!match) return;
      if (clear) {
        match.rows[rIdx].scores[pIdx] = null;
      } else {
        const raw = document.getElementById('customCellVal').value;
        match.rows[rIdx].scores[pIdx] = raw === '' ? null : Number(raw);
      }
      match.updatedAt = Date.now();
      App.saveState();
      App.closeModal();
      App.render();
    },

    openTemplateBuilder(editId) {
      const esc = App.esc;
      const existing = editId ? App.state.customTemplates.find(t => t.id === editId) : null;
      const name = existing ? existing.name : '';
      const mode = existing ? existing.mode : 'rounds';
      const maxRounds = existing ? existing.maxRounds : 0;
      const winCond = existing ? existing.winCondition : 'highest';
      const catsText = existing ? existing.categories.join('\n') : '';

      App.openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${existing ? 'Redigera eget spel' : 'Skapa eget spel'}</h3>
          <button class="btn btn-secondary btn-sm" onclick="window.App.closeModal()">Avbryt</button>
        </div>

        <div style="margin-bottom:12px;">
          <label class="field-label">Spelets namn</label>
          <input type="text" id="tplName" value="${esc(name)}" placeholder="T.ex. 500, Golf, Uno..." />
        </div>

        <div style="margin-bottom:12px;">
          <label class="field-label">Vinstvillkor</label>
          <select id="tplWin">
            <option value="highest" ${winCond === 'highest' ? 'selected' : ''}>Högst poäng vinner</option>
            <option value="lowest" ${winCond === 'lowest' ? 'selected' : ''}>Lägst poäng vinner</option>
          </select>
        </div>

        <div style="margin-bottom:12px;">
          <label class="field-label">Typ av protokoll</label>
          <select id="tplMode" onchange="document.getElementById('tplRoundsBox').style.display = this.value==='rounds'?'block':'none'; document.getElementById('tplCatsBox').style.display = this.value==='categories'?'block':'none';">
            <option value="rounds" ${mode === 'rounds' ? 'selected' : ''}>Runda för runda</option>
            <option value="categories" ${mode === 'categories' ? 'selected' : ''}>Förinställda rader/kategorier</option>
          </select>
        </div>

        <div id="tplRoundsBox" style="margin-bottom:12px; display:${mode === 'rounds' ? 'block' : 'none'};">
          <label class="field-label">Antal rundor (0 = obegränsat)</label>
          <input type="number" id="tplMaxRounds" min="0" value="${maxRounds}" />
        </div>

        <div id="tplCatsBox" style="margin-bottom:12px; display:${mode === 'categories' ? 'block' : 'none'};">
          <label class="field-label">Kategorier / Rader (en per rad eller kommatecken)</label>
          <textarea id="tplCats" rows="5" placeholder="Hål 1&#10;Hål 2&#10;Hål 3">${esc(catsText)}</textarea>
        </div>

        <button class="btn btn-primary btn-block" onclick="window.App.saveTemplate('${editId || ''}')">Spara spelmall</button>
      `);
    },

    saveTemplate(editId) {
      const name = document.getElementById('tplName').value.trim();
      if (!name) {
        App.showToast('Ange ett namn på spelet.');
        return;
      }
      const winCondition = document.getElementById('tplWin').value;
      const mode = document.getElementById('tplMode').value;
      const maxRounds = Math.max(0, parseInt(document.getElementById('tplMaxRounds').value, 10) || 0);
      const rawCats = document.getElementById('tplCats').value;
      const categories = rawCats
        .split(/[\n,]+/)
        .map(s => s.trim())
        .filter(Boolean);

      if (mode === 'categories' && categories.length === 0) {
        App.showToast('Lägg till minst en kategori/rad.');
        return;
      }

      if (editId) {
        const tpl = App.state.customTemplates.find(t => t.id === editId);
        if (tpl) {
          tpl.name = name;
          tpl.winCondition = winCondition;
          tpl.mode = mode;
          tpl.maxRounds = maxRounds;
          tpl.categories = categories;
        }
      } else {
        App.state.customTemplates.push({
          id: App.uid(),
          name,
          winCondition,
          mode,
          maxRounds,
          categories
        });
      }

      App.saveState();
      App.closeModal();
      App.showToast('Spelmall sparad!');
      App.render();
    },

    deleteTemplate(id) {
      if (!confirm('Ta bort denna spelmall?')) return;
      App.state.customTemplates = App.state.customTemplates.filter(t => t.id !== id);
      App.saveState();
      App.render();
    }
  });
})(window.App);
