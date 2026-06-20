// ===== DASHBOARD PAGE =====
let dashCharts = {};

function render_dashboard() {
  buildWeeklyTable();
  buildProductivityTrend();
  buildActivityDistribution();
  buildMiniStats();
}

function buildMiniStats() {
  const weekChecks = PT.store.get('week_checks', {});
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  let total = 0, completed = 0, streak = 0, bestDay = { day:'', count:0 };

  const actDefs = PT.store.get('activities_def', []);

  // Count per day
  const dayCount = {};
  days.forEach(d => { dayCount[d] = 0; });

  actDefs.forEach(act => {
    const row = weekChecks[act.id] || {};
    days.forEach(d => {
      total++;
      if (row[d]) { completed++; dayCount[d]++; }
    });
  });

  // Most productive day
  let maxCount = 0;
  days.forEach(d => {
    if (dayCount[d] > maxCount) { maxCount = dayCount[d]; bestDay.day = d; bestDay.count = dayCount[d]; }
  });

  // Streak (consecutive days from Mon with any activity)
  for (let i = 0; i < days.length; i++) {
    if (dayCount[days[i]] > 0) streak++;
    else break;
  }

  const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

  document.getElementById('stat-total-logged').textContent = completed;
  document.getElementById('stat-completion').textContent = rate + '%';
  document.getElementById('stat-best-day').textContent = bestDay.day || '-';
  document.getElementById('stat-streak').textContent = streak + ' days';
}

function buildWeeklyTable() {
  const actDefs = PT.store.get('activities_def', []);
  const weekChecks = PT.store.get('week_checks', {});
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const tbody = document.getElementById('weekly-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (actDefs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px">Belum ada aktivitas. Klik "+ Add New Activity" untuk menambahkan.</td></tr>';
    return;
  }

  actDefs.forEach(act => {
    const row = weekChecks[act.id] || {};
    const checkedCount = days.filter(d => row[d]).length;
    const pct = Math.round((checkedCount / 7) * 100);
    const safeName = act.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');

    const tr = document.createElement('tr');
    tr.id = 'act-row-' + act.id;
    tr.innerHTML =
      '<td>' +
        '<div style="display:flex;align-items:center;gap:8px;min-width:170px">' +
          '<span style="font-weight:500;flex:1">' + act.name + '</span>' +
          '<button ' +
            'onclick="deleteActivity(\'' + act.id + '\', \'' + safeName + '\')" ' +
            'title="Hapus aktivitas" ' +
            'class="delete-act-btn" ' +
          '>&#x2715;</button>' +
        '</div>' +
      '</td>' +
      days.map(d =>
        '<td>' +
          '<div class="custom-check ' + (row[d] ? 'checked' : '') + '" ' +
               'data-act="' + act.id + '" data-day="' + d + '" ' +
               'onclick="toggleCheck(this,\'' + act.id + '\',\'' + d + '\')"></div>' +
        '</td>'
      ).join('') +
      '<td class="check-pct">' + pct + '%</td>';
    tbody.appendChild(tr);
  });
}

// ===== DELETE ACTIVITY =====
function deleteActivity(actId, actName) {
  const row = document.getElementById('act-row-' + actId);
  if (!row || row.dataset.confirming === 'true') return;
  row.dataset.confirming = 'true';

  row.innerHTML =
    '<td colspan="10">' +
      '<div style="display:flex;align-items:center;gap:12px;padding:6px 10px;background:#fff5f5;border-radius:7px;border:1px solid #fca5a5;">' +
        '<span style="font-size:13px;color:#dc2626;font-weight:600;flex:1">' +
          'Hapus <strong>' + actName + '</strong>? Checklist minggu ini ikut terhapus.' +
        '</span>' +
        '<button onclick="confirmDeleteActivity(\'' + actId + '\')" ' +
          'style="background:#dc2626;color:#fff;border:none;border-radius:6px;padding:5px 14px;font-size:12px;font-weight:700;cursor:pointer;font-family:var(--font-main);">' +
          'Hapus' +
        '</button>' +
        '<button onclick="cancelDeleteActivity(\'' + actId + '\')" ' +
          'style="background:var(--bg-main);color:var(--text-secondary);border:1px solid var(--border-color);border-radius:6px;padding:5px 12px;font-size:12px;font-weight:600;cursor:pointer;font-family:var(--font-main);">' +
          'Batal' +
        '</button>' +
      '</div>' +
    '</td>';

  row._cancelTimer = setTimeout(() => cancelDeleteActivity(actId), 5000);
}

function confirmDeleteActivity(actId) {
  const row = document.getElementById('act-row-' + actId);
  if (row && row._cancelTimer) clearTimeout(row._cancelTimer);

  PT.store.update('activities_def', acts => acts.filter(a => a.id !== actId), []);
  PT.store.update('week_checks', checks => { delete checks[actId]; return checks; }, {});

  if (row) {
    row.style.transition = 'opacity 0.25s, transform 0.25s';
    row.style.opacity = '0';
    row.style.transform = 'translateX(-12px)';
    setTimeout(() => {
      buildWeeklyTable();
      buildActivityDistribution();
      buildProductivityTrend();
      buildMiniStats();
    }, 250);
  } else {
    buildWeeklyTable();
    buildActivityDistribution();
    buildProductivityTrend();
    buildMiniStats();
  }
  PT.toast('Aktivitas dihapus');
}

function cancelDeleteActivity(actId) {
  const row = document.getElementById('act-row-' + actId);
  if (!row) return;
  if (row._cancelTimer) clearTimeout(row._cancelTimer);
  delete row.dataset.confirming;
  buildWeeklyTable();
}

function toggleCheck(el, actId, day) {
  const weekChecks = PT.store.update('week_checks', checks => {
    if (!checks[actId]) checks[actId] = {};
    checks[actId][day] = !checks[actId][day];
    return checks;
  }, {});
  const isChecked = weekChecks[actId][day];
  el.classList.toggle('checked', isChecked);

  // Update pct in same row
  const row = el.closest('tr');
  const all = row.querySelectorAll('.custom-check');
  const checked = Array.from(all).filter(c => c.classList.contains('checked')).length;
  const pct = Math.round((checked / 7) * 100);
  row.querySelector('.check-pct').textContent = pct + '%';

  buildProductivityTrend();
  buildMiniStats();
}

function buildProductivityTrend() {
  const actDefs = PT.store.get('activities_def', []);
  const weekChecks = PT.store.get('week_checks', {});
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  const pcts = days.map(day => {
    let done = 0;
    actDefs.forEach(act => {
      const row = weekChecks[act.id] || {};
      if (row[day]) done++;
    });
    return actDefs.length > 0 ? Math.round((done / actDefs.length) * 100) : 0;
  });

  const ctx = document.getElementById('chart-trend');
  if (!ctx) return;
  if (dashCharts.trend) dashCharts.trend.destroy();

  dashCharts.trend = new Chart(ctx, {
    type: 'line',
    data: {
      labels: days,
      datasets: [{
        label: 'Completion %',
        data: pcts,
        borderColor: '#1a3a8f',
        backgroundColor: 'rgba(26,58,143,0.1)',
        borderWidth: 2.5,
        pointBackgroundColor: '#fff',
        pointBorderColor: '#1a3a8f',
        pointBorderWidth: 2.5,
        pointRadius: 5,
        fill: true,
        tension: 0.4,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: {
        backgroundColor: '#0d1f4c', titleFont: { family: 'Outfit' },
        bodyFont: { family: 'Outfit' }, padding: 10,
      }},
      scales: {
        y: {
          min: 0, max: 100,
          ticks: { color: '#9aaccc', font: { family: 'Outfit', size: 11 }, callback: v => v + '%' },
          grid: { color: '#e8ecf5' },
        },
        x: {
          ticks: { color: '#5a6a8a', font: { family: 'Outfit', size: 12 } },
          grid: { display: false }
        }
      }
    }
  });
}

function buildActivityDistribution() {
  const actDefs = PT.store.get('activities_def', []);
  const weekChecks = PT.store.get('week_checks', {});
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  const catCounts = { academic: 0, physical: 0, social: 0, personal: 0 };
  actDefs.forEach(act => {
    const row = weekChecks[act.id] || {};
    const cnt = days.filter(d => row[d]).length;
    if (catCounts[act.category] !== undefined) catCounts[act.category] += cnt;
  });

  const total = Object.values(catCounts).reduce((a, b) => a + b, 0) || 1;
  const labels = ['Academic', 'Physical', 'Social', 'Personal'];
  const values = Object.values(catCounts);
  const colors = ['#1a3a8f', '#2abfbf', '#4f7af8', '#b0c4ef'];

  const ctx = document.getElementById('chart-dist');
  if (!ctx) return;
  if (dashCharts.dist) dashCharts.dist.destroy();

  dashCharts.dist = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data: values, backgroundColor: colors, borderWidth: 2, borderColor: '#fff', hoverOffset: 8 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0d1f4c',
          callbacks: {
            label: ctx => {
              const pct = total > 0 ? Math.round((ctx.parsed / total) * 100) : 0;
              return ` ${ctx.label}: ${pct}%`;
            }
          }
        }
      }
    }
  });

  // Legend
  const legendEl = document.getElementById('dist-legend');
  if (legendEl) {
    legendEl.innerHTML = labels.map((l, i) => {
      const pct = total > 0 ? Math.round((values[i] / total) * 100) : 0;
      return `<div class="legend-item">
        <span class="legend-dot" style="background:${colors[i]}"></span>
        <span class="legend-label">${l}</span>
        <span class="legend-val">${pct}%</span>
      </div>`;
    }).join('');
  }
}

// ===== ADD NEW ACTIVITY MODAL =====
function openAddActivityModal() {
  document.getElementById('modal-add-activity').classList.add('open');
}

function closeAddActivityModal() {
  document.getElementById('modal-add-activity').classList.remove('open');
}

function saveNewActivity() {
  const name = document.getElementById('new-act-name').value.trim();
  const cat = document.getElementById('new-act-cat').value;
  if (!name) { PT.toast('Please enter activity name'); return; }

  PT.store.update('activities_def', acts => {
    acts.push({ id: PT.uid(), name, category: cat });
    return acts;
  }, []);

  // Init week checks for this activity
  PT.store.update('week_checks', checks => {
    const actDefs = PT.store.get('activities_def', []);
    const lastAct = actDefs[actDefs.length - 1];
    checks[lastAct.id] = { Mon:false, Tue:false, Wed:false, Thu:false, Fri:false, Sat:false, Sun:false };
    return checks;
  }, {});

  document.getElementById('new-act-name').value = '';
  closeAddActivityModal();
  PT.toast('✅ Activity added!');
  buildWeeklyTable();
  buildActivityDistribution();
  buildMiniStats();
}
