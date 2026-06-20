// ===== DAILY LOG PAGE =====
let currentLogDate = PT.todayStr ? PT.todayStr() : new Date().toISOString().slice(0,10);

function render_dailylog() {
  currentLogDate = PT.todayStr();
  document.getElementById('log-date-display').textContent = formatDateNice(currentLogDate);
  renderTimeline();
  renderMoodSection();
  renderGoalsProgress();
}

function formatDateNice(str) {
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function renderTimeline() {
  const logs = PT.store.get('daily_logs', {});
  const dayLogs = (logs[currentLogDate] || []).sort((a,b) => PT.timeToMinutes(a.start) - PT.timeToMinutes(b.start));
  const grid = document.getElementById('timeline-grid');
  if (!grid) return;
  grid.innerHTML = '';

  // Current time line
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nowTop = nowMin * (44 / 60); // 44px per hour

  for (let h = 0; h < 24; h++) {
    const row = document.createElement('div');
    row.className = 'time-row';
    row.style.minHeight = '44px';
    row.id = `hour-${h}`;

    const label = document.createElement('div');
    label.className = 'time-label';
    label.textContent = String(h).padStart(2,'0') + ':00';

    const slot = document.createElement('div');
    slot.className = 'time-slot';

    // Draw activities that start in this hour
    dayLogs.forEach(log => {
      const startH = parseInt(log.start.split(':')[0]);
      const startMin = PT.timeToMinutes(log.start);
      const endMin = PT.timeToMinutes(log.end);
      const durationMin = endMin - startMin;

      if (startH === h) {
        const block = document.createElement('div');
        block.className = `activity-block block-${log.category}`;
        const offsetMin = startMin - h * 60;
        block.style.top = (offsetMin * 44 / 60) + 'px';
        block.style.height = (durationMin * 44 / 60) + 'px';
        block.innerHTML = `
          <div style="font-weight:700">${log.name}</div>
          <div class="block-time">${log.start} - ${log.end}</div>
          ${log.note ? `<div class="block-note">${log.note}</div>` : ''}
          <button onclick="deleteLogEntry('${log.id}')" style="position:absolute;top:6px;right:6px;background:rgba(255,255,255,0.2);border:none;border-radius:4px;color:#fff;cursor:pointer;font-size:12px;padding:2px 6px;">✕</button>
        `;
        slot.appendChild(block);
      }
    });

    row.appendChild(label);
    row.appendChild(slot);
    grid.appendChild(row);
  }

  // Current time line
  const currentLine = document.createElement('div');
  currentLine.className = 'current-time-line';
  currentLine.style.top = nowTop + 'px';
  grid.style.position = 'relative';
  grid.appendChild(currentLine);

  // Scroll to current hour
  const currentHourEl = document.getElementById('hour-' + (now.getHours() > 2 ? now.getHours() - 2 : 0));
  if (currentHourEl) {
    setTimeout(() => currentHourEl.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }
}

function deleteLogEntry(id) {
  PT.store.update('daily_logs', logs => {
    if (logs[currentLogDate]) {
      logs[currentLogDate] = logs[currentLogDate].filter(e => e.id !== id);
    }
    return logs;
  }, {});
  renderTimeline();
  PT.toast('🗑️ Activity removed');
}

function renderMoodSection() {
  const moodData = PT.store.get('daily_mood', {});
  const today = moodData[currentLogDate] || {};

  // Set note
  const noteEl = document.getElementById('daily-note');
  if (noteEl) noteEl.value = today.note || '';

  // Set mood
  if (today.mood) {
    document.querySelectorAll('.mood-emoji-btn').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.mood === today.mood);
    });
  }
}

function selectMood(btn) {
  document.querySelectorAll('.mood-emoji-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  PT.store.update('daily_mood', m => {
    if (!m[currentLogDate]) m[currentLogDate] = {};
    m[currentLogDate].mood = btn.dataset.mood;
    return m;
  }, {});
}

function saveNote() {
  const noteEl = document.getElementById('daily-note');
  if (!noteEl) return;
  PT.store.update('daily_mood', m => {
    if (!m[currentLogDate]) m[currentLogDate] = {};
    m[currentLogDate].note = noteEl.value;
    return m;
  }, {});
  PT.toast('📝 Note saved!');
}

function renderGoalsProgress() {
  const goals = PT.store.get('goals', []);
  const container = document.getElementById('goals-progress-list');
  if (!container) return;
  container.innerHTML = '';

  goals.slice(0, 3).forEach(g => {
    const pct = Math.min(100, Math.round((g.current / g.target) * 100));
    container.innerHTML += `
      <div style="margin-bottom:14px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
          <span style="font-size:13px;font-weight:600;color:var(--text-primary)">${g.name}</span>
          <span style="font-size:14px;font-weight:800;color:var(--accent-secondary);font-family:var(--font-mono)">${pct}%</span>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  });
}

// ===== Add Instant Activity Modal (Daily Log) =====
function openAddInstantModal() {
  document.getElementById('modal-instant-activity').classList.add('open');
  // Populate activity select
  const actDefs = PT.store.get('activities_def', []);
  const sel = document.getElementById('instant-act-select');
  sel.innerHTML = actDefs.map(a => `<option value="${a.id}" data-cat="${a.category}">${a.name}</option>`).join('');
}

function closeAddInstantModal() {
  document.getElementById('modal-instant-activity').classList.remove('open');
}

function saveInstantActivity() {
  const actDefs = PT.store.get('activities_def', []);
  const selEl = document.getElementById('instant-act-select');
  const startEl = document.getElementById('instant-start');
  const endEl = document.getElementById('instant-end');
  const noteEl = document.getElementById('instant-note');

  const actId = selEl.value;
  const act = actDefs.find(a => a.id === actId);
  if (!act) { PT.toast('Select an activity'); return; }

  const start = startEl.value;
  const end = endEl.value;
  if (!start || !end) { PT.toast('Please enter start and end time'); return; }
  if (PT.timeToMinutes(start) >= PT.timeToMinutes(end)) { PT.toast('End time must be after start'); return; }

  const entry = {
    id: PT.uid(),
    actId,
    name: act.name,
    category: act.category,
    start,
    end,
    note: noteEl.value,
  };

  PT.store.update('daily_logs', logs => {
    if (!logs[currentLogDate]) logs[currentLogDate] = [];
    logs[currentLogDate].push(entry);
    return logs;
  }, {});

  // Also check in weekly checklist
  const today = new Date();
  const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dayName = dayNames[today.getDay()];
  PT.store.update('week_checks', checks => {
    if (!checks[actId]) checks[actId] = {};
    checks[actId][dayName] = true;
    return checks;
  }, {});

  closeAddInstantModal();
  startEl.value = ''; endEl.value = ''; noteEl.value = '';
  renderTimeline();
  PT.toast('✅ Activity logged!');
}
