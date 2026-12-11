// The x- headers are the temporary login. Remove them when real login exists.
export async function api(path, role, { method = 'GET', body } = {}) {
  const response = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': role === 'staff' ? '100' : '1',
      'x-role': role,
    },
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