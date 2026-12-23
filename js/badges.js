// Abzeichen (reine Funktionen, testbar). Konzept: claude/abzeichen-konzept.md
//
// Regeln: für immer · nur Wachsendes (Summen, keine Serien, keine Bestwerte, keine Körperwerte) ·
// belohnt wird Tun, nie Nicht-Eintragen (darum nichts zu Rauchen/Alkohol) · Mini zählt · rückwirkend berechnet.
//
// Wachsen je Gewohnheit misst Zeit am Ziel: Jedes Abhaken zählt anteilig zum Wochenziel
// (täglich = 1/7 Woche, 2× pro Woche = 1/2 Woche). So wachsen alle Gewohnheiten gleich schnell,
// wenn man sie so macht, wie man sie sich vorgenommen hat.

import { isHit, indexLogs, todayItems, todayRing, isPeriodic, periodTarget } from './stats.js';
import { addDays, eachDay, weekStart, monthStart } from './dates.js';
import { trainingList } from './auto.js';
import { exerciseHistory, exerciseKey, progress, planStart } from './strength.js';

export const STAGES = [
  { id: 'keim', name: 'Keim', weeks: 2 },
  { id: 'spross', name: 'Spross', weeks: 4 },
  { id: 'zweig', name: 'Zweig', weeks: 8 },
  { id: 'baum', name: 'Baum', weeks: 16 },
  { id: 'hain', name: 'Hain', weeks: 26 },
  { id: 'wald', name: 'Wald', weeks: 52 }
];

const TOTAL = [100, 250, 500, 1000, 2500, 5000];
const FULL = [1, 10, 30, 100, 250];
const MINI = [10, 50, 100, 250];
const GOALS = [1, 10, 25, 50];
const TRAININGS = [10, 25, 50, 100, 250];

// Wie oft pro Woche ist die Gewohnheit gedacht?
export function weeklyTarget(h) {
  if (h.schedule === 'per_week') return periodTarget(h);
  if (h.schedule === 'per_month') return (periodTarget(h) * 12) / 52;
  if (h.schedule === 'weekdays') return Math.max(1, (h.schedule_days || []).length);
  return 7;
}

// Wie viele Male braucht die Stufe? (mindestens 1)
export function stageNeed(h, stage) {
  return Math.max(1, Math.ceil(stage.weeks * weeklyTarget(h) - 1e-9));
}

function hitDaysOf(h, logs) {
  return logs.filter((l) => l.habit_id === h.id && isHit(l)).map((l) => l.day).sort();
}

const fmtN = (n) => n.toLocaleString('de-DE');

// Schwellen über einer sortierten Liste von Tagen: [{ n, day }] für jede erreichte Schwelle
function crossings(days, steps) {
  return steps.filter((n) => days.length >= n).map((n) => ({ n, day: days[n - 1] }));
}
function nextStep(have, steps) {
  const n = steps.find((x) => have < x);
  return n == null ? null : { need: n, have };
}

// Tage mit vollem Heute-Ring (heute erst, wenn voll)
export function fullDayList(habits, idx, pauses, T) {
  const starts = habits.filter((h) => !h.archived).map((h) => h.start_day).filter(Boolean).sort();
  if (!starts.length) return [];
  const out = [];
  for (const d of eachDay(starts[0], T)) {
    const ring = todayRing(todayItems(habits, idx, pauses, d));
    if (ring.due > 0 && ring.done >= ring.due) out.push(d);
  }
  return out;
}

// Wochen-/Monatsziele: an welchem Tag wurde das Ziel erreicht – und wurde es übertroffen?
function periodGoals(h, logs, T) {
  const days = hitDaysOf(h, logs);
  const byPeriod = new Map();
  for (const d of days) {
    const key = h.schedule === 'per_week' ? weekStart(d) : monthStart(d);
    if (!byPeriod.has(key)) byPeriod.set(key, []);
    byPeriod.get(key).push(d);
  }
  const reached = [];
  const exceeded = [];
  const target = periodTarget(h);
  for (const [, list] of byPeriod) {
    if (list.length >= target) reached.push(list[target - 1]);
    if (list.length > target) exceeded.push(list[target]);
  }
  return { reached: reached.filter((d) => d <= T).sort(), exceeded: exceeded.filter((d) => d <= T).sort() };
}

// Trainingstage: Uhr (ohne Gehen, ohne Doppelte) und Krafttraining von Hand/Alpha
export function trainingDays(workouts, strength, T) {
  const set = new Set(trainingList(workouts || [], '0000-01-01', T).map((w) => w.day));
  for (const s of strength || []) if (s.day && s.day <= T) set.add(s.day);
  return [...set].sort();
}

// Erste geschaffte Plan-Stufe (höher als der Start) und erste Gewichtsstufe
function planFirsts(plans, sessions, T) {
  let up = null;
  let kg = null;
  for (const plan of plans || []) {
    const hist = exerciseHistory(sessions || [], exerciseKey({ name: plan.exercise, equipment: plan.equipment }));
    const res = progress(plan, hist, T);
    const start = Number(plan.start_reps);
    const startKg = Number(plan.kg) || 0;
    for (const [wk, w] of res.weeks) {
      if (w.result !== 'done') continue;
      const day = (hist.find((h) => h.day >= wk && h.day <= addDays(wk, 6)) || { day: wk }).day;
      if ((w.reps > start || w.kg > startKg) && (!up || day < up.day)) up = { day, text: `${plan.exercise} ${w.sets} × ${w.reps}` };
      if (w.kg > startKg && (!kg || day < kg.day)) kg = { day, text: `${plan.exercise} mit ${String(w.kg).replace('.', ',')} kg` };
    }
  }
  return { up, kg };
}

// Alle verdienten Abzeichen + was als Nächstes kommt.
// → { earned: [{ id, group, icon, title, sub, day }], next: [{ id, icon, label, sub, pct }] }
export function computeBadges(S, T) {
  const habits = S.habits || [];
  const logs = S.logs || [];
  const pauses = S.pauses || [];
  const idx = S.idx || indexLogs(logs);
  const earned = [];
  const next = [];

  // Wachsen – je Gewohnheit (auch archivierte: Verdientes bleibt)
  for (const h of habits) {
    const days = hitDaysOf(h, logs).filter((d) => d <= T);
    for (const st of STAGES) {
      const need = stageNeed(h, st);
      if (days.length >= need) {
        earned.push({ id: `grow:${h.id}:${st.id}`, group: 'grow', icon: st.id, title: `${h.name} · ${st.name}`, sub: `${fmtN(need)} Mal geschafft`, day: days[need - 1] });
      } else {
        if (!h.archived) {
          next.push({ id: `grow:${h.id}:${st.id}`, icon: st.id, label: `${h.name} → ${st.name}`, sub: `noch ${fmtN(need - days.length)}× · ${fmtN(days.length)} von ${fmtN(need)}`, pct: days.length / need, left: need - days.length });
        }
        break;
      }
    }
  }

  // Drangeblieben – gesamt
  const allHits = logs.filter((l) => isHit(l) && l.day <= T).map((l) => l.day).sort();
  for (const c of crossings(allHits, TOTAL)) earned.push({ id: `total:${c.n}`, group: 'days', icon: 'total', title: `${fmtN(c.n)} Mal drangeblieben`, sub: 'insgesamt', day: c.day });
  const nt = nextStep(allHits.length, TOTAL);
  if (nt) next.push({ id: `total:${nt.need}`, icon: 'total', label: `${fmtN(nt.need)} Mal drangeblieben`, sub: `noch ${fmtN(nt.need - nt.have)} · ${fmtN(nt.have)} von ${fmtN(nt.need)}`, pct: nt.have / nt.need, left: nt.need - nt.have });

  // Volle Tage (Summe, keine Serie)
  const full = fullDayList(habits, idx, pauses, T);
  for (const c of crossings(full, FULL)) {
    earned.push(c.n === 1
      ? { id: 'first:fullday', group: 'first', icon: 'spark', title: 'Erster voller Tag', sub: 'alles geschafft', day: c.day }
      : { id: `full:${c.n}`, group: 'days', icon: 'check', title: `Voller Tag · ${c.n}`, sub: 'Ring voll, egal wann', day: c.day });
  }

  // Mini-Held
  const minis = logs.filter((l) => l.status === 'mini' && l.day <= T).map((l) => l.day).sort();
  for (const c of crossings(minis, MINI)) earned.push({ id: `mini:${c.n}`, group: 'days', icon: 'feather', title: `Mini-Held · ${c.n}`, sub: 'an schweren Tagen', day: c.day });

  // Wochen- und Monatsziele
  const goalDays = [];
  const exceeded = [];
  for (const h of habits.filter(isPeriodic)) {
    const g = periodGoals(h, logs, T);
    goalDays.push(...g.reached);
    exceeded.push(...g.exceeded);
  }
  goalDays.sort();
  exceeded.sort();
  for (const c of crossings(goalDays, GOALS)) {
    earned.push(c.n === 1
      ? { id: 'first:goal', group: 'first', icon: 'flag', title: 'Erstes Wochenziel', sub: 'geschafft', day: c.day }
      : { id: `goal:${c.n}`, group: 'days', icon: 'flag', title: `Ziel geschafft · ${c.n}`, sub: 'Wochen und Monate', day: c.day });
  }
  if (exceeded.length) earned.push({ id: 'first:exceeded', group: 'first', icon: 'up', title: 'Ziel übertroffen', sub: 'mehr als vorgenommen', day: exceeded[0] });

  // Erstmals
  const created = habits.map((h) => (h.created_at ? String(h.created_at).slice(0, 10) : h.start_day)).filter(Boolean).sort();
  if (created.length && created[0] <= T) earned.push({ id: 'first:habit', group: 'first', icon: 'seed', title: 'Erste Gewohnheit', sub: 'angelegt', day: created[0] });
  const firstPause = pauses.map((p) => (p.created_at ? String(p.created_at).slice(0, 10) : p.start_day)).filter((d) => d && d <= T).sort()[0];
  if (firstPause) earned.push({ id: 'first:pause', group: 'first', icon: 'pause', title: 'Pause statt aufgeben', sub: 'bewusst pausiert', day: firstPause });

  // Training
  const tdays = trainingDays(S.workouts, S.strength, T);
  for (const c of crossings(tdays, TRAININGS)) earned.push({ id: `train:${c.n}`, group: 'train', icon: 'dumbbell', title: `${c.n} Trainingstage`, sub: 'Uhr und von Hand', day: c.day });
  if (tdays.length) {
    const ntr = nextStep(tdays.length, TRAININGS);
    if (ntr) next.push({ id: `train:${ntr.need}`, icon: 'dumbbell', label: `${ntr.need} Trainingstage`, sub: `noch ${ntr.need - ntr.have} · ${ntr.have} von ${ntr.need}`, pct: ntr.have / ntr.need, left: ntr.need - ntr.have });
  }
  const pf = planFirsts(S.plans, S.strength, T);
  if (pf.up) earned.push({ id: 'first:planstep', group: 'train', icon: 'steps', title: 'Erste Plan-Stufe', sub: pf.up.text, day: pf.up.day });
  if (pf.kg) earned.push({ id: 'first:kgstep', group: 'train', icon: 'steps', title: 'Erste Gewichtsstufe', sub: pf.kg.text, day: pf.kg.day });

  earned.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  // Als Nächstes: was am nächsten dran ist (Anteil, dann wenigste übrig)
  next.sort((a, b) => b.pct - a.pct || a.left - b.left);
  return { earned, next };
}

// Gesehene Abzeichen (profiles.badges_seen): [{ id, title, icon, day }] – Verdientes bleibt,
// auch wenn eine Gewohnheit gelöscht wird oder ein Ziel sich ändert.
export function mergeSeen(earned, seen) {
  const have = new Set(earned.map((b) => b.id));
  const kept = (Array.isArray(seen) ? seen : []).filter((s) => s && s.id && !have.has(s.id))
    .map((s) => ({ id: s.id, group: s.id.split(':')[0] === 'grow' ? 'grow' : 'kept', icon: s.icon || 'check', title: s.title, sub: s.sub || '', day: s.day }));
  return [...earned, ...kept].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

// Neu = verdient, aber noch nicht gezeigt
export function newBadges(earned, seen) {
  const ids = new Set((Array.isArray(seen) ? seen : []).map((s) => s && s.id));
  return earned.filter((b) => !ids.has(b.id));
}

// Was gespeichert wird (klein halten)
export const seenEntry = (b) => ({ id: b.id, title: b.title, sub: b.sub, icon: b.icon, day: b.day });

