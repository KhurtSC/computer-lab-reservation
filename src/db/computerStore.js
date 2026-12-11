// The 40 lab computers: 2 labs of 20. The seed script saves this list in the
// database, and the tests use it directly.
const LABS = 2;
const COMPUTERS_PER_LAB = 20;

export const sampleComputers = Array.from(
  { length: LABS * COMPUTERS_PER_LAB },
  (_, index) => {
    const lab = Math.floor(index / COMPUTERS_PER_LAB) + 1;
    const number = String((index % COMPUTERS_PER_LAB) + 1).padStart(2, '0');
    return { id: index + 1, name: `Lab ${lab} - PC ${number}` };
  }
);

export async function listComputers() {
  return sampleComputers;
}

// The PostgreSQL version. pool is the shared pg pool; tests pass a fake one.
export function createPgComputerStore(pool) {
  return {
    async listComputers() {
      const { rows } = await pool.query('SELECT id, name FROM computers ORDER BY id');
      return rows;
    },
  };
}
