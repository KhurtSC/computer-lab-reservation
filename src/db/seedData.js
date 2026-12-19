// The sample data for npm run seed. All people are made up.
import { hashPassword } from '../utils/passwords.js';
import { db } from './database.js';
import { seedReservations } from './seedReservations.js';

const SAMPLE_PASSWORD = 'LabSample2026'; // also in the README, for testing
const LABS = 2;
const PER_LAB = 20;

const STUDENT_NAMES = [
  'Althea Reyes', 'Benjie Santos', 'Carla Mendoza', 'Dante Villanueva', 'Elisa Navarro',
  'Francis Aquino', 'Gemma Salazar', 'Harold Pineda', 'Iris Domingo', 'Jomar Castillo',
  'Katrina Flores', 'Lorenzo Bautista', 'Mika Soriano', 'Nathan Ocampo', 'Olivia Ramos',
  'Paolo Ignacio', 'Queenie Torres', 'Rafael Mercado', 'Sofia Alcantara', 'Tristan Lim',
];

const STAFF_NAMES = [
  'Amelia Cordero', 'Bernard Escobar', 'Cecilia Fajardo', 'Dominic Gatchalian', 'Esther Hizon',
  'Felix Jacinto', 'Gloria Katigbak', 'Hector Lagman', 'Imelda Manalo', 'Julius Natividad',
  'Karen Orosa', 'Leandro Pascual', 'Marissa Quizon', 'Nestor Roxas', 'Ofelia Sison',
  'Patrick Tolentino', 'Rowena Umali', 'Samuel Valdez', 'Teresa Yulo', 'Victor Zamora',
];

// 'student01', 'student02'...
const makeUsers = (names, role, firstId) =>
  names.map((fullName, index) => ({
    id: firstId + index,
    username: `${role}${String(index + 1).padStart(2, '0')}`,
    fullName,
    role,
  }));

// Students have ids 1 to 20, because seedReservations.js uses them. Staff have 21 to 40.
export const sampleUsers = [
  ...makeUsers(STUDENT_NAMES, 'student', 1),
  ...makeUsers(STAFF_NAMES, 'staff', 21),
];

// [category, description, status, part]. Only hardware issues have a part.
const ISSUES = [
  ['hardware', 'The computer does not turn on.', 'Open', 'system-unit'],
  ['hardware', 'The monitor has a green line on the left side.', 'In progress', 'monitor'],
  ['software', 'The word processor closes when I save a file.', 'Resolved'],
  ['network', 'No internet connection since this morning.', 'Open'],
  ['hardware', 'The space bar is stuck.', 'Resolved', 'keyboard'],
  ['software', 'The code editor is not installed.', 'In progress'],
  ['other', 'The chair at this desk is broken.', 'Open'],
  ['network', 'The network cable is loose and keeps disconnecting.', 'Open'],
  ['hardware', 'The mouse does not move the pointer.', 'Resolved', 'mouse'],
  ['software', 'The computer asks for an update every few minutes.', 'Open'],
  ['hardware', 'The fan is very loud and the case feels hot.', 'In progress', 'fans'],
  ['network', 'Web pages load very slowly on this computer.', 'Open'],
  ['software', 'The browser opens with many unwanted tabs.', 'Resolved'],
  ['hardware', 'The front USB ports do not detect a flash drive.', 'Open', 'usb-ports'],
  ['other', 'The power outlet near this desk is loose.', 'In progress'],
  ['software', 'The date and time are wrong after every restart.', 'Open'],
  ['hardware', 'The headphone jack has no sound.', 'Open', 'audio-jack'],
  ['network', 'The shared class folder cannot be opened.', 'Resolved'],
  ['software', 'The spreadsheet program shows a license error.', 'Open'],
  ['other', 'The label with the computer number is missing.', 'Resolved'],
];

export const sampleIssues = ISSUES.map(([category, description, status, part = null], index) => ({
  studentId: index + 1,
  computerId: index * 2 + 1,
  category,
  part,
  description,
  status,
}));

// 'Lab 1 - PC 01' to 'Lab 2 - PC 20', with ids 1 to 40. The tests use this too.
export function addComputers() {
  const insert = db.prepare('INSERT INTO computers (name) VALUES (?)');
  for (let lab = 1; lab <= LABS; lab += 1) {
    for (let number = 1; number <= PER_LAB; number += 1) {
      insert.run(`Lab ${lab} - PC ${String(number).padStart(2, '0')}`);
    }
  }
}

const count = (table, where = '1 = 1') =>
  db.prepare(`SELECT count(*) AS total FROM ${table} WHERE ${where}`).get().total;

export function countRecords() {
  return {
    students: count('users', "role = 'student'"),
    staff: count('users', "role = 'staff'"),
    computers: count('computers'),
    reservations: count('reservations'),
    issues: count('issues'),
  };
}

// Returns false, and changes nothing, when the database already has users.
export async function seed() {
  if (count('users') > 0) return false;
  // Every sample account has the same password, so one hash is enough.
  const passwordHash = await hashPassword(SAMPLE_PASSWORD);

  db.exec('BEGIN'); // if one step fails, nothing is saved
  try {
    const insertUser = db.prepare(
      'INSERT INTO users (id, username, full_name, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    );
    for (const { id, username, fullName, role } of sampleUsers) {
      insertUser.run(id, username, fullName, passwordHash, role);
    }

    addComputers();

    const insertIssue = db.prepare(
      `INSERT INTO issues (student_id, computer_id, category, part, description, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const { studentId, computerId, category, part, description, status } of sampleIssues) {
      insertIssue.run(studentId, computerId, category, part, description, status);
    }

    await seedReservations();
    db.exec('COMMIT');
    return true;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
