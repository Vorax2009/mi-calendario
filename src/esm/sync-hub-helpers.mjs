/**
 * Utilidades puras de sincronización bidireccional (ES Module).
 * Equivalente modular de js/14a-sync-hub-helpers.js.
 */

export function isValidSyncId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_.:-]{1,80}$/.test(id);
}

export function mergeByIdWithTimestamp(localArr, remoteArr, deletedMap) {
  const del = deletedMap || {};
  const map = new Map();
  (Array.isArray(localArr) ? localArr : []).forEach((it) => {
    if (it && it.id && !del[it.id]) map.set(it.id, it);
  });
  (Array.isArray(remoteArr) ? remoteArr : []).forEach((rit) => {
    if (!rit || !rit.id || del[rit.id]) return;
    const lit = map.get(rit.id);
    if (!lit || Number(rit.updatedAt || 0) > Number(lit.updatedAt || 0)) {
      map.set(rit.id, rit);
    }
  });
  return Array.from(map.values());
}

export function genOneTimeInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let a = '';
  let b = '';
  for (let i = 0; i < 4; i++) a += chars[Math.floor(Math.random() * chars.length)];
  for (let i = 0; i < 4; i++) b += chars[Math.floor(Math.random() * chars.length)];
  return `INV-${a}-${b}`;
}
