// Passwords are never stored. Only a salted scrypt hash is, as "salt:hash" in hex.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt); // the callback version, turned into a promise
const SALT_BYTES = 16;
const HASH_BYTES = 64;

// The random salt gives two people with the same password different hashes.
export async function hashPassword(password) {
  const salt = randomBytes(SALT_BYTES).toString('hex');
  const hash = await scryptAsync(password, salt, HASH_BYTES);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = await scryptAsync(password, salt, expected.length);
  return timingSafeEqual(actual, expected); // takes the same time, right or wrong
}
