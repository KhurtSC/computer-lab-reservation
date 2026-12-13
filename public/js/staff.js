import { api, describe } from './api.js';
import { confirmDialog, makeTrashButton } from './confirm.js';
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

// ---- Showing the list ----

function render() {
  const inRange = issues.filter(inPeriod);
  for (const tab of tabs) {
    tab.querySelector('.count').textContent = inRange.filter((i) => i.status === tab.dataset.status).length;
  }
  const shown = inRange.filter((issue) => issue.status === current);
  list.replaceChildren(...shown.map(toItem));
  const filtered = range.value !== 'all';
  state.textContent = shown.length ? '' : `${EMPTY[current]}${filtered ? ' in this time range' : ''}.`;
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

showTab(statusFromHash());
loadIssues();
