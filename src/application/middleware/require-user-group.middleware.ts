import type { RequestHandler } from 'express';

export enum EUserGroup {
  ADMIN = 'ADMIN',
  BACKOFFICE = 'BACKOFFICE',
}

const GROUPS_HEADER = 'x-user-groups';

/**
 * Checks the groups announced by the caller in a comma-separated header.
 * The header has to be set by a trusted gateway: this is not authentication.
 */
export function requireUserGroup(...allowed: EUserGroup[]): RequestHandler {
  return (req, res, next) => {
    const header = req.get(GROUPS_HEADER);
    if (!header) {
      res.status(400).json({ error: `Missing ${GROUPS_HEADER} header` });
      return;
    }
    const groups = header.split(',').map((group) => group.trim().toUpperCase());
    if (!allowed.some((group) => groups.includes(group))) {
      res.status(403).json({ error: 'Group not allowed' });
      return;
    }
    next();
  };
}
