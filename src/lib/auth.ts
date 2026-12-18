import crypto from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

export const SESSION_COOKIE_NAME = 'zeta_sfa_session';
const SESSION_SECRET = process.env.SESSION_SECRET || 'zeta-sfa-dev-secret-change-in-prod';

export type UserRole = 'ADMIN' | 'MANAGER' | 'SALES';

export interface SessionUser {
  id: string;
  code: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSessionToken(userId: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payload = Buffer.from(JSON.stringify({ userId, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function parseSessionToken(token: string): { userId: string } | null {
  try {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    if (sig !== expectedSig) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.userId || !data.exp || Date.now() > data.exp) return null;
    return { userId: data.userId };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    const parsed = parseSessionToken(token);
    if (!parsed) return null;
    const user = await prisma.user.findUnique({
      where: { id: parsed.userId },
      select: {
        id: true,
        code: true,
        name: true,
        email: true,
        department: true,
        role: true,
        active: true,
      },
    });
    if (!user || !user.active) return null;
    return {
      id: user.id,
      code: user.code,
      name: user.name,
      email: user.email,
      department: user.department,
      role: (user.role as UserRole) || 'SALES',
    };
  } catch {
    return null;
  }
}

export function canDeleteRecords(role?: string | null): boolean {
  return role === 'ADMIN' || role === 'MANAGER';
}

export function canManageUsers(role?: string | null): boolean {
  return role === 'ADMIN';
}
