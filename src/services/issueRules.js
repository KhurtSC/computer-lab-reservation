import { PARTS } from '../../public/js/parts.js';
import { ValidationError } from '../utils/errors.js';

export const CATEGORIES = ['hardware', 'software', 'network', 'other'];
export const STATUSES = ['Open', 'In progress', 'Resolved'];
const MIN_LENGTH = 5;
const MAX_LENGTH = 500;

// Returns a clean copy of a new issue report, or throws.
export function validateIssue(input = {}) {
  const computerId = Number(input.computerId);
  const description = String(input.description ?? '').trim();

  if (!Number.isInteger(computerId) || computerId < 1) {
    throw new ValidationError('Choose a computer');
  }
  if (!CATEGORIES.includes(input.category)) {
    throw new ValidationError('Choose a category');
  }
  // A hardware problem must name the part; any other category has none,
  // so a part sent with it is ignored.
  const part = input.category === 'hardware' ? input.part : null;
  if (input.category === 'hardware' && !PARTS.includes(part)) {
    throw new ValidationError('Choose the hardware part');
  }
  if (description.length < MIN_LENGTH || description.length > MAX_LENGTH) {
    throw new ValidationError(
      `Description must be ${MIN_LENGTH} to ${MAX_LENGTH} characters`
    );
  }
  return { computerId, category: input.category, part, description };
}

// A status may only move one step forward.
export function checkStatusChange(current, next) {
  if (STATUSES.indexOf(next) !== STATUSES.indexOf(current) + 1) {
    throw new ValidationError(`Cannot change status from ${current} to ${next}`);
  }
  return next;
}

export function countByStatus(issues) {
  const totals = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const issue of issues) {
    totals[issue.status] += 1;
  }
  return totals;
}