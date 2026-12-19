import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsv, categoryLabel, countByPart, csvCell, manilaTimestamp, reportFileName,
} from '../public/js/issueReport.js';
import { PARTS, partLabel } from '../public/js/parts.js';

const issue = {
  id: 7, computerName: 'Lab 1 - PC 03', category: 'hardware', part: 'keyboard',
  description: 'The space bar is stuck.', status: 'Open', createdAt: '2026-12-13T05:42:10.123Z',
};

describe('parts', () => {
  test('every part has a label and appears once', () => {
    assert.equal(new Set(PARTS).size, PARTS.length);
    for (const part of PARTS) assert.ok(partLabel(part), part);
  });

  test('includes the input devices and the other hardware', () => {
    for (const part of ['keyboard', 'mouse', 'webcam', 'microphone', 'monitor', 'system-unit', 'usb-ports', 'other-hardware']) {
      assert.ok(PARTS.includes(part), part);
    }
  });

  test('no part, or an unknown one, has an empty label', () => {
    assert.equal(partLabel(null), '');
    assert.equal(partLabel('toaster'), '');
  });
});

describe('csvCell', () => {
  test('quotes every cell and doubles quotes inside', () => {
    assert.equal(csvCell('PC 03'), '"PC 03"');
    assert.equal(csvCell('It says "error"'), '"It says ""error"""');
    assert.equal(csvCell('a, b\nc'), '"a, b\nc"');
  });

  test('a cell that could run as a formula is shown as text', () => {
    for (const text of ['=1+1', '+63 912', '-5', '@SUM(A1)', '\tx']) {
      assert.equal(csvCell(text), `"'${text.replaceAll('"', '""')}"`, text);
    }
  });

  test('boundary: empty values, numbers, and = later in the text', () => {
    assert.equal(csvCell(null), '""');
    assert.equal(csvCell(7), '"7"');
    assert.equal(csvCell('1+1=2'), '"1+1=2"');
  });
});

describe('buildCsv', () => {
  test('a header row, then one row per issue, in Philippine time', () => {
    const csv = buildCsv([issue, { ...issue, id: 8, category: 'software', part: null }]);
    assert.ok(csv.startsWith('﻿'));
    const rows = csv.slice(1).trimEnd().split('\r\n');
    assert.equal(rows[0], '"ID","Computer","Category","Part","Description","Status","Reported"');
    assert.equal(rows[1], '"7","Lab 1 - PC 03","Hardware","Keyboard","The space bar is stuck.","Open","2026-12-13 13:42"');
    assert.equal(rows[2], '"8","Lab 1 - PC 03","Software","","The space bar is stuck.","Open","2026-12-13 13:42"');
  });

  test('boundary: no issues gives only the header', () => {
    assert.equal(buildCsv([]).slice(1).trimEnd().split('\r\n').length, 1);
  });
});

describe('report helpers', () => {
  test('the file name uses the date in the Philippines', () => {
    assert.equal(reportFileName(new Date('2026-12-19T17:00:00Z')), 'lab-issues-2026-12-20.csv');
  });

  test('categoryLabel and manilaTimestamp', () => {
    assert.equal(categoryLabel('network'), 'Network');
    assert.equal(manilaTimestamp('2026-12-31T16:30:00Z'), '2027-01-01 00:30');
  });

  test('countByPart follows the part list and skips issues without a part', () => {
    const issues = [{ part: 'mouse' }, { part: 'keyboard' }, { part: 'mouse' }, { part: null }];
    assert.deepEqual(countByPart(issues), [['Keyboard', 1], ['Mouse', 2]]);
    assert.deepEqual(countByPart([]), []);
  });
});
