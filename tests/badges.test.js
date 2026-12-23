import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeBadges, stageNeed, weeklyTarget, STAGES, mergeSeen, newBadges, seenEntry } from '../js/badges.js';
import { addDays } from '../js/dates.js';

const T = '2026-12-23';
const H = (id, extra = {}) => ({ id, name: id, schedule: 'daily', start_day: '2026-10-01', created_at: '2026-10-01T08:00:00Z', archived: false, ...extra });
const days = (from, n, step = 1) => Array.from({ length: n }, (_, i) => addDays(from, i * step));
const logs = (id, list, status = 'done') => list.map((day) => ({ habit_id: id, day, status }));

test('Stufen messen Zeit am Ziel: täglich braucht mehr Male als 2× pro Woche', () => {
  const duo = H('Duolingo');
  const sport = H('Sport', { schedule: 'per_week', schedule_count: 2 });
  const monat = H('Fenster', { schedule: 'per_month', schedule_count: 2 });
  assert.equal(weeklyTarget(duo), 7);
  assert.deepEqual(STAGES.map((s) => stageNeed(duo, s)), [14, 28, 56, 112, 182, 364]);
  assert.deepEqual(STAGES.map((s) => stageNeed(sport, s)), [4, 8, 16, 32, 52, 104]);
  assert.deepEqual(STAGES.map((s) => stageNeed(H('Gym', { schedule: 'weekdays', schedule_days: [1, 3, 5] }), s)), [6, 12, 24, 48, 78, 156]);
  assert.equal(stageNeed(monat, STAGES[0]), 1, '2× im Monat: Keim nach einem Mal (2 Wochen × 0,46)');
});

test('Wachsen, Drangeblieben, Mini-Held, Erstmals – rückwirkend mit Datum', () => {
  const duo = H('Duolingo');
  const sport = H('Sport', { schedule: 'per_week', schedule_count: 2 });
  const duoDays = days('2026-10-01', 60); // bis 29.11.
  const sportDays = days('2026-10-05', 10, 3); // 10 Mal
  const S = {
    habits: [duo, sport],
    logs: [...logs('Duolingo', duoDays.slice(0, 50)), ...logs('Duolingo', duoDays.slice(50), 'mini'), ...logs('Sport', sportDays)],
    pauses: [{ habit_id: null, start_day: '2026-11-04', end_day: '2026-11-08', created_at: '2026-11-09T09:00:00Z' }],
    workouts: [], strength: [], plans: []
  };
  const { earned, next } = computeBadges(S, T);
  const by = (id) => earned.find((b) => b.id === id);
  assert.deepEqual(by('grow:Duolingo:zweig'), { id: 'grow:Duolingo:zweig', group: 'grow', icon: 'zweig', title: 'Duolingo · Zweig', sub: '56 Mal geschafft', day: duoDays[55] });
  assert.equal(by('grow:Duolingo:baum'), undefined);
  assert.ok(by('grow:Sport:spross') && !by('grow:Sport:zweig'), 'Sport 10× bei 2/Woche = Spross');
  assert.equal(by('mini:10').day, duoDays[59]);
  assert.equal(by('first:habit').day, '2026-10-01');
  assert.equal(by('first:pause').day, '2026-11-09');
  assert.ok(by('first:goal'), 'Wochenziel Sport mindestens einmal (2 in einer Woche)');
  assert.equal(by('total:100'), undefined, '70 Treffer');
  // Als Nächstes: am nächsten dran zuerst
  assert.deepEqual(next.map((n) => n.label), ['100 Mal drangeblieben', 'Sport → Zweig', 'Duolingo → Baum'], '70/100, 10/16, 60/112');
  assert.equal(next[1].sub, 'noch 6× · 10 von 16');
});

test('Heute zählt erst, wenn voll – und volle Tage sind eine Summe, keine Serie', () => {
  const a = H('A', { start_day: '2026-12-20' });
  const S = { habits: [a], logs: logs('A', ['2026-12-20', '2026-12-22']), pauses: [], workouts: [], strength: [], plans: [] };
  const { earned } = computeBadges(S, '2026-12-22');
  assert.equal(earned.find((b) => b.id === 'first:fullday').day, '2026-12-20', 'Lücke am 21. nimmt nichts weg');
});

test('Training: Trainingstage aus Uhr und Krafttraining, ohne Gehen, ohne Doppeltes', () => {
  const w = (day, category) => ({ day, category, start_at: `${day}T07:00:00Z`, end_at: `${day}T07:45:00Z`, duration_min: 45 });
  const S = {
    habits: [], logs: [], pauses: [], plans: [],
    workouts: [...days('2026-10-01', 9).map((d) => w(d, 16)), w('2026-10-20', 1)],
    strength: [{ day: '2026-10-05', exercises: [] }, { day: '2026-10-15', exercises: [] }]
  };
  const { earned, next } = computeBadges(S, T);
  assert.equal(earned.find((b) => b.id === 'train:10').day, '2026-10-15', '9 Tage Uhr + 15.10. von Hand; Gehen zählt nicht');
  assert.equal(next.find((n) => n.id === 'train:25').sub, 'noch 15 · 10 von 25');
});

test('Gesehenes bleibt, auch wenn die Gewohnheit weg ist; Neues wird erkannt', () => {
  const earned = [{ id: 'grow:A:keim', group: 'grow', icon: 'keim', title: 'A · Keim', sub: '14 Mal', day: '2026-11-01' }];
  const seen = [seenEntry(earned[0]), { id: 'grow:Alt:spross', title: 'Alt · Spross', sub: '28 Mal', icon: 'spross', day: '2026-10-20' }];
  const all = mergeSeen(earned, seen);
  assert.deepEqual(all.map((b) => b.id), ['grow:Alt:spross', 'grow:A:keim']);
  assert.deepEqual(newBadges([...earned, { id: 'total:100', day: '2026-12-01' }], seen).map((b) => b.id), ['total:100']);
  assert.equal(newBadges(earned, null).length, 1, 'noch nie gesehen = alles neu');
});
