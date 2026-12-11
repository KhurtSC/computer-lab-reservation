import { listComputers } from '../db/computerStore.js';

export async function list(req, res) {
  res.json(await listComputers());
}
