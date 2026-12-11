// Made-up people for npm run seed: students have ids 1 to 20, lab staff 21 to 40.
import { hashPassword } from '../utils/passwords.js';

const STUDENTS = [
  'Ana Reyes', 'Ben Santos', 'Carla Cruz', 'Diego Ramos', 'Ella Garcia',
  'Felix Torres', 'Gina Flores', 'Hugo Rivera', 'Iris Mendoza', 'Joel Castro',
  'Karen Aquino', 'Leo Navarro', 'Mia Salazar', 'Nico Pascual', 'Olive Soriano',
  'Paolo Vargas', 'Queenie Lim', 'Rico Domingo', 'Sara Velasco', 'Tomas Ocampo',
];
const STAFF = [
  'Alma Bautista', 'Bruno Valdez', 'Celia Marquez', 'Dante Robles', 'Elsa Corpuz',
  'Fred Lozano', 'Grace Tolentino', 'Henry Abad', 'Ines Padilla', 'Jaime Roxas',
  'Katrina Sison', 'Lito Manalo', 'Mona Ferrer', 'Noel Espino', 'Opal Cabrera',
  'Pedro Galang', 'Rosa Jimenez', 'Samuel Ignacio', 'Tina Legaspi', 'Victor Yap',
];

// 'student01', 'student02'... and 'staff01', 'staff02'...
const toUsers = (names, role, firstId) =>
  names.map((fullName, index) => ({
    id: firstId + index,
    fullName,
    username: role + String(index + 1).padStart(2, '0'),
    role,
  }));

export const sampleUsers = [
  ...toUsers(STUDENTS, 'student', 1),
  ...toUsers(STAFF, 'staff', STUDENTS.length + 1),
];

// Safe to run again: existing accounts only get the current SEED_PASSWORD.
export async function seedAccounts(pool, password) {
  for (const { id, fullName, username, role } of sampleUsers) {
    await pool.query(
      `INSERT INTO users (id, full_name, username, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [id, fullName, username, await hashPassword(password), role]
    );
  }
}
