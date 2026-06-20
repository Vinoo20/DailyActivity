// ===== PROTRACKER - Data Store & Utilities =====
// Uses localStorage to persist data across sessions

const PT = {

  // ===== DATA STORE =====
  store: {
    get(key, fallback = null) {
      try {
        const v = localStorage.getItem('pt_' + key);
        return v !== null ? JSON.parse(v) : fallback;
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('pt_' + key, JSON.stringify(value)); } catch {}
    },
    update(key, fn, fallback = null) {
      const v = this.get(key, fallback);
      const updated = fn(v);
      this.set(key, updated);
      return updated;
    }
  },

  // ===== SEED DATA (first run) =====
  seed() {
    if (this.store.get('seeded')) return;

    // Activities definition
    this.store.set('activities_def', [
      { id: 'a1', name: 'Study Coding (Python)', category: 'academic' },
      { id: 'a2', name: 'Read Textbook (Ch. 3)', category: 'physical' },
      { id: 'a3', name: 'Complete Lab Report', category: 'physical' },
      { id: 'a4', name: 'Practice Presentation', category: 'academic' },
      { id: 'a5', name: 'Gym Session', category: 'physical' },
      { id: 'a6', name: 'Project Meeting', category: 'personal' },
      { id: 'a7', name: 'Social Time', category: 'social' },
      { id: 'a8', name: 'Relaxing/Hobbies', category: 'personal' },
    ]);

    // Weekly checklist (Mon=0 ... Sun=6)
    const weekData = {};
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const checks = {
      'a1': [1,0,0,1,0,0,0],
      'a2': [0,1,0,0,1,0,0],
      'a3': [0,0,0,1,0,0,0],
      'a4': [1,0,0,1,0,0,0],
      'a5': [1,0,0,0,0,0,0],
      'a6': [0,0,0,1,0,0,0],
      'a7': [0,0,1,0,0,0,0],
      'a8': [1,0,0,0,1,0,0],
    };
    for (const [id, arr] of Object.entries(checks)) {
      weekData[id] = {};
      days.forEach((d, i) => { weekData[id][d] = !!arr[i]; });
    }
    this.store.set('week_checks', weekData);

    // Daily log entries (today)
    const today = this.todayStr();
    const logs = {};
    logs[today] = [
      { id: this.uid(), actId: 'a1', name: 'Study Coding (Python)', category: 'academic', start: '08:00', end: '12:00', note: 'Completed Ch.3 Quiz' },
      { id: this.uid(), actId: 'a2', name: 'Read Textbook (Ch. 3)', category: 'physical', start: '14:00', end: '15:00', note: 'Completed Ch.3 Quiz' },
      { id: this.uid(), actId: 'a4', name: 'Practice Presentation', category: 'academic', start: '16:30', end: '17:30', note: 'Prepared Slides' },
      { id: this.uid(), actId: 'a7', name: 'Social Time', category: 'social', start: '19:00', end: '20:30', note: 'Completed Slides' },
    ];
    this.store.set('daily_logs', logs);

    // Mood & notes
    this.store.set('daily_mood', { [today]: { mood: '😊', note: 'Productive day!' } });

    // Goals
    this.store.set('goals', [
      { id: 'g1', name: 'Learn Python', target: 100, current: 75, unit: 'sessions', deadline: '2023-12-31', category: 'academic' },
      { id: 'g2', name: 'Complete Project X', target: 100, current: 45, unit: 'tasks', deadline: '2023-11-30', category: 'academic' },
      { id: 'g3', name: 'Read 2 Books', target: 2, current: 1, unit: 'books', deadline: '2023-12-15', category: 'personal' },
      { id: 'g4', name: 'Gym Consistency', target: 20, current: 12, unit: 'sessions', deadline: '2023-12-31', category: 'physical' },
    ]);

    this.store.set('seeded', true);
  },

  // ===== HELPERS =====
  uid() { return Math.random().toString(36).slice(2, 9); },

  todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  },

  formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  },

  timeToMinutes(t) {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  },

  minutesToTime(m) {
    return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
  },

  durationHours(start, end) {
    return (this.timeToMinutes(end) - this.timeToMinutes(start)) / 60;
  },

  getCategoryColor(cat) {
    const map = {
      academic: '#1a3a8f',
      physical: '#2abfbf',
      social: '#4f7af8',
      personal: '#b0c4ef',
    };
    return map[cat] || '#999';
  },

  // ===== TOAST =====
  toast(msg) {
    let t = document.getElementById('global-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'global-toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2200);
  },

  // ===== NAVIGATION =====
  navigate(page) {
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
    document.querySelectorAll('.page-section').forEach(el => {
      el.classList.toggle('hidden', el.id !== 'page-' + page);
    });
    if (window['render_' + page]) window['render_' + page]();
  },
};

// Init on load
document.addEventListener('DOMContentLoaded', () => {
  PT.seed();
  // Set up nav
  document.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', () => PT.navigate(el.dataset.page));
  });
  // Default page
  PT.navigate('dashboard');
});
