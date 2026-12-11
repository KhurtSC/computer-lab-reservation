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

export function describe(issue) {
  const item = document.createElement('li');
  item.dataset.status = issue.status; // styles.css uses this for the colored dot
  const title = document.createElement('strong');
  const text = document.createElement('p');
  title.textContent = `${issue.computerName} · ${issue.category} · ${issue.status}`;
  text.textContent = issue.description;
  item.append(title, text);
  return item;
}