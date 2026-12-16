export const DUPLICATE_NEWSLETTER_EMAIL_MESSAGE =
  'Este correo ya está suscrito al newsletter.';

export function maskNewsletterEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) {
    return '***';
  }
  const visibleLocal = local.slice(0, 1);
  const dotIdx = domain.lastIndexOf('.');
  const tld = dotIdx > 0 ? domain.slice(dotIdx) : '';
  return `${visibleLocal}***@***${tld}`;
}
