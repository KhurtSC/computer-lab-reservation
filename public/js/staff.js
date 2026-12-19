import { addPartOptions, api, describe, formatDateTime } from './api.js';
import { confirmDialog, makeTrashButton } from './confirm.js';
import { buildCsv, categoryLabel, countByPart, manilaTimestamp, reportFileName } from './issueReport.js';
import { partLabel } from './parts.js';
import { requirePage } from './session.js';

await requirePage('staff');

const NEXT_STATUS = { Open: 'In progress', 'In progress': 'Resolved' };
const state = document.querySelector('#state');
const list = document.querySelector('#issues');

function addButton(item, label, action, className = '') {
  const button = document.createElement('button');
  button.textContent = label;
  button.className = className;
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await action();
      await loadIssues();
    } catch (error) {
      state.textContent = error.message;
      button.disabled = false;
    }
  });
  (item.querySelector('.actions') ?? item).append(button);
  return button;
}

function toItem(issue) {
  const item = describe(issue);
  const url = `/api/issues/${issue.id}`;
  const status = NEXT_STATUS[issue.status];
  if (status) {
    addButton(item, `Mark ${status}`, () =>
      api(url, { method: 'PUT', body: { status } }), 'primary');
  }
  const remove = addButton(item, 'Delete', async () => {
    const yes = await confirmDialog({
      title: 'Delete this issue?',
      message: 'The report will be removed for everyone. This cannot be undone.',
      detail: `${issue.computerName} · ${issue.description}`,
      confirmLabel: 'Delete issue',
    });
    if (yes) {
      await api(url, { method: 'DELETE' });
    }
  });
  makeTrashButton(remove, 'Delete issue');
  return item;
}

// ---- Tabs: Open, In progress, Resolved ----

const tabs = [...document.querySelectorAll('[role="tab"]')];
const panel = document.querySelector('#panel');
const EMPTY = {
  Open: 'No open issues',
  'In progress': 'No issues in progress',
  Resolved: 'No resolved issues',
};
let issues = [];    // the last list from the server, newest first
let current = 'Open';

// '#in-progress' -> 'In progress', so a reload keeps the same tab.
function statusFromHash() {
  const tab = tabs.find((t) => `#${t.id.replace('tab-', '')}` === location.hash);
  return tab ? tab.dataset.status : 'Open';
}

function showTab(status, { focus = false } = {}) {
  current = status;
  for (const tab of tabs) {
    const selected = tab.dataset.status === status;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected) {
      panel.setAttribute('aria-labelledby', tab.id);
      if (focus) tab.focus();
      history.replaceState(null, '', `#${tab.id.replace('tab-', '')}`);
    }
  }
  render();
}

// ---- Date and time filter ----
// The lab is in the Philippines (UTC+8, no daylight saving), so "today" and the
// custom range are read as Philippine time, whatever the computer's own time zone is.

const range = document.querySelector('#range');
const customRange = document.querySelector('#custom-range');
const from = document.querySelector('#from');
const to = document.querySelector('#to');
const DAY = 24 * 60 * 60 * 1000;
const manila = (local) => Date.parse(`${local}+08:00`); // '2026-12-13T09:30' -> time in ms

// [start, end] in ms; null means no limit on that side.
function period() {
  const now = Date.now();
  switch (range.value) {
    case 'today': {
      const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Manila' });
      return [manila(`${today}T00:00`), null];
    }
    case '7': return [now - 7 * DAY, null];
    case '30': return [now - 30 * DAY, null];
    case 'custom': return [
      from.value ? manila(from.value) : null,
      to.value ? manila(to.value) + 59999 : null, // include the whole "to" minute
    ];
    default: return [null, null];
  }
}

function inPeriod(issue) {
  const [start, end] = period();
  const time = Date.parse(issue.createdAt);
  return (start === null || time >= start) && (end === null || time <= end);
}

range.addEventListener('change', () => {
  customRange.hidden = range.value !== 'custom';
  if (range.value === 'custom') from.focus();
  render();
});
from.addEventListener('input', () => { to.min = from.value; render(); });
to.addEventListener('input', () => { from.max = to.value; render(); });
document.querySelector('#clear-range').addEventListener('click', () => {
  from.value = '';
  to.value = '';
  from.max = '';
  to.min = '';
  range.value = 'all';
  customRange.hidden = true;
  render();
});

// ---- Part filter ----

const partFilter = document.querySelector('#part-filter');
addPartOptions(partFilter);
partFilter.addEventListener('change', () => render());

function inPart(issue) {
  if (partFilter.value === 'all') return true;
  if (partFilter.value === 'none') return !issue.part;
  return issue.part === partFilter.value;
}

// ---- Showing the list ----

let shown = []; // what is on screen now; the CSV and the printed report use the same list
const shownCount = document.querySelector('#shown-count');

function render() {
  const matching = issues.filter((issue) => inPeriod(issue) && inPart(issue));
  for (const tab of tabs) {
    tab.querySelector('.count').textContent = matching.filter((i) => i.status === tab.dataset.status).length;
  }
  shown = matching.filter((issue) => issue.status === current);
  list.replaceChildren(...shown.map(toItem));
  const byTime = range.value !== 'all';
  const byPart = partFilter.value !== 'all';
  const where = byTime && byPart ? ' for these filters' : byTime ? ' in this time range' : byPart ? ' for this part' : '';
  state.textContent = shown.length ? '' : `${EMPTY[current]}${where}.`;
  shownCount.textContent = `${shown.length} ${current.toLowerCase()} issue${shown.length === 1 ? '' : 's'}`;
  for (const button of [downloadCsv, savePdf]) button.disabled = !shown.length;
}

for (const tab of tabs) {
  tab.addEventListener('click', () => showTab(tab.dataset.status));
  // Left and right arrow keys move between tabs, as screen reader users expect.
  tab.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
    showTab(next.dataset.status, { focus: true });
  });
}

async function loadIssues() {
  if (!issues.length) state.textContent = 'Loading…';
  try {
    const all = await api('/api/issues');
    // Newest first; issues reported at the same moment keep their id order.
    issues = all.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id - b.id);
    render();
  } catch (error) {
    state.textContent = error.message;
  }
}

// ---- Download: CSV, and a printed report for "Save as PDF" ----
// Both use exactly the issues on screen: the open tab, the time range and the part.

const downloadCsv = document.querySelector('#download-csv');
const savePdf = document.querySelector('#save-pdf');
const printReport = document.querySelector('#print-report');

downloadCsv.addEventListener('click', () => {
  const file = new Blob([buildCsv(shown)], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = reportFileName();
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

// The filters in words, for the top of the printed report.
function filterText() {
  let time = range.selectedOptions[0].textContent;
  if (range.value === 'custom') {
    const when = (value) => (value ? formatDateTime(`${value}:00+08:00`) : 'any time');
    time = `${when(from.value)} to ${when(to.value)}`;
  }
  return [
    ['Status', current],
    ['Reported', time],
    ['Part', partFilter.selectedOptions[0].textContent],
  ];
}

function cell(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text; // plain text, so a description cannot add HTML
  return element;
}

// Fills the hidden report. Runs for the button and for Ctrl+P, so a print is never empty.
function fillPrintReport() {
  const heading = cell('h1', 'Lab issues report');
  const generated = cell('p', `Computer Laboratory · Made ${formatDateTime(new Date().toISOString())} (Philippine time)`);
  generated.className = 'generated';

  const filters = document.createElement('dl');
  for (const [term, value] of [...filterText(), ['Issues', String(shown.length)]]) {
    filters.append(cell('dt', term), cell('dd', value));
  }

  const parts = countByPart(shown);
  const byPart = cell('p', parts.length
    ? `By part: ${parts.map(([label, count]) => `${label} ${count}`).join(' · ')}`
    : 'By part: none of these issues names a hardware part.');
  byPart.className = 'by-part';

  const table = document.createElement('table');
  const head = document.createElement('tr');
  head.append(...['ID', 'Computer', 'Category', 'Part', 'Description', 'Status', 'Reported'].map((text) => cell('th', text)));
  table.createTHead().append(head);
  const body = table.createTBody();
  for (const issue of shown) {
    const row = document.createElement('tr');
    row.append(
      cell('td', issue.id),
      cell('td', issue.computerName),
      cell('td', categoryLabel(issue.category)),
      cell('td', partLabel(issue.part) || '—'),
      cell('td', issue.description),
      cell('td', issue.status),
      cell('td', manilaTimestamp(issue.createdAt)),
    );
    body.append(row);
  }
  printReport.replaceChildren(heading, generated, filters, byPart, table);
}

// The browser suggests the page title as the PDF's file name.
const pageTitle = document.title;
window.addEventListener('beforeprint', () => {
  fillPrintReport();
  document.title = reportFileName(new Date(), 'pdf').replace(/\.pdf$/, '');
});
window.addEventListener('afterprint', () => { document.title = pageTitle; });
savePdf.addEventListener('click', () => window.print());

showTab(statusFromHash());
loadIssues();
