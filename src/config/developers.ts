/**
 * Developers whose projects the agency is permitted to promote as an independent channel partner.
 *
 * Add a name ONLY after the owner confirms written permission ("हाँ") for that developer.
 * Text only: no developer logos or project photos. The homepage section stays hidden while empty.
 */
export const PERMITTED_DEVELOPERS: string[] = [];

/** Names that must never be listed on the site, even if added above by mistake. */
const BLOCKED_DEVELOPERS = ['piramal', 'tata', 'godrej', 'vaibhavlaxmi', 'ghp'];

export function listPermittedDevelopers(names: readonly string[] = PERMITTED_DEVELOPERS): string[] {
  return names
    .map((n) => n.trim())
    .filter((n) => n.length > 0 && !BLOCKED_DEVELOPERS.some((b) => n.toLowerCase().includes(b)));
}
