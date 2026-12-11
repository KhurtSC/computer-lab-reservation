import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateIssue,
  checkStatusChange,
  countByStatus,
} from '../src/services/issueRules.js';

const report = { computerId: '3', category: 'hardware', description: 'No power' };

describe('validateIssue', () => {
  test('accepts a good report', () => {
    assert.equal(validateIssue(report).computerId, 3);
  });

  test('rejects an unknown category', () => {
    assert.throws(() => validateIssue({ ...report, category: 'food' }), /category/);
  });

  test('accepts 500 characters but not 501', () => {
    validateIssue({ ...report, description: 'a'.repeat(500) });
    assert.throws(
      () => validateIssue({ ...report, description: 'a'.repeat(501) }),
      /Description/
    );
  });
});

describe('checkStatusChange', () => {
  test('moves from Open to In progress', () => {
    assert.equal(checkStatusChange('Open', 'In progress'), 'In progress');
  });

  test('rejects skipping a step', () => {
    assert.throws(() => checkStatusChange('Open', 'Resolved'), /Cannot change/);
  });

  test('rejects moving past Resolved', () => {
    assert.throws(() => checkStatusChange('Resolved', 'Open'), /Cannot change/);
  });
});

describe('countByStatus', () => {
  test('counts each status', () => {
    const issues = [{ status: 'Open' }, { status: 'Open' }, { status: 'Resolved' }];
    assert.deepEqual(countByStatus(issues), {
      Open: 2,
      'In progress': 0,
      Resolved: 1,
    });
  });

  test('rejects a missing list', () => {
    assert.throws(() => countByStatus(null), TypeError);
  });

  test('returns zeros for an empty list', () => {
    assert.equal(countByStatus([]).Open, 0);
  });
});