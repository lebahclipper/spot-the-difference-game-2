// Reef scene generation: grows one coral cove from a seed, then plants a set
// of fair-but-sneaky differences into its twin. Pure data, no drawing here —
// draw.js paints whatever this module describes, identically for both panels
// except where a difference says otherwise.

import { makeRng } from './rng.js';

export const LEVELS = [
  {
    name: 'Shallow Lagoon', diffs: 7, seconds: 150, hints: 3,
    water: ['#7fe3e0', '#1b9db8', '#0b6e8c'], sand: '#f2dfae', deep: false,
    fish: 7, jellies: 0, kelp: 4, corals: 6,
  },
  {
    name: 'Coral Garden', diffs: 8, seconds: 140, hints: 3,
    water: ['#5fd0d8', '#1283a8', '#075a80'], sand: '#ecd49c', deep: false,
    fish: 9, jellies: 2, kelp: 6, corals: 8,
  },
  {
    name: 'Twilight Trench', diffs: 10, seconds: 135, hints: 2,
    water: ['#2b7fb8', '#0d4d84', '#062f57'], sand: '#cdbb8d', deep: true,
    fish: 10, jellies: 4, kelp: 7, corals: 9,
  },
];

const FISH_COLORS = ['#ff9f43', '#ff6b81', '#ffd32a', '#4ecdc4', '#a55eea', '#ff7f50', '#2ed573', '#54a0ff'];
const CORAL_COLORS = ['#ff6b81', '#ff9f43', '#e056a8', '#ff7f50', '#c56cf0', '#ff4757'];
const STAR_COLORS = ['#ff9f43', '#e056a8', '#ff6b81', '#ffa502'];

let nextId = 1;
function obj(kind, x, y, s, rng, extra = {}) {
  return {
    id: nextId++, kind, x, y, s,
    flip: rng.chance(0.5) ? -1 : 1,
    color: extra.color ?? '#ffffff',
    accent: extra.accent ?? '#ffffff',
    variant: extra.variant ?? 0,
    wobble: rng.range(0, Math.PI * 2),
  };
}

// Place `count` items inside a zone, keeping them apart so the scene reads
// clearly and differences never hide behind a neighbour.
function scatter(rng, placed, count, zone, minGap) {
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard++ < 400) {
    const x = rng.range(zone.x0, zone.x1);
    const y = rng.range(zone.y0, zone.y1);
    const clash = [...placed, ...spots].some(
      (p) => Math.hypot(p.x - x, (p.y - y) * 1.25) < minGap,
    );
    if (!clash) spots.push({ x, y });
  }
  return spots;
}

export function growReef(levelIndex, seed) {
  const level = LEVELS[levelIndex];
  const rng = makeRng(seed * 7919 + levelIndex * 104729 + 17);
  const items = [];
  const placed = [];
  const add = (o) => { items.push(o); placed.push(o); return o; };

  // Backdrop rocks along the sand line.
  for (const p of scatter(rng, placed, 5, { x0: 0.04, x1: 0.96, y0: 0.80, y1: 0.88 }, 0.17)) {
    add(obj('rock', p.x, p.y, rng.range(0.10, 0.16), rng, { color: level.deep ? '#3d5a73' : '#5d7f8c' }));
  }
  // Kelp strands rising from the floor.
  for (const p of scatter(rng, placed, level.kelp, { x0: 0.03, x1: 0.97, y0: 0.86, y1: 0.90 }, 0.11)) {
    add(obj('kelp', p.x, p.y, rng.range(0.30, 0.46), rng, { color: level.deep ? '#1e7a5a' : '#27ae60' }));
  }
  // Branching corals and sea fans on the reef floor.
  for (const p of scatter(rng, placed, level.corals, { x0: 0.05, x1: 0.95, y0: 0.82, y1: 0.92 }, 0.12)) {
    const kind = rng.chance(0.45) ? 'fan' : 'coral';
    add(obj(kind, p.x, p.y, rng.range(0.10, 0.15), rng, { color: rng.pick(CORAL_COLORS) }));
  }
  // Anemones with waving tentacles.
  for (const p of scatter(rng, placed, 3, { x0: 0.06, x1: 0.94, y0: 0.84, y1: 0.93 }, 0.16)) {
    add(obj('anemone', p.x, p.y, rng.range(0.07, 0.10), rng, { color: rng.pick(['#e056a8', '#2ed573', '#a55eea']) }));
  }
  // Fish schooling through the open water.
  for (const p of scatter(rng, placed, level.fish, { x0: 0.07, x1: 0.93, y0: 0.10, y1: 0.58 }, 0.15)) {
    add(obj('fish', p.x, p.y, rng.range(0.055, 0.085), rng, {
      color: rng.pick(FISH_COLORS), accent: rng.pick(FISH_COLORS), variant: rng.int(0, 2),
    }));
  }
  // Jellyfish drifting near the surface on deeper levels.
  for (const p of scatter(rng, placed, level.jellies, { x0: 0.10, x1: 0.90, y0: 0.08, y1: 0.30 }, 0.22)) {
    add(obj('jelly', p.x, p.y, rng.range(0.07, 0.10), rng, { color: rng.pick(['#f8a5d8', '#a5d8f8', '#d8a5f8']) }));
  }
  // One sea turtle, the cove's slow celebrity.
  add(obj('turtle', rng.range(0.25, 0.75), rng.range(0.22, 0.40), 0.15, rng, { color: '#2e9e6b' }));
  // A seahorse curled around nothing in particular.
  add(obj('seahorse', rng.range(0.12, 0.88), rng.range(0.42, 0.62), 0.085, rng, { color: rng.pick(['#ffd32a', '#ff9f43', '#e056a8']) }));
  // Treasure chest half-buried in the sand, lid open on gold.
  add(obj('chest', rng.range(0.18, 0.82), 0.90, 0.13, rng, { color: '#8a5a2b', variant: 1 }));
  // A clam guarding a pearl.
  add(obj('clam', rng.range(0.10, 0.90), 0.93, 0.09, rng, { color: '#b388d9', variant: 1 }));
  // A crab patrolling the sand.
  add(obj('crab', rng.range(0.12, 0.88), 0.95, 0.085, rng, { color: '#ff5e4d' }));
  // Starfish and shells scattered on the sand.
  for (const p of scatter(rng, placed, 4, { x0: 0.05, x1: 0.95, y0: 0.90, y1: 0.97 }, 0.14)) {
    add(obj('starfish', p.x, p.y, rng.range(0.045, 0.065), rng, { color: rng.pick(STAR_COLORS) }));
  }
  for (const p of scatter(rng, placed, 4, { x0: 0.05, x1: 0.95, y0: 0.90, y1: 0.97 }, 0.13)) {
    add(obj('shell', p.x, p.y, rng.range(0.04, 0.06), rng, { color: rng.pick(['#ffd9e8', '#ffe8c9', '#d9f2ff']) }));
  }
  // Bubble trails rising from the reef.
  for (const p of scatter(rng, placed, 4, { x0: 0.06, x1: 0.94, y0: 0.30, y1: 0.70 }, 0.18)) {
    add(obj('bubbles', p.x, p.y, rng.range(0.05, 0.08), rng, {}));
  }

  const twin = plantDifferences(items, level, rng);
  return { level, base: items, twin: twin.items, diffs: twin.diffs };
}

// Mutations a player can fairly spot: a creature gone or arrived, a colour
// swapped, a size changed, a swimmer turned around, a lid or pearl missing.
const MUTATIONS = ['remove', 'recolor', 'grow', 'flip', 'add', 'variant', 'shrink'];

function plantDifferences(base, level, rng) {
  const twin = base.map((o) => ({ ...o }));
  const byId = new Map(twin.map((o) => [o.id, o]));
  const candidates = rng.shuffle(base.filter((o) => o.kind !== 'rock' && o.kind !== 'bubbles'));
  const diffs = [];
  const usedKinds = new Map();

  const farFromOtherDiffs = (x, y) =>
    diffs.every((d) => Math.hypot(d.x - x, (d.y - y) * 1.25) > 0.17);

  for (const cand of candidates) {
    if (diffs.length >= level.diffs) break;
    if (!farFromOtherDiffs(cand.x, cand.y)) continue;
    if ((usedKinds.get(cand.kind) ?? 0) >= 2) continue;

    let kind = rng.pick(MUTATIONS);
    if (kind === 'flip' && !['fish', 'turtle', 'seahorse', 'crab'].includes(cand.kind)) kind = 'recolor';
    if (kind === 'variant' && !['chest', 'clam', 'fish'].includes(cand.kind)) kind = 'remove';
    if (kind === 'add') kind = 'remove'; // additions are planted separately below

    const target = byId.get(cand.id);
    if (kind === 'remove') {
      target.hidden = true;
    } else if (kind === 'recolor') {
      const pool = cand.kind === 'fish' ? FISH_COLORS : CORAL_COLORS;
      let next = rng.pick(pool);
      if (next === cand.color) next = pool[(pool.indexOf(next) + 3) % pool.length];
      target.color = next;
    } else if (kind === 'grow') {
      target.s = cand.s * 1.42;
    } else if (kind === 'shrink') {
      target.s = cand.s * 0.58;
    } else if (kind === 'flip') {
      target.flip = -cand.flip;
    } else if (kind === 'variant') {
      target.variant = cand.variant === 1 ? 0 : (cand.variant + 1) % 3;
    }

    // Marker centre/radius: tall floor growth is drawn upward from its base,
    // so its ring sits mid-height and stays a readable size.
    const tall = { kelp: 0.52, fan: 0.55, coral: 0.5, anemone: 0.3 }[cand.kind] ?? 0;
    diffs.push({
      id: diffs.length,
      x: cand.x,
      y: cand.y - cand.s * tall,
      r: Math.min(0.085, Math.max(0.052, cand.s * 0.8)),
      kind, found: false, hinted: false,
    });
    usedKinds.set(cand.kind, (usedKinds.get(cand.kind) ?? 0) + 1);
  }

  // Top up with surprise arrivals that exist only in the twin panel.
  let guard = 0;
  while (diffs.length < level.diffs && guard++ < 200) {
    const x = rng.range(0.10, 0.90);
    const y = rng.range(0.14, 0.55);
    if (!farFromOtherDiffs(x, y)) continue;
    const guest = obj('fish', x, y, rng.range(0.06, 0.08), rng, {
      color: rng.pick(FISH_COLORS), accent: rng.pick(FISH_COLORS), variant: rng.int(0, 2),
    });
    twin.push(guest);
    diffs.push({ id: diffs.length, x, y, r: 0.07, kind: 'add', found: false, hinted: false });
  }

  return { items: twin.filter((o) => !o.hidden), diffs };
}
