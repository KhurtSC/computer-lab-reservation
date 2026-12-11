// Which pages need an account, and who they are for.
// The browser (session.js, auth.js) and the server (src/middleware/pageGuard.js) both read this file.
export const PAGES = {
  'reservations.html': { role: 'student', title: 'My reservations' },
  'student.html': { role: 'student', title: 'Report an issue' },
  'staff-reservations.html': { role: 'staff', title: 'All reservations' },
  'staff.html': { role: 'staff', title: 'Lab issues' },
};

// Where each role goes after logging in when there is no ?next= page.
export const HOME = { student: 'reservations.html', staff: 'staff-reservations.html' };

export const ROLE_NAMES = { student: 'students', staff: 'lab staff' };
export const ROLE_LABELS = { student: 'a student', staff: 'lab staff' };

// "staff", "/staff", "staff.html" -> "staff.html". Anything that is not a simple page name -> null.
export function pageName(path) {
  const name = String(path ?? '').replace(/^\//, '');
  if (!/^[a-z-]+(\.html)?$/.test(name)) return null;
  return name.endsWith('.html') ? name : `${name}.html`;
}

// Where to go after logging in. next is the ?next= value, already checked by pageName.
// Only go back to the page they wanted if their role may use it; otherwise a student who
// clicked "All reservations" would land on a staff-only page.
export function nextPageFor(next, role) {
  if (!next) return HOME[role];
  if (PAGES[next] && PAGES[next].role !== role) return HOME[role];
  return next;
}
