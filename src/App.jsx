import React, { useState, useEffect, useRef, useMemo } from 'react';

/* ==========================================================
   FORGE — Personal Strength Training Journal
   ========================================================== */

// ---------- COLOR TOKENS ----------
const C = {
  bg: '#0D0E15',
  surface1: '#13151E',
  surface2: '#1A1D29',
  surface3: '#242838',
  surface4: '#2F344B',
  border: '#2B3147',
  borderBright: '#3A425E',
  textPrimary: '#F0F2F8',
  textSecondary: '#93A0B8',
  textTertiary: '#5B6584',
  accent: '#E9A547',
  accentDim: '#B37F33',
  accentBright: '#F8D15B',
  success: '#4ADE80',
  warn: '#F59E0B',
  danger: '#EF4444',
  info: '#60A5FA',
};

// ---------- STORAGE KEYS ----------
const K = {
  profile: 'forge.profile.v1',
  workouts: 'forge.workouts.v1',
  metrics: 'forge.metrics.v1',
  chat: 'forge.chat.v1',
  settings: 'forge.settings.v1',
  current: 'forge.current.v1',
  recipes: 'forge.recipes.v1',
};

const DEFAULT_PROFILE = {
  name: '',
  heightCm: null,
  weightKg: null,
  bodyFatPct: null,
  goal: 'recomp', // 'strength' | 'hypertrophy' | 'recomp' | 'lose' | 'gain'
  trainingDays: 4,
  notes: '', // free-form notes for the coach (injuries, preferences, constraints)
  split: {
    enabled: false,
    plan: { sun: 'rest', mon: 'rest', tue: 'rest', wed: 'rest', thu: 'rest', fri: 'rest', sat: 'rest' },
  },
};

const DEFAULT_SETTINGS = {
  apiKey: '',
  model: 'claude-sonnet-4-6',
  units: 'kg',
  plateIncrement: 2.5,
  useProxy: false,
  rest: {
    enabled: true,
    autoStart: true,
    sound: true,
    vibrate: true,
    compound: 180,
    isolation: 90,
    core: 60,
  },
};

// ---------- EXERCISE LIBRARY ----------
const EX = (id, name, category, primary, secondary, equipment, tips) => ({
  id, name, category, primary, secondary, equipment, tips,
});

const EXERCISES = [
  // PUSH
  EX('bb-bench', 'Barbell Bench Press', 'push', ['Chest'], ['Triceps', 'Front Delts'], 'Barbell',
    'Retract scapula, feet planted, bar path slight arc. Touch mid-chest, drive through feet.'),
  EX('db-bench', 'Dumbbell Bench Press', 'push', ['Chest'], ['Triceps', 'Front Delts'], 'Dumbbell',
    'Slightly deeper stretch than barbell. Dumbbells travel a V-path, meeting at the top.'),
  EX('bb-incline', 'Incline Barbell Press', 'push', ['Upper Chest'], ['Front Delts', 'Triceps'], 'Barbell',
    'Bench set 30–45°. Higher = more shoulder, less chest. Touch upper chest.'),
  EX('db-incline', 'Incline Dumbbell Press', 'push', ['Upper Chest'], ['Front Delts', 'Triceps'], 'Dumbbell',
    '30° ideal for chest emphasis. Control descent, press to near-lockout.'),
  EX('ohp', 'Overhead Press', 'push', ['Shoulders'], ['Triceps', 'Upper Chest'], 'Barbell',
    'Brace core, glutes tight. Bar starts at shoulders, press straight up, head through at lockout.'),
  EX('db-shoulder', 'Seated Dumbbell Press', 'push', ['Shoulders'], ['Triceps'], 'Dumbbell',
    'Back firmly against pad. Dumbbells at ear height at bottom, press to near-lockout.'),
  EX('lat-raise', 'Lateral Raise', 'push', ['Side Delts'], [], 'Dumbbell',
    'Slight forward lean. Raise to shoulder height, pinky slightly high. Control the negative.'),
  EX('cable-fly', 'Cable Chest Fly', 'push', ['Chest'], [], 'Cable',
    'Slight forward lean, elbows soft. Squeeze chest at the meeting point, controlled stretch.'),
  EX('tri-pushdown', 'Tricep Pushdown', 'push', ['Triceps'], [], 'Cable',
    'Elbows pinned to sides, full extension, slow negative. Rope or straight bar.'),
  EX('skull-crusher', 'Skull Crusher', 'push', ['Triceps'], [], 'EZ Bar',
    'Elbows stationary, lower to forehead or behind. EZ bar kinder on wrists.'),
  EX('dips', 'Dips', 'push', ['Chest', 'Triceps'], ['Front Delts'], 'Bodyweight',
    'Lean forward for chest, upright for triceps. Full depth, control the bottom.'),
  EX('cg-bench', 'Close-Grip Bench Press', 'push', ['Triceps'], ['Chest'], 'Barbell',
    'Hands just inside shoulder width. Tuck elbows, bar to lower chest.'),

  // PULL
  EX('deadlift', 'Conventional Deadlift', 'pull', ['Posterior Chain'], ['Back', 'Glutes', 'Hamstrings'], 'Barbell',
    'Bar over midfoot, shoulders over bar, flat back. Push the floor away.'),
  EX('sumo-deadlift', 'Sumo Deadlift', 'pull', ['Glutes'], ['Hamstrings', 'Back'], 'Barbell',
    'Wide stance, toes out, hands inside legs. More quad involvement than conventional.'),
  EX('rdl', 'Romanian Deadlift', 'pull', ['Hamstrings'], ['Glutes', 'Lower Back'], 'Barbell',
    'Soft knees, hinge at hips, bar stays close. Stretch in hamstrings, then drive hips forward.'),
  EX('bb-row', 'Barbell Row', 'pull', ['Upper Back'], ['Lats', 'Biceps'], 'Barbell',
    '45° torso angle, pull bar to lower chest/upper abs. Squeeze shoulder blades.'),
  EX('db-row', 'Dumbbell Row', 'pull', ['Upper Back'], ['Lats', 'Biceps'], 'Dumbbell',
    'One hand on bench, flat back. Pull to hip, not chest. Full stretch at bottom.'),
  EX('cs-row', 'Chest-Supported Row', 'pull', ['Upper Back'], ['Rear Delts', 'Biceps'], 'Machine',
    'Chest firmly on pad, removes lower back from the equation. Great for pure back work.'),
  EX('pullup', 'Pull-ups / Chin-ups', 'pull', ['Lats'], ['Biceps', 'Upper Back'], 'Bodyweight',
    'Full stretch at bottom, chin over bar. Chin-up (underhand) = more biceps.'),
  EX('lat-pulldown', 'Lat Pulldown', 'pull', ['Lats'], ['Biceps'], 'Cable',
    'Lean back ~15°, pull to upper chest. Control the stretch at the top.'),
  EX('cable-row', 'Cable Row', 'pull', ['Mid Back'], ['Lats', 'Biceps'], 'Cable',
    'Neutral spine, pull to belly button. Brief squeeze, controlled return.'),
  EX('face-pull', 'Face Pull', 'pull', ['Rear Delts'], ['Upper Back'], 'Cable',
    'Rope attachment at face height. Pull to ears, external rotation at the top.'),
  EX('bb-curl', 'Barbell Curl', 'pull', ['Biceps'], [], 'Barbell',
    'Elbows pinned, no body swing. Full stretch at the bottom, squeeze at top.'),
  EX('db-curl', 'Dumbbell Curl', 'pull', ['Biceps'], [], 'Dumbbell',
    'Supinate (palm up) through the rep. Alternating or simultaneous both work.'),
  EX('hammer-curl', 'Hammer Curl', 'pull', ['Brachialis'], ['Biceps', 'Forearms'], 'Dumbbell',
    'Neutral grip throughout. Targets brachialis for thicker arms.'),
  EX('preacher-curl', 'Preacher Curl', 'pull', ['Biceps'], [], 'EZ Bar',
    'Arms locked on pad, full stretch at bottom. No momentum possible.'),

  // LEGS
  EX('squat', 'Back Squat', 'legs', ['Quads'], ['Glutes', 'Core'], 'Barbell',
    'Bar on upper traps (high bar) or rear delts (low bar). Below parallel, knees track toes.'),
  EX('front-squat', 'Front Squat', 'legs', ['Quads'], ['Core', 'Upper Back'], 'Barbell',
    'Bar on front delts, elbows high. More quad-dominant, harder on core than back squat.'),
  EX('leg-press', 'Leg Press', 'legs', ['Quads'], ['Glutes', 'Hamstrings'], 'Machine',
    'Feet higher = more glutes/hams. Feet lower = more quads. Full ROM, knees tracking toes.'),
  EX('bulgarian', 'Bulgarian Split Squat', 'legs', ['Quads', 'Glutes'], ['Hamstrings'], 'Dumbbell',
    'Rear foot on bench, front knee tracks toe. Brutal unilateral quad and glute builder.'),
  EX('walking-lunge', 'Walking Lunge', 'legs', ['Quads', 'Glutes'], ['Hamstrings'], 'Dumbbell',
    'Long stride, back knee gently kisses floor. Great finisher, tests stability.'),
  EX('leg-ext', 'Leg Extension', 'legs', ['Quads'], [], 'Machine',
    'Isolated quad work. Squeeze at top, controlled descent.'),
  EX('seated-leg-curl', 'Seated Leg Curl', 'legs', ['Hamstrings'], [], 'Machine',
    'Hips in 90° flexion gives more stretch. Control the negative.'),
  EX('lying-leg-curl', 'Lying Leg Curl', 'legs', ['Hamstrings'], [], 'Machine',
    'Hips flat on pad. Curl heels to glutes, brief squeeze.'),
  EX('hip-thrust', 'Hip Thrust', 'legs', ['Glutes'], ['Hamstrings'], 'Barbell',
    'Upper back on bench, feet planted. Drive hips to full extension, brief pause at top.'),
  EX('standing-calf', 'Standing Calf Raise', 'legs', ['Calves'], [], 'Machine',
    'Full stretch at bottom, pause, explode up. Slow negative.'),
  EX('seated-calf', 'Seated Calf Raise', 'legs', ['Soleus'], [], 'Machine',
    'Knees bent 90°. Targets soleus specifically. High-rep work pays off.'),

  // CORE
  EX('plank', 'Plank', 'core', ['Core'], [], 'Bodyweight',
    'Straight line from head to heels. Brace hard, don\'t let hips sag or pike.'),
  EX('hanging-leg', 'Hanging Leg Raise', 'core', ['Abs'], ['Hip Flexors'], 'Bodyweight',
    'Hang from bar, raise legs to parallel or higher. Control, no swinging.'),
  EX('cable-crunch', 'Cable Crunch', 'core', ['Abs'], [], 'Cable',
    'Kneel facing cable, rope behind head. Crunch down, hips stationary.'),
  EX('russian-twist', 'Russian Twist', 'core', ['Obliques'], ['Abs'], 'Bodyweight',
    'Feet elevated for harder version. Touch weight or hands side to side.'),
  EX('ab-wheel', 'Ab Wheel Rollout', 'core', ['Core'], ['Lats'], 'Accessory',
    'Knees or toes, roll out as far as you can maintain a neutral spine.'),
];

const CATEGORY_LABELS = {
  push: 'Push',
  pull: 'Pull',
  legs: 'Legs',
  core: 'Core',
};

const CATEGORY_COLORS = {
  push: '#E9A547',
  pull: '#60A5FA',
  legs: '#A78BFA',
  core: '#4ADE80',
};

// ---------- WORKOUT TEMPLATES ----------
const TEMPLATES = [
  {
    id: 'push-a',
    name: 'Push A',
    category: 'push',
    description: 'Chest-focused push session',
    exercises: ['bb-bench', 'db-incline', 'ohp', 'cable-fly', 'lat-raise', 'tri-pushdown'],
  },
  {
    id: 'pull-a',
    name: 'Pull A',
    category: 'pull',
    description: 'Back and biceps',
    exercises: ['deadlift', 'bb-row', 'lat-pulldown', 'cable-row', 'face-pull', 'bb-curl'],
  },
  {
    id: 'legs-a',
    name: 'Legs A',
    category: 'legs',
    description: 'Squat-focused leg day',
    exercises: ['squat', 'rdl', 'leg-press', 'lying-leg-curl', 'standing-calf'],
  },
  {
    id: 'upper',
    name: 'Upper Body',
    category: 'push',
    description: 'Full upper body session',
    exercises: ['bb-bench', 'bb-row', 'ohp', 'lat-pulldown', 'bb-curl', 'tri-pushdown'],
  },
  {
    id: 'lower',
    name: 'Lower Body',
    category: 'legs',
    description: 'Complete lower body',
    exercises: ['squat', 'rdl', 'bulgarian', 'leg-ext', 'seated-leg-curl', 'standing-calf'],
  },
];

const GOAL_LABELS = {
  strength: 'Maximise strength',
  hypertrophy: 'Build muscle',
  recomp: 'Recomposition',
  lose: 'Lose fat',
  gain: 'Gain weight',
};

// ---------- SPLIT PLANNER ----------
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_LABELS = { sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat' };
const DAY_FULL = { sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday' };

const SPLIT_PRESETS = [
  {
    id: 'ppl-6',
    name: 'PPL × 2 · 6 days',
    description: 'Push · Pull · Legs · Push · Pull · Legs · Rest',
    plan: { mon: 'push-a', tue: 'pull-a', wed: 'legs-a', thu: 'push-a', fri: 'pull-a', sat: 'legs-a', sun: 'rest' },
  },
  {
    id: 'ppl-5',
    name: 'PPL · 4–5 days',
    description: 'Flexible PPL with a midweek rest',
    plan: { mon: 'push-a', tue: 'pull-a', wed: 'legs-a', thu: 'rest', fri: 'push-a', sat: 'pull-a', sun: 'rest' },
  },
  {
    id: 'upper-lower-4',
    name: 'Upper / Lower · 4 days',
    description: 'Upper · Lower · Rest · Upper · Lower · Rest · Rest',
    plan: { mon: 'upper', tue: 'lower', wed: 'rest', thu: 'upper', fri: 'lower', sat: 'rest', sun: 'rest' },
  },
  {
    id: 'upper-lower-5',
    name: 'Upper / Lower + PPL · 5 days',
    description: 'Hybrid volume approach',
    plan: { mon: 'upper', tue: 'lower', wed: 'rest', thu: 'push-a', fri: 'pull-a', sat: 'legs-a', sun: 'rest' },
  },
  {
    id: 'fullbody-3',
    name: 'Full Body · 3 days',
    description: 'Mon · Wed · Fri full-body',
    plan: { mon: 'upper', tue: 'rest', wed: 'lower', thu: 'rest', fri: 'upper', sat: 'rest', sun: 'rest' },
  },
];

// ---------- MUSCLE GROUPS for volume heatmap ----------
// Raw exercise muscle labels map into these display groups:
const MUSCLE_GROUP_MAP = {
  'Chest': 'Chest', 'Upper Chest': 'Chest',
  'Upper Back': 'Back', 'Lats': 'Back', 'Mid Back': 'Back', 'Lower Back': 'Back', 'Posterior Chain': 'Back',
  'Shoulders': 'Shoulders', 'Front Delts': 'Shoulders', 'Side Delts': 'Shoulders', 'Rear Delts': 'Shoulders',
  'Biceps': 'Biceps', 'Brachialis': 'Biceps',
  'Triceps': 'Triceps',
  'Forearms': 'Forearms',
  'Quads': 'Quads',
  'Hamstrings': 'Hamstrings',
  'Glutes': 'Glutes',
  'Calves': 'Calves', 'Soleus': 'Calves',
  'Core': 'Core', 'Abs': 'Core', 'Obliques': 'Core', 'Hip Flexors': 'Core',
};

const DISPLAY_MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Forearms'];

// Which exercises are "compound" (longer rest) vs isolation
const COMPOUND_IDS = new Set([
  'bb-bench', 'db-bench', 'bb-incline', 'db-incline', 'ohp', 'db-shoulder', 'cg-bench', 'dips',
  'deadlift', 'sumo-deadlift', 'rdl', 'bb-row', 'db-row', 'cs-row', 'pullup', 'lat-pulldown', 'cable-row',
  'squat', 'front-squat', 'leg-press', 'bulgarian', 'walking-lunge', 'hip-thrust',
]);


// ---------- HELPERS ----------
const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

const exerciseById = (id) => EXERCISES.find(e => e.id === id);

const fmtDate = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
const fmtDay = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { weekday: 'short' });
};
const fmtTime = (iso) => {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};
const daysAgo = (iso) => {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
};
const dateKey = (iso) => new Date(iso).toISOString().slice(0, 10);

// Current day of the week as a key in DAYS
const todayDayKey = () => DAYS[new Date().getDay()];

// Resolve today's planned session from the user's split
function getTodaysPlan(profile) {
  if (!profile?.split?.enabled) return null;
  const day = todayDayKey();
  const templateId = profile.split.plan?.[day] || 'rest';
  if (templateId === 'rest') return { type: 'rest', day };
  const template = TEMPLATES.find(t => t.id === templateId);
  if (!template) return { type: 'rest', day };
  return { type: 'workout', day, template };
}

// Weekly split overview: return [{ day, label, templateName }]
function getSplitOverview(profile) {
  if (!profile?.split?.enabled) return null;
  return DAYS.map(day => {
    const id = profile.split.plan?.[day] || 'rest';
    const t = TEMPLATES.find(x => x.id === id);
    return {
      day,
      label: DAY_LABELS[day],
      full: DAY_FULL[day],
      templateId: id,
      templateName: id === 'rest' ? 'Rest' : (t?.name || id),
      isToday: day === todayDayKey(),
    };
  });
}

// Default rest duration for a given exercise, based on settings and exercise type
function getRestDuration(exerciseId, rest) {
  const ex = exerciseById(exerciseId);
  if (!ex) return rest?.isolation || 90;
  if (COMPOUND_IDS.has(exerciseId)) return rest?.compound || 180;
  if (ex.category === 'core') return rest?.core || 60;
  return rest?.isolation || 90;
}

// Play a small beep sequence. Safe to call anywhere — failures are silent.
function playBeep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const play = (freq, startOffset, dur) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + startOffset;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t);
      osc.stop(t + dur);
    };
    play(680, 0, 0.18);
    play(900, 0.22, 0.18);
    play(1100, 0.44, 0.28);
    setTimeout(() => { try { ctx.close(); } catch {} }, 1000);
  } catch {}
}

function vibrateAlert() {
  try { if (navigator.vibrate) navigator.vibrate([120, 80, 120, 80, 240]); } catch {}
}

// Format seconds as M:SS
const fmtSecs = (s) => {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
};

// Compute volume per display muscle group over last N days
function computeMuscleVolume(workouts, daysBack = 7) {
  const cutoff = Date.now() - daysBack * 24 * 60 * 60 * 1000;
  const volume = {};
  const sets = {};
  for (const w of workouts) {
    if (new Date(w.date).getTime() < cutoff) continue;
    for (const we of w.exercises) {
      const ex = exerciseById(we.exerciseId);
      if (!ex) continue;
      const setCount = we.sets.length;
      for (const s of we.sets) {
        const v = s.weight * s.reps;
        ex.primary.forEach(m => {
          const g = MUSCLE_GROUP_MAP[m];
          if (!g) return;
          volume[g] = (volume[g] || 0) + v;
        });
        ex.secondary.forEach(m => {
          const g = MUSCLE_GROUP_MAP[m];
          if (!g) return;
          volume[g] = (volume[g] || 0) + v * 0.5;
        });
      }
      // Count sets only for primary muscles (more meaningful)
      ex.primary.forEach(m => {
        const g = MUSCLE_GROUP_MAP[m];
        if (!g) return;
        sets[g] = (sets[g] || 0) + setCount;
      });
    }
  }
  return { volume, sets };
}

// Epley 1RM estimate
const oneRM = (weight, reps) => reps > 0 ? Math.round(weight * (1 + reps / 30)) : 0;

// Summary of workouts into concise text (for Claude context)
const workoutSummary = (w) => {
  const ex = w.exercises.map(we => {
    const exInfo = exerciseById(we.exerciseId);
    const name = exInfo?.name || we.exerciseId;
    const sets = we.sets.map(s => `${s.weight}×${s.reps}`).join(', ');
    return `${name} ${sets}`;
  }).join(' | ');
  return `${fmtDate(w.date)} (${fmtDay(w.date)}): ${ex}`;
};

// ---------- RECIPE PARSING HELPERS ----------
// Try to find a plausible recipe title in an assistant message.
// Strategy: first non-empty line, stripped of markdown and trailing colons.
function extractRecipeName(text) {
  if (!text) return '';
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (!lines.length) return '';
  let candidate = lines[0];
  // Strip markdown heading markers, bold/italic, trailing colons
  candidate = candidate.replace(/^#+\s*/, '');
  candidate = candidate.replace(/^\*{1,3}|\*{1,3}$/g, '');
  candidate = candidate.replace(/[:：]\s*$/, '');
  candidate = candidate.replace(/^["'`]|["'`]$/g, '');
  // If too long (likely a sentence), truncate at first comma/period
  if (candidate.length > 60) {
    const cut = candidate.search(/[,.]/);
    if (cut > 10) candidate = candidate.slice(0, cut);
  }
  return candidate.slice(0, 80).trim();
}

// Try to extract macro estimates (protein, carbs, fat, calories) from a message.
function extractMacros(text) {
  if (!text) return null;
  const t = text.toLowerCase();
  const pick = (patterns) => {
    for (const p of patterns) {
      const m = t.match(p);
      if (m) {
        const n = parseFloat(m[1]);
        if (!isNaN(n)) return Math.round(n);
      }
    }
    return null;
  };
  const protein = pick([/(\d+(?:\.\d+)?)\s*g\s*(?:of\s*)?protein/, /protein[:\s~]*(\d+(?:\.\d+)?)\s*g/]);
  const carbs = pick([/(\d+(?:\.\d+)?)\s*g\s*(?:of\s*)?carb/, /carb(?:s|ohydrates?)?[:\s~]*(\d+(?:\.\d+)?)\s*g/]);
  const fat = pick([/(\d+(?:\.\d+)?)\s*g\s*(?:of\s*)?fat/, /fat[:\s~]*(\d+(?:\.\d+)?)\s*g/]);
  const calories = pick([/(\d+(?:\.\d+)?)\s*(?:kcal|calories|cal\b)/, /calories?[:\s~]*(\d+(?:\.\d+)?)/]);
  if (!protein && !carbs && !fat && !calories) return null;
  return { protein, carbs, fat, calories };
}

// ---------- CLAUDE API ----------
async function callClaude({ apiKey, model, system, messages, maxTokens = 2048, useProxy }) {
  const endpoint = useProxy ? '/api/claude' : 'https://api.anthropic.com/v1/messages';
  const headers = useProxy
    ? { 'content-type': 'application/json' }
    : {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
        'anthropic-dangerous-direct-browser-access': 'true',
      };

  if (!useProxy && !apiKey) {
    throw new Error('No API key set. Open Settings and paste your Anthropic API key — or enable server proxy.');
  }

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || 'claude-sonnet-4-6',
      max_tokens: maxTokens,
      system,
      messages,
    }),
  });
  if (!resp.ok) {
    const errBody = await resp.text();
    if (useProxy && resp.status === 500) {
      throw new Error('Server proxy error — make sure ANTHROPIC_API_KEY is set in Vercel environment variables.');
    }
    throw new Error(`Claude API error (${resp.status}): ${errBody.slice(0, 200)}`);
  }
  const data = await resp.json();
  const textBlock = data.content?.find(c => c.type === 'text');
  return textBlock?.text || '';
}

// Build a rich system prompt including the user's profile and recent training
function buildCoachSystem(profile, workouts, metrics) {
  const recent = workouts.slice(-14).reverse();
  const profileLine = [
    profile.name ? profile.name : 'Trainee',
    profile.weightKg ? `${profile.weightKg}kg bodyweight` : null,
    profile.bodyFatPct ? `${profile.bodyFatPct}% BF` : null,
    profile.heightCm ? `${profile.heightCm}cm` : null,
    `goal: ${GOAL_LABELS[profile.goal] || profile.goal}`,
    `${profile.trainingDays || 4} training days/week`,
  ].filter(Boolean).join(' · ');

  const workoutLines = recent.length
    ? recent.slice(0, 10).map(workoutSummary).join('\n')
    : '(no sessions logged yet)';

  // Compute PRs for 5 key lifts
  const keyLifts = ['bb-bench', 'squat', 'deadlift', 'ohp', 'bb-row'];
  const prLines = keyLifts.map(id => {
    const ex = exerciseById(id);
    if (!ex) return null;
    let best = null;
    for (const w of workouts) {
      for (const we of w.exercises) {
        if (we.exerciseId !== id) continue;
        for (const s of we.sets) {
          const est = oneRM(s.weight, s.reps);
          if (!best || est > best.est) best = { est, weight: s.weight, reps: s.reps, date: w.date };
        }
      }
    }
    return best ? `${ex.name}: ${best.weight}kg×${best.reps} (e1RM ${best.est}kg) on ${fmtDate(best.date)}` : `${ex.name}: no data`;
  }).filter(Boolean).join('\n');

  const recentMetrics = metrics.slice(-5).reverse();
  const metricsLine = recentMetrics.length
    ? recentMetrics.map(m => `${fmtDate(m.date)}: ${m.weight ? m.weight + 'kg' : ''} ${m.bodyFat ? m.bodyFat + '% BF' : ''}`.trim()).join(' | ')
    : '(no metrics logged)';

  // Split plan context
  let splitContext = '';
  if (profile.split?.enabled) {
    const todayPlan = getTodaysPlan(profile);
    const overview = getSplitOverview(profile);
    splitContext = `\n\nTRAINING SPLIT\n` +
      overview.map(o => `${o.isToday ? '→ ' : '  '}${o.label}: ${o.templateName}`).join('\n') +
      `\n\nToday (${DAY_FULL[todayDayKey()]}): ${todayPlan.type === 'rest' ? 'Scheduled rest day' : todayPlan.template.name}`;
  }

  // User notes (injuries, constraints, preferences)
  const notesBlock = profile.notes?.trim()
    ? `\n\nUSER NOTES (honour these — injuries, preferences, constraints):\n${profile.notes.trim()}`
    : '';

  return `You are Forge, a personal strength training coach and nutrition guide. Speak directly and concisely. No corporate-speak. No excessive disclaimers. Cite specific numbers (weights, reps, days, grams of protein) based on the user's actual data below.

PROFILE
${profileLine}

RECENT TRAINING (last 14 days, newest first)
${workoutLines}

PERSONAL RECORDS
${prLines}

BODY METRICS
${metricsLine}${splitContext}${notesBlock}

COACHING PRINCIPLES
- Evidence-based strength training: progressive overload, compound lifts, 48hr muscle group recovery.
- Nutrition: high protein (1.6–2.2g/kg bodyweight), moderate carbs timed around training, adequate fat.
- Push the user when the data says they can handle more; recommend rest when recovery is the limiter.
- For images: interpret Zones screenshots, scale readings, body composition scans, food photos, exercise form, gym equipment. Be specific.
- For recipe requests: include complete ingredients, method in 1–2 short paragraphs, macro estimates (protein / carbs / fat / calories).
- If the user's split says today is a specific session or a rest day, respect that unless they explicitly override.
- No dangerous loads or unrealistic rep schemes. Respect recovery and any listed constraints or injuries.

Today's date: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.

When the user greets you or asks open-ended questions, suggest something concretely useful given their data (e.g. "you haven't trained legs in 5 days — here's a session").`;
}

// Convert a File to a base64 data string
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const data = reader.result.split(',')[1];
      resolve({ data, mediaType: file.type });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ==========================================================
   MAIN APP
   ========================================================== */

export default function App() {
  // Persisted state
  const [profile, setProfile] = useState(() => {
    const stored = load(K.profile, DEFAULT_PROFILE);
    // Migration: ensure split field exists on older profiles
    if (!stored.split) stored.split = DEFAULT_PROFILE.split;
    if (!('notes' in stored)) stored.notes = '';
    return stored;
  });
  const [workouts, setWorkouts] = useState(() => load(K.workouts, []));
  const [metrics, setMetrics] = useState(() => load(K.metrics, []));
  const [chat, setChat] = useState(() => load(K.chat, []));
  const [settings, setSettings] = useState(() => {
    const stored = load(K.settings, DEFAULT_SETTINGS);
    // Migration: ensure rest timer settings exist
    if (!stored.rest) stored.rest = DEFAULT_SETTINGS.rest;
    if (!('useProxy' in stored)) stored.useProxy = false;
    return stored;
  });
  const [current, setCurrent] = useState(() => load(K.current, null));
  const [recipes, setRecipes] = useState(() => load(K.recipes, []));

  // Rest timer state — transient (not persisted)
  const [restTimer, setRestTimer] = useState(null); // { startedAt, duration, exerciseName }

  // UI state
  const [tab, setTab] = useState('today');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Persist on change
  useEffect(() => save(K.profile, profile), [profile]);
  useEffect(() => save(K.workouts, workouts), [workouts]);
  useEffect(() => save(K.metrics, metrics), [metrics]);
  useEffect(() => save(K.chat, chat), [chat]);
  useEffect(() => save(K.settings, settings), [settings]);
  useEffect(() => save(K.current, current), [current]);
  useEffect(() => save(K.recipes, recipes), [recipes]);

  // Inject fonts
  useEffect(() => {
    if (document.getElementById('forge-fonts')) return;
    const l = document.createElement('link');
    l.id = 'forge-fonts';
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap';
    document.head.appendChild(l);
  }, []);

  // Online/offline detection
  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const hasOnboarded = profile.name && settings.apiKey;

  const bg = C.bg;

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: bg,
        color: C.textPrimary,
        fontFamily: "'Geist', system-ui, sans-serif",
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <GlobalStyles />

      {/* Main content */}
      <main
        style={{
          flex: 1,
          overflowY: 'auto',
          paddingBottom: 80, // space for bottom tab bar
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        {!hasOnboarded && (
          <OnboardingBanner onOpenSettings={() => setSettingsOpen(true)} />
        )}

        {tab === 'today' && (
          <TodayScreen
            profile={profile}
            workouts={workouts}
            metrics={metrics}
            current={current}
            isOnline={isOnline}
            onOpenSettings={() => setSettingsOpen(true)}
            onStartWorkout={(template) => {
              setCurrent(createWorkout(template));
              setTab('log');
            }}
            onGoToCoach={() => setTab('coach')}
            onGoToLog={() => setTab('log')}
          />
        )}

        {tab === 'log' && (
          <LogScreen
            current={current}
            setCurrent={setCurrent}
            workouts={workouts}
            setWorkouts={setWorkouts}
            settings={settings}
            restTimer={restTimer}
            setRestTimer={setRestTimer}
            onStartWorkout={(template) => setCurrent(createWorkout(template))}
          />
        )}

        {tab === 'coach' && (
          <CoachScreen
            chat={chat}
            setChat={setChat}
            profile={profile}
            workouts={workouts}
            metrics={metrics}
            settings={settings}
            isOnline={isOnline}
            recipes={recipes}
            setRecipes={setRecipes}
            onOpenSettings={() => setSettingsOpen(true)}
            onGoToRecipes={() => setTab('library')}
          />
        )}

        {tab === 'progress' && (
          <ProgressScreen
            workouts={workouts}
            metrics={metrics}
            setMetrics={setMetrics}
            profile={profile}
          />
        )}

        {tab === 'library' && (
          <LibraryScreen
            workouts={workouts}
            recipes={recipes}
            setRecipes={setRecipes}
            onAddToCurrent={(exId) => {
              if (!current) {
                const w = createWorkout();
                w.exercises.push({ exerciseId: exId, sets: [] });
                setCurrent(w);
              } else {
                setCurrent({
                  ...current,
                  exercises: [...current.exercises, { exerciseId: exId, sets: [] }],
                });
              }
              setTab('log');
            }}
          />
        )}
      </main>

      {/* Bottom tab bar */}
      <TabBar tab={tab} setTab={setTab} current={current} />

      {/* Settings modal */}
      {settingsOpen && (
        <SettingsModal
          profile={profile}
          setProfile={setProfile}
          settings={settings}
          setSettings={setSettings}
          workouts={workouts}
          metrics={metrics}
          chat={chat}
          recipes={recipes}
          onClearAll={() => {
            if (window.confirm('Erase all workouts, metrics, chat, and recipes? This cannot be undone.')) {
              setWorkouts([]);
              setMetrics([]);
              setChat([]);
              setRecipes([]);
              setCurrent(null);
            }
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

// ---------- Create a new workout (possibly from a template) ----------
function createWorkout(template) {
  const id = `w-${Date.now()}`;
  const now = new Date().toISOString();
  if (template) {
    return {
      id,
      date: now,
      name: template.name,
      templateId: template.id,
      exercises: template.exercises.map(exId => ({ exerciseId: exId, sets: [] })),
      note: '',
      finishedAt: null,
    };
  }
  return {
    id, date: now, name: 'Freestyle', templateId: null,
    exercises: [], note: '', finishedAt: null,
  };
}

/* ==========================================================
   GLOBAL STYLES
   ========================================================== */
function GlobalStyles() {
  return (
    <style>{`
      .serif { font-family: 'Instrument Serif', 'Times New Roman', serif; font-weight: 400; letter-spacing: -0.015em; }
      .mono { font-family: 'Geist Mono', ui-monospace, monospace; }
      .label { font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: ${C.textTertiary}; font-weight: 500; }
      .subtle { color: ${C.textSecondary}; }
      .dim { color: ${C.textTertiary}; }
      .hairline { background: ${C.border}; height: 1px; border: 0; }

      .card {
        background: ${C.surface1};
        border: 1px solid ${C.border};
        border-radius: 12px;
        padding: 16px;
      }

      .btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 8px;
        padding: 10px 16px; border-radius: 10px;
        font-size: 14px; font-weight: 500;
        border: 1px solid ${C.border};
        color: ${C.textPrimary}; background: ${C.surface2};
        transition: all 0.15s ease;
        cursor: pointer;
        min-height: 40px;
      }
      .btn:hover:not(:disabled) { background: ${C.surface3}; border-color: ${C.borderBright}; }
      .btn:active:not(:disabled) { transform: scale(0.98); }
      .btn:disabled { opacity: 0.4; cursor: not-allowed; }

      .btn-primary {
        background: ${C.accent};
        border-color: ${C.accent};
        color: ${C.bg};
        font-weight: 600;
      }
      .btn-primary:hover:not(:disabled) { background: ${C.accentBright}; border-color: ${C.accentBright}; }

      .btn-ghost {
        background: transparent; border-color: transparent;
        color: ${C.textSecondary};
      }
      .btn-ghost:hover:not(:disabled) { background: ${C.surface2}; color: ${C.textPrimary}; }

      .btn-small { padding: 6px 12px; font-size: 12px; min-height: 32px; }

      .input {
        background: ${C.surface2}; border: 1px solid ${C.border};
        border-radius: 8px; padding: 10px 14px;
        color: ${C.textPrimary}; font-size: 15px;
        width: 100%; transition: border-color 0.15s;
      }
      .input:focus { border-color: ${C.accent}; outline: none; }
      .input::placeholder { color: ${C.textTertiary}; }

      .pill {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 9px; border-radius: 999px;
        font-size: 10px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase;
        background: ${C.surface2}; border: 1px solid ${C.border};
      }
      .pill-accent { background: transparent; color: ${C.accent}; border-color: ${C.accent}; }
      .pill-success { background: transparent; color: ${C.success}; border-color: ${C.success}; }

      .screen {
        padding: 20px 18px 24px;
        max-width: 720px;
        margin: 0 auto;
      }

      .tap { cursor: pointer; user-select: none; transition: opacity 0.15s; }
      .tap:active { opacity: 0.6; }

      /* Number steppers — plus/minus buttons for weight/reps */
      .stepper-btn {
        width: 42px; height: 42px;
        border-radius: 8px;
        background: ${C.surface2}; border: 1px solid ${C.border};
        color: ${C.textPrimary}; font-size: 20px; font-weight: 300;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; user-select: none;
      }
      .stepper-btn:active { background: ${C.surface3}; }

      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }
      .typing { animation: pulse 1.4s ease-in-out infinite; }

      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .fade-in { animation: fadeIn 0.25s ease-out; }

      /* Desktop tweaks */
      @media (min-width: 900px) {
        .screen { padding: 32px 40px; }
      }
    `}</style>
  );
}

/* ==========================================================
   ONBOARDING BANNER
   ========================================================== */
function OnboardingBanner({ onOpenSettings }) {
  return (
    <div style={{
      margin: '12px 18px',
      padding: '14px 16px',
      background: `linear-gradient(135deg, ${C.surface2}, ${C.surface3})`,
      border: `1px dashed ${C.accent}`,
      borderRadius: 12,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    }}>
      <div style={{
        width: 8, height: 8, borderRadius: '50%', background: C.accent,
        flexShrink: 0,
      }} />
      <div style={{ flex: 1, fontSize: 13, color: C.textSecondary, lineHeight: 1.4 }}>
        Finish setting up — add your profile and an API key to unlock the coach.
      </div>
      <button className="btn btn-small btn-primary" onClick={onOpenSettings}>
        Set up
      </button>
    </div>
  );
}

/* ==========================================================
   TAB BAR
   ========================================================== */
function TabBar({ tab, setTab, current }) {
  const tabs = [
    { id: 'today', label: 'Today', icon: IconToday },
    { id: 'log', label: 'Log', icon: IconLog, badge: current ? '•' : null },
    { id: 'coach', label: 'Coach', icon: IconCoach },
    { id: 'progress', label: 'Progress', icon: IconProgress },
    { id: 'library', label: 'Library', icon: IconLibrary },
  ];

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0, left: 0, right: 0,
        background: C.surface1,
        borderTop: `1px solid ${C.border}`,
        paddingBottom: 'env(safe-area-inset-bottom)',
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        zIndex: 50,
      }}
    >
      {tabs.map(t => {
        const active = tab === t.id;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              background: 'transparent', border: 0,
              padding: '10px 4px 8px',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 3,
              color: active ? C.accent : C.textTertiary,
              position: 'relative',
              cursor: 'pointer',
              transition: 'color 0.15s',
            }}
          >
            {t.badge && active === false && (
              <span style={{
                position: 'absolute', top: 8, right: 'calc(50% - 14px)',
                width: 7, height: 7, borderRadius: '50%',
                background: C.accent,
              }} />
            )}
            <Icon active={active} />
            <span style={{
              fontSize: 10,
              letterSpacing: '0.04em',
              fontWeight: active ? 600 : 400,
            }}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* ==========================================================
   ICONS
   ========================================================== */
const IconToday = ({ active }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.5}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const IconLog = ({ active }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.5}>
    <path d="M4 6h4v12H4zM16 6h4v12h-4zM8 10h8M8 14h8M9 8v8M15 8v8" strokeLinecap="round" />
  </svg>
);
const IconCoach = ({ active }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.5}>
    <path d="M21 12c0 4-4 7-9 7-1.5 0-2.9-.3-4.2-.8L3 20l1.3-4.5C3.5 14.3 3 13.2 3 12c0-4 4-7 9-7s9 3 9 7z" strokeLinejoin="round" />
  </svg>
);
const IconProgress = ({ active }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.5}>
    <path d="M3 17l6-6 4 4 8-8M17 7h4v4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconLibrary = ({ active }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.5}>
    <path d="M4 5v14a1 1 0 001 1h14a1 1 0 001-1V5M4 5h16M4 5V3M20 5V3M8 9h8M8 13h5" strokeLinecap="round" />
  </svg>
);
const IconGear = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h0a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51h0a1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v0a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
  </svg>
);
const IconPlus = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
  </svg>
);
const IconImage = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <path d="M21 15l-5-5L5 21" />
  </svg>
);
const IconSend = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M5 12l14-7-7 14-2-5-5-2z" strokeLinejoin="round" />
  </svg>
);

/* ==========================================================
   TODAY SCREEN
   ========================================================== */
function TodayScreen({ profile, workouts, metrics, current, isOnline, onOpenSettings, onStartWorkout, onGoToCoach, onGoToLog }) {
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 5) return 'Late night';
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const daysSinceLast = useMemo(() => {
    if (!workouts.length) return null;
    const last = workouts[workouts.length - 1];
    const ms = Date.now() - new Date(last.finishedAt || last.date).getTime();
    return Math.floor(ms / (1000 * 60 * 60 * 24));
  }, [workouts]);

  const thisWeekCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return workouts.filter(w => new Date(w.date).getTime() > weekAgo).length;
  }, [workouts]);

  const currentWeight = metrics.length ? metrics[metrics.length - 1].weight : profile.weightKg;
  const todaysPlan = getTodaysPlan(profile);

  return (
    <div className="screen">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div className="label" style={{ marginBottom: 4 }}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <div className="serif" style={{ fontSize: 34, lineHeight: 1.05 }}>
            {greeting}{profile.name ? `, ${profile.name.split(' ')[0]}` : ''}.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!isOnline && <span className="pill pill-accent">Offline</span>}
          <button className="btn btn-ghost btn-small tap" onClick={onOpenSettings} aria-label="Settings">
            <IconGear />
          </button>
        </div>
      </div>

      {/* Active workout banner */}
      {current && (
        <div
          onClick={onGoToLog}
          className="tap"
          style={{
            padding: 16,
            background: `linear-gradient(135deg, ${C.accentDim}30, ${C.surface3})`,
            border: `1px solid ${C.accent}`,
            borderRadius: 12,
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div className="label" style={{ color: C.accent, marginBottom: 4 }}>Workout in progress</div>
            <div style={{ fontSize: 17, fontWeight: 500 }}>{current.name}</div>
            <div className="mono" style={{ fontSize: 12, color: C.textSecondary, marginTop: 4 }}>
              {current.exercises.length} exercise{current.exercises.length !== 1 ? 's' : ''} · {current.exercises.reduce((s, e) => s + e.sets.length, 0)} sets logged
            </div>
          </div>
          <div style={{ fontSize: 22, color: C.accent }}>→</div>
        </div>
      )}

      {/* Today's split plan */}
      {!current && todaysPlan && (
        <div style={{ marginBottom: 16 }}>
          {todaysPlan.type === 'rest' ? (
            <div style={{
              padding: '14px 16px',
              background: C.surface1, border: `1px solid ${C.border}`, borderRadius: 12,
              display: 'flex', alignItems: 'center', gap: 12,
            }}>
              <div style={{
                width: 10, height: 10, borderRadius: '50%',
                background: C.textTertiary,
              }} />
              <div style={{ flex: 1 }}>
                <div className="label" style={{ marginBottom: 2 }}>Today's plan</div>
                <div style={{ fontSize: 15, fontWeight: 500 }}>Rest day</div>
              </div>
              <div className="dim" style={{ fontSize: 11 }}>{DAY_FULL[todaysPlan.day]}</div>
            </div>
          ) : (
            <div
              onClick={() => onStartWorkout(todaysPlan.template)}
              className="tap"
              style={{
                padding: '14px 16px',
                background: `linear-gradient(135deg, ${C.accent}25, ${C.surface2})`,
                border: `1px solid ${C.accent}`, borderRadius: 12,
                display: 'flex', alignItems: 'center', gap: 12,
              }}
            >
              <div style={{
                width: 4, alignSelf: 'stretch',
                background: CATEGORY_COLORS[todaysPlan.template.category] || C.accent,
                borderRadius: 2, minHeight: 36,
              }} />
              <div style={{ flex: 1 }}>
                <div className="label" style={{ marginBottom: 2, color: C.accent }}>Today · {DAY_FULL[todaysPlan.day]}</div>
                <div style={{ fontSize: 16, fontWeight: 600 }}>{todaysPlan.template.name}</div>
                <div className="mono" style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>
                  {todaysPlan.template.exercises.length} exercises · tap to start
                </div>
              </div>
              <div style={{ fontSize: 22, color: C.accent }}>→</div>
            </div>
          )}
        </div>
      )}

      {/* Quick stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 18 }}>
        <StatCard
          label="This week"
          value={thisWeekCount}
          unit={`/ ${profile.trainingDays || 4}`}
          accent={thisWeekCount >= (profile.trainingDays || 4) ? C.success : C.accent}
        />
        <StatCard
          label="Last session"
          value={daysSinceLast === null ? '—' : daysSinceLast}
          unit={daysSinceLast === null ? '' : daysSinceLast === 1 ? 'day' : 'days'}
        />
        <StatCard
          label="Bodyweight"
          value={currentWeight || '—'}
          unit={currentWeight ? 'kg' : ''}
        />
      </div>

      {/* Start workout options */}
      {!current && (
        <div style={{ marginBottom: 24 }}>
          <div className="label" style={{ marginBottom: 10 }}>Start a session</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {TEMPLATES.slice(0, 3).map(t => (
              <TemplateCard key={t.id} template={t} onStart={() => onStartWorkout(t)} />
            ))}
            <button
              className="btn tap"
              style={{ padding: '14px', background: C.surface1, border: `1px dashed ${C.border}`, color: C.textSecondary }}
              onClick={() => onStartWorkout(null)}
            >
              <IconPlus />
              Freestyle workout
            </button>
          </div>
        </div>
      )}

      {/* Ask coach CTA */}
      <div
        onClick={onGoToCoach}
        className="tap card"
        style={{ marginBottom: 18, display: 'flex', alignItems: 'center', gap: 14 }}
      >
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: C.bg, flexShrink: 0,
        }}>
          <IconCoach active={true} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 2 }}>Ask the coach</div>
          <div style={{ fontSize: 12, color: C.textSecondary }}>
            Training advice · Image interpretation · Recipe suggestions
          </div>
        </div>
        <div style={{ fontSize: 20, color: C.textTertiary }}>→</div>
      </div>

      {/* Recent activity */}
      {workouts.length > 0 && (
        <div>
          <div className="label" style={{ marginBottom: 10 }}>Recent sessions</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {workouts.slice(-5).reverse().map(w => (
              <WorkoutSummaryCard key={w.id} workout={w} />
            ))}
          </div>
        </div>
      )}

      {workouts.length === 0 && !current && (
        <div style={{
          textAlign: 'center', padding: '32px 16px',
          color: C.textTertiary, fontSize: 13,
          border: `1px dashed ${C.border}`, borderRadius: 12,
        }}>
          No sessions logged yet. Start your first workout above.
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, unit, accent }) {
  return (
    <div className="card" style={{ padding: '12px 14px' }}>
      <div className="label" style={{ fontSize: 9, marginBottom: 6 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span className="serif" style={{ fontSize: 22, color: accent || C.textPrimary, lineHeight: 1 }}>{value}</span>
        {unit && <span className="mono" style={{ fontSize: 11, color: C.textTertiary }}>{unit}</span>}
      </div>
    </div>
  );
}

function TemplateCard({ template, onStart }) {
  const exCount = template.exercises.length;
  return (
    <div
      onClick={onStart}
      className="tap card"
      style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14 }}
    >
      <div style={{
        width: 4, alignSelf: 'stretch',
        background: CATEGORY_COLORS[template.category] || C.accent,
        borderRadius: 2,
        minHeight: 40,
      }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 2 }}>{template.name}</div>
        <div style={{ fontSize: 12, color: C.textSecondary }}>
          {template.description} · {exCount} exercises
        </div>
      </div>
      <div style={{ fontSize: 20, color: C.textTertiary }}>→</div>
    </div>
  );
}

function WorkoutSummaryCard({ workout }) {
  const totalSets = workout.exercises.reduce((s, e) => s + e.sets.length, 0);
  const totalVolume = workout.exercises.reduce((s, e) =>
    s + e.sets.reduce((ss, set) => ss + (set.weight * set.reps), 0), 0
  );
  return (
    <div className="card" style={{ padding: '12px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{workout.name}</div>
        <div className="mono" style={{ fontSize: 11, color: C.textTertiary }}>
          {daysAgo(workout.finishedAt || workout.date)}
        </div>
      </div>
      <div style={{ fontSize: 12, color: C.textSecondary, display: 'flex', gap: 12 }}>
        <span>{workout.exercises.length} exercises</span>
        <span>{totalSets} sets</span>
        <span className="mono">{Math.round(totalVolume)} kg·reps</span>
      </div>
    </div>
  );
}

/* ==========================================================
   REST TIMER PILL — sticky countdown at top of active workout
   ========================================================== */
function RestTimerPill({ timer, settings, onDismiss, onExtend }) {
  const [now, setNow] = useState(Date.now());
  const firedRef = useRef(false);

  useEffect(() => {
    firedRef.current = false;
    if (!timer) return;
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
  }, [timer?.startedAt, timer?.duration]);

  const elapsed = timer ? Math.floor((now - timer.startedAt) / 1000) : 0;
  const remaining = timer ? Math.max(0, timer.duration - elapsed) : 0;
  const isDone = timer ? remaining === 0 : false;
  const pct = timer ? Math.min(100, (elapsed / timer.duration) * 100) : 0;

  // Fire alert exactly once when we hit zero
  useEffect(() => {
    if (timer && isDone && !firedRef.current) {
      firedRef.current = true;
      if (settings?.rest?.sound) playBeep();
      if (settings?.rest?.vibrate) vibrateAlert();
    }
  }, [timer, isDone, settings]);

  if (!timer) return null;

  return (
    <div className="fade-in" style={{
      position: 'sticky',
      top: 'env(safe-area-inset-top, 0)',
      zIndex: 40,
      marginBottom: 12,
      marginLeft: -18,
      marginRight: -18,
      padding: '10px 14px',
      background: isDone
        ? `linear-gradient(135deg, ${C.success}30, ${C.surface3})`
        : `linear-gradient(135deg, ${C.surface3}, ${C.surface2})`,
      border: `1px solid ${isDone ? C.success : C.accent}`,
      display: 'flex',
      alignItems: 'center',
      gap: 10,
    }}>
      {/* Progress ring */}
      <div style={{ position: 'relative', width: 40, height: 40, flexShrink: 0 }}>
        <svg viewBox="0 0 40 40" style={{ width: 40, height: 40, transform: 'rotate(-90deg)' }}>
          <circle cx="20" cy="20" r="17" stroke={C.border} strokeWidth="3" fill="none" />
          <circle
            cx="20" cy="20" r="17"
            stroke={isDone ? C.success : C.accent}
            strokeWidth="3"
            fill="none"
            strokeDasharray={`${(pct / 100) * (2 * Math.PI * 17)} ${2 * Math.PI * 17}`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.2s linear' }}
          />
        </svg>
        {isDone && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            color: C.success, fontSize: 18,
          }}>✓</div>
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="label" style={{
          fontSize: 9,
          color: isDone ? C.success : C.accent,
          marginBottom: 1,
        }}>
          {isDone ? 'Ready for next set' : 'Resting'}
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span className="mono" style={{ fontSize: 18, fontWeight: 500 }}>
            {fmtSecs(remaining)}
          </span>
          <span className="dim" style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            · {timer.exerciseName}
          </span>
        </div>
      </div>

      {!isDone && (
        <button
          className="btn btn-small tap"
          onClick={() => onExtend(30)}
          style={{ padding: '4px 8px', fontSize: 11, minHeight: 0, background: 'transparent' }}
        >
          +30s
        </button>
      )}
      <button
        className="btn-ghost tap"
        onClick={onDismiss}
        style={{ padding: '4px 8px', fontSize: 18, color: C.textTertiary }}
      >×</button>
    </div>
  );
}

/* ==========================================================
   LOG SCREEN — workout logger
   ========================================================== */
function LogScreen({ current, setCurrent, workouts, setWorkouts, settings, restTimer, setRestTimer, onStartWorkout }) {
  const [pickerOpen, setPickerOpen] = useState(false);

  if (!current) {
    // Show start options
    return (
      <div className="screen">
        <div className="label" style={{ marginBottom: 6 }}>Start</div>
        <div className="serif" style={{ fontSize: 30, marginBottom: 20 }}>New session</div>
        <div style={{ display: 'grid', gap: 10, marginBottom: 20 }}>
          {TEMPLATES.map(t => (
            <TemplateCard key={t.id} template={t} onStart={() => onStartWorkout(t)} />
          ))}
          <button
            className="btn tap"
            style={{ padding: 14, background: C.surface1, border: `1px dashed ${C.border}`, color: C.textSecondary, justifyContent: 'flex-start' }}
            onClick={() => onStartWorkout(null)}
          >
            <IconPlus />
            Freestyle workout
          </button>
        </div>

        {/* Recent history */}
        {workouts.length > 0 && (
          <div style={{ marginTop: 30 }}>
            <div className="label" style={{ marginBottom: 10 }}>History</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {workouts.slice(-20).reverse().map(w => (
                <WorkoutDetailCard key={w.id} workout={w} />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Active workout view
  const totalSets = current.exercises.reduce((s, e) => s + e.sets.length, 0);
  const totalVolume = current.exercises.reduce((s, e) =>
    s + e.sets.reduce((ss, set) => ss + (set.weight * set.reps), 0), 0
  );

  const finishWorkout = () => {
    if (totalSets === 0) {
      if (!window.confirm('No sets logged. Discard this workout?')) return;
      setCurrent(null);
      return;
    }
    const finished = { ...current, finishedAt: new Date().toISOString() };
    setWorkouts([...workouts, finished]);
    setCurrent(null);
  };

  const cancelWorkout = () => {
    if (totalSets > 0) {
      if (!window.confirm('Discard this workout? Logged sets will be lost.')) return;
    }
    setCurrent(null);
  };

  const addExercise = (exId) => {
    setCurrent({
      ...current,
      exercises: [...current.exercises, { exerciseId: exId, sets: [] }],
    });
    setPickerOpen(false);
  };

  const updateExercise = (idx, updated) => {
    const nx = [...current.exercises];
    nx[idx] = updated;
    setCurrent({ ...current, exercises: nx });
  };

  const removeExercise = (idx) => {
    if (!window.confirm('Remove this exercise from the workout?')) return;
    setCurrent({
      ...current,
      exercises: current.exercises.filter((_, i) => i !== idx),
    });
  };

  const elapsed = Math.floor((Date.now() - new Date(current.date).getTime()) / 60000);

  return (
    <div className="screen">
      {/* Rest timer pill */}
      {restTimer && (
        <RestTimerPill
          timer={restTimer}
          settings={settings}
          onDismiss={() => setRestTimer(null)}
          onExtend={(secs) => setRestTimer({ ...restTimer, duration: restTimer.duration + secs })}
        />
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
        <div className="label">In progress · {elapsed < 60 ? `${elapsed}min` : `${Math.floor(elapsed/60)}h ${elapsed%60}m`}</div>
        <button className="btn btn-ghost btn-small tap" onClick={cancelWorkout} style={{ color: C.danger }}>
          Discard
        </button>
      </div>
      <input
        className="input"
        style={{ background: 'transparent', border: 0, padding: 0, fontSize: 28, fontFamily: "'Instrument Serif', serif", marginBottom: 16 }}
        value={current.name}
        onChange={(e) => setCurrent({ ...current, name: e.target.value })}
      />

      {/* Quick stats */}
      <div style={{
        display: 'flex', gap: 14, padding: '12px 16px',
        background: C.surface1, borderRadius: 10, marginBottom: 16,
      }}>
        <QuickStat label="Exercises" value={current.exercises.length} />
        <QuickStat label="Sets" value={totalSets} />
        <QuickStat label="Volume" value={Math.round(totalVolume)} suffix="kg·r" />
      </div>

      {/* Exercises */}
      <div style={{ display: 'grid', gap: 14, marginBottom: 16 }}>
        {current.exercises.map((we, i) => (
          <ExerciseLogCard
            key={`${we.exerciseId}-${i}`}
            exerciseLog={we}
            workouts={workouts}
            settings={settings}
            setRestTimer={setRestTimer}
            onUpdate={(upd) => updateExercise(i, upd)}
            onRemove={() => removeExercise(i)}
          />
        ))}
      </div>

      {/* Add exercise button */}
      <button
        className="btn tap"
        style={{ width: '100%', padding: 14, borderStyle: 'dashed', color: C.textSecondary, marginBottom: 14 }}
        onClick={() => setPickerOpen(true)}
      >
        <IconPlus />
        Add exercise
      </button>

      {/* Note */}
      <textarea
        className="input"
        placeholder="Session notes (optional) — how did it feel, energy level, anything to remember..."
        value={current.note}
        onChange={(e) => setCurrent({ ...current, note: e.target.value })}
        style={{ minHeight: 60, resize: 'vertical', marginBottom: 16 }}
      />

      {/* Finish button */}
      <button className="btn btn-primary tap" style={{ width: '100%', padding: '14px' }} onClick={finishWorkout}>
        Finish workout
      </button>

      {/* Exercise picker */}
      {pickerOpen && (
        <ExercisePickerModal
          alreadyAdded={current.exercises.map(e => e.exerciseId)}
          onPick={addExercise}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}

function QuickStat({ label, value, suffix }) {
  return (
    <div style={{ flex: 1 }}>
      <div className="label" style={{ fontSize: 9, marginBottom: 2 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
        <span className="mono" style={{ fontSize: 16, fontWeight: 500 }}>{value}</span>
        {suffix && <span style={{ fontSize: 10, color: C.textTertiary }}>{suffix}</span>}
      </div>
    </div>
  );
}

function ExerciseLogCard({ exerciseLog, workouts, onUpdate, onRemove, settings, setRestTimer }) {
  const ex = exerciseById(exerciseLog.exerciseId);
  if (!ex) return null;

  const [editingIdx, setEditingIdx] = useState(null);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [rpe, setRpe] = useState('');

  // Last session for this exercise
  const lastSession = useMemo(() => {
    for (let i = workouts.length - 1; i >= 0; i--) {
      const w = workouts[i];
      const match = w.exercises.find(e => e.exerciseId === exerciseLog.exerciseId);
      if (match && match.sets.length) return { workout: w, sets: match.sets };
    }
    return null;
  }, [workouts, exerciseLog.exerciseId]);

  // Pre-fill from last set or last session
  useEffect(() => {
    if (editingIdx === null) {
      const lastSet = exerciseLog.sets[exerciseLog.sets.length - 1];
      if (lastSet) {
        setWeight(lastSet.weight.toString());
        setReps(lastSet.reps.toString());
        setRpe(lastSet.rpe?.toString() || '');
      } else if (lastSession?.sets[0]) {
        setWeight(lastSession.sets[0].weight.toString());
        setReps(lastSession.sets[0].reps.toString());
        setRpe('');
      }
    }
  }, [exerciseLog.sets.length, editingIdx, lastSession]);

  const saveSet = () => {
    const w = parseFloat(weight);
    const r = parseInt(reps, 10);
    const rp = rpe ? parseFloat(rpe) : null;
    if (isNaN(w) || isNaN(r) || r < 1) return;

    const newSet = { weight: w, reps: r, rpe: rp };
    const isNewSet = editingIdx === null;
    if (editingIdx !== null) {
      const nx = [...exerciseLog.sets];
      nx[editingIdx] = newSet;
      onUpdate({ ...exerciseLog, sets: nx });
      setEditingIdx(null);
    } else {
      onUpdate({ ...exerciseLog, sets: [...exerciseLog.sets, newSet] });
    }

    // Kick off rest timer only on new sets (not edits), and only if enabled
    if (isNewSet && settings?.rest?.enabled && settings?.rest?.autoStart && setRestTimer) {
      const duration = getRestDuration(exerciseLog.exerciseId, settings.rest);
      setRestTimer({
        startedAt: Date.now(),
        duration,
        exerciseId: exerciseLog.exerciseId,
        exerciseName: ex.name,
      });
    }
  };

  const deleteSet = (idx) => {
    onUpdate({ ...exerciseLog, sets: exerciseLog.sets.filter((_, i) => i !== idx) });
  };

  const adjustWeight = (delta) => {
    const cur = parseFloat(weight) || 0;
    setWeight(Math.max(0, cur + delta).toString());
  };
  const adjustReps = (delta) => {
    const cur = parseInt(reps, 10) || 0;
    setReps(Math.max(0, cur + delta).toString());
  };

  return (
    <div className="card" style={{ padding: 14 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 500 }}>{ex.name}</div>
          <div style={{ fontSize: 11, color: C.textTertiary, marginTop: 2 }}>
            {ex.primary.join(' · ')} {ex.secondary.length ? `+ ${ex.secondary.join(', ')}` : ''}
          </div>
        </div>
        <button className="btn-ghost tap" onClick={onRemove} style={{ fontSize: 18, color: C.textTertiary, padding: '0 4px' }}>
          ×
        </button>
      </div>

      {/* Last session reference */}
      {lastSession && (
        <div style={{
          fontSize: 11, color: C.textSecondary,
          padding: '6px 10px', background: C.surface2, borderRadius: 6,
          marginBottom: 10,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6,
        }}>
          <span>Last ({daysAgo(lastSession.workout.finishedAt || lastSession.workout.date)}):</span>
          <span className="mono" style={{ color: C.textPrimary, fontSize: 11 }}>
            {lastSession.sets.map(s => `${s.weight}×${s.reps}`).join(' · ')}
          </span>
        </div>
      )}

      {/* Sets logged */}
      {exerciseLog.sets.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          {exerciseLog.sets.map((s, i) => (
            <div
              key={i}
              className="tap"
              onClick={() => {
                setEditingIdx(i);
                setWeight(s.weight.toString());
                setReps(s.reps.toString());
                setRpe(s.rpe?.toString() || '');
              }}
              style={{
                display: 'grid',
                gridTemplateColumns: '28px 1fr 1fr 60px 32px',
                gap: 8,
                alignItems: 'center',
                padding: '8px 4px',
                borderBottom: i < exerciseLog.sets.length - 1 ? `1px solid ${C.border}` : 0,
              }}
            >
              <span className="mono" style={{ color: C.textTertiary, fontSize: 12 }}>{i + 1}</span>
              <span className="mono" style={{ fontSize: 15 }}>{s.weight} <span style={{ color: C.textTertiary, fontSize: 11 }}>kg</span></span>
              <span className="mono" style={{ fontSize: 15 }}>{s.reps} <span style={{ color: C.textTertiary, fontSize: 11 }}>reps</span></span>
              <span className="mono" style={{ fontSize: 11, color: C.textTertiary, textAlign: 'right' }}>
                {s.rpe ? `RPE ${s.rpe}` : ''}
              </span>
              <button
                className="btn-ghost tap"
                style={{ padding: 0, color: C.textTertiary, fontSize: 16 }}
                onClick={(e) => { e.stopPropagation(); deleteSet(i); }}
              >×</button>
            </div>
          ))}
        </div>
      )}

      {/* Set input */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
        <div style={{ flex: 1 }}>
          <div className="label" style={{ fontSize: 9, marginBottom: 3 }}>Weight (kg)</div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="stepper-btn" onClick={() => adjustWeight(-2.5)}>−</button>
            <input
              className="input"
              inputMode="decimal"
              style={{ textAlign: 'center', fontFamily: "'Geist Mono', monospace", padding: '8px' }}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="0"
            />
            <button className="stepper-btn" onClick={() => adjustWeight(2.5)}>+</button>
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div className="label" style={{ fontSize: 9, marginBottom: 3 }}>Reps</div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="stepper-btn" onClick={() => adjustReps(-1)}>−</button>
            <input
              className="input"
              inputMode="numeric"
              style={{ textAlign: 'center', fontFamily: "'Geist Mono', monospace", padding: '8px' }}
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              placeholder="0"
            />
            <button className="stepper-btn" onClick={() => adjustReps(1)}>+</button>
          </div>
        </div>
        <div style={{ width: 70 }}>
          <div className="label" style={{ fontSize: 9, marginBottom: 3 }}>RPE</div>
          <input
            className="input"
            inputMode="decimal"
            style={{ textAlign: 'center', fontFamily: "'Geist Mono', monospace", padding: '10px 6px' }}
            value={rpe}
            onChange={(e) => setRpe(e.target.value)}
            placeholder="—"
          />
        </div>
      </div>

      <button
        className="btn btn-primary tap"
        style={{ width: '100%', marginTop: 10 }}
        onClick={saveSet}
        disabled={!weight || !reps}
      >
        {editingIdx !== null ? 'Update set' : `Log set ${exerciseLog.sets.length + 1}`}
      </button>
      {editingIdx !== null && (
        <button
          className="btn btn-ghost btn-small tap"
          style={{ width: '100%', marginTop: 6 }}
          onClick={() => setEditingIdx(null)}
        >
          Cancel edit
        </button>
      )}
    </div>
  );
}

function WorkoutDetailCard({ workout }) {
  const [expanded, setExpanded] = useState(false);
  const totalSets = workout.exercises.reduce((s, e) => s + e.sets.length, 0);
  return (
    <div className="card" style={{ padding: '12px 14px', cursor: 'pointer' }} onClick={() => setExpanded(!expanded)}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 500 }}>{workout.name}</div>
          <div style={{ fontSize: 11, color: C.textTertiary, marginTop: 2 }}>
            {fmtDate(workout.date)} · {fmtDay(workout.date)} · {workout.exercises.length} ex · {totalSets} sets
          </div>
        </div>
        <span style={{ color: C.textTertiary }}>{expanded ? '−' : '+'}</span>
      </div>
      {expanded && (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
          {workout.exercises.map((we, i) => {
            const ex = exerciseById(we.exerciseId);
            return (
              <div key={i} style={{ marginBottom: 8, fontSize: 13 }}>
                <div style={{ fontWeight: 500, marginBottom: 3 }}>{ex?.name || we.exerciseId}</div>
                <div className="mono" style={{ fontSize: 12, color: C.textSecondary }}>
                  {we.sets.map(s => `${s.weight}×${s.reps}${s.rpe ? ` @${s.rpe}` : ''}`).join(' · ')}
                </div>
              </div>
            );
          })}
          {workout.note && (
            <div style={{ marginTop: 10, padding: 10, background: C.surface2, borderRadius: 6, fontSize: 12, color: C.textSecondary, fontStyle: 'italic' }}>
              {workout.note}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ==========================================================
   EXERCISE PICKER MODAL
   ========================================================== */
function ExercisePickerModal({ alreadyAdded, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = EXERCISES.filter(e => {
    if (filter !== 'all' && e.category !== filter) return false;
    if (query && !e.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.6)',
      zIndex: 100,
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.surface1,
          width: '100%',
          maxWidth: 600,
          maxHeight: '85vh',
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          display: 'flex', flexDirection: 'column',
          borderTop: `1px solid ${C.border}`,
        }}
      >
        <div style={{ padding: '16px 18px 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <div className="serif" style={{ fontSize: 22 }}>Add exercise</div>
            <button className="btn-ghost tap" onClick={onClose} style={{ fontSize: 20, color: C.textTertiary }}>×</button>
          </div>
          <input
            className="input"
            placeholder="Search..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            style={{ marginBottom: 10 }}
          />
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
            {['all', 'push', 'pull', 'legs', 'core'].map(cat => (
              <button
                key={cat}
                className="btn btn-small tap"
                onClick={() => setFilter(cat)}
                style={{
                  background: filter === cat ? C.accent : C.surface2,
                  color: filter === cat ? C.bg : C.textSecondary,
                  borderColor: filter === cat ? C.accent : C.border,
                  textTransform: 'capitalize',
                  minHeight: 28,
                }}
              >
                {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>
        <div style={{ overflowY: 'auto', flex: 1, padding: '0 18px 24px' }}>
          {filtered.map(ex => {
            const added = alreadyAdded.includes(ex.id);
            return (
              <div
                key={ex.id}
                onClick={() => !added && onPick(ex.id)}
                className={added ? '' : 'tap'}
                style={{
                  padding: '12px 10px',
                  borderBottom: `1px solid ${C.border}`,
                  display: 'flex', alignItems: 'center', gap: 10,
                  opacity: added ? 0.5 : 1,
                  cursor: added ? 'default' : 'pointer',
                }}
              >
                <div style={{
                  width: 3, height: 24,
                  background: CATEGORY_COLORS[ex.category],
                  borderRadius: 2,
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{ex.name}</div>
                  <div style={{ fontSize: 11, color: C.textTertiary, marginTop: 2 }}>
                    {ex.primary.join(', ')} · {ex.equipment}
                  </div>
                </div>
                {added ? (
                  <span className="pill" style={{ fontSize: 9 }}>Added</span>
                ) : (
                  <span style={{ color: C.accent, fontSize: 18 }}>+</span>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: 30, color: C.textTertiary, fontSize: 13 }}>
              No exercises match.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================
   COACH SCREEN — Chat with Claude
   ========================================================== */
function CoachScreen({ chat, setChat, profile, workouts, metrics, settings, isOnline, recipes, setRecipes, onOpenSettings, onGoToRecipes }) {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]); // {file, data, mediaType, preview}
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chat, sending]);

  const canSend = (input.trim() || attachments.length > 0) && !sending;
  const hasApiKey = !!settings.apiKey;
  const canUse = settings.useProxy || hasApiKey;

  const send = async () => {
    if (!canSend) return;
    if (!canUse) {
      setError('Set your Anthropic API key in Settings first — or enable the server proxy.');
      return;
    }
    if (!isOnline) {
      setError("You're offline. The coach needs internet to think.");
      return;
    }

    setError(null);

    // Build content (images then text)
    const content = [
      ...attachments.map(a => ({
        type: 'image',
        source: { type: 'base64', media_type: a.mediaType, data: a.data },
      })),
      ...(input.trim() ? [{ type: 'text', text: input.trim() }] : []),
    ];

    const newUserMsg = {
      role: 'user',
      content,
      displayText: input.trim(),
      imagePreviews: attachments.map(a => a.preview),
      timestamp: Date.now(),
    };

    // Keep only last 20 messages for context (token management)
    const historyForApi = [...chat, newUserMsg].slice(-20).map(m => ({
      role: m.role,
      content: m.content,
    }));

    setChat([...chat, newUserMsg]);
    setInput('');
    setAttachments([]);
    setSending(true);

    try {
      const systemPrompt = buildCoachSystem(profile, workouts, metrics);
      const reply = await callClaude({
        apiKey: settings.apiKey,
        model: settings.model,
        system: systemPrompt,
        messages: historyForApi,
        useProxy: settings.useProxy,
      });
      setChat(prev => [...prev, {
        role: 'assistant',
        content: [{ type: 'text', text: reply }],
        displayText: reply,
        timestamp: Date.now(),
      }]);
    } catch (e) {
      setError(e.message || 'Something went wrong.');
    } finally {
      setSending(false);
    }
  };

  const handleFile = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const processed = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const { data, mediaType } = await fileToBase64(file);
        const preview = URL.createObjectURL(file);
        processed.push({ file, data, mediaType, preview });
      } catch {}
    }
    setAttachments([...attachments, ...processed]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const quickPrompts = [
    'What should I train today?',
    'Suggest a high-protein dinner',
    'How am I progressing?',
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 64px)', minHeight: 400 }}>
      {/* Header */}
      <div style={{ padding: '18px 18px 10px', borderBottom: `1px solid ${C.border}` }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div>
            <div className="label">Coach</div>
            <div className="serif" style={{ fontSize: 22, lineHeight: 1.1 }}>Ask anything</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!isOnline && <span className="pill pill-accent">Offline</span>}
            {recipes && recipes.length > 0 && (
              <button
                className="btn btn-ghost btn-small tap"
                onClick={onGoToRecipes}
                style={{ color: C.textSecondary, fontSize: 11 }}
                title="View saved recipes"
              >
                {recipes.length} {recipes.length === 1 ? 'recipe' : 'recipes'} ↗
              </button>
            )}
            {chat.length > 0 && (
              <button
                className="btn btn-ghost btn-small tap"
                onClick={() => { if (window.confirm('Clear chat history?')) setChat([]); }}
                style={{ color: C.textTertiary, fontSize: 11 }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Message list */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '14px 16px' }}>
        {chat.length === 0 && (
          <div style={{ textAlign: 'center', padding: '30px 20px' }}>
            <div style={{
              width: 60, height: 60, borderRadius: 16,
              background: `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              color: C.bg, marginBottom: 14,
            }}>
              <IconCoach active={true} />
            </div>
            <div className="serif" style={{ fontSize: 22, marginBottom: 8 }}>Your AI strength coach</div>
            <div style={{ fontSize: 13, color: C.textSecondary, maxWidth: 320, margin: '0 auto', lineHeight: 1.5 }}>
              Ask about training, upload a Zones screenshot or progress photo for interpretation, or request a high-protein recipe. Your workout history and split plan give the coach full context.
            </div>
            {!canUse && (
              <button className="btn btn-primary tap" onClick={onOpenSettings} style={{ marginTop: 20 }}>
                Set up API key
              </button>
            )}
          </div>
        )}

        {chat.map((msg, i) => (
          <ChatMessage
            key={i}
            message={msg}
            canSaveRecipe={msg.role === 'assistant' && !!setRecipes}
            onSaveRecipe={() => {
              const suggestedName = extractRecipeName(msg.displayText) || 'Recipe';
              const name = window.prompt('Recipe name:', suggestedName);
              if (!name) return;
              const macros = extractMacros(msg.displayText);
              const newRecipe = {
                id: `r-${Date.now()}`,
                name: name.trim(),
                createdAt: new Date().toISOString(),
                source: 'coach',
                rawText: msg.displayText,
                macros,
              };
              setRecipes([...(recipes || []), newRecipe]);
            }}
          />
        ))}

        {sending && (
          <div style={{ display: 'flex', gap: 8, padding: '10px 0' }}>
            <div className="typing" style={{
              width: 8, height: 8, borderRadius: '50%', background: C.accent,
            }} />
            <div className="typing" style={{
              width: 8, height: 8, borderRadius: '50%', background: C.accent,
              animationDelay: '0.2s',
            }} />
            <div className="typing" style={{
              width: 8, height: 8, borderRadius: '50%', background: C.accent,
              animationDelay: '0.4s',
            }} />
          </div>
        )}

        {error && (
          <div className="fade-in" style={{
            padding: 12, background: `${C.danger}15`, border: `1px solid ${C.danger}`,
            borderRadius: 8, fontSize: 12, color: C.danger, marginTop: 10,
          }}>
            {error}
            {error.includes('API key') && (
              <button className="btn btn-small btn-primary tap" onClick={onOpenSettings} style={{ marginTop: 8 }}>
                Open Settings
              </button>
            )}
          </div>
        )}
      </div>

      {/* Quick prompts */}
      {chat.length === 0 && canUse && (
        <div style={{ padding: '0 16px 8px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {quickPrompts.map(p => (
            <button
              key={p}
              className="btn btn-small tap"
              onClick={() => setInput(p)}
              style={{ fontSize: 12, color: C.textSecondary }}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Attachments preview */}
      {attachments.length > 0 && (
        <div style={{ padding: '8px 16px', display: 'flex', gap: 8, overflowX: 'auto' }}>
          {attachments.map((a, i) => (
            <div key={i} style={{ position: 'relative', flexShrink: 0 }}>
              <img
                src={a.preview}
                alt=""
                style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 8, border: `1px solid ${C.border}` }}
              />
              <button
                className="tap"
                onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))}
                style={{
                  position: 'absolute', top: -6, right: -6,
                  width: 20, height: 20, borderRadius: '50%',
                  background: C.bg, border: `1px solid ${C.border}`,
                  color: C.textPrimary, cursor: 'pointer',
                  fontSize: 12, lineHeight: 1, padding: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >×</button>
            </div>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{
        padding: '10px 12px 14px',
        borderTop: `1px solid ${C.border}`,
        display: 'flex', gap: 8, alignItems: 'flex-end',
      }}>
        <button
          className="btn btn-ghost tap"
          onClick={() => fileRef.current?.click()}
          style={{ padding: '8px', color: C.textSecondary, minHeight: 40 }}
          aria-label="Attach image"
        >
          <IconImage />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleFile}
        />
        <textarea
          className="input"
          placeholder={hasApiKey ? 'Message the coach...' : 'Set API key in Settings first'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.metaKey) {
              e.preventDefault();
              send();
            }
          }}
          disabled={!hasApiKey || !isOnline}
          rows={1}
          style={{ resize: 'none', minHeight: 40, maxHeight: 120, fontSize: 15, padding: '10px 14px' }}
        />
        <button
          className="btn btn-primary tap"
          onClick={send}
          disabled={!canSend}
          style={{ padding: '10px 14px', minHeight: 40 }}
        >
          <IconSend />
        </button>
      </div>
    </div>
  );
}

function ChatMessage({ message, canSaveRecipe, onSaveRecipe }) {
  const isUser = message.role === 'user';
  const [saved, setSaved] = useState(false);
  return (
    <div className="fade-in" style={{
      display: 'flex',
      justifyContent: isUser ? 'flex-end' : 'flex-start',
      marginBottom: 14,
    }}>
      <div style={{
        maxWidth: '80%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
      }}>
        <div style={{
          padding: '10px 14px',
          borderRadius: 14,
          background: isUser ? C.surface3 : C.surface1,
          border: `1px solid ${isUser ? C.borderBright : C.border}`,
          fontSize: 14,
          lineHeight: 1.5,
          color: C.textPrimary,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}>
          {message.imagePreviews && message.imagePreviews.length > 0 && (
            <div style={{ display: 'flex', gap: 6, marginBottom: message.displayText ? 8 : 0, flexWrap: 'wrap' }}>
              {message.imagePreviews.map((p, i) => (
                <img key={i} src={p} alt="" style={{ maxWidth: 120, maxHeight: 120, borderRadius: 6 }} />
              ))}
            </div>
          )}
          {message.displayText}
        </div>
        {canSaveRecipe && !saved && (
          <button
            className="btn-ghost tap"
            onClick={() => { onSaveRecipe(); setSaved(true); }}
            style={{
              marginTop: 6,
              fontSize: 11,
              color: C.textTertiary,
              padding: '4px 8px',
              border: `1px solid ${C.border}`,
              borderRadius: 6,
              background: 'transparent',
              cursor: 'pointer',
            }}
          >
            ＋ Save as recipe
          </button>
        )}
        {saved && (
          <div style={{ marginTop: 6, fontSize: 11, color: C.success, padding: '4px 0' }}>
            ✓ Saved to recipes
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================
   PROGRESS SCREEN
   ========================================================== */
function ProgressScreen({ workouts, metrics, setMetrics, profile }) {
  const [subtab, setSubtab] = useState('body');
  const [showMetricEntry, setShowMetricEntry] = useState(false);

  return (
    <div className="screen">
      <div className="label" style={{ marginBottom: 6 }}>Progress</div>
      <div className="serif" style={{ fontSize: 30, marginBottom: 16 }}>Track the trends</div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 20, borderBottom: `1px solid ${C.border}` }}>
        {['body', 'lifts', 'volume'].map(t => (
          <button
            key={t}
            onClick={() => setSubtab(t)}
            className="tap"
            style={{
              background: 'transparent', border: 0,
              padding: '10px 14px',
              color: subtab === t ? C.accent : C.textSecondary,
              fontWeight: subtab === t ? 600 : 400,
              fontSize: 13,
              borderBottom: `2px solid ${subtab === t ? C.accent : 'transparent'}`,
              marginBottom: -1,
              cursor: 'pointer',
              textTransform: 'capitalize',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {subtab === 'body' && (
        <BodyProgress
          metrics={metrics}
          setMetrics={setMetrics}
          profile={profile}
          showEntry={showMetricEntry}
          setShowEntry={setShowMetricEntry}
        />
      )}

      {subtab === 'lifts' && <LiftsProgress workouts={workouts} />}

      {subtab === 'volume' && <VolumeHeatmap workouts={workouts} />}
    </div>
  );
}

function BodyProgress({ metrics, setMetrics, showEntry, setShowEntry }) {
  const sorted = [...metrics].sort((a, b) => new Date(a.date) - new Date(b.date));
  const latest = sorted[sorted.length - 1];
  const weekAgo = sorted.filter(m => Date.now() - new Date(m.date).getTime() < 8 * 24 * 60 * 60 * 1000)[0];

  const weightDelta = latest && weekAgo ? (latest.weight - weekAgo.weight) : null;
  const bfDelta = latest && weekAgo && latest.bodyFat && weekAgo.bodyFat ? (latest.bodyFat - weekAgo.bodyFat) : null;

  return (
    <>
      {/* Current stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
        <BigStat
          label="Weight"
          value={latest?.weight || '—'}
          unit={latest?.weight ? 'kg' : ''}
          delta={weightDelta}
        />
        <BigStat
          label="Body fat"
          value={latest?.bodyFat || '—'}
          unit={latest?.bodyFat ? '%' : ''}
          delta={bfDelta}
        />
      </div>

      {/* Charts */}
      {sorted.length >= 2 && (
        <>
          <SimpleChart data={sorted.filter(m => m.weight).map(m => ({ x: m.date, y: m.weight }))} label="Weight (kg)" color={C.accent} />
          {sorted.some(m => m.bodyFat) && (
            <SimpleChart data={sorted.filter(m => m.bodyFat).map(m => ({ x: m.date, y: m.bodyFat }))} label="Body fat (%)" color={C.info} />
          )}
        </>
      )}

      {/* Add button */}
      <button className="btn btn-primary tap" style={{ width: '100%', marginTop: 14 }} onClick={() => setShowEntry(true)}>
        <IconPlus />
        Log measurement
      </button>

      {/* History */}
      {sorted.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div className="label" style={{ marginBottom: 8 }}>History</div>
          <div>
            {sorted.slice().reverse().map((m, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 4px', borderBottom: `1px solid ${C.border}`, fontSize: 13,
              }}>
                <div>
                  <div style={{ fontSize: 13 }}>{fmtDate(m.date)}</div>
                  <div className="dim" style={{ fontSize: 10 }}>{fmtDay(m.date)}</div>
                </div>
                <div className="mono" style={{ fontSize: 13 }}>
                  {m.weight && <span>{m.weight} kg</span>}
                  {m.weight && m.bodyFat && <span style={{ color: C.textTertiary }}> · </span>}
                  {m.bodyFat && <span>{m.bodyFat}%</span>}
                </div>
                <button
                  className="btn-ghost tap"
                  onClick={() => {
                    if (window.confirm('Delete this entry?')) {
                      setMetrics(metrics.filter(x => x !== m));
                    }
                  }}
                  style={{ color: C.textTertiary, fontSize: 14, padding: 0 }}
                >×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showEntry && (
        <MetricEntryModal
          onSave={(entry) => {
            setMetrics([...metrics, entry]);
            setShowEntry(false);
          }}
          onClose={() => setShowEntry(false)}
        />
      )}
    </>
  );
}

function BigStat({ label, value, unit, delta }) {
  return (
    <div className="card">
      <div className="label" style={{ marginBottom: 6 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span className="serif" style={{ fontSize: 30, lineHeight: 1 }}>{value}</span>
        {unit && <span className="mono" style={{ fontSize: 13, color: C.textTertiary }}>{unit}</span>}
      </div>
      {delta !== null && delta !== undefined && (
        <div style={{
          fontSize: 11, marginTop: 6,
          color: delta > 0 ? (label === 'Body fat' ? C.danger : C.accent) : (label === 'Body fat' ? C.success : C.info),
        }}>
          {delta > 0 ? '+' : ''}{delta.toFixed(1)} past 7d
        </div>
      )}
    </div>
  );
}

function MetricEntryModal({ onSave, onClose }) {
  const [weight, setWeight] = useState('');
  const [bf, setBf] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.surface1, borderRadius: 16, padding: 22,
          width: '100%', maxWidth: 400,
          border: `1px solid ${C.border}`,
        }}
      >
        <div className="serif" style={{ fontSize: 24, marginBottom: 18 }}>Log measurement</div>
        <div style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
          <div>
            <div className="label" style={{ marginBottom: 5 }}>Date</div>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <div className="label" style={{ marginBottom: 5 }}>Weight (kg)</div>
            <input className="input" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 82.5" />
          </div>
          <div>
            <div className="label" style={{ marginBottom: 5 }}>Body fat % (optional)</div>
            <input className="input" inputMode="decimal" value={bf} onChange={(e) => setBf(e.target.value)} placeholder="e.g. 18.5" />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn tap" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary tap"
            style={{ flex: 1 }}
            disabled={!weight && !bf}
            onClick={() => {
              onSave({
                date: new Date(date).toISOString(),
                weight: weight ? parseFloat(weight) : null,
                bodyFat: bf ? parseFloat(bf) : null,
              });
            }}
          >Save</button>
        </div>
      </div>
    </div>
  );
}

function SimpleChart({ data, label, color }) {
  if (data.length < 2) return null;
  const W = 320, H = 120, P = 20;
  const xs = data.map((_, i) => i);
  const ys = data.map(d => d.y);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const yRange = yMax - yMin || 1;
  const xScale = (i) => P + (i / (data.length - 1)) * (W - 2 * P);
  const yScale = (y) => H - P - ((y - yMin) / yRange) * (H - 2 * P);

  const pathData = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i).toFixed(1)} ${yScale(d.y).toFixed(1)}`).join(' ');

  return (
    <div className="card" style={{ marginBottom: 12, padding: '14px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
        <div className="label">{label}</div>
        <div className="mono" style={{ fontSize: 11, color: C.textSecondary }}>
          {yMin.toFixed(1)} – {yMax.toFixed(1)}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H, display: 'block' }}>
        <path d={pathData} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => (
          <circle key={i} cx={xScale(i)} cy={yScale(d.y)} r="3" fill={color} />
        ))}
        {/* Y-axis labels */}
        <text x={2} y={P + 4} fill={C.textTertiary} fontSize="9" fontFamily="Geist Mono">{yMax.toFixed(1)}</text>
        <text x={2} y={H - P + 4} fill={C.textTertiary} fontSize="9" fontFamily="Geist Mono">{yMin.toFixed(1)}</text>
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.textTertiary, marginTop: 4 }}>
        <span>{fmtDate(data[0].x)}</span>
        <span>{fmtDate(data[data.length - 1].x)}</span>
      </div>
    </div>
  );
}

function LiftsProgress({ workouts }) {
  // Key lifts
  const keyLifts = [
    { id: 'bb-bench', label: 'Bench' },
    { id: 'squat', label: 'Squat' },
    { id: 'deadlift', label: 'Deadlift' },
    { id: 'ohp', label: 'OHP' },
    { id: 'bb-row', label: 'Row' },
  ];

  const liftStats = keyLifts.map(lift => {
    const history = [];
    for (const w of workouts) {
      const exLog = w.exercises.find(e => e.exerciseId === lift.id);
      if (!exLog) continue;
      for (const s of exLog.sets) {
        history.push({ date: w.date, weight: s.weight, reps: s.reps, e1rm: oneRM(s.weight, s.reps) });
      }
    }
    history.sort((a, b) => new Date(a.date) - new Date(b.date));
    const prByE1RM = history.reduce((best, s) => !best || s.e1rm > best.e1rm ? s : best, null);
    return { lift, history, pr: prByE1RM };
  });

  const hasAnyData = liftStats.some(s => s.history.length > 0);

  if (!hasAnyData) {
    return (
      <div style={{
        textAlign: 'center', padding: '40px 20px',
        color: C.textTertiary, border: `1px dashed ${C.border}`, borderRadius: 12,
        fontSize: 13,
      }}>
        Log a few workouts with your main lifts to see progression charts here.
      </div>
    );
  }

  return (
    <div>
      {liftStats.map(({ lift, history, pr }) => (
        <div key={lift.id} className="card" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{lift.label}</div>
            {pr ? (
              <div style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
                <span className="pill pill-success" style={{ fontSize: 9 }}>PR</span>
                <span className="mono" style={{ fontSize: 14 }}>
                  {pr.weight}×{pr.reps}
                </span>
                <span className="mono" style={{ fontSize: 11, color: C.textTertiary }}>
                  e1RM {pr.e1rm}
                </span>
              </div>
            ) : (
              <span className="dim" style={{ fontSize: 11 }}>No data</span>
            )}
          </div>
          {history.length >= 2 ? (
            <svg viewBox="0 0 320 60" style={{ width: '100%', height: 60, display: 'block' }}>
              <LineGraph
                data={history.map((h, i) => ({ x: i, y: h.e1rm }))}
                color={C.accent}
                w={320} h={60}
              />
            </svg>
          ) : history.length === 1 ? (
            <div className="mono dim" style={{ fontSize: 11 }}>Single data point — log another session to see progression.</div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function LineGraph({ data, color, w, h }) {
  if (data.length < 2) return null;
  const P = 6;
  const ys = data.map(d => d.y);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const range = yMax - yMin || 1;
  const xStep = (w - 2 * P) / (data.length - 1);
  const pts = data.map((d, i) => ({
    x: P + i * xStep,
    y: h - P - ((d.y - yMin) / range) * (h - 2 * P),
  }));
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return (
    <>
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="1.8" fill={color} />
      ))}
    </>
  );
}

/* ==========================================================
   VOLUME HEATMAP — training volume by muscle group, last 7 days
   ========================================================== */
function VolumeHeatmap({ workouts }) {
  const [windowDays, setWindowDays] = useState(7);
  const { volume, sets } = useMemo(() => computeMuscleVolume(workouts, windowDays), [workouts, windowDays]);

  const entries = DISPLAY_MUSCLES.map(m => ({
    muscle: m,
    volume: Math.round(volume[m] || 0),
    sets: sets[m] || 0,
  }));
  const maxVol = Math.max(1, ...entries.map(e => e.volume));
  const totalVol = entries.reduce((s, e) => s + e.volume, 0);
  const sorted = [...entries].sort((a, b) => b.volume - a.volume);

  // Color lerp: cold (0) → warm (1)
  const heatColor = (ratio) => {
    if (ratio <= 0) return C.surface2;
    // Low: cool blue; Mid: amber; High: bright amber
    if (ratio < 0.33) {
      // Surface2 → deep amber
      const a = Math.round(40 + ratio * 3 * 40); // 40 → 80% alpha feel
      return `rgba(179, 127, 51, ${0.15 + ratio * 0.35})`;
    }
    if (ratio < 0.66) {
      return `rgba(233, 165, 71, ${0.35 + (ratio - 0.33) * 0.6})`;
    }
    return `rgba(248, 209, 91, ${0.6 + (ratio - 0.66) * 1.2})`;
  };

  const textColorFor = (ratio) => ratio > 0.4 ? C.bg : C.textPrimary;

  if (totalVol === 0) {
    return (
      <div style={{
        textAlign: 'center', padding: '40px 20px',
        color: C.textTertiary, border: `1px dashed ${C.border}`, borderRadius: 12,
        fontSize: 13,
      }}>
        No training volume in the last {windowDays} days. Log a workout to see the heatmap light up.
      </div>
    );
  }

  return (
    <div>
      {/* Window selector */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        {[7, 14, 30].map(d => (
          <button
            key={d}
            className="btn btn-small tap"
            onClick={() => setWindowDays(d)}
            style={{
              background: windowDays === d ? C.accent : C.surface2,
              color: windowDays === d ? C.bg : C.textSecondary,
              borderColor: windowDays === d ? C.accent : C.border,
              fontSize: 11, minHeight: 28,
            }}
          >
            Last {d} days
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="card" style={{ padding: '12px 14px', marginBottom: 14 }}>
        <div className="label" style={{ marginBottom: 4 }}>Total volume</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span className="serif" style={{ fontSize: 26, lineHeight: 1 }}>{totalVol.toLocaleString()}</span>
          <span className="mono" style={{ fontSize: 11, color: C.textTertiary }}>kg · reps</span>
        </div>
      </div>

      {/* Body silhouette */}
      <BodySilhouette volumeByMuscle={volume} maxVol={maxVol} />

      {/* Grid of muscle cards */}
      <div className="label" style={{ marginBottom: 8 }}>By muscle group</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 20 }}>
        {sorted.map(e => {
          const ratio = e.volume / maxVol;
          return (
            <div
              key={e.muscle}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: e.volume > 0 ? heatColor(ratio) : C.surface1,
                border: `1px solid ${e.volume > 0 ? 'transparent' : C.border}`,
                color: e.volume > 0 ? textColorFor(ratio) : C.textTertiary,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>{e.muscle}</div>
              <div className="mono" style={{ fontSize: 11, opacity: 0.85 }}>
                {e.volume > 0 ? `${e.volume.toLocaleString()} kg·r · ${e.sets} sets` : '— no volume'}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ fontSize: 11, color: C.textTertiary, lineHeight: 1.5 }}>
        Volume = weight × reps, aggregated per muscle across exercises. Primary muscles get full credit, secondary get half. Useful for spotting what's been neglected.
      </div>
    </div>
  );
}

/* ==========================================================
   BODY SILHOUETTE — front + back views with volume-tinted regions
   ========================================================== */
function BodySilhouette({ volumeByMuscle, maxVol }) {
  const tint = (muscle) => {
    const v = volumeByMuscle[muscle] || 0;
    const ratio = maxVol > 0 ? v / maxVol : 0;
    if (ratio === 0) return C.surface3;
    // Single-color ramp: dim amber → bright amber
    const r = 179 + (248 - 179) * ratio;
    const g = 127 + (209 - 127) * ratio;
    const b = 51 + (91 - 51) * ratio;
    return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
  };

  const strokeColor = C.border;

  return (
    <div className="card" style={{ padding: '14px 12px', marginBottom: 16 }}>
      <div className="label" style={{ marginBottom: 8 }}>Body heatmap</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {/* FRONT VIEW */}
        <div style={{ textAlign: 'center' }}>
          <svg viewBox="0 0 100 180" style={{ width: '100%', maxWidth: 140, display: 'block', margin: '0 auto' }}>
            {/* Head */}
            <circle cx="50" cy="14" r="9" fill={C.surface2} stroke={strokeColor} strokeWidth="0.8" />
            {/* Neck */}
            <rect x="46" y="22" width="8" height="6" fill={C.surface2} stroke={strokeColor} strokeWidth="0.5" />
            {/* Shoulders */}
            <ellipse cx="34" cy="36" rx="10" ry="7" fill={tint('Shoulders')} stroke={strokeColor} strokeWidth="0.5" />
            <ellipse cx="66" cy="36" rx="10" ry="7" fill={tint('Shoulders')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Chest */}
            <path d="M 36 34 L 64 34 L 66 58 L 34 58 Z" fill={tint('Chest')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Core/Abs */}
            <path d="M 38 58 L 62 58 L 60 88 L 40 88 Z" fill={tint('Core')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Biceps */}
            <ellipse cx="26" cy="52" rx="6" ry="12" fill={tint('Biceps')} stroke={strokeColor} strokeWidth="0.5" />
            <ellipse cx="74" cy="52" rx="6" ry="12" fill={tint('Biceps')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Forearms */}
            <ellipse cx="22" cy="76" rx="5" ry="11" fill={tint('Forearms')} stroke={strokeColor} strokeWidth="0.5" />
            <ellipse cx="78" cy="76" rx="5" ry="11" fill={tint('Forearms')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Quads */}
            <path d="M 40 92 L 50 92 L 49 140 L 38 140 Z" fill={tint('Quads')} stroke={strokeColor} strokeWidth="0.5" />
            <path d="M 50 92 L 60 92 L 62 140 L 51 140 Z" fill={tint('Quads')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Calves (lower front of legs) */}
            <path d="M 40 142 L 48 142 L 46 168 L 39 168 Z" fill={tint('Calves')} stroke={strokeColor} strokeWidth="0.5" />
            <path d="M 52 142 L 60 142 L 61 168 L 54 168 Z" fill={tint('Calves')} stroke={strokeColor} strokeWidth="0.5" />
          </svg>
          <div className="dim" style={{ fontSize: 10, marginTop: 4 }}>FRONT</div>
        </div>

        {/* BACK VIEW */}
        <div style={{ textAlign: 'center' }}>
          <svg viewBox="0 0 100 180" style={{ width: '100%', maxWidth: 140, display: 'block', margin: '0 auto' }}>
            {/* Head */}
            <circle cx="50" cy="14" r="9" fill={C.surface2} stroke={strokeColor} strokeWidth="0.8" />
            {/* Neck */}
            <rect x="46" y="22" width="8" height="6" fill={C.surface2} stroke={strokeColor} strokeWidth="0.5" />
            {/* Shoulders (rear delts) */}
            <ellipse cx="34" cy="36" rx="10" ry="7" fill={tint('Shoulders')} stroke={strokeColor} strokeWidth="0.5" />
            <ellipse cx="66" cy="36" rx="10" ry="7" fill={tint('Shoulders')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Upper back / traps */}
            <path d="M 36 34 L 64 34 L 62 56 L 38 56 Z" fill={tint('Back')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Lats / mid back */}
            <path d="M 38 56 L 62 56 L 60 84 L 40 84 Z" fill={tint('Back')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Triceps */}
            <ellipse cx="26" cy="52" rx="6" ry="12" fill={tint('Triceps')} stroke={strokeColor} strokeWidth="0.5" />
            <ellipse cx="74" cy="52" rx="6" ry="12" fill={tint('Triceps')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Forearms */}
            <ellipse cx="22" cy="76" rx="5" ry="11" fill={tint('Forearms')} stroke={strokeColor} strokeWidth="0.5" />
            <ellipse cx="78" cy="76" rx="5" ry="11" fill={tint('Forearms')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Glutes */}
            <path d="M 38 84 L 62 84 L 60 104 L 40 104 Z" fill={tint('Glutes')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Hamstrings */}
            <path d="M 40 104 L 50 104 L 49 140 L 38 140 Z" fill={tint('Hamstrings')} stroke={strokeColor} strokeWidth="0.5" />
            <path d="M 50 104 L 60 104 L 62 140 L 51 140 Z" fill={tint('Hamstrings')} stroke={strokeColor} strokeWidth="0.5" />
            {/* Calves */}
            <path d="M 40 142 L 48 142 L 46 168 L 39 168 Z" fill={tint('Calves')} stroke={strokeColor} strokeWidth="0.5" />
            <path d="M 52 142 L 60 142 L 61 168 L 54 168 Z" fill={tint('Calves')} stroke={strokeColor} strokeWidth="0.5" />
          </svg>
          <div className="dim" style={{ fontSize: 10, marginTop: 4 }}>BACK</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 10, color: C.textTertiary }}>
        <span>cold</span>
        <div style={{
          flex: 1, height: 6, borderRadius: 3,
          background: `linear-gradient(to right, ${C.surface3}, rgb(179, 127, 51), rgb(233, 165, 71), rgb(248, 209, 91))`,
        }} />
        <span>hot</span>
      </div>
    </div>
  );
}

/* ==========================================================
   LIBRARY SCREEN — browse exercises
   ========================================================== */
function LibraryScreen({ workouts, recipes, setRecipes, onAddToCurrent }) {
  const [view, setView] = useState('exercises'); // 'exercises' | 'recipes'
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(null);

  const filtered = EXERCISES.filter(e => {
    if (filter !== 'all' && e.category !== filter) return false;
    if (query) {
      const q = query.toLowerCase();
      if (!e.name.toLowerCase().includes(q) &&
          !e.primary.some(p => p.toLowerCase().includes(q)) &&
          !e.secondary.some(s => s.toLowerCase().includes(q))) return false;
    }
    return true;
  });

  // Compute PR for each exercise
  const prs = useMemo(() => {
    const out = {};
    for (const w of workouts) {
      for (const we of w.exercises) {
        for (const s of we.sets) {
          const est = oneRM(s.weight, s.reps);
          if (!out[we.exerciseId] || est > out[we.exerciseId].est) {
            out[we.exerciseId] = { est, weight: s.weight, reps: s.reps, date: w.date };
          }
        }
      }
    }
    return out;
  }, [workouts]);

  return (
    <div className="screen">
      <div className="label" style={{ marginBottom: 6 }}>Library</div>
      <div className="serif" style={{ fontSize: 30, marginBottom: 16 }}>
        {view === 'exercises' ? 'Exercises' : 'Recipes'}
      </div>

      {/* Sub-view toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, borderBottom: `1px solid ${C.border}` }}>
        {[
          { id: 'exercises', label: `Exercises · ${EXERCISES.length}` },
          { id: 'recipes', label: `Recipes · ${(recipes || []).length}` },
        ].map(v => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className="tap"
            style={{
              background: 'transparent', border: 0,
              padding: '10px 14px',
              color: view === v.id ? C.accent : C.textSecondary,
              fontWeight: view === v.id ? 600 : 400,
              fontSize: 13,
              borderBottom: `2px solid ${view === v.id ? C.accent : 'transparent'}`,
              marginBottom: -1,
              cursor: 'pointer',
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      {view === 'recipes' && (
        <RecipesView recipes={recipes || []} setRecipes={setRecipes} />
      )}

      {view === 'exercises' && (
        <>
      <input
        className="input"
        placeholder="Search exercises or muscles..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ marginBottom: 10 }}
      />
      <div style={{ display: 'flex', gap: 6, marginBottom: 18, overflowX: 'auto' }}>
        {['all', 'push', 'pull', 'legs', 'core'].map(cat => (
          <button
            key={cat}
            className="btn btn-small tap"
            onClick={() => setFilter(cat)}
            style={{
              background: filter === cat ? C.accent : C.surface2,
              color: filter === cat ? C.bg : C.textSecondary,
              borderColor: filter === cat ? C.accent : C.border,
              textTransform: 'capitalize',
              minHeight: 28, flexShrink: 0,
            }}
          >
            {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        {filtered.map(ex => {
          const pr = prs[ex.id];
          const isExp = expanded === ex.id;
          return (
            <div key={ex.id} className="card" style={{ padding: 14 }}>
              <div
                className="tap"
                onClick={() => setExpanded(isExp ? null : ex.id)}
                style={{ display: 'flex', alignItems: 'center', gap: 10 }}
              >
                <div style={{
                  width: 3, alignSelf: 'stretch',
                  background: CATEGORY_COLORS[ex.category],
                  borderRadius: 2,
                  minHeight: 28,
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{ex.name}</div>
                  <div style={{ fontSize: 11, color: C.textTertiary, marginTop: 2 }}>
                    {ex.primary.join(', ')} · {ex.equipment}
                  </div>
                </div>
                {pr && (
                  <div style={{ textAlign: 'right' }}>
                    <div className="mono" style={{ fontSize: 13, color: C.success }}>{pr.weight}×{pr.reps}</div>
                    <div className="dim" style={{ fontSize: 9 }}>PR</div>
                  </div>
                )}
                <span style={{ color: C.textTertiary, fontSize: 16 }}>{isExp ? '−' : '+'}</span>
              </div>
              {isExp && (
                <div className="fade-in" style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
                  <div style={{ fontSize: 12, color: C.textSecondary, lineHeight: 1.55, marginBottom: 12 }}>
                    {ex.tips}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                    <span className="pill">{ex.category}</span>
                    <span className="pill">{ex.equipment}</span>
                    {ex.primary.map(m => <span key={m} className="pill">{m}</span>)}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ex.name + ' proper form')}`}
                      target="_blank" rel="noopener noreferrer"
                      className="btn btn-small tap"
                      style={{ flex: 1, textDecoration: 'none' }}
                    >
                      Find form demo ↗
                    </a>
                    <button
                      className="btn btn-small btn-primary tap"
                      onClick={() => onAddToCurrent(ex.id)}
                      style={{ flex: 1 }}
                    >
                      Add to workout
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: 30, color: C.textTertiary, fontSize: 13 }}>
            No exercises match.
          </div>
        )}
      </div>
      </>
      )}
    </div>
  );
}

/* ==========================================================
   RECIPES VIEW — saved recipes from the coach
   ========================================================== */
function RecipesView({ recipes, setRecipes }) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(null);

  const filtered = recipes
    .filter(r => !query || r.name.toLowerCase().includes(query.toLowerCase()) || r.rawText?.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (recipes.length === 0) {
    return (
      <div style={{
        textAlign: 'center', padding: '40px 20px',
        color: C.textTertiary, border: `1px dashed ${C.border}`, borderRadius: 12,
      }}>
        <div className="serif" style={{ fontSize: 18, color: C.textSecondary, marginBottom: 8 }}>
          Nothing saved yet
        </div>
        <div style={{ fontSize: 12, lineHeight: 1.5, maxWidth: 280, margin: '0 auto' }}>
          When the coach suggests a recipe, tap "＋ Save as recipe" under its reply. Saved recipes appear here.
        </div>
      </div>
    );
  }

  return (
    <div>
      <input
        className="input"
        placeholder="Search recipes..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ marginBottom: 14 }}
      />
      <div style={{ display: 'grid', gap: 8 }}>
        {filtered.map(r => {
          const isExp = expanded === r.id;
          return (
            <div key={r.id} className="card" style={{ padding: 14 }}>
              <div
                className="tap"
                onClick={() => setExpanded(isExp ? null : r.id)}
                style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>{r.name}</div>
                  <div style={{ fontSize: 11, color: C.textTertiary, marginTop: 3 }}>
                    Saved {fmtDate(r.createdAt)} · from coach
                  </div>
                  {r.macros && (
                    <div style={{ display: 'flex', gap: 10, marginTop: 6, fontSize: 11 }}>
                      {r.macros.protein != null && (
                        <span className="mono" style={{ color: C.accent }}>P {r.macros.protein}g</span>
                      )}
                      {r.macros.carbs != null && (
                        <span className="mono" style={{ color: C.info }}>C {r.macros.carbs}g</span>
                      )}
                      {r.macros.fat != null && (
                        <span className="mono" style={{ color: C.warn }}>F {r.macros.fat}g</span>
                      )}
                      {r.macros.calories != null && (
                        <span className="mono" style={{ color: C.textSecondary }}>{r.macros.calories} kcal</span>
                      )}
                    </div>
                  )}
                </div>
                <span style={{ color: C.textTertiary, fontSize: 18 }}>{isExp ? '−' : '+'}</span>
              </div>

              {isExp && (
                <div className="fade-in" style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                  <div style={{
                    fontSize: 13, color: C.textSecondary,
                    whiteSpace: 'pre-wrap', lineHeight: 1.55,
                    padding: 12, background: C.surface2, borderRadius: 8,
                    marginBottom: 10,
                  }}>
                    {r.rawText}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-small tap"
                      onClick={() => {
                        const newName = window.prompt('Rename recipe:', r.name);
                        if (newName && newName.trim()) {
                          setRecipes(recipes.map(x => x.id === r.id ? { ...x, name: newName.trim() } : x));
                        }
                      }}
                      style={{ flex: 1 }}
                    >
                      Rename
                    </button>
                    <button
                      className="btn btn-small tap"
                      onClick={() => {
                        if (window.confirm(`Delete "${r.name}"?`)) {
                          setRecipes(recipes.filter(x => x.id !== r.id));
                        }
                      }}
                      style={{ flex: 1, color: C.danger }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: 30, color: C.textTertiary, fontSize: 13 }}>
            No recipes match.
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================
   SETTINGS MODAL
   ========================================================== */
function SettingsModal({ profile, setProfile, settings, setSettings, workouts, metrics, chat, recipes, onClearAll, onClose }) {
  const [showKey, setShowKey] = useState(false);
  const [localProfile, setLocalProfile] = useState(profile);
  const [localSettings, setLocalSettings] = useState(settings);

  const save = () => {
    setProfile(localProfile);
    setSettings(localSettings);
    onClose();
  };

  const exportData = () => {
    const data = {
      profile, settings, workouts, metrics, chat, recipes,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forge-backup-${dateKey(new Date().toISOString())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200,
      display: 'flex', alignItems: 'stretch', justifyContent: 'center',
    }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="safe-top"
        style={{
          background: C.bg,
          width: '100%',
          maxWidth: 500,
          overflowY: 'auto',
          borderLeft: `1px solid ${C.border}`,
          borderRight: `1px solid ${C.border}`,
        }}
      >
        <div style={{
          padding: '16px 20px',
          borderBottom: `1px solid ${C.border}`,
          display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
          position: 'sticky', top: 0, background: C.bg, zIndex: 2,
        }}>
          <div className="serif" style={{ fontSize: 24 }}>Settings</div>
          <button className="btn btn-ghost tap" onClick={onClose} style={{ padding: '4px 10px', color: C.textTertiary, fontSize: 20 }}>×</button>
        </div>

        <div style={{ padding: '18px 20px 40px' }}>
          {/* Profile */}
          <Section title="Profile">
            <Field label="Name">
              <input
                className="input"
                value={localProfile.name || ''}
                onChange={(e) => setLocalProfile({ ...localProfile, name: e.target.value })}
                placeholder="What should the coach call you?"
              />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Weight (kg)">
                <input
                  className="input" inputMode="decimal"
                  value={localProfile.weightKg || ''}
                  onChange={(e) => setLocalProfile({ ...localProfile, weightKg: e.target.value ? parseFloat(e.target.value) : null })}
                  placeholder="—"
                />
              </Field>
              <Field label="Height (cm)">
                <input
                  className="input" inputMode="decimal"
                  value={localProfile.heightCm || ''}
                  onChange={(e) => setLocalProfile({ ...localProfile, heightCm: e.target.value ? parseFloat(e.target.value) : null })}
                  placeholder="—"
                />
              </Field>
            </div>
            <Field label="Body fat %">
              <input
                className="input" inputMode="decimal"
                value={localProfile.bodyFatPct || ''}
                onChange={(e) => setLocalProfile({ ...localProfile, bodyFatPct: e.target.value ? parseFloat(e.target.value) : null })}
                placeholder="Optional"
              />
            </Field>
            <Field label="Goal">
              <select
                className="input"
                value={localProfile.goal}
                onChange={(e) => setLocalProfile({ ...localProfile, goal: e.target.value })}
                style={{ appearance: 'none', cursor: 'pointer' }}
              >
                {Object.entries(GOAL_LABELS).map(([k, v]) => (
                  <option key={k} value={k} style={{ background: C.surface1 }}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Training days per week">
              <input
                className="input" inputMode="numeric"
                value={localProfile.trainingDays || ''}
                onChange={(e) => setLocalProfile({ ...localProfile, trainingDays: e.target.value ? parseInt(e.target.value, 10) : 4 })}
                placeholder="4"
              />
            </Field>
            <Field label="Notes for the coach">
              <textarea
                className="input"
                value={localProfile.notes || ''}
                onChange={(e) => setLocalProfile({ ...localProfile, notes: e.target.value })}
                placeholder="Injuries, constraints, preferences. E.g. 'lower back issue — avoid heavy squats and conventional deadlifts'."
                rows={3}
                style={{ minHeight: 70, resize: 'vertical', lineHeight: 1.5 }}
              />
              <div style={{ fontSize: 10, color: C.textTertiary, marginTop: 4, lineHeight: 1.5 }}>
                The coach sees this on every call and routes around your constraints.
              </div>
            </Field>
          </Section>

          {/* Training Split */}
          <Section title="Training Split">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>Use training split</div>
                <div style={{ fontSize: 11, color: C.textTertiary, lineHeight: 1.5 }}>
                  Show today's planned session on the Today screen.
                </div>
              </div>
              <Toggle
                checked={!!localProfile.split?.enabled}
                onChange={(v) => setLocalProfile({
                  ...localProfile,
                  split: { ...(localProfile.split || DEFAULT_PROFILE.split), enabled: v },
                })}
              />
            </div>

            {localProfile.split?.enabled && (
              <>
                <Field label="Quick presets">
                  <div style={{ display: 'grid', gap: 6 }}>
                    {SPLIT_PRESETS.map(p => (
                      <button
                        key={p.id}
                        className="btn tap"
                        onClick={() => setLocalProfile({
                          ...localProfile,
                          split: { enabled: true, plan: { ...p.plan } },
                        })}
                        style={{
                          textAlign: 'left',
                          padding: '10px 12px',
                          justifyContent: 'flex-start',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: 2,
                          background: C.surface2,
                        }}
                      >
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{p.name}</span>
                        <span style={{ fontSize: 10, color: C.textTertiary }}>{p.description}</span>
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label="Weekly schedule">
                  <div style={{ display: 'grid', gap: 6 }}>
                    {DAYS.map(day => (
                      <div key={day} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="mono" style={{
                          width: 40,
                          fontSize: 12,
                          color: day === todayDayKey() ? C.accent : C.textTertiary,
                          fontWeight: day === todayDayKey() ? 600 : 400,
                        }}>
                          {DAY_LABELS[day]}
                        </div>
                        <select
                          className="input"
                          value={localProfile.split.plan?.[day] || 'rest'}
                          onChange={(e) => setLocalProfile({
                            ...localProfile,
                            split: {
                              ...localProfile.split,
                              plan: { ...localProfile.split.plan, [day]: e.target.value },
                            },
                          })}
                          style={{ appearance: 'none', cursor: 'pointer', flex: 1, padding: '8px 12px' }}
                        >
                          <option value="rest" style={{ background: C.surface1 }}>Rest</option>
                          {TEMPLATES.map(t => (
                            <option key={t.id} value={t.id} style={{ background: C.surface1 }}>{t.name}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </Field>
              </>
            )}
          </Section>

          {/* Rest Timer */}
          <Section title="Rest Timer">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>Auto-start after logging a set</div>
                <div style={{ fontSize: 11, color: C.textTertiary, lineHeight: 1.5 }}>
                  Countdown pops up at the top of the Log screen.
                </div>
              </div>
              <Toggle
                checked={!!localSettings.rest?.autoStart}
                onChange={(v) => setLocalSettings({
                  ...localSettings,
                  rest: { ...(localSettings.rest || DEFAULT_SETTINGS.rest), enabled: v, autoStart: v },
                })}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
              <div style={{ fontSize: 13 }}>Beep when done</div>
              <Toggle
                checked={!!localSettings.rest?.sound}
                onChange={(v) => setLocalSettings({
                  ...localSettings,
                  rest: { ...(localSettings.rest || DEFAULT_SETTINGS.rest), sound: v },
                })}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
              <div>
                <div style={{ fontSize: 13 }}>Vibrate</div>
                <div style={{ fontSize: 10, color: C.textTertiary }}>iOS may ignore this; beep still works.</div>
              </div>
              <Toggle
                checked={!!localSettings.rest?.vibrate}
                onChange={(v) => setLocalSettings({
                  ...localSettings,
                  rest: { ...(localSettings.rest || DEFAULT_SETTINGS.rest), vibrate: v },
                })}
              />
            </div>

            <Field label="Default durations (seconds)">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <div>
                  <div className="label" style={{ fontSize: 9, marginBottom: 3 }}>Compound</div>
                  <input
                    className="input"
                    inputMode="numeric"
                    value={localSettings.rest?.compound ?? 180}
                    onChange={(e) => setLocalSettings({
                      ...localSettings,
                      rest: { ...(localSettings.rest || DEFAULT_SETTINGS.rest), compound: parseInt(e.target.value, 10) || 180 },
                    })}
                    style={{ textAlign: 'center', fontFamily: "'Geist Mono', monospace" }}
                  />
                </div>
                <div>
                  <div className="label" style={{ fontSize: 9, marginBottom: 3 }}>Isolation</div>
                  <input
                    className="input"
                    inputMode="numeric"
                    value={localSettings.rest?.isolation ?? 90}
                    onChange={(e) => setLocalSettings({
                      ...localSettings,
                      rest: { ...(localSettings.rest || DEFAULT_SETTINGS.rest), isolation: parseInt(e.target.value, 10) || 90 },
                    })}
                    style={{ textAlign: 'center', fontFamily: "'Geist Mono', monospace" }}
                  />
                </div>
                <div>
                  <div className="label" style={{ fontSize: 9, marginBottom: 3 }}>Core</div>
                  <input
                    className="input"
                    inputMode="numeric"
                    value={localSettings.rest?.core ?? 60}
                    onChange={(e) => setLocalSettings({
                      ...localSettings,
                      rest: { ...(localSettings.rest || DEFAULT_SETTINGS.rest), core: parseInt(e.target.value, 10) || 60 },
                    })}
                    style={{ textAlign: 'center', fontFamily: "'Geist Mono', monospace" }}
                  />
                </div>
              </div>
              <div style={{ fontSize: 10, color: C.textTertiary, marginTop: 4, lineHeight: 1.5 }}>
                Bench, squat, deadlift etc. use compound. Curls, extensions, raises use isolation. Planks and abs use core.
              </div>
            </Field>
          </Section>

          {/* AI Coach */}
          <Section title="AI Coach">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>Use server proxy</div>
                <div style={{ fontSize: 11, color: C.textTertiary, lineHeight: 1.5 }}>
                  Call Claude via <span className="mono">/api/claude</span> instead of your device. Requires <span className="mono" style={{ color: C.accent }}>ANTHROPIC_API_KEY</span> set in Vercel env vars.
                </div>
              </div>
              <Toggle
                checked={!!localSettings.useProxy}
                onChange={(v) => setLocalSettings({ ...localSettings, useProxy: v })}
              />
            </div>

            <Field label={localSettings.useProxy ? 'Anthropic API key (ignored while proxy is on)' : 'Anthropic API key'}>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showKey ? 'text' : 'password'}
                  value={localSettings.apiKey || ''}
                  onChange={(e) => setLocalSettings({ ...localSettings, apiKey: e.target.value.trim() })}
                  placeholder="sk-ant-..."
                  style={{
                    paddingRight: 56,
                    fontFamily: "'Geist Mono', monospace",
                    fontSize: 13,
                    opacity: localSettings.useProxy ? 0.5 : 1,
                  }}
                  disabled={!!localSettings.useProxy}
                />
                <button
                  className="btn-ghost tap"
                  style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: C.textSecondary, padding: '4px 8px' }}
                  onClick={() => setShowKey(!showKey)}
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
              </div>
              <div style={{ fontSize: 11, color: C.textTertiary, marginTop: 6, lineHeight: 1.5 }}>
                Get one at <span style={{ color: C.accent }}>console.anthropic.com</span> → API Keys. Stored only on this device. Expect $2–10/month for personal coach use.
              </div>
            </Field>
            <Field label="Model">
              <select
                className="input"
                value={localSettings.model}
                onChange={(e) => setLocalSettings({ ...localSettings, model: e.target.value })}
                style={{ appearance: 'none', cursor: 'pointer' }}
              >
                <option value="claude-sonnet-4-6" style={{ background: C.surface1 }}>Claude Sonnet 4.6 (recommended)</option>
                <option value="claude-opus-4-7" style={{ background: C.surface1 }}>Claude Opus 4.7 (best, pricier)</option>
                <option value="claude-haiku-4-5-20251001" style={{ background: C.surface1 }}>Claude Haiku 4.5 (cheaper, fast)</option>
              </select>
            </Field>
          </Section>

          {/* Data */}
          <Section title="Data">
            <div className="mono" style={{ fontSize: 12, color: C.textSecondary, marginBottom: 10, lineHeight: 1.6 }}>
              Workouts: {workouts.length}<br />
              Measurements: {metrics.length}<br />
              Chat messages: {chat.length}<br />
              Recipes: {(recipes || []).length}
            </div>
            <button className="btn tap" style={{ width: '100%', marginBottom: 8 }} onClick={exportData}>
              Export backup (.json)
            </button>
            <button className="btn tap" style={{ width: '100%', color: C.danger }} onClick={onClearAll}>
              Erase all data
            </button>
          </Section>

          {/* About */}
          <Section title="About">
            <div style={{ fontSize: 12, color: C.textSecondary, lineHeight: 1.6 }}>
              Forge · v2.0<br />
              Personal strength training journal with AI coach.<br />
              Data stored locally. API key never leaves your device unless proxy is enabled.
            </div>
          </Section>

          <button className="btn btn-primary tap" style={{ width: '100%', marginTop: 14 }} onClick={save}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================
   TOGGLE — iOS-style switch
   ========================================================== */
function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="tap"
      style={{
        position: 'relative',
        width: 44, height: 26,
        borderRadius: 13,
        background: checked ? C.accent : C.surface3,
        border: `1px solid ${checked ? C.accent : C.border}`,
        transition: 'all 0.2s',
        cursor: 'pointer',
        flexShrink: 0,
        padding: 0,
      }}
      role="switch"
      aria-checked={checked}
    >
      <span style={{
        position: 'absolute',
        top: 2, left: checked ? 20 : 2,
        width: 20, height: 20, borderRadius: '50%',
        background: checked ? C.bg : C.textPrimary,
        transition: 'left 0.2s',
      }} />
    </button>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div className="label" style={{ marginBottom: 12 }}>{title}</div>
      <div style={{ display: 'grid', gap: 12 }}>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div className="label" style={{ fontSize: 10, marginBottom: 5 }}>{label}</div>
      {children}
    </div>
  );
}
