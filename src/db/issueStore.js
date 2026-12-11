// Temporary in-memory data. The database version will keep these function names.
let issues = [];
let nextId = 1;

export async function listIssues() {
  return issues;
}

export async function findIssue(id) {
  return issues.find((issue) => issue.id === id);
}

export async function createIssue(data) {
  const issue = {
    id: nextId++,
    ...data,
    status: 'Open',
    createdAt: new Date().toISOString(),
  };
  issues.push(issue);
  return issue;
}

export async function updateStatus(id, status) {
  const issue = await findIssue(id);
  issue.status = status;
  return issue;
}

export async function deleteIssue(id) {
  issues = issues.filter((issue) => issue.id !== id);
}