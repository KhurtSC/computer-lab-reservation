// The login cookie is sent by the browser, so no login details are needed here.
// The role is not used any more. It stays so that every api() call keeps working.
export async function api(path, role, { method = 'GET', body } = {}) {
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
  const title = document.createElement('strong');
  const text = document.createElement('p');
  title.textContent = `Computer ${issue.computerId} · ${issue.category} · ${issue.status}`;
  text.textContent = issue.description;
  item.append(title, text);
  return item;
}