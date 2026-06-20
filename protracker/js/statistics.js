// ===== STATISTICS PAGE =====
let statCharts = {};

function render_statistics() {
  buildStatDonut();
  buildStatBarChart();
  buildTopActivitiesTable();
  buildGoalProgressChart();
  buildStatSummary();
}

function getStatsData() {
  const logs = PT.store.get('daily_logs', {});
  const actDefs = PT.store.get('activities_def', []);
  const allEntries = Object.values(logs).flat();

  // Aggregate hours by category per day (use today's week)
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const catDays = { academic: new Array(7).fill(0), physical: new Array(7).fill(0), social: new Array(7).fill(0), personal: new Array(7).fill(0) };
  const totals = new Array(7).fill(0);

  // Use weekly checks to simulate hours (2h per checked activity)
  const weekChecks = PT.store.get('week_checks', {});
  actDefs.forEach(act => {
    const row = weekChecks[act.id] || {};
    days.forEach((d, i) => {
      if (row[d]) {
        const hrs = 2; // default 2h per activity per day
        catDays[act.category][i] += hrs;
        totals[i] += hrs;
      }
    });
  });

  // Override today with actual log data
  const today = PT.todayStr();
  if (logs[today]) {
    const todayIdx = (new Date().getDay() + 6) % 7; // Mon=0
    catDays.academic[todayIdx] = 0;
    catDays.physical[todayIdx] = 0;
    catDays.social[todayIdx] = 0;
    catDays.personal[todayIdx] = 0;
    totals[todayIdx] = 0;

    logs[today].forEach(e => {
      const h = PT.durationHours(e.start, e.end);
      if (catDays[e.category] !== undefined) catDays[e.category][todayIdx] += h;
      totals[todayIdx] += h;
    });
  }

  // Category totals
  const catTotals = {
    academic: catDays.academic.reduce((a,b)=>a+b,0),
    physical: catDays.physical.reduce((a,b)=>a+b,0),
    social: catDays.social.reduce((a,b)=>a+b,0),
    personal: catDays.personal.reduce((a,b)=>a+b,0),
  };
  const totalHours = Object.values(catTotals).reduce((a,b)=>a+b,0) || 1;

  // Top activities by total duration
  const actHours = {};
  allEntries.forEach(e => {
    if (!actHours[e.name]) actHours[e.name] = { hours: 0, category: e.category };
    actHours[e.name].hours += PT.durationHours(e.start, e.end);
  });

  // Also add from weekly checks
  actDefs.forEach(act => {
    const row = weekChecks[act.id] || {};
    const cnt = days.filter(d => row[d]).length;
    if (!actHours[act.name]) actHours[act.name] = { hours: 0, category: act.category };
    actHours[act.name].hours += cnt * 2; // 2h assumed
  });

  const topActs = Object.entries(actHours)
    .map(([name, data]) => ({ name, hours: Math.round(data.hours * 10) / 10, category: data.category }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 5);

  return { catDays, totals, catTotals, totalHours, topActs, days };
}

function buildStatDonut() {
  const { catTotals, totalHours } = getStatsData();
  const labels = ['Academic', 'Physical', 'Social', 'Personal'];
  const values = [catTotals.academic, catTotals.physical, catTotals.social, catTotals.personal];
  const colors = ['#1a3a8f', '#2abfbf', '#4f7af8', '#b0c4ef'];

  const ctx = document.getElementById('stat-donut-chart');
  if (!ctx) return;
  if (statCharts.donut) statCharts.donut.destroy();

  statCharts.donut = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data: values, backgroundColor: colors, borderWidth: 2, borderColor: '#fff', hoverOffset: 10 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '65%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0d1f4c',
          callbacks: {
            label: ctx => {
              const pct = Math.round((ctx.parsed / totalHours) * 100);
              return ` ${ctx.label}: ${ctx.parsed.toFixed(1)}h (${pct}%)`;
            }
          }
        }
      }
    }
  });

  // Legend
  const legendEl = document.getElementById('stat-donut-legend');
  if (legendEl) {
    legendEl.innerHTML = labels.map((l, i) => {
      const pct = totalHours > 0 ? Math.round((values[i] / totalHours) * 100) : 0;
      return `<div class="legend-item">
        <span class="legend-dot" style="background:${colors[i]}"></span>
        <span class="legend-label">${l} (${l === 'Academic' ? 'Coding, Reading' : l})</span>
        <span class="legend-val">${pct}%</span>
      </div>`;
    }).join('');
  }
}

function buildStatBarChart() {
  const { catDays, totals, days } = getStatsData();
  const ctx = document.getElementById('stat-bar-chart');
  if (!ctx) return;
  if (statCharts.bar) statCharts.bar.destroy();

  statCharts.bar = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: days,
      datasets: [
        { label: 'academic', data: catDays.academic, backgroundColor: '#1a3a8f', borderRadius: 3, stack: 'a' },
        { label: 'physical', data: catDays.physical, backgroundColor: '#2abfbf', borderRadius: 3, stack: 'a' },
        { label: 'social', data: catDays.social, backgroundColor: '#4f7af8', borderRadius: 3, stack: 'a' },
        { label: 'personal', data: catDays.personal, backgroundColor: '#b0c4ef', borderRadius: 3, stack: 'a' },
        { label: 'Total tracked', data: totals, type: 'line', borderColor: '#cccccc', borderWidth: 2, pointRadius: 3, pointBackgroundColor: '#fff', fill: false, tension: 0.4, stack: undefined, yAxisID: 'y' },
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true, position: 'bottom',
          labels: { font: { family: 'Outfit', size: 11 }, padding: 16, boxWidth: 12, boxHeight: 12 }
        },
        tooltip: { mode: 'index', backgroundColor: '#0d1f4c' }
      },
      scales: {
        x: { ticks: { color: '#5a6a8a', font: { family: 'Outfit', size: 11 } }, grid: { display: false } },
        y: { ticks: { color: '#9aaccc', font: { family: 'Outfit', size: 11 } }, grid: { color: '#e8ecf5' }, stacked: true }
      }
    }
  });
}

function buildTopActivitiesTable() {
  const { topActs } = getStatsData();
  const tbody = document.getElementById('top-acts-tbody');
  if (!tbody) return;
  tbody.innerHTML = topActs.map((a, i) => `
    <tr>
      <td style="color:var(--text-muted);font-family:var(--font-mono)">${i+1}</td>
      <td style="font-weight:500">${a.name}</td>
      <td style="font-family:var(--font-mono);font-weight:600">${a.hours.toFixed(1)} hours</td>
      <td><span class="badge badge-${a.category}">${a.category.charAt(0).toUpperCase()+a.category.slice(1)}</span></td>
    </tr>
  `).join('');
}

function buildGoalProgressChart() {
  const goals = PT.store.get('goals', []);
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const ctx = document.getElementById('stat-goal-chart');
  if (!ctx) return;
  if (statCharts.goal) statCharts.goal.destroy();

  // Simulate cumulative progress for each goal over weeks
  const datasets = goals.map((g, i) => {
    const colors = ['#1a3a8f', '#2d5be3', '#4f7af8', '#2abfbf'];
    const pct = Math.min(100, Math.round((g.current / g.target) * 100));
    const progressData = days.map((d, idx) => {
      const base = Math.max(0, pct - 40);
      return Math.min(100, base + Math.round((pct - base) * (idx / 6)));
    });
    return {
      label: g.name,
      data: progressData,
      borderColor: colors[i % colors.length],
      backgroundColor: 'transparent',
      borderWidth: 2.5,
      pointBackgroundColor: '#fff',
      pointBorderColor: colors[i % colors.length],
      pointBorderWidth: 2,
      pointRadius: 4,
      tension: 0.3,
    };
  });

  statCharts.goal = new Chart(ctx, {
    type: 'line',
    data: { labels: days, datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true, position: 'bottom',
          labels: { font: { family: 'Outfit', size: 11 }, padding: 12, boxWidth: 12 }
        },
        tooltip: { backgroundColor: '#0d1f4c' }
      },
      scales: {
        y: {
          min: 0, max: 100,
          ticks: { color: '#9aaccc', font: { family: 'Outfit', size: 11 }, callback: v => v + '%' },
          grid: { color: '#e8ecf5' }
        },
        x: { ticks: { color: '#5a6a8a', font: { family: 'Outfit', size: 11 } }, grid: { display: false } }
      }
    }
  });
}

function buildStatSummary() {
  const logs = PT.store.get('daily_logs', {});
  const weekChecks = PT.store.get('week_checks', {});
  const actDefs = PT.store.get('activities_def', []);
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  // Monthly completion (weekly as proxy)
  let done = 0, total = 0;
  actDefs.forEach(act => {
    const row = weekChecks[act.id] || {};
    days.forEach(d => { total++; if (row[d]) done++; });
  });
  const rate = total > 0 ? Math.round((done / total) * 100) : 0;
  const el1 = document.getElementById('stat-monthly-rate');
  if (el1) el1.textContent = rate + '%';

  // Most consistently logged category
  const catCount = { academic: 0, physical: 0, social: 0, personal: 0 };
  actDefs.forEach(act => {
    const row = weekChecks[act.id] || {};
    const cnt = days.filter(d => row[d]).length;
    if (catCount[act.category] !== undefined) catCount[act.category] += cnt;
  });
  const topCat = Object.entries(catCount).sort((a,b)=>b[1]-a[1])[0];
  const el2 = document.getElementById('stat-top-cat');
  if (el2) el2.textContent = topCat ? topCat[0].charAt(0).toUpperCase() + topCat[0].slice(1) : '-';

  // Average daily focus time
  let totalFocusH = 0, dayCount = 0;
  Object.values(logs).forEach(dayLogs => {
    if (dayLogs.length > 0) {
      dayCount++;
      totalFocusH += dayLogs.reduce((s, e) => s + PT.durationHours(e.start, e.end), 0);
    }
  });
  const avgFocus = dayCount > 0 ? (totalFocusH / dayCount).toFixed(1) : '6.2';
  const el3 = document.getElementById('stat-avg-focus');
  if (el3) el3.textContent = avgFocus + ' hours';

  // Longest deep work session
  let longest = { hours: 0, day: 'Monday' };
  const dayNamesMap = { 1:'Monday', 2:'Tuesday', 3:'Wednesday', 4:'Thursday', 5:'Friday', 6:'Saturday', 0:'Sunday' };
  Object.entries(logs).forEach(([date, dayLogs]) => {
    dayLogs.forEach(e => {
      const h = PT.durationHours(e.start, e.end);
      if (h > longest.hours) {
        const d = new Date(date + 'T00:00:00');
        longest = { hours: h, day: dayNamesMap[d.getDay()] || 'Monday' };
      }
    });
  });
  const el4 = document.getElementById('stat-longest-session');
  if (el4) el4.textContent = (longest.hours > 0 ? longest.hours.toFixed(1) : '4') + ' hours (' + longest.day + ')';
}
