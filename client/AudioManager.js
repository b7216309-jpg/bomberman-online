const AUDIO_LEVEL_KEY = 'bomberman_audio_level';
const AUDIO_LEVELS = ['on', 'low', 'off'];

const LEVEL_CONFIG = {
  on: { master: 0.78, sfx: 0.92, music: 0.2 },
  low: { master: 0.42, sfx: 0.74, music: 0.1 },
  off: { master: 0.0001, sfx: 0.74, music: 0.1 },
};

const SCENE_TO_MUSIC = {
  title: 'menu',
  lobby: 'menu',
  countdown: 'gameplay',
  game: 'gameplay',
  gameover: null,
};

// ── Helpers for building long music patterns ──
const _ = null;
function t(...bars) { return [].concat(...bars); }

// ═══════════════════════════════════════════════════════════════════
// MENU MUSIC — C major, 108 BPM, 20 bars (320 steps ≈ 44.4 s)
// Structure: Intro(4) → Theme A(4) → Theme B(4) → Theme A'(4) → Outro(4)
// Chords:  C | G | Am | F  repeated with variations
// ═══════════════════════════════════════════════════════════════════
const MENU_PATTERN = {
  bpm: 108,
  lead: t(
    // ── Intro (bars 1-4: C | G | Am | F) — sparse, inviting ──
    [72,_,_,_, 76,_,_,_, 79,_,_,_, 76,_,_,_],
    [79,_,_,_, 83,_,_,_, 81,_,_,_, 79,_,_,_],
    [81,_,_,_, 79,_,_,_, 76,_,_,_, 79,_,_,_],
    [77,_,76,_, 74,_,72,_, 74,_,_,_, _,_,_,_],
    // ── Theme A (bars 5-8: C | G | Am | F) — melodic ──
    [84,_,81,_, 79,_,76,_, 79,_,81,_, 79,_,_,_],
    [83,_,81,_, 79,_,76,_, 74,_,76,_, 79,_,_,_],
    [81,_,79,_, 76,_,74,_, 76,_,79,_, 81,_,_,_],
    [77,_,79,_, 76,_,74,_, 72,_,74,_, 76,_,_,_],
    // ── Theme B (bars 9-12: Dm | G | Em | Am) — contrasting ──
    [74,_,77,_, 74,_,72,_, 74,_,_,_, 77,_,_,_],
    [79,_,81,_, 79,_,76,_, 74,_,_,_, 76,_,_,_],
    [76,_,79,_, 76,_,74,_, 72,_,_,_, 74,_,_,_],
    [81,_,79,_, 76,_,74,_, 72,_,_,_, _,_,_,_],
    // ── Theme A' (bars 13-16: C | G | Am | F) — embellished ──
    [84,_,83,_, 81,_,79,_, 81,_,83,_, 84,_,_,_],
    [83,_,81,_, 79,_,83,_, 81,_,79,_, 76,_,_,_],
    [81,_,84,_, 81,_,79,_, 76,_,79,_, 81,_,_,_],
    [77,_,79,_, 81,_,79,_, 76,_,74,_, 72,_,_,_],
    // ── Outro (bars 17-20: F | G | Am | G) — winding down ──
    [77,_,_,_, 76,_,_,_, 74,_,_,_, 72,_,_,_],
    [74,_,_,_, 76,_,_,_, 79,_,_,_, 81,_,_,_],
    [81,_,79,_, 76,_,_,_, 74,_,_,_, 72,_,_,_],
    [74,_,76,_, 79,_,_,_, 76,_,_,_, _,_,_,_],
  ),
  harmony: t(
    // ── Intro — sustained pads ──
    [64,_,_,_,_,_,_,_, 67,_,_,_,_,_,_,_],
    [67,_,_,_,_,_,_,_, 71,_,_,_,_,_,_,_],
    [69,_,_,_,_,_,_,_, 64,_,_,_,_,_,_,_],
    [65,_,_,_,_,_,_,_, 69,_,_,_,_,_,_,_],
    // ── Theme A — rhythmic chords ──
    [64,_,67,_, _,_,_,_, 64,_,_,_, 67,_,_,_],
    [67,_,71,_, _,_,_,_, 67,_,_,_, 71,_,_,_],
    [69,_,64,_, _,_,_,_, 69,_,_,_, 64,_,_,_],
    [65,_,69,_, _,_,_,_, 65,_,_,_, 69,_,_,_],
    // ── Theme B ──
    [62,_,_,_, 65,_,_,_, _,_,_,_, 62,_,_,_],
    [67,_,_,_, 71,_,_,_, _,_,_,_, 67,_,_,_],
    [64,_,_,_, 67,_,_,_, _,_,_,_, 64,_,_,_],
    [69,_,_,_, 64,_,_,_, _,_,_,_, _,_,_,_],
    // ── Theme A' — arpeggiated ──
    [64,_,67,_, 72,_,_,_, 67,_,64,_, _,_,_,_],
    [67,_,71,_, 74,_,_,_, 71,_,67,_, _,_,_,_],
    [69,_,64,_, 72,_,_,_, 69,_,64,_, _,_,_,_],
    [65,_,69,_, 72,_,_,_, 69,_,65,_, _,_,_,_],
    // ── Outro — sustained again ──
    [65,_,_,_,_,_,_,_, 69,_,_,_,_,_,_,_],
    [67,_,_,_,_,_,_,_, 71,_,_,_,_,_,_,_],
    [69,_,_,_,_,_,_,_, 64,_,_,_,_,_,_,_],
    [67,_,_,_,_,_,_,_, 71,_,_,_,_,_,_,_],
  ),
  bass: t(
    // ── Intro — half notes ──
    [48,_,_,_,_,_,_,_, 48,_,_,_,_,_,_,_],
    [55,_,_,_,_,_,_,_, 55,_,_,_,_,_,_,_],
    [57,_,_,_,_,_,_,_, 57,_,_,_,_,_,_,_],
    [53,_,_,_,_,_,_,_, 53,_,_,_,_,_,_,_],
    // ── Theme A — walking ──
    [48,_,_,_, 48,_,_,_, 55,_,_,_, 48,_,_,_],
    [55,_,_,_, 55,_,_,_, 50,_,_,_, 55,_,_,_],
    [57,_,_,_, 57,_,_,_, 52,_,_,_, 57,_,_,_],
    [53,_,_,_, 53,_,_,_, 48,_,_,_, 53,_,_,_],
    // ── Theme B ──
    [50,_,_,_, 50,_,_,_, 57,_,_,_, 50,_,_,_],
    [55,_,_,_, 55,_,_,_, 50,_,_,_, 55,_,_,_],
    [52,_,_,_, 52,_,_,_, 55,_,_,_, 52,_,_,_],
    [57,_,_,_, 57,_,_,_, 52,_,_,_, 57,_,_,_],
    // ── Theme A' — alternating ──
    [48,_,_,_, 55,_,_,_, 48,_,_,_, 55,_,_,_],
    [55,_,_,_, 50,_,_,_, 55,_,_,_, 50,_,_,_],
    [57,_,_,_, 52,_,_,_, 57,_,_,_, 52,_,_,_],
    [53,_,_,_, 48,_,_,_, 53,_,_,_, 48,_,_,_],
    // ── Outro — half notes ──
    [53,_,_,_,_,_,_,_, 53,_,_,_,_,_,_,_],
    [55,_,_,_,_,_,_,_, 55,_,_,_,_,_,_,_],
    [57,_,_,_,_,_,_,_, 57,_,_,_,_,_,_,_],
    [55,_,_,_,_,_,_,_, 55,_,_,_,_,_,_,_],
  ),
  kick: t(
    // ── Intro — minimal ──
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    // ── Theme A ──
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,1,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,1,0, 0,0,0,0],
    // ── Theme B — more syncopation ──
    [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 1,0,0,0],
    // ── Theme A' ──
    [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,1,0, 1,0,1,0],
    // ── Outro — winding down ──
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  ),
  snare: t(
    // ── Intro — no snare ──
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    // ── Theme A — backbeat ──
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    // ── Theme B ──
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    // ── Theme A' ──
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    // ── Outro — thinning out ──
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 0,0,0,0],
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  ),
  hat: t(
    // ── Intro — offbeat 8ths ──
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    // ── Theme A — straight 8ths ──
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    // ── Theme B ──
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    // ── Theme A' ──
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    // ── Outro — back to offbeat, fading ──
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,0,0],
    [0,0,1,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  ),
};

// ═══════════════════════════════════════════════════════════════════
// GAMEPLAY MUSIC — D minor, 132 BPM, 25 bars (400 steps ≈ 45.5 s)
// Structure: A(4) → A'(4) → B(4) → A''(4) → C(4) → Drop(4) → Fill(1)
// Chords:  Dm | F | Bb | C  with variations
// ═══════════════════════════════════════════════════════════════════
const GAMEPLAY_PATTERN = {
  bpm: 132,
  lead: t(
    // ── Section A (bars 1-4: Dm | F | Bb | C) ──
    [74,_,77,74, 72,_,69,_, 74,_,_,_, 72,_,_,_],
    [77,_,81,_, 79,_,77,_, 74,_,77,_, 79,_,_,_],
    [82,_,81,_, 79,_,77,_, 79,_,81,_, 82,_,_,_],
    [72,_,74,_, 72,_,70,_, 69,_,_,_, 72,_,_,_],
    // ── Section A' (bars 5-8: Dm | F | Bb | A) — variation ──
    [74,_,_,_, 77,_,74,_, 81,_,79,_, 77,_,74,_],
    [77,_,79,_, 81,_,84,_, 81,_,79,_, 77,_,_,_],
    [82,_,_,_, 81,_,79,_, 77,_,79,_, 81,_,79,_],
    [81,_,_,_, 79,_,77,_, 74,_,_,_, _,_,_,_],
    // ── Section B (bars 9-12: Gm | F | C | Dm) — contrast ──
    [79,_,82,_, 79,_,77,_, 74,_,77,_, 79,_,_,_],
    [77,_,81,_, 77,_,74,_, 72,_,74,_, 77,_,_,_],
    [72,_,74,_, 77,_,79,_, 81,_,_,_, 79,_,_,_],
    [74,_,77,_, 81,_,79,_, 77,_,74,_, 72,_,_,_],
    // ── Section A'' (bars 13-16: Dm | F | Bb | C) — intense ──
    [74,77,74,72, 74,_,77,_, 81,_,79,_, 77,74,_,_],
    [84,_,81,_, 79,_,77,_, 81,_,84,_, 81,_,_,_],
    [82,_,81,82, 84,_,82,_, 81,_,79,_, 77,_,_,_],
    [72,_,74,_, 77,_,79,_, 81,_,82,_, 84,_,86,_],
    // ── Section C (bars 17-20: Gm | F | Gm | A) — breakdown ──
    [79,_,_,_, 82,_,_,_, 79,_,_,_, 77,_,_,_],
    [77,_,_,_, 81,_,_,_, 77,_,_,_, 74,_,_,_],
    [79,_,_,_, 82,_,_,_, 86,_,_,_, 82,_,_,_],
    [81,_,_,_, 79,_,77,_, 74,_,77,_, 79,_,81,_],
    // ── Drop (bars 21-24: Dm | F | Bb | C) — final push ──
    [74,_,77,74, 72,_,69,_, 74,_,77,_, 81,_,79,_],
    [77,_,81,_, 84,_,81,_, 79,_,77,_, 74,_,77,_],
    [82,_,81,_, 79,_,77,_, 79,_,81,_, 82,_,84,_],
    [84,_,86,_, 84,_,82,_, 81,_,_,_, _,_,_,_],
    // ── Fill (bar 25: A) — turnaround ──
    [81,_,79,_, 77,_,74,_, _,_,_,_, _,_,_,_],
  ),
  harmony: t(
    // ── Section A ──
    [62,_,_,_, 65,_,_,_, _,_,_,_, 62,_,_,_],
    [65,_,_,_, 69,_,_,_, _,_,_,_, 65,_,_,_],
    [70,_,_,_, 62,_,_,_, _,_,_,_, 70,_,_,_],
    [60,_,_,_, 64,_,_,_, _,_,_,_, 60,_,_,_],
    // ── Section A' ──
    [62,_,65,_, _,_,_,_, 62,_,_,_, 65,_,_,_],
    [65,_,69,_, _,_,_,_, 65,_,_,_, 69,_,_,_],
    [70,_,62,_, _,_,_,_, 70,_,_,_, 62,_,_,_],
    [69,_,61,_, _,_,_,_, 69,_,_,_, 61,_,_,_],
    // ── Section B ──
    [67,_,_,_, 70,_,_,_, _,_,_,_, 67,_,_,_],
    [65,_,_,_, 69,_,_,_, _,_,_,_, 65,_,_,_],
    [60,_,_,_, 64,_,_,_, _,_,_,_, 60,_,_,_],
    [62,_,_,_, 65,_,_,_, _,_,_,_, 62,_,_,_],
    // ── Section A'' — arpeggiated ──
    [62,_,65,_, 69,_,_,_, 65,_,62,_, _,_,_,_],
    [65,_,69,_, 72,_,_,_, 69,_,65,_, _,_,_,_],
    [70,_,62,_, 65,_,_,_, 62,_,70,_, _,_,_,_],
    [60,_,64,_, 67,_,_,_, 64,_,67,_, 72,_,_,_],
    // ── Section C — sustained ──
    [67,_,_,_,_,_,_,_, 70,_,_,_,_,_,_,_],
    [65,_,_,_,_,_,_,_, 69,_,_,_,_,_,_,_],
    [67,_,_,_,_,_,_,_, 70,_,_,_,_,_,_,_],
    [69,_,_,_,_,_,_,_, 61,_,_,_,_,_,_,_],
    // ── Drop ──
    [62,_,65,_, 69,_,_,_, 65,_,62,_, _,_,_,_],
    [65,_,69,_, 72,_,_,_, 69,_,65,_, _,_,_,_],
    [70,_,62,_, 65,_,_,_, 62,_,65,_, 70,_,_,_],
    [72,_,67,_, 64,_,_,_, _,_,_,_, _,_,_,_],
    // ── Fill ──
    [69,_,_,_, 61,_,_,_, _,_,_,_, _,_,_,_],
  ),
  bass: t(
    // ── Section A ──
    [50,_,_,_, 50,_,_,_, 57,_,_,_, 50,_,_,_],
    [53,_,_,_, 53,_,_,_, 48,_,_,_, 53,_,_,_],
    [46,_,_,_, 46,_,_,_, 53,_,_,_, 46,_,_,_],
    [48,_,_,_, 48,_,_,_, 55,_,_,_, 48,_,_,_],
    // ── Section A' — driving 8ths ──
    [50,_,50,_, _,_,50,_, 50,_,_,_, 57,_,50,_],
    [53,_,53,_, _,_,53,_, 53,_,_,_, 48,_,53,_],
    [46,_,46,_, _,_,46,_, 46,_,_,_, 53,_,46,_],
    [45,_,45,_, _,_,45,_, 45,_,_,_, 52,_,45,_],
    // ── Section B ──
    [43,_,_,_, 43,_,_,_, 50,_,_,_, 43,_,_,_],
    [41,_,_,_, 41,_,_,_, 48,_,_,_, 41,_,_,_],
    [48,_,_,_, 48,_,_,_, 55,_,_,_, 48,_,_,_],
    [50,_,_,_, 50,_,_,_, 57,_,_,_, 50,_,_,_],
    // ── Section A'' — busy ──
    [50,_,50,_, 57,_,50,_, 50,_,50,_, 57,_,50,_],
    [53,_,53,_, 48,_,53,_, 53,_,53,_, 48,_,53,_],
    [46,_,46,_, 53,_,46,_, 46,_,46,_, 53,_,46,_],
    [48,_,48,_, 55,_,48,_, 48,_,55,_, 48,_,55,_],
    // ── Section C — half notes ──
    [43,_,_,_,_,_,_,_, 43,_,_,_,_,_,_,_],
    [41,_,_,_,_,_,_,_, 41,_,_,_,_,_,_,_],
    [43,_,_,_,_,_,_,_, 43,_,_,_,_,_,_,_],
    [45,_,_,_,_,_,_,_, 45,_,_,_,_,_,_,_],
    // ── Drop — driving ──
    [50,_,50,_, 57,_,50,_, 50,_,57,_, 50,_,50,_],
    [53,_,53,_, 48,_,53,_, 53,_,48,_, 53,_,53,_],
    [46,_,46,_, 53,_,46,_, 46,_,53,_, 46,_,46,_],
    [48,_,48,_, 55,_,48,_, 48,_,_,_, _,_,_,_],
    // ── Fill ──
    [45,_,_,_, 45,_,_,_, 45,_,_,_, _,_,_,_],
  ),
  kick: t(
    // ── Section A — four-on-the-floor ──
    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    // ── Section A' — syncopated ──
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
    // ── Section B — half-time ──
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 1,0,1,0],
    // ── Section A'' — full energy ──
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    // ── Section C — breakdown ──
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    // ── Drop ──
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,0,0, 1,0,0,0, 1,0,0,1, 1,0,0,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    // ── Fill ──
    [1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  ),
  snare: t(
    // ── Section A — backbeat ──
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    // ── Section A' ──
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,1,0, 1,0,0,0],
    // ── Section B — sparse ──
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,1,0, 1,0,1,0],
    // ── Section A'' ──
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,1,0, 1,0,1,0, 0,0,1,0, 1,0,1,0],
    // ── Section C ──
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    // ── Drop ──
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,1,0, 1,0,1,0, 0,0,1,0, 1,0,1,0],
    // ── Fill ──
    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  ),
  hat: t(
    // ── Section A — offbeat 8ths ──
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    // ── Section A' ──
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    // ── Section B — onbeat 8ths ──
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    // ── Section A'' — offbeat ──
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
    // ── Section C — sparse ──
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    // ── Drop — busy ──
    [1,1,0,1, 1,1,0,1, 1,1,0,1, 1,1,0,1],
    [1,1,0,1, 1,1,0,1, 1,1,0,1, 1,1,0,1],
    [1,1,0,1, 1,1,0,1, 1,1,0,1, 1,1,0,1],
    [1,1,0,1, 1,1,0,1, 1,1,0,1, 1,1,0,1],
    // ── Fill ──
    [0,1,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  ),
};

const MUSIC_LIBRARY = {
  menu: MENU_PATTERN,
  gameplay: GAMEPLAY_PATTERN,
};

function midiToFreq(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

export default class AudioManager {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.autoUnlockBound = false;

    this.masterBus = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.compressor = null;

    this.level = this.readStoredLevel();
    this.scene = 'title';
    this.musicKey = null;
    this.musicState = null;
    this.musicTimer = null;

    this.noiseBuffer = null;
    this.pulseWave = null;
    this.activeSources = new Set();
    this.lastBrickAt = 0;
  }

  readStoredLevel() {
    try {
      const level = window.localStorage.getItem(AUDIO_LEVEL_KEY);
      return AUDIO_LEVELS.includes(level) ? level : 'on';
    } catch {
      return 'on';
    }
  }

  persistLevel() {
    try {
      window.localStorage.setItem(AUDIO_LEVEL_KEY, this.level);
    } catch {
      // Ignore localStorage failures.
    }
  }

  bindAutoUnlock(target = window) {
    if (this.autoUnlockBound) return;
    this.autoUnlockBound = true;

    const unlock = () => {
      this.init();
      this.ensureContext();
      this.syncAudioState();
      target.removeEventListener('pointerdown', unlock);
      target.removeEventListener('keydown', unlock);
      target.removeEventListener('touchstart', unlock);
    };

    target.addEventListener('pointerdown', unlock, { once: true });
    target.addEventListener('keydown', unlock, { once: true });
    target.addEventListener('touchstart', unlock, { once: true });
  }

  init() {
    if (this.initialized) return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterBus = this.ctx.createGain();
    this.musicBus = this.ctx.createGain();
    this.sfxBus = this.ctx.createGain();
    this.compressor = this.ctx.createDynamicsCompressor();

    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.18;

    this.musicBus.connect(this.masterBus);
    this.sfxBus.connect(this.masterBus);
    this.masterBus.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    this.noiseBuffer = this.createNoiseBuffer();
    this.pulseWave = this.createPulseWave();

    this.initialized = true;
    this.applyLevelConfig(true);
  }

  ensureContext() {
    if (!this.initialized) {
      this.init();
    }
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  getLevel() {
    return this.level;
  }

  setLevel(level) {
    if (!AUDIO_LEVELS.includes(level)) return this.level;
    this.level = level;
    this.persistLevel();
    if (this.initialized) {
      this.applyLevelConfig();
      this.syncMusicScene();
    }
    return this.level;
  }

  cycleLevel() {
    const nextIndex = (AUDIO_LEVELS.indexOf(this.level) + 1) % AUDIO_LEVELS.length;
    this.ensureContext();
    return this.setLevel(AUDIO_LEVELS[nextIndex]);
  }

  setScene(scene) {
    this.scene = scene;
    if (this.initialized) {
      this.syncMusicScene();
    }
  }

  playUi(kind = 'confirm') {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime + 0.001;

    if (kind === 'error') {
      this.startNoiseVoice({
        time: now,
        duration: 0.08,
        volume: 0.055,
        filterType: 'bandpass',
        filterFrequency: 980,
        q: 0.9,
      });
      this.startOscVoice({
        time: now,
        frequency: midiToFreq(77),
        glideTo: midiToFreq(67),
        duration: 0.1,
        type: 'square',
        volume: 0.06,
        filterFrequency: 1400,
        attack: 0.002,
        decay: 0.03,
        sustain: 0.35,
        release: 0.07,
      });
      return;
    }

    const notes = kind === 'secondary' ? [76, 79] : [79, 83];
    this.playNoteBurst(notes, {
      startTime: now,
      spacing: 0.038,
      duration: 0.055,
      type: 'pulse',
      volume: 0.045,
      filterFrequency: 1800,
    });
  }

  playBombPlace() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime + 0.001;
    this.startNoiseVoice({
      time: now,
      duration: 0.025,
      volume: 0.035,
      filterType: 'bandpass',
      filterFrequency: 2200,
      q: 0.8,
    });
    this.startOscVoice({
      time: now,
      frequency: midiToFreq(45),
      glideTo: midiToFreq(38),
      duration: 0.08,
      type: 'pulse',
      volume: 0.075,
      filterFrequency: 900,
      attack: 0.002,
      decay: 0.045,
      sustain: 0.35,
      release: 0.07,
    });
  }

  playBrickBreak() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBrickAt < 0.04) return;
    this.lastBrickAt = now;

    this.startNoiseVoice({
      time: now + 0.001,
      duration: 0.06,
      volume: 0.05,
      filterType: 'bandpass',
      filterFrequency: 1500,
      q: 0.75,
    });
    this.startOscVoice({
      time: now + 0.003,
      frequency: midiToFreq(57),
      glideTo: midiToFreq(50),
      duration: 0.06,
      type: 'triangle',
      volume: 0.045,
      filterFrequency: 1100,
      attack: 0.001,
      decay: 0.03,
      sustain: 0.28,
      release: 0.05,
    });
  }

  playExplosion() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime + 0.001;
    this.startNoiseVoice({
      time: now,
      duration: 0.24,
      volume: 0.17,
      filterType: 'lowpass',
      filterFrequency: 780,
      q: 0.7,
      release: 0.14,
    });
    this.startOscVoice({
      time: now,
      frequency: midiToFreq(34),
      glideTo: midiToFreq(24),
      duration: 0.18,
      type: 'triangle',
      volume: 0.15,
      filterFrequency: 220,
      attack: 0.001,
      decay: 0.08,
      sustain: 0.22,
      release: 0.16,
    });
    this.startOscVoice({
      time: now + 0.01,
      frequency: midiToFreq(46),
      glideTo: midiToFreq(39),
      duration: 0.08,
      type: 'sawtooth',
      volume: 0.055,
      filterFrequency: 620,
      attack: 0.001,
      decay: 0.04,
      sustain: 0.24,
      release: 0.09,
    });
  }

  playPowerUp() {
    if (!this.ensureContext()) return;
    this.playNoteBurst([72, 76, 79, 84], {
      spacing: 0.06,
      duration: 0.09,
      type: 'pulse',
      volume: 0.055,
      filterFrequency: 1900,
      attack: 0.003,
      decay: 0.035,
      sustain: 0.4,
      release: 0.08,
    });
  }

  playDeath() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime + 0.001;
    this.playNoteBurst([67, 62, 58, 50], {
      startTime: now,
      spacing: 0.08,
      duration: 0.1,
      type: 'square',
      volume: 0.055,
      filterFrequency: 1200,
      attack: 0.002,
      decay: 0.03,
      sustain: 0.36,
      release: 0.1,
    });
    this.startNoiseVoice({
      time: now + 0.06,
      duration: 0.14,
      volume: 0.04,
      filterType: 'bandpass',
      filterFrequency: 720,
      q: 0.7,
    });
  }

  playVictory() {
    if (!this.ensureContext()) return;
    this.stopMusic();
    const now = this.ctx.currentTime + 0.02;
    this.playNoteBurst([72, 76, 79, 84, 88], {
      startTime: now,
      spacing: 0.11,
      duration: 0.14,
      type: 'pulse',
      volume: 0.07,
      filterFrequency: 2100,
      attack: 0.003,
      decay: 0.04,
      sustain: 0.45,
      release: 0.1,
    });
    this.playNoteBurst([60, 64, 67], {
      startTime: now,
      spacing: 0.22,
      duration: 0.18,
      type: 'triangle',
      volume: 0.055,
      filterFrequency: 800,
      attack: 0.002,
      decay: 0.05,
      sustain: 0.45,
      release: 0.12,
    });
  }

  playCountdown() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime + 0.001;
    this.startOscVoice({
      time: now,
      frequency: midiToFreq(84),
      duration: 0.08,
      type: 'pulse',
      volume: 0.055,
      filterFrequency: 2000,
      attack: 0.002,
      decay: 0.03,
      sustain: 0.35,
      release: 0.07,
    });
  }

  playGo() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime + 0.001;
    this.playNoteBurst([84, 88, 91], {
      startTime: now,
      spacing: 0.045,
      duration: 0.11,
      type: 'pulse',
      volume: 0.065,
      filterFrequency: 2300,
      attack: 0.002,
      decay: 0.04,
      sustain: 0.4,
      release: 0.08,
    });
    this.scheduleKick(now + 0.01, 0.065);
  }

  stopAll() {
    this.stopMusic();
    this.stopActiveSources();
  }

  getDebugState() {
    return {
      initialized: this.initialized,
      level: this.level,
      scene: this.scene,
      musicKey: this.musicKey,
      schedulerRunning: Boolean(this.musicTimer),
      activeSources: this.activeSources.size,
    };
  }

  syncAudioState() {
    if (!this.initialized) return;
    this.applyLevelConfig();
    this.syncMusicScene();
  }

  syncMusicScene() {
    const nextMusicKey = this.level === 'off' ? null : (SCENE_TO_MUSIC[this.scene] ?? null);
    if (nextMusicKey === this.musicKey) return;

    this.stopMusic();
    if (nextMusicKey) {
      this.startMusic(nextMusicKey);
    }
  }

  startMusic(key) {
    if (!this.ctx || this.level === 'off') return;
    const pattern = MUSIC_LIBRARY[key];
    if (!pattern) return;

    this.musicKey = key;
    this.musicState = {
      pattern,
      step: 0,
      stepDuration: (60 / pattern.bpm) / 4,
      nextTime: this.ctx.currentTime + 0.05,
    };

    this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicBus.gain.setTargetAtTime(LEVEL_CONFIG[this.level].music, this.ctx.currentTime, 0.04);

    this.musicTimer = window.setInterval(() => this.pumpMusic(), 50);
    this.pumpMusic();
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicState = null;
    this.musicKey = null;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicBus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
    }
    this.stopActiveSources('music');
  }

  pumpMusic() {
    if (!this.musicState || !this.ctx || this.level === 'off') return;

    const lookahead = 0.18;
    while (this.musicState.nextTime < this.ctx.currentTime + lookahead) {
      this.scheduleMusicStep(this.musicState.pattern, this.musicState.step, this.musicState.nextTime);
      this.musicState.step = (this.musicState.step + 1) % this.musicState.pattern.lead.length;
      this.musicState.nextTime += this.musicState.stepDuration;
    }
  }

  scheduleMusicStep(pattern, step, time) {
    const stepDuration = this.musicState ? this.musicState.stepDuration : (60 / pattern.bpm) / 4;

    if (pattern.lead[step] != null) {
      this.startOscVoice({
        time,
        frequency: midiToFreq(pattern.lead[step]),
        duration: stepDuration * 0.75,
        type: 'pulse',
        volume: 0.05,
        bus: 'music',
        filterFrequency: 1600,
        attack: 0.003,
        decay: 0.03,
        sustain: 0.4,
        release: 0.06,
      });
    }

    if (pattern.harmony[step] != null) {
      this.startOscVoice({
        time,
        frequency: midiToFreq(pattern.harmony[step]),
        duration: stepDuration * 0.9,
        type: 'triangle',
        volume: 0.035,
        bus: 'music',
        filterFrequency: 920,
        attack: 0.003,
        decay: 0.04,
        sustain: 0.48,
        release: 0.07,
      });
    }

    if (pattern.bass[step] != null) {
      this.startOscVoice({
        time,
        frequency: midiToFreq(pattern.bass[step]),
        duration: stepDuration * 0.95,
        type: 'triangle',
        volume: 0.042,
        bus: 'music',
        filterFrequency: 440,
        attack: 0.002,
        decay: 0.05,
        sustain: 0.5,
        release: 0.08,
      });
    }

    if (pattern.kick[step]) {
      this.scheduleKick(time, 0.045, 'music');
    }
    if (pattern.snare[step]) {
      this.scheduleSnare(time, 0.03, 'music');
    }
    if (pattern.hat[step]) {
      this.scheduleHat(time, 0.018, 'music');
    }
  }

  scheduleKick(time, volume, bus = 'sfx') {
    this.startOscVoice({
      time,
      frequency: 118,
      glideTo: 42,
      duration: 0.065,
      type: 'sine',
      volume,
      bus,
      filterFrequency: 180,
      attack: 0.001,
      decay: 0.05,
      sustain: 0.16,
      release: 0.06,
    });
  }

  scheduleSnare(time, volume, bus = 'sfx') {
    this.startNoiseVoice({
      time,
      duration: 0.07,
      volume,
      bus,
      filterType: 'bandpass',
      filterFrequency: 1500,
      q: 0.7,
      attack: 0.001,
      decay: 0.02,
      sustain: 0.16,
      release: 0.05,
    });
    this.startOscVoice({
      time: time + 0.002,
      frequency: 220,
      duration: 0.04,
      type: 'triangle',
      volume: volume * 0.5,
      bus,
      filterFrequency: 800,
      attack: 0.001,
      decay: 0.018,
      sustain: 0.18,
      release: 0.04,
    });
  }

  scheduleHat(time, volume, bus = 'sfx') {
    this.startNoiseVoice({
      time,
      duration: 0.03,
      volume,
      bus,
      filterType: 'highpass',
      filterFrequency: 3800,
      q: 0.7,
      attack: 0.001,
      decay: 0.012,
      sustain: 0.12,
      release: 0.025,
    });
  }

  playNoteBurst(notes, options = {}) {
    if (!this.ensureContext()) return;

    const startTime = options.startTime ?? (this.ctx.currentTime + 0.001);
    const spacing = options.spacing ?? 0.05;
    const duration = options.duration ?? 0.08;
    const type = options.type ?? 'square';
    const volume = options.volume ?? 0.05;
    const bus = options.bus ?? 'sfx';
    const filterFrequency = options.filterFrequency ?? null;
    const attack = options.attack ?? 0.002;
    const decay = options.decay ?? 0.03;
    const sustain = options.sustain ?? 0.4;
    const release = options.release ?? 0.06;

    notes.forEach((note, index) => {
      this.startOscVoice({
        time: startTime + index * spacing,
        frequency: midiToFreq(note),
        duration,
        type,
        volume,
        bus,
        filterFrequency,
        attack,
        decay,
        sustain,
        release,
      });
    });
  }

  startOscVoice({
    time,
    frequency,
    duration = 0.08,
    type = 'square',
    volume = 0.05,
    attack = 0.002,
    decay = 0.03,
    sustain = 0.4,
    release = 0.06,
    filterType = 'lowpass',
    filterFrequency = null,
    q = 0.7,
    detuneStart = 0,
    detuneEnd = 0,
    glideTo = null,
    bus = 'sfx',
  }) {
    if (!this.ctx) return null;

    const oscillator = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const destinationBus = bus === 'music' ? this.musicBus : this.sfxBus;

    if (type === 'pulse' && this.pulseWave) {
      oscillator.setPeriodicWave(this.pulseWave);
    } else {
      oscillator.type = type;
    }

    let finalNode = oscillator;
    if (filterFrequency) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFrequency, time);
      filter.Q.setValueAtTime(q, time);
      oscillator.connect(filter);
      finalNode = filter;
    }

    finalNode.connect(gain);
    gain.connect(destinationBus);
    this.applyEnvelope(gain.gain, time, volume, duration, attack, decay, sustain, release);

    oscillator.frequency.setValueAtTime(Math.max(1, frequency), time);
    if (glideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, glideTo), time + duration + release * 0.5);
    }
    oscillator.detune.setValueAtTime(detuneStart, time);
    oscillator.detune.linearRampToValueAtTime(detuneEnd, time + duration);

    this.registerSource(oscillator, bus);
    oscillator.start(time);
    oscillator.stop(time + duration + release + 0.03);
    return oscillator;
  }

  startNoiseVoice({
    time,
    duration = 0.08,
    volume = 0.05,
    attack = 0.001,
    decay = 0.02,
    sustain = 0.2,
    release = 0.04,
    filterType = 'bandpass',
    filterFrequency = 1200,
    q = 0.7,
    playbackRate = 1,
    bus = 'sfx',
  }) {
    if (!this.ctx || !this.noiseBuffer) return null;

    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.playbackRate.setValueAtTime(playbackRate, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFrequency, time);
    filter.Q.setValueAtTime(q, time);

    const gain = this.ctx.createGain();
    const destinationBus = bus === 'music' ? this.musicBus : this.sfxBus;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(destinationBus);
    this.applyEnvelope(gain.gain, time, volume, duration, attack, decay, sustain, release);

    this.registerSource(source, bus);
    source.start(time);
    source.stop(time + duration + release + 0.03);
    return source;
  }

  applyEnvelope(param, time, peak, duration, attack, decay, sustain, release) {
    const safeTime = Math.max(time, this.ctx.currentTime);
    const safeAttack = Math.max(0.001, attack);
    const safeDecay = Math.max(0.001, decay);
    const safeRelease = Math.max(0.001, release);
    const sustainValue = Math.max(0.0001, peak * sustain);

    param.cancelScheduledValues(safeTime);
    param.setValueAtTime(0.0001, safeTime);
    param.linearRampToValueAtTime(peak, safeTime + safeAttack);
    param.exponentialRampToValueAtTime(sustainValue, safeTime + safeAttack + safeDecay);
    param.setValueAtTime(sustainValue, safeTime + duration);
    param.exponentialRampToValueAtTime(0.0001, safeTime + duration + safeRelease);
  }

  registerSource(source, bus) {
    const entry = { source, bus };
    this.activeSources.add(entry);
    source.onended = () => {
      this.activeSources.delete(entry);
    };
  }

  stopActiveSources(bus = null) {
    for (const entry of [...this.activeSources]) {
      if (bus && entry.bus !== bus) continue;
      try {
        entry.source.stop();
      } catch {
        // Source may already be stopped.
      }
      this.activeSources.delete(entry);
    }
  }

  applyLevelConfig(immediate = false) {
    if (!this.ctx) return;
    const config = LEVEL_CONFIG[this.level];
    const now = this.ctx.currentTime;

    const setTarget = (param, value) => {
      param.cancelScheduledValues(now);
      if (immediate) {
        param.setValueAtTime(value, now);
      } else {
        param.setTargetAtTime(value, now, 0.04);
      }
    };

    setTarget(this.masterBus.gain, config.master);
    setTarget(this.sfxBus.gain, config.sfx);
    setTarget(this.musicBus.gain, config.music);
  }

  createNoiseBuffer() {
    const length = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  createPulseWave() {
    const harmonics = 64;
    const duty = 0.25;
    const real = new Float32Array(harmonics);
    const imag = new Float32Array(harmonics);

    for (let i = 1; i < harmonics; i++) {
      imag[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
    }

    return this.ctx.createPeriodicWave(real, imag);
  }
}
