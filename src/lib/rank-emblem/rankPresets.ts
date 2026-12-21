import type { RankEmblemLayout } from './RankEmblemAnimation';

export interface RankPreset {
  layout: RankEmblemLayout;
  glowColor: string;
  eyeColor?: string;
  rays?: boolean;
  accentColor?: string;
  flames?: number;
  beam?: boolean;
  heartbeat?: boolean;
  orbiters?: number;
  arcs?: boolean;
  intensity?: number;
}

/** Elo 1 — Esmeralda (arte 1281×1227). */
export const EMERALD_PRESET: RankPreset = {
  glowColor: '#39ff7a',
  layout: {
    width: 1281,
    height: 1227,
    eyes: [{ x: 565, y: 478 }, { x: 715, y: 474 }],
    gems: [
      { x: 641, y: 472, cls: 're-forehead' },
      { x: 641, y: 292, cls: 're-crown' },
    ],
    base: { x: 650, y: 1012 },
    center: { x: 640, y: 585 },
    sparkles: [
      { x: 372, y: 190 }, { x: 922, y: 182 }, { x: 640, y: 14 }, { x: 68, y: 585 },
      { x: 1210, y: 585 }, { x: 640, y: 1186 }, { x: 292, y: 908 }, { x: 990, y: 908 },
      { x: 641, y: 292 }, { x: 641, y: 472 },
    ],
  },
};

/** Elo 2 — Bronze (arte 1238×1271): dragão de perfil, um único olho âmbar. */
export const BRONZE_PRESET: RankPreset = {
  glowColor: '#ff8a1f',
  layout: {
    width: 1238,
    height: 1271,
    eyes: [{ x: 470, y: 418 }],
    eyeWidth: '8%',
    // reflexos metálicos que pulsam (ombro do dragão e canto direito da moldura)
    gems: [
      { x: 595, y: 750, cls: 're-forehead' },
      { x: 930, y: 790, cls: 're-forehead' },
    ],
    base: { x: 620, y: 1050 },
    center: { x: 619, y: 580 },
    sparkles: [
      { x: 618, y: 8 }, { x: 8, y: 580 }, { x: 1230, y: 580 }, { x: 618, y: 1252 },
      { x: 240, y: 1160 }, { x: 1000, y: 1160 }, { x: 262, y: 935 }, { x: 985, y: 935 },
      { x: 826, y: 88 }, { x: 893, y: 184 }, { x: 406, y: 190 }, { x: 722, y: 98 },
      { x: 620, y: 1050 },
    ],
  },
};

/** Elo 3 — Prata (arte 1242×1266): dragão frontal, olhos dourados, brilho azul-gelo. */
export const SILVER_PRESET: RankPreset = {
  glowColor: '#a8d8ff',
  eyeColor: '#ffb81f',
  layout: {
    width: 1242,
    height: 1266,
    eyes: [{ x: 520, y: 548 }, { x: 725, y: 548 }],
    eyeWidth: '10%',
    gems: [
      { x: 622, y: 500, cls: 're-forehead' },
      { x: 615, y: 255, cls: 're-crown' },
    ],
    base: { x: 625, y: 1050 },
    center: { x: 620, y: 585 },
    sparkles: [
      { x: 180, y: 130 }, { x: 1062, y: 130 }, { x: 205, y: 355 }, { x: 1035, y: 355 },
      { x: 620, y: 8 }, { x: 8, y: 580 }, { x: 1230, y: 580 }, { x: 620, y: 1240 },
      { x: 262, y: 898 }, { x: 985, y: 898 }, { x: 235, y: 1135 }, { x: 1005, y: 1135 },
      { x: 615, y: 255 }, { x: 622, y: 500 },
    ],
  },
};

/** Elo 4 — Ouro (arte 1213×1297): coroa, asas e dragão dourado. Com raios de luz e impacto mais forte. */
export const GOLD_PRESET: RankPreset = {
  glowColor: '#ffc233',
  eyeColor: '#ff8c1a',
  rays: true,
  intensity: 1.5,
  layout: {
    width: 1213,
    height: 1297,
    eyes: [{ x: 557, y: 468 }, { x: 656, y: 466 }],
    eyeWidth: '8%',
    gems: [
      { x: 605, y: 205, cls: 're-crown' },
      { x: 600, y: 650, cls: 're-forehead' },
      { x: 330, y: 420, cls: 're-forehead' },
      { x: 880, y: 420, cls: 're-forehead' },
    ],
    base: { x: 605, y: 970 },
    center: { x: 606, y: 540 },
    sparkles: [
      { x: 605, y: 22 }, { x: 365, y: 150 }, { x: 850, y: 150 }, { x: 125, y: 268 },
      { x: 1090, y: 268 }, { x: 20, y: 540 }, { x: 1190, y: 540 }, { x: 605, y: 1225 },
      { x: 255, y: 820 }, { x: 965, y: 820 }, { x: 320, y: 205 }, { x: 900, y: 205 },
      { x: 605, y: 205 }, { x: 605, y: 970 },
    ],
  },
};

/** Elo 5 — Platina (arte 1220×1289): dragão de cristal azul. Raios, cristais orbitando, arcos de energia e impacto com eco. */
export const PLATINUM_PRESET: RankPreset = {
  glowColor: '#4cc9ff',
  eyeColor: '#9be8ff',
  rays: true,
  orbiters: 14,
  arcs: true,
  intensity: 1.9,
  layout: {
    width: 1220,
    height: 1289,
    eyes: [{ x: 540, y: 497 }, { x: 680, y: 497 }],
    eyeWidth: '8%',
    gems: [
      { x: 612, y: 205, cls: 're-crown' },
      { x: 612, y: 410, cls: 're-forehead' },
      { x: 330, y: 560, cls: 're-forehead' },
      { x: 895, y: 560, cls: 're-forehead' },
    ],
    base: { x: 612, y: 1030 },
    center: { x: 610, y: 600 },
    sparkles: [
      { x: 610, y: 14 }, { x: 30, y: 345 }, { x: 1190, y: 345 }, { x: 150, y: 285 },
      { x: 1070, y: 285 }, { x: 12, y: 595 }, { x: 1205, y: 595 }, { x: 610, y: 1272 },
      { x: 165, y: 815 }, { x: 1060, y: 815 }, { x: 290, y: 160 }, { x: 935, y: 160 },
      { x: 612, y: 205 }, { x: 612, y: 1030 },
    ],
  },
};

/** Elo 6 — Lendário (arte 1213×1297): dragão de fogo coroado. Todos os efeitos: raios bicolores, chamas, coluna de luz, órbitas, arcos, batimento e triplo impacto. */
export const LEGENDARY_PRESET: RankPreset = {
  glowColor: '#ff4d1a',
  accentColor: '#ffcc33',
  eyeColor: '#ffe066',
  rays: true,
  flames: 28,
  beam: true,
  heartbeat: true,
  orbiters: 18,
  arcs: true,
  intensity: 2.4,
  layout: {
    width: 1213,
    height: 1297,
    eyes: [{ x: 528, y: 516 }, { x: 692, y: 516 }],
    eyeWidth: '8%',
    gems: [
      { x: 607, y: 155, cls: 're-crown' },
      { x: 607, y: 1100, cls: 're-forehead' },
      { x: 607, y: 720, cls: 're-forehead' },
      { x: 250, y: 430, cls: 're-forehead' },
      { x: 960, y: 430, cls: 're-forehead' },
    ],
    base: { x: 607, y: 985 },
    center: { x: 606, y: 600 },
    sparkles: [
      { x: 607, y: 8 }, { x: 368, y: 95 }, { x: 845, y: 90 }, { x: 105, y: 240 },
      { x: 1105, y: 240 }, { x: 10, y: 525 }, { x: 1200, y: 525 }, { x: 10, y: 685 },
      { x: 1205, y: 685 }, { x: 125, y: 830 }, { x: 1090, y: 830 }, { x: 607, y: 1285 },
      { x: 330, y: 150 }, { x: 890, y: 150 }, { x: 607, y: 155 }, { x: 607, y: 1100 },
    ],
  },
};
