import type { UserRole } from "~~/utils/auth/roles";

/**
 * Which nav hrefs each role sees. Not listed for a role → hidden when logged in as that role.
 * When not logged in (guest), all main nav links are shown.
 */
const ROLE_NAV_HREFS: Record<UserRole, ReadonlySet<string>> = {
  inspector: new Set(["/", "/traceability", "/disease", "/supply-chain", "/alerts", "/dna"]),
  producer: new Set([
    "/",
    "/traceability",
    "/disease",
    "/marketplace",
    "/farm-center",
    "/supply-chain",
    "/alerts",
    "/dna",
    "/carbon",
  ]),
  distributor: new Set([
    "/",
    "/traceability",
    "/marketplace",
    "/supply-chain",
    "/alerts",
    "/dna",
    "/carbon",
  ]),
  consumer: new Set(["/", "/traceability", "/marketplace", "/dna"]),
};

/**
 * @param role - `undefined` / `null` = guest → show full menu
 */
export function isNavHrefVisibleForRole(href: string, role: UserRole | null | undefined): boolean {
  if (role == null) return true;
  return ROLE_NAV_HREFS[role].has(href);
}
