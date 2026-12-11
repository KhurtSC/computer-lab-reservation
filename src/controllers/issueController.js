import { listComputers } from '../db/computerStore.js';
import * as store from '../db/issueStore.js';
import {
  validateIssue,
  checkStatusChange,
  countByStatus,
} from '../services/issueRules.js';
import { HttpError, ValidationError } from '../utils/errors.js';
import { issueEvents } from '../utils/issueEvents.js';

async function findOr404(id) {
  // Ids are whole numbers, so anything else cannot exist.
  const issue = /^\d{1,9}$/.test(id) && (await store.findIssue(Number(id)));
  if (!issue) throw new HttpError(404, 'Issue not found');
  return issue;
}

async function checkComputerExists(id) {
  const computers = await listComputers();
  if (!computers.some((computer) => computer.id === id)) {
    throw new ValidationError('That computer does not exist');
  }
}

export async function list(req, res) {
  const issues = await store.listIssues();
  const isStaff = req.user.role === 'staff';
  res.json(issues.filter((issue) => isStaff || issue.studentId === req.user.id));
}

export async function show(req, res) {
  const issue = await findOr404(req.params.id);
  if (req.user.role !== 'staff' && issue.studentId !== req.user.id) {
    throw new HttpError(403, 'Not allowed');
  }
  res.json(issue);
}

export async function create(req, res) {
  const data = validateIssue(req.body);
  await checkComputerExists(data.computerId);
  const issue = await store.createIssue({ ...data, studentId: req.user.id });
  issueEvents.emit('created', issue);
  res.status(201).json(issue);
}

export async function update(req, res) {
  const issue = await findOr404(req.params.id);
  const status = checkStatusChange(issue.status, req.body?.status);
  res.json(await store.updateStatus(issue.id, status));
}

export async function remove(req, res) {
  const issue = await findOr404(req.params.id);
  await store.deleteIssue(issue.id);
  res.status(204).end();
}

export async function summary(req, res) {
  res.json(countByStatus(await store.listIssues()));
}