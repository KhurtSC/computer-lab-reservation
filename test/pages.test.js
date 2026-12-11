import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { HOME, PAGES, nextPageFor, pageName } from '../public/js/pages.js';

describe('pageName', () => {
  test('accepts a page name with or without .html or a leading slash', () => {
    assert.equal(pageName('staff.html'), 'staff.html');
    assert.equal(pageName('staff'), 'staff.html');
    assert.equal(pageName('/staff-reservations'), 'staff-reservations.html');
  });

  test('rejects anything that could point to another website or folder', () => {
    for (const value of ['https://evil.example', '//evil.example', '../secret.html', 'js/api.js', 'Staff.html', 'a b']) {
      assert.equal(pageName(value), null, value);
    }
  });

  test('boundary: empty, missing and the bare root are not pages', () => {
    assert.equal(pageName(''), null);
    assert.equal(pageName(null), null);
    assert.equal(pageName(undefined), null);
    assert.equal(pageName('/'), null);
  });
});

describe('nextPageFor', () => {
  test('returns to the page the user wanted when their role may use it', () => {
    assert.equal(nextPageFor('staff.html', 'staff'), 'staff.html');
    assert.equal(nextPageFor('student.html', 'student'), 'student.html');
    assert.equal(nextPageFor('index.html', 'student'), 'index.html'); // public page
  });

  test("sends the user to their own home page instead of the other role's page", () => {
    assert.equal(nextPageFor('staff-reservations.html', 'student'), HOME.student);
    assert.equal(nextPageFor('reservations.html', 'staff'), HOME.staff);
  });

  test('boundary: with no ?next= page, each role goes to its home page', () => {
    assert.equal(nextPageFor(null, 'student'), 'reservations.html');
    assert.equal(nextPageFor('', 'staff'), 'staff-reservations.html');
  });

  test('every home page belongs to its own role', () => {
    for (const [role, page] of Object.entries(HOME)) assert.equal(PAGES[page].role, role);
  });
});
