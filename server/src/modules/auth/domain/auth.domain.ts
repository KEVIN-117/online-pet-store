import { createHash, randomBytes, randomUUID } from 'crypto';

export const INVALID_CREDENTIALS_MESSAGE =
  'Las credenciales no coinciden con nuestros registros.';
export const DUPLICATE_EMAIL_MESSAGE = 'Este correo ya está registrado.';

export function generateOpaqueRefreshToken(): string {
  return randomBytes(32).toString('hex');
}

export function generateTokenFamilyId(): string {
  return randomUUID();
}

export function hashRefreshToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export function maskEmailForAudit(email: string): string {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.indexOf('@');
  if (atIndex <= 0) {
    return '***';
  }
  const local = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);
  const visibleLocal = local.slice(0, 1);
  const domainParts = domain.split('.');
  const tld =
    domainParts.length > 1 ? `.${domainParts[domainParts.length - 1]}` : '';
  return `${visibleLocal}***@***${tld}`;
}
