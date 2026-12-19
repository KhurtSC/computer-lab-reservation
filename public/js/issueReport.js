// The downloadable issue report: the CSV file and the totals in the printed (PDF) report.
// No DOM here, so test/issueReport.test.js can run it in Node.
import { PART_GROUPS, partLabel } from './parts.js';

// '2026-12-13T05:42:10.123Z' -> '2026-12-13 13:42', in Philippine time. Sorts correctly in a spreadsheet.
export function manilaTimestamp(iso) {
  return new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Manila' }).slice(0, 16);
}

// 'hardware' -> 'Hardware'
export const categoryLabel = (category) => category.charAt(0).toUpperCase() + category.slice(1);

// One CSV cell. Every cell is quoted, and a quote inside is doubled.
// A cell that starts with = + - @ (or a tab or return) could run as a formula in Excel,
// so it gets a ' in front, which makes the spreadsheet show it as plain text.
export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export const CSV_COLUMNS = ['ID', 'Computer', 'Category', 'Part', 'Description', 'Status', 'Reported'];

// The whole file. Windows line endings and a byte order mark, so Excel opens it with
// the right columns and shows letters like ñ correctly.
export function buildCsv(issues) {
  const rows = issues.map((issue) => [
    issue.id,
    issue.computerName,
    categoryLabel(issue.category),
    partLabel(issue.part),
    issue.description,
    issue.status,
    manilaTimestamp(issue.createdAt),
  ]);
  return `﻿${[CSV_COLUMNS, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

// 'lab-issues-2026-12-19.csv', with today's date in the Philippines.
export function reportFileName(now = new Date(), extension = 'csv') {
  return `lab-issues-${now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Manila' })}.${extension}`;
}

// [['Keyboard', 2], ['Mouse', 1]] in the order of the part list. Issues without a part are not counted.
export function countByPart(issues) {
  const totals = new Map();
  for (const { part } of issues) {
    if (part) totals.set(part, (totals.get(part) ?? 0) + 1);
  }
  return PART_GROUPS.flatMap((group) => group.parts)
    .filter(([value]) => totals.has(value))
    .map(([value, label]) => [label, totals.get(value)]);
}
