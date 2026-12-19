// Server-only: admin access is an allowlist of e-mails in the ADMIN_EMAILS env
// var (comma separated). There is no role model in the auth providers yet.
export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false
  return getAdminEmails().includes(email.trim().toLowerCase())
}
