import * as memoryStore from '../db/computerStore.js';

let store = memoryStore;

// src/server.js calls this to switch from memory to PostgreSQL.
export function setComputerStore(newStore) {
  store = newStore;
}

export async function list(req, res) {
  res.json(await store.listComputers());
}
