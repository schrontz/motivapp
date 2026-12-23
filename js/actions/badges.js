// Aktionen: Abzeichen – gesehen merken (dann ist die Feier vorbei, Verdientes bleibt gespeichert).

import * as db from '../db.js';
import { S, render, persist, go } from '../core.js';
import { today } from '../dates.js';
import { badgeState, hasBadgeSchema } from '../views/badges.js';
import { seenEntry } from '../badges.js';

function markSeen() {
  if (!hasBadgeSchema(S)) return null;
  const st = badgeState(S, today());
  const prev = Array.isArray(S.profile.badges_seen) ? S.profile.badges_seen : [];
  const ids = new Set(prev.map((x) => x.id));
  const next = [...prev, ...st.earned.filter((b) => !ids.has(b.id)).map(seenEntry)];
  S.profile.badges_seen = next;
  return persist(() => db.updateProfile(S.profile.id, { badges_seen: next }));
}

export const clicks = {
  'badge-ok': () => { const p = markSeen(); render(); return p; },
  'badge-open': () => { const p = markSeen(); go('#/abzeichen'); return p; }
};
