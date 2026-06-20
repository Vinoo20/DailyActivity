// ===== GOALS PAGE =====

function render_goals() {
    renderGoalsList();
}

function renderGoalsList() {
    const goals = PT.store.get('goals', []);
    const container = document.getElementById('goals-list');
    if (!container) return;
    container.innerHTML = '';

    if (goals.length === 0) {
        container.innerHTML = `
      <div style="text-align:center;padding:40px;color:var(--text-muted)">
        <div style="font-size:48px;margin-bottom:12px">🎯</div>
        <div style="font-size:15px;font-weight:600">No goals yet</div>
        <div style="font-size:13px;margin-top:4px">Click "+ Add Goal" to get started</div>
      </div>`;
        return;
    }

    goals.forEach(g => {
                const pct = Math.min(100, Math.round((g.current / g.target) * 100));
                const catColors = { academic: '#1a3a8f', physical: '#2abfbf', social: '#4f7af8', personal: '#b0c4ef' };
                const color = catColors[g.category] || '#1a3a8f';
                const deadlineStr = g.deadline ? new Date(g.deadline + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

                container.innerHTML += `
      <div class="goal-card" id="gcard-${g.id}">
        <div class="goal-header">
          <div>
            <div class="goal-name">${g.name}</div>
            <div class="goal-meta">
              <span class="badge badge-${g.category}">${g.category}</span>
              ${deadlineStr ? `&nbsp;· Deadline: ${deadlineStr}` : ''}
            </div>
          </div>
          <div style="text-align:right">
            <div class="goal-pct">${pct}%</div>
            <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono)">${g.current}/${g.target} ${g.unit}</div>
          </div>
        </div>
        <div class="progress-bar-wrap" style="height:10px">
          <div class="progress-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,${color},${color}aa)"></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap">
          <input type="number" class="form-input" style="width:100px;flex-shrink:0;padding:6px 10px;font-size:13px"
                 id="progress-input-${g.id}" placeholder="New value" min="0" max="${g.target}" value="${g.current}">
          <button class="btn btn-primary" style="padding:7px 14px;font-size:13px"
                  onclick="updateGoalProgress('${g.id}')">Update</button>
          <button onclick="deleteGoal('${g.id}')" 
                  style="margin-left:auto;background:none;border:1px solid #dde3f0;border-radius:7px;padding:7px 12px;cursor:pointer;font-size:12px;color:var(--text-secondary)">Delete</button>
        </div>
      </div>
    `;
  });
}

function updateGoalProgress(id) {
  const input = document.getElementById('progress-input-' + id);
  if (!input) return;
  const newVal = parseInt(input.value);
  if (isNaN(newVal)) { PT.toast('Please enter a valid number'); return; }

  PT.store.update('goals', goals => {
    const g = goals.find(g => g.id === id);
    if (g) g.current = Math.min(g.target, Math.max(0, newVal));
    return goals;
  }, []);

  renderGoalsList();
  PT.toast('🎯 Goal updated!');
}

function deleteGoal(id) {
  if (!confirm('Delete this goal?')) return;
  PT.store.update('goals', goals => goals.filter(g => g.id !== id), []);
  renderGoalsList();
  PT.toast('🗑️ Goal deleted');
}

// ===== Add Goal Modal =====
function openAddGoalModal() {
  document.getElementById('modal-add-goal').classList.add('open');
}

function closeAddGoalModal() {
  document.getElementById('modal-add-goal').classList.remove('open');
}

function saveNewGoal() {
  const name = document.getElementById('goal-name').value.trim();
  const target = parseInt(document.getElementById('goal-target').value);
  const unit = document.getElementById('goal-unit').value.trim() || 'sessions';
  const deadline = document.getElementById('goal-deadline').value;
  const category = document.getElementById('goal-category').value;

  if (!name) { PT.toast('Please enter a goal name'); return; }
  if (!target || target <= 0) { PT.toast('Please enter a valid target'); return; }

  PT.store.update('goals', goals => {
    goals.push({ id: PT.uid(), name, target, current: 0, unit, deadline, category });
    return goals;
  }, []);

  ['goal-name','goal-target','goal-unit','goal-deadline'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  closeAddGoalModal();
  PT.toast('🎯 Goal added!');
  renderGoalsList();
}