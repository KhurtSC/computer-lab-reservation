import { api, describe } from './api.js';
import { requirePage } from './session.js';

await requirePage('staff');

const NEXT_STATUS = { Open: 'In progress', 'In progress': 'Resolved' };
const totals = document.querySelector('#totals');
const state = document.querySelector('#state');
const list = document.querySelector('#issues');

function addButton(item, label, action) {
  const button = document.createElement('button');
  button.textContent = label;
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
  item.append(button);
}

function toItem(issue) {
  const item = describe(issue);
  const url = `/api/issues/${issue.id}`;
  const status = NEXT_STATUS[issue.status];
  if (status) {
    addButton(item, `Mark ${status}`, () =>
      api(url, { method: 'PUT', body: { status } }));
  }
  addButton(item, 'Delete', async () => {
    if (confirm('Delete this issue?')) {
      await api(url, { method: 'DELETE' });
    }
  });
  return item;
}

async function loadIssues() {
  state.textContent = 'Loading…';
  try {
    const issues = await api('/api/issues');
    const counts = await api('/api/issues/summary');
    totals.textContent = Object.entries(counts)
      .map(([status, count]) => `${status}: ${count}`)
      .join(' | ');
    list.replaceChildren(...issues.map(toItem));
    state.textContent = issues.length ? '' : 'No issues reported.';
  } catch (error) {
    state.textContent = error.message;
  }
}

loadIssues();