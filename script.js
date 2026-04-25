/* ═══════════════════════════════════════════
   EXPENSE TRACKER V2 — script.js
═══════════════════════════════════════════ */

'use strict';

/* ─── Category config ─────────────────── */
const CAT = {
  Food:     { emoji: '🍔', color: '#f97316' },
  Travel:   { emoji: '✈️', color: '#8b5cf6' },
  Shopping: { emoji: '🛍️', color: '#ec4899' },
  Bills:    { emoji: '💡', color: '#eab308' },
  Other:    { emoji: '📦', color: '#64748b' },
};

/* ─── State ───────────────────────────── */
let income   = 0;
let expenses = [];     // [{ id, name, cost, category, date }]

/* ─── Chart instances ─────────────────── */
let pieChart = null;
let barChart = null;
let activeChartType = 'pie';

/* ─── DOM shortcuts ───────────────────── */
const $  = id => document.getElementById(id);
const el = {
  balVal:       $('balanceVal'),
  incVal:       $('incomeVal'),
  expVal:       $('expenseVal'),
  incBar:       $('incomeBarFill'),
  expBar:       $('expenseBarFill'),
  incInput:     $('incomeInput'),
  expName:      $('expName'),
  expCost:      $('expCost'),
  expCat:       $('expCategory'),
  historyList:  $('historyList'),
  expCount:     $('expCount'),
  feedback:     $('feedback'),
  statusDot:    document.querySelector('.status-dot'),
  statusText:   $('statusText'),
  chartEmpty:   $('chartEmpty'),
  catLegend:    $('catLegend'),
  pieCanvas:    $('pieChart'),
  barCanvas:    $('barChart'),
};

/* ═══════════════════════════════════════════
   INIT
═══════════════════════════════════════════ */
function init() {
  initCharts();
  bindEvents();
  renderAll();
}

/* ═══════════════════════════════════════════
   LOCAL STORAGE
═══════════════════════════════════════════ */
function saveData() {
  localStorage.setItem('et2_data', JSON.stringify({ income, expenses }));
}

function loadData() {
  const raw = localStorage.getItem('et2_data');
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw);
    income   = parsed.income   || 0;
    expenses = parsed.expenses || [];
    return true;
  } catch {
    return false;
  }
}

function clearData() {
  localStorage.removeItem('et2_data');
  income   = 0;
  expenses = [];
}

/* ═══════════════════════════════════════════
   CALCULATIONS
═══════════════════════════════════════════ */
function totalExpense() {
  return expenses.reduce((s, e) => s + e.cost, 0);
}

function balance() {
  return income - totalExpense();
}

/* ═══════════════════════════════════════════
   RENDER ALL
═══════════════════════════════════════════ */
function renderAll() {
  renderCards();
  renderHistory();
  updateCharts();
  updateLegend();
}

/* ── Cards ── */
function renderCards() {
  const tot = totalExpense();
  const bal = balance();

  setValAnimated(el.balVal, bal);
  setValAnimated(el.incVal, income);
  setValAnimated(el.expVal, tot);

  // Progress bars — expense as % of income
  const ratio = income > 0 ? Math.min((tot / income) * 100, 100) : 0;
  el.incBar.style.width = '100%';
  el.expBar.style.width = ratio + '%';

  // Balance color
  el.balVal.style.color = bal < 0 ? 'var(--expense)' : bal > 0 ? 'var(--income)' : '';
}

function setValAnimated(el, value) {
  el.textContent = formatINR(value);
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

/* ── History ── */
function renderHistory() {
  const count = expenses.length;
  el.expCount.textContent = `${count} entr${count === 1 ? 'y' : 'ies'}`;

  if (count === 0) {
    el.historyList.innerHTML = `
      <div class="empty-state" id="emptyState">
        <div class="empty-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
            <rect x="2" y="3" width="20" height="14" rx="2"/>
            <line x1="8" y1="21" x2="16" y2="21"/>
            <line x1="12" y1="17" x2="12" y2="21"/>
          </svg>
        </div>
        <p>No expenses recorded yet.<br/>Add one above to get started.</p>
      </div>`;
    return;
  }

  el.historyList.innerHTML = [...expenses].reverse().map(exp => {
    const cat  = CAT[exp.category] || CAT.Other;
    const date = formatDate(exp.date);
    return `
      <div class="tx-item" data-id="${exp.id}">
        <div class="tx-emoji">${cat.emoji}</div>
        <div class="tx-info">
          <div class="tx-name">${escapeHTML(exp.name)}</div>
          <div class="tx-meta">${exp.category} · ${date}</div>
        </div>
        <div class="tx-cost">−${formatINR(exp.cost)}</div>
        <button class="tx-del" data-id="${exp.id}" title="Remove">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>`;
  }).join('');
}

/* ── Legend ── */
function updateLegend() {
  const catMap = buildCatMap();
  const total  = totalExpense();
  const cats   = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

  if (cats.length === 0) { el.catLegend.innerHTML = ''; return; }

  el.catLegend.innerHTML = cats.map(([name, amount]) => {
    const cfg = CAT[name] || CAT.Other;
    const pct = total > 0 ? ((amount / total) * 100).toFixed(1) : '0.0';
    return `
      <div class="cat-row">
        <span class="cat-dot" style="background:${cfg.color}"></span>
        <span class="cat-name">${cfg.emoji} ${name}</span>
        <div class="cat-bar-bg">
          <div class="cat-bar-fill" style="width:${pct}%;background:${cfg.color}"></div>
        </div>
        <span class="cat-amount">${formatINR(amount)}</span>
        <span class="cat-pct">${pct}%</span>
      </div>`;
  }).join('');
}

/* ═══════════════════════════════════════════
   CHART.JS
═══════════════════════════════════════════ */
const CHART_COLORS = [
  '#f97316','#8b5cf6','#ec4899','#eab308','#64748b',
  '#06b6d4','#10b981','#f43f5e','#a78bfa','#fbbf24',
];

function initCharts() {
  const pieCtx = el.pieCanvas.getContext('2d');
  const barCtx = el.barCanvas.getContext('2d');

  const sharedTooltip = {
    backgroundColor: '#0f172a',
    borderColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    titleColor: '#e2e8f0',
    bodyColor: '#94a3b8',
    padding: 12,
    callbacks: {
      label: ctx => `  ₹${ctx.parsed.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
    }
  };

  pieChart = new Chart(pieCtx, {
    type: 'doughnut',
    data: { labels: [], datasets: [{ data: [], backgroundColor: [], borderColor: '#1e293b', borderWidth: 3, hoverOffset: 10 }] },
    options: {
      cutout: '60%',
      plugins: {
        legend: { display: false },
        tooltip: { ...sharedTooltip }
      },
      animation: { animateRotate: true, duration: 600 }
    }
  });

  barChart = new Chart(barCtx, {
    type: 'bar',
    data: { labels: [], datasets: [{ label: 'Expense (₹)', data: [], backgroundColor: [], borderRadius: 6, borderSkipped: false }] },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: { ...sharedTooltip }
      },
      scales: {
        x: {
          ticks: { color: '#64748b', font: { family: "'Space Mono', monospace", size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        },
        y: {
          ticks: {
            color: '#64748b',
            font: { family: "'Space Mono', monospace", size: 10 },
            callback: v => '₹' + v.toLocaleString('en-IN')
          },
          grid: { color: 'rgba(255,255,255,0.04)' }
        }
      },
      animation: { duration: 500 }
    }
  });
}

function updateCharts() {
  const catMap = buildCatMap();
  const cats   = Object.keys(catMap);
  const vals   = cats.map(k => catMap[k]);
  const colors = cats.map((k, i) => (CAT[k] ? CAT[k].color : CHART_COLORS[i % CHART_COLORS.length]));

  const hasData = cats.length > 0;

  // Toggle empty overlay
  el.chartEmpty.classList.toggle('gone', hasData);

  // PIE
  pieChart.data.labels                     = cats;
  pieChart.data.datasets[0].data           = vals;
  pieChart.data.datasets[0].backgroundColor = colors;
  pieChart.update();

  // BAR
  barChart.data.labels                         = cats;
  barChart.data.datasets[0].data               = vals;
  barChart.data.datasets[0].backgroundColor    = colors;
  barChart.update();
}

function switchChart(type) {
  activeChartType = type;
  if (type === 'pie') {
    el.pieCanvas.style.display = '';
    el.barCanvas.style.display = 'none';
  } else {
    el.pieCanvas.style.display = 'none';
    el.barCanvas.style.display = '';
  }
}

/* ─── Build category totals ─── */
function buildCatMap() {
  const map = {};
  expenses.forEach(e => {
    map[e.category] = (map[e.category] || 0) + e.cost;
  });
  return map;
}

/* ═══════════════════════════════════════════
   ADD EXPENSE
═══════════════════════════════════════════ */
function addExpense() {
  const name     = el.expName.value.trim();
  const cost     = parseFloat(el.expCost.value);
  const category = el.expCat.value;

  if (!name) {
    flash('Please enter an expense name.', 'err');
    el.expName.focus();
    return;
  }
  if (isNaN(cost) || cost <= 0) {
    flash('Enter a valid positive amount.', 'err');
    el.expCost.focus();
    return;
  }

  const exp = {
    id: Date.now() + Math.random(),
    name,
    cost,
    category,
    date: new Date().toISOString(),
  };

  expenses.push(exp);
  saveData();
  renderAll();

  // Reset expense fields
  el.expName.value = '';
  el.expCost.value = '';
  el.expCat.selectedIndex = 0;

  flash(`Added "${escapeHTML(name)}" — ${formatINR(cost)}`, 'ok');
}

/* ═══════════════════════════════════════════
   SAVE INCOME
═══════════════════════════════════════════ */
function saveIncome() {
  const val = parseFloat(el.incInput.value);
  if (isNaN(val) || val < 0) {
    flash('Enter a valid income amount.', 'err');
    el.incInput.focus();
    return;
  }
  income = val;
  saveData();
  renderCards();
  flash(`Income set to ${formatINR(income)}`, 'ok');
}

/* ═══════════════════════════════════════════
   LOAD
═══════════════════════════════════════════ */
function loadSaved() {
  const ok = loadData();
  if (!ok) {
    setStatus('No saved data found', false);
    return;
  }
  el.incInput.value = income > 0 ? income : '';
  renderAll();
  setStatus('Data loaded successfully', true);
}

/* ═══════════════════════════════════════════
   CLEAR ALL
═══════════════════════════════════════════ */
function clearAll() {
  if (expenses.length === 0 && income === 0) return;
  if (!confirm('Clear ALL saved data? This cannot be undone.')) return;
  clearData();
  el.incInput.value = '';
  renderAll();
  setStatus('Cleared — no data', false);
}

/* ═══════════════════════════════════════════
   REMOVE SINGLE EXPENSE
═══════════════════════════════════════════ */
function removeExpense(id) {
  expenses = expenses.filter(e => String(e.id) !== String(id));
  saveData();
  renderAll();
}

/* ═══════════════════════════════════════════
   BIND EVENTS
═══════════════════════════════════════════ */
function bindEvents() {
  $('loadBtn').addEventListener('click', loadSaved);
  $('saveIncomeBtn').addEventListener('click', saveIncome);
  $('addExpBtn').addEventListener('click', addExpense);
  $('clearBtn').addEventListener('click', clearAll);

  // Enter key shortcuts
  el.incInput.addEventListener('keydown', e => e.key === 'Enter' && saveIncome());
  el.expName.addEventListener('keydown',  e => e.key === 'Enter' && addExpense());
  el.expCost.addEventListener('keydown',  e => e.key === 'Enter' && addExpense());

  // Delete expense (delegation)
  el.historyList.addEventListener('click', e => {
    const btn = e.target.closest('.tx-del');
    if (btn) removeExpense(btn.dataset.id);
  });

  // Chart toggle tabs
  document.querySelectorAll('.ctab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ctab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      switchChart(tab.dataset.chart);
    });
  });
}

/* ═══════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════ */
function formatINR(n) {
  return '₹' + Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, m => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[m]));
}

let feedbackTimer;
function flash(msg, type) {
  el.feedback.textContent = type === 'err' ? '✗ ' + msg : '✓ ' + msg;
  el.feedback.className   = 'field-feedback ' + type;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { el.feedback.textContent = ''; el.feedback.className = 'field-feedback'; }, 3500);
}

function setStatus(msg, active) {
  el.statusText.textContent = msg;
  el.statusDot.classList.toggle('active', active);
}

/* ─── Boot ─────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);
