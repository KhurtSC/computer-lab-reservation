import { PART_GROUPS, partLabel } from './parts.js';

// The browser sends the login cookie by itself.
export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

// '2026-12-13T05:42:10.123Z' -> 'Dec 13, 2026, 1:42 PM' in Philippine time (no seconds, 12-hour clock).
export function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-US', {
    timeZone: 'Asia/Manila',
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

// Adds the hardware parts to a <select>, in groups (Input devices, Output devices...).
export function addPartOptions(select) {
  for (const group of PART_GROUPS) {
    const optgroup = document.createElement('optgroup');
    optgroup.label = group.label;
    optgroup.append(...group.parts.map(([value, label]) => new Option(label, value)));
    select.append(optgroup);
  }
}

// One issue as a list item: computer, category, part and status, then the description.
// Buttons go in the item's .actions box (staff.js adds them).
export function describe(issue) {
  const item = document.createElement('li');
  item.dataset.status = issue.status; // styles.css uses this for the status colors

  const main = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = issue.computerName;
  const meta = document.createElement('div');
  meta.className = 'meta';
  const category = document.createElement('span');
  category.className = 'chip';
  category.textContent = issue.category;
  meta.append(category);
  if (issue.part) {
    const part = document.createElement('span');
    part.className = 'chip part';
    part.textContent = partLabel(issue.part);
    meta.append(part);
  }
  if (issue.createdAt) {
    const reported = document.createElement('time');
    reported.className = 'reported';
    reported.dateTime = issue.createdAt;
    reported.textContent = `Reported ${formatDateTime(issue.createdAt)}`;
    meta.append(reported);
  }
  const text = document.createElement('p');
  text.textContent = issue.description;
  main.append(title, meta, text);

  const status = document.createElement('span');
  status.className = 'status';
  status.textContent = issue.status;

  const actions = document.createElement('div');
  actions.className = 'actions';

  item.append(main, status, actions);
  return item;
}
