// Abzeichen: Sammlung, „Als Nächstes“, der Moment (mit Animation) und die erste Schatzkiste.
// Berechnung in ../badges.js – hier nur die Darstellung.

import { esc, nav, shortDate } from './ui.js';
import { svg, UI_ICONS } from '../icons.js';
import { computeBadges, mergeSeen, newBadges, seenEntry, STAGES } from '../badges.js';

// Pflanzen je Stufe (viewBox 0 0 48 48): [art, pfad|[cx,cy,r], gefüllt]
const PLANTS = {"keim": [["p", "M24 40V31", 0], ["p", "M24 33Q22.2 28.1 17 28Q18.8 33.0 24 33Z", 1], ["p", "M24 32Q29.6 31.4 31 26Q25.4 26.6 24 32Z", 1]], "spross": [["p", "M24 40V16", 0], ["p", "M24 32Q21.2 26.4 15 27Q17.8 32.6 24 32Z", 1], ["p", "M24 25Q30.6 25.1 33 19Q26.4 18.9 24 25Z", 1], ["p", "M24 18Q23.1 12.9 18 12Q18.9 17.1 24 18Z", 1]], "zweig": [["p", "M24 40V12", 0], ["p", "M24 30L15 22M24 24L33 16", 0], ["p", "M15 22Q14.6 17.2 10 16Q10.4 20.8 15 22Z", 1], ["p", "M33 16Q37.6 14.8 38 10Q33.4 11.2 33 16Z", 1], ["p", "M24 34Q29.4 34.8 32 30Q26.6 29.2 24 34Z", 1], ["p", "M24 12Q24.4 7.1 20 5Q19.6 9.9 24 12Z", 1], ["p", "M20 26Q16.1 24.1 13 27Q16.9 28.9 20 26Z", 1]], "baum": [["p", "M24 40V27M24 31l-5-4M24 30l5-5", 0], ["c", [24, 18, 11], 1]], "hain": [["p", "M14 40v-8M24 40V28M34 40v-8", 0], ["c", [14, 27, 6], 1], ["c", [24, 20, 8], 1], ["c", [34, 27, 6], 1]], "wald": [["p", "M9 38l5-13 5 13zM29 38l5-13 5 13z", 1], ["p", "M17 38l7-20 7 20z", 1], ["p", "M14 38v2M24 38v2M34 38v2", 0]]};

// Linien-Symbole (viewBox 0 0 24 24) für die übrigen Abzeichen
const ICONS = {
  total: 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  feather: 'M20 4C10 4 5 10 5 19M5 19l6-6M9 9h6',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  up: 'M12 19V5M6 11l6-6 6 6',
  seed: 'M12 20v-6M12 14c-4 0-6-3-6-6 4 0 6 3 6 6zM12 14c4 0 6-3 6-6-4 0-6 3-6 6z',
  pause: 'M9 6v12M15 6v12',
  dumbbell: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12',
  steps: 'M4 18h16M7 18v-6M12 18V8M17 18V5'
};
const TONE = {
  total: ['var(--k-blue)', 'var(--c-blue)'], check: ['var(--k-blue)', 'var(--c-blue)'], dumbbell: ['var(--k-blue)', 'var(--c-blue)'], steps: ['var(--k-blue)', 'var(--c-blue)'],
  feather: ['var(--k-orange)', 'var(--c-orange)'], spark: ['var(--k-orange)', 'var(--c-orange)'], up: ['var(--k-orange)', 'var(--c-orange)'],
  flag: ['var(--k-teal)', 'var(--c-teal)'], seed: ['var(--k-teal)', 'var(--c-teal)'], pause: ['var(--k-teal)', 'var(--c-teal)']
};

function plantSvg(stage, size, animate = false) {
  const parts = (PLANTS[stage] || []).map(([kind, d, filled], i) => {
    const fill = filled ? 'var(--badge-leaf)' : 'none';
    const st = animate ? ` style="animation-delay: ${(0.35 + i * 0.12).toFixed(2)}s"` : '';
    return kind === 'p' ? `<path${st} d="${d}" fill="${fill}"></path>` : `<circle${st} cx="${d[0]}" cy="${d[1]}" r="${d[2]}" fill="${fill}"></circle>`;
  }).join('');
  return `<svg class="${animate ? 'badge-grow' : ''}" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="var(--badge-stem)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="ground" d="M8 40h32" stroke-opacity="0.35"></path>${parts}</svg>`;
}

// Medaille: Pflanze für Wachsen, sonst ein Linien-Symbol
export function medal(icon, size = 56, animate = false) {
  if (PLANTS[icon]) {
    return `<span class="badge-medal" style="width: ${size}px; height: ${size}px; background: var(--badge-bg)">${plantSvg(icon, Math.round(size * 0.72), animate)}</span>`;
  }
  const [bg, fg] = TONE[icon] || TONE.check;
  return `<span class="badge-medal" style="width: ${size}px; height: ${size}px; background: ${bg}"><svg width="${Math.round(size * 0.46)}" height="${Math.round(size * 0.46)}" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[icon] || ICONS.check}"></path></svg></span>`;
}

// Einmal pro Render rechnen (die Übersicht fragt mehrfach)
let memo = { key: null, val: null };
export function badgeState(S, T) {
  const key = [T, (S.logs || []).length, (S.habits || []).length, (S.pauses || []).length, (S.workouts || []).length, (S.strength || []).length, S.logsVersion || 0].join('|');
  if (memo.key !== key || memo.S !== S.logs) {
    memo = { key, S: S.logs, val: computeBadges(S, T) };
  }
  const { earned, next } = memo.val;
  // Demo: beim Laden gilt alles Vorhandene als gesehen – gefeiert wird erst das nächste
  if (S.profile && S.profile.badges_seen === 'init') S.profile.badges_seen = earned.map(seenEntry);
  const seen = S.profile ? S.profile.badges_seen : undefined;
  return { earned, next, all: mergeSeen(earned, Array.isArray(seen) ? seen : []), seen };
}

export const hasBadgeSchema = (S) => !!(S.profile && 'badges_seen' in S.profile);

const GROUPS = [
  ['grow', 'Wachsen', 'je Gewohnheit'],
  ['days', 'Drangeblieben & besondere Tage', ''],
  ['first', 'Erstmals', ''],
  ['train', 'Training', ''],
  ['kept', 'Aufgehoben', 'bleibt für immer']
];

function nextRows(next, n = 3) {
  return next.slice(0, n).map((x) => `<div class="badge-next">
      ${medal(x.icon, 44)}
      <div style="flex: 1; min-width: 0">
        <div style="font-size: 15px; font-weight: 600">${esc(x.label)}</div>
        <div class="badge-bar"><span style="width: ${Math.round(x.pct * 100)}%"></span></div>
        <div class="small muted" style="margin-top: 4px">${esc(x.sub)}</div>
      </div>
    </div>`).join('<div class="badge-sep"></div>');
}

// ───────────── Sammlung ─────────────
export function badgesView(S, T) {
  const st = badgeState(S, T);
  const groups = GROUPS.map(([id, title, sub]) => {
    let list = st.all.filter((b) => b.group === id);
    // Wachsen: je Gewohnheit nur die höchste Stufe (die früheren stecken darin)
    if (id === 'grow') {
      const top = new Map();
      for (const b of list) top.set(b.id.split(':').slice(0, 2).join(':'), b);
      list = [...top.values()].map((b) => {
        const n = STAGES.findIndex((s) => s.id === b.icon) + 1;
        return n > 1 ? { ...b, sub: `${b.sub} · ${n}. Stufe` } : b;
      });
    }
    list = list.slice().reverse();
    if (!list.length) return '';
    return `<section style="display: flex; flex-direction: column; gap: 8px">
      <div class="section-head" style="margin: 0"><h2 class="h3">${title}</h2>${sub ? `<span class="small muted">${sub}</span>` : ''}</div>
      <div class="badge-grid">${list.map((b) => `<div class="badge-card">
        ${medal(b.icon, 64)}
        <div class="badge-title">${esc(b.title)}</div>
        <div class="small muted" style="line-height: 1.3">${b.sub ? esc(b.sub) + '<br>' : ''}seit ${shortDate(b.day)}</div>
      </div>`).join('')}</div>
    </section>`;
  }).join('');
  return `<div class="app">
    <div class="bar"><a class="link-btn" href="#/">${svg(UI_ICONS.back, 20, 2.2)}Übersicht</a></div>
    <div class="wrap" style="gap: 18px">
      <div style="padding: 0 4px"><h1>Abzeichen</h1><div class="muted" style="margin-top: 2px"><b style="color: var(--text)">${st.all.length} gesammelt</b> · keins geht verloren</div></div>
      ${st.next.length ? `<section style="display: flex; flex-direction: column; gap: 8px"><div class="section-head" style="margin: 0"><h2 class="h3">Als Nächstes</h2></div><div class="card">${nextRows(st.next)}</div></section>` : ''}
      ${groups || '<p class="hint">Noch keins – das erste kommt schneller, als du denkst: 2 Wochen an einer Gewohnheit dranbleiben, und der erste Keim ist da.</p>'}
      <p class="hint" style="padding: 0 4px">Pro Gewohnheit wächst eine Pflanze: Keim (2 Wochen am Ziel) · Spross (4) · Zweig (8) · Baum (16) · Hain (ein halbes Jahr) · Wald (ein Jahr). Jedes Abhaken zählt anteilig – bei „täglich“ ist ein Mal 1/7 Woche. Mini zählt mit, Pausen zählen nicht dagegen.</p>
    </div>${nav('overview')}</div>`;
}

// ───────────── Der Moment ─────────────
// Zeigt neue Abzeichen (oder beim ersten Öffnen die ganze Sammlung). Nur auf der Übersicht.
export function badgeSheet(S, T) {
  if (!hasBadgeSchema(S)) return '';
  const st = badgeState(S, T);
  const first = st.seen == null;
  const fresh = first ? st.earned : newBadges(st.earned, st.seen);
  if (!fresh.length) return '';
  const b = fresh[fresh.length - 1]; // das neueste
  const more = fresh.length - 1;
  const nx = st.next[0];
  const title = first ? `${fresh.length} Abzeichen` : b.title;
  const sub = first ? 'Aus allem, was du bisher eingetragen hast. Nichts davon geht verloren.' : (b.sub || '');
  const others = fresh.slice(-3, -1).reverse().map((x) => medal(x.icon, 32)).join('');
  const sparks = [[-120, -70, 'var(--c-green)', 8, 0.25], [110, -80, 'var(--c-blue)', 7, 0.3], [-90, 60, 'var(--c-orange)', 6, 0.35], [125, 40, 'var(--c-teal)', 8, 0.28], [-20, -120, 'var(--c-orange)', 6, 0.32], [40, 115, 'var(--c-green)', 7, 0.38], [-135, -5, 'var(--c-blue)', 6, 0.4], [80, -125, 'var(--c-teal)', 6, 0.33]]
    .map(([dx, dy, c, s, d]) => `<span class="badge-spark" style="width: ${s}px; height: ${s}px; margin: -${s / 2}px 0 0 -${s / 2}px; background: ${c}; --dx: ${dx}px; --dy: ${dy}px; animation-delay: ${d}s"></span>`).join('');
  return `<button type="button" class="scrim" data-action="badge-ok" aria-label="Schließen"></button>
  <section class="sheet badge-sheet" role="dialog" aria-modal="true" aria-label="${first ? 'Deine Abzeichen' : 'Neues Abzeichen'}">
    <div class="badge-kicker">${first ? 'Deine Sammlung ist schon da' : 'Neues Abzeichen'}</div>
    <div class="badge-stage">
      <span class="badge-ring"></span>${sparks}
      <span class="badge-pop">${medal(b.icon, 148, true)}</span>
    </div>
    <div class="badge-in" style="animation-delay: .8s">
      <div style="font-size: 26px; font-weight: 700">${esc(title)}</div>
      <div class="muted" style="margin-top: 4px; line-height: 1.4">${esc(sub)}</div>
    </div>
    ${!first && more > 0 ? `<div class="badge-more badge-in" style="animation-delay: 1s">${others}<span>+ ${more} weitere</span></div>` : ''}
    ${first ? `<div class="badge-more badge-in" style="animation-delay: 1s">${others}<span>Zuletzt: ${esc(b.title)}</span></div>` : ''}
    ${nx ? `<div class="small muted badge-in" style="animation-delay: 1.1s">Als Nächstes: ${esc(nx.label)} (${esc(nx.sub.split(' · ')[0])})</div>` : ''}
    <div class="badge-in" style="display: flex; gap: 10px; width: 100%; animation-delay: 1.2s">
      <button type="button" class="btn ghost" style="flex: 1" data-action="badge-ok">Schön</button>
      <button type="button" class="btn" style="flex: 1; background: var(--c-green)" data-action="badge-open">${first ? 'Ansehen' : 'Zur Sammlung'}</button>
    </div>
  </section>`;
}

// Eintrag im Profil
export function badgeProfileCard(S, T) {
  if (!S.habits || !S.habits.length) return '';
  const st = badgeState(S, T);
  return `<a class="card pad remind-link" href="#/abzeichen">
      ${medal('spross', 44)}
      <div style="flex: 1"><div style="font-size: 16px; font-weight: 700">Abzeichen</div><div class="small muted">${st.all.length} gesammelt${hasBadgeSchema(S) ? '' : ' · für „neu“ und die Feier bitte <code>024_abzeichen.sql</code> ausführen'}</div></div>
      ${svg('M9 5l7 7-7 7', 18, 2.2)}
    </a>`;
}

// Zeile/Kachel auf dem Startbildschirm
export function badgeInfo(S, T) {
  if (!S.habits || !S.habits.length) return null;
  const st = badgeState(S, T);
  const nx = st.next[0];
  return {
    label: 'Abzeichen', value: String(st.all.length),
    sub: nx ? `als Nächstes ${nx.label} (${nx.sub.split(' · ')[0]})` : 'gesammelt',
    href: '#/abzeichen', btn: { href: '#/abzeichen' }, btnLabel: 'Ansehen'
  };
}
