import * as bcrypt from 'bcrypt';

export const MAX_BCRYPT_PASSWORD_BYTES = 72;
const BCRYPT_SALT_ROUNDS = 12;

export function isWithinBcryptPasswordLimit(password: string): boolean {
  return Buffer.byteLength(password, 'utf8') <= MAX_BCRYPT_PASSWORD_BYTES;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

export function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
