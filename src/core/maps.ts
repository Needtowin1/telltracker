import { MapBlueprint, MapId } from './types.ts';

export const MAPS: Record<MapId, MapBlueprint> = {
  ascent: {
    id: 'ascent',
    name: 'Ascent',
    calloutSubtitle: '2-SITE · MID-CONTROL ARCHITECTURE',
    spawnAtk: { x: 500, y: 895 },
    spawnDef: { x: 500, y: 115 },
    sites: [
      { id: 'A', x: 675, y: 215, w: 175, h: 170 },
      { id: 'B', x: 145, y: 230, w: 180, h: 175 },
    ],
    lanes: [
      // Attack spawn spine
      { x1: 230, y1: 860, x2: 770, y2: 860, width: 70 },
      // A Main & Lobby
      { x1: 750, y1: 850, x2: 750, y2: 360, width: 80 },
      { x1: 750, y1: 585, x2: 615, y2: 515, width: 55 }, // Tree/Catwalk connector
      // B Main & Lobby
      { x1: 235, y1: 850, x2: 235, y2: 380, width: 80 },
      { x1: 235, y1: 585, x2: 390, y2: 530, width: 58 }, // Market link
      // Mid Courtyard
      { x1: 500, y1: 850, x2: 500, y2: 350, width: 145 },
      { x1: 315, y1: 345, x2: 685, y2: 345, width: 66 }, // Market/Tree upper bridge
      // Def spawn connections
      { x1: 500, y1: 120, x2: 760, y2: 215, width: 64 },
      { x1: 500, y1: 120, x2: 235, y2: 230, width: 64 },
      { x1: 500, y1: 120, x2: 500, y2: 350, width: 64 },
    ],
    walls: [
      // Mid blocks / architecture
      { x: 385, y: 405, w: 62, h: 55 },
      { x: 555, y: 405, w: 62, h: 55 },
      { x: 465, y: 650, w: 72, h: 42 }, // Mid Tiles block
      // Site cover boxes
      { x: 730, y: 270, w: 48, h: 48 }, // A Gen
      { x: 795, y: 245, w: 32, h: 65 }, // A Dice/Heaven side
      { x: 195, y: 290, w: 46, h: 42 }, // B Boat/Lane box
      { x: 265, y: 255, w: 38, h: 36 },
      // Architectural flanking pillars
      { x: 300, y: 635, w: 92, h: 125 },
      { x: 605, y: 635, w: 92, h: 125 },
      { x: 65, y: 425, w: 120, h: 140 },
      { x: 810, y: 425, w: 120, h: 140 },
    ],
    labels: [
      { text: 'DEF SPAWN', x: 500, y: 82, subtle: true },
      { text: 'ATK SPAWN', x: 500, y: 938, subtle: true },
      { text: 'A HEAVEN', x: 690, y: 175 },
      { text: 'A MAIN', x: 762, y: 545 },
      { text: 'TREE / CAT', x: 638, y: 472, subtle: true },
      { text: 'MID TOP', x: 500, y: 315 },
      { text: 'MID COURTYARD', x: 500, y: 545 },
      { text: 'MARKET', x: 345, y: 385, subtle: true },
      { text: 'B MAIN', x: 235, y: 545 },
      { text: 'B BOAT', x: 175, y: 385, subtle: true },
      { text: 'A LOBBY', x: 750, y: 745, subtle: true },
      { text: 'B LOBBY', x: 235, y: 745, subtle: true },
    ],
    anchors: {
      aChoke: { x: 752, y: 410 },
      aHeaven: { x: 698, y: 195 },
      aSite: { x: 755, y: 310 },
      aMain: { x: 752, y: 550 },
      aTree: { x: 642, y: 365 },
      midTop: { x: 500, y: 340 },
      midCenter: { x: 500, y: 530 },
      midLink: { x: 488, y: 695 },
      market: { x: 345, y: 350 },
      bChoke: { x: 235, y: 415 },
      bSite: { x: 235, y: 315 },
      bMain: { x: 235, y: 555 },
      bSpawn: { x: 270, y: 205 },
      atkA: { x: 740, y: 800 },
      atkB: { x: 250, y: 800 },
      atkMid: { x: 500, y: 825 },
      defA: { x: 680, y: 165 },
      defB: { x: 280, y: 175 },
      defMid: { x: 500, y: 210 },
    },
  },

  haven: {
    id: 'haven',
    name: 'Haven',
    calloutSubtitle: '3-SITE · ROTATION & OP PRESSURE',
    spawnAtk: { x: 500, y: 895 },
    spawnDef: { x: 500, y: 120 },
    sites: [
      { id: 'A', x: 725, y: 235, w: 165, h: 165 },
      { id: 'B', x: 422, y: 295, w: 156, h: 145 },
      { id: 'C', x: 105, y: 230, w: 170, h: 170 },
    ],
    lanes: [
      { x1: 185, y1: 855, x2: 810, y2: 855, width: 66 },
      { x1: 810, y1: 855, x2: 810, y2: 380, width: 72 }, // A Long
      { x1: 665, y1: 720, x2: 725, y2: 375, width: 52 }, // A Short / Sewers
      { x1: 500, y1: 855, x2: 500, y2: 430, width: 92 }, // Mid Window/Courtyard
      { x1: 295, y1: 575, x2: 425, y2: 405, width: 52 }, // Garage to B
      { x1: 295, y1: 575, x2: 270, y2: 385, width: 52 }, // Garage to C
      { x1: 185, y1: 855, x2: 185, y2: 390, width: 72 }, // C Long
      { x1: 190, y1: 225, x2: 805, y2: 225, width: 64 }, // Def rotation highway
    ],
    walls: [
      { x: 605, y: 465, w: 68, h: 115 },
      { x: 332, y: 480, w: 58, h: 90 },
      { x: 785, y: 285, w: 46, h: 52 },
      { x: 478, y: 345, w: 44, h: 42 },
      { x: 165, y: 295, w: 48, h: 45 },
      { x: 225, y: 635, w: 120, h: 120 },
      { x: 680, y: 635, w: 100, h: 120 },
    ],
    labels: [
      { text: 'DEF SPAWN', x: 500, y: 84, subtle: true },
      { text: 'ATK SPAWN', x: 500, y: 938, subtle: true },
      { text: 'A LONG', x: 825, y: 560 },
      { text: 'A SHORT', x: 688, y: 520, subtle: true },
      { text: 'MID WINDOW', x: 500, y: 550 },
      { text: 'GARAGE', x: 315, y: 435 },
      { text: 'C LONG', x: 170, y: 560 },
      { text: 'C CUBBY', x: 135, y: 450, subtle: true },
    ],
    anchors: {
      aChoke: { x: 805, y: 425 },
      aHeaven: { x: 755, y: 205 },
      aSite: { x: 805, y: 315 },
      aMain: { x: 810, y: 595 },
      aTree: { x: 685, y: 435 },
      midTop: { x: 500, y: 365 },
      midCenter: { x: 500, y: 545 },
      midLink: { x: 500, y: 715 },
      market: { x: 305, y: 435 },
      bChoke: { x: 190, y: 425 },
      bSite: { x: 190, y: 315 },
      bMain: { x: 185, y: 595 },
      bSpawn: { x: 245, y: 215 },
      atkA: { x: 790, y: 800 },
      atkB: { x: 195, y: 800 },
      atkMid: { x: 500, y: 820 },
      defA: { x: 745, y: 175 },
      defB: { x: 255, y: 175 },
      defMid: { x: 500, y: 215 },
    },
  },

  bind: {
    id: 'bind',
    name: 'Bind',
    calloutSubtitle: '2-SITE · NO MID · TELEPORTER PLAYS',
    spawnAtk: { x: 500, y: 885 },
    spawnDef: { x: 500, y: 120 },
    sites: [
      { id: 'A', x: 665, y: 245, w: 190, h: 175 },
      { id: 'B', x: 145, y: 245, w: 185, h: 175 },
    ],
    lanes: [
      { x1: 210, y1: 830, x2: 790, y2: 830, width: 70 },
      { x1: 795, y1: 830, x2: 795, y2: 400, width: 72 }, // Showers / Bath
      { x1: 635, y1: 830, x2: 675, y2: 390, width: 82 }, // A Short
      { x1: 365, y1: 830, x2: 315, y2: 405, width: 74 }, // Hookah / Window
      { x1: 205, y1: 830, x2: 205, y2: 400, width: 74 }, // B Long
      { x1: 280, y1: 210, x2: 720, y2: 210, width: 64 }, // Def Link
      // Teleporter lanes (represented as dashed curves inside TacticalMap)
      { x1: 420, y1: 525, x2: 580, y2: 525, width: 42 },
    ],
    walls: [
      { x: 430, y: 310, w: 140, h: 160 }, // Center solid block (no mid!)
      { x: 725, y: 310, w: 48, h: 48 }, // A Truck
      { x: 225, y: 300, w: 46, h: 46 }, // B Tube
      { x: 80, y: 495, w: 90, h: 130 },
      { x: 840, y: 495, w: 90, h: 130 },
      { x: 435, y: 580, w: 130, h: 145 },
    ],
    labels: [
      { text: 'DEF SPAWN', x: 500, y: 84, subtle: true },
      { text: 'ATK SPAWN', x: 500, y: 928, subtle: true },
      { text: 'SHOWERS', x: 802, y: 565 },
      { text: 'A SHORT', x: 655, y: 585 },
      { text: 'U-HALL', x: 700, y: 270, subtle: true },
      { text: 'NO MID · TP LINK', x: 500, y: 348, subtle: true },
      { text: 'HOOKAH', x: 340, y: 535 },
      { text: 'B LONG', x: 205, y: 580 },
      { text: 'ELBOW', x: 185, y: 215, subtle: true },
      { text: 'LAMPS', x: 625, y: 330, subtle: true },
    ],
    anchors: {
      aChoke: { x: 675, y: 435 },
      aHeaven: { x: 705, y: 210 },
      aSite: { x: 750, y: 335 },
      aMain: { x: 660, y: 590 },
      aTree: { x: 800, y: 445 },
      midTop: { x: 500, y: 525 },
      midCenter: { x: 585, y: 525 },
      midLink: { x: 415, y: 525 },
      market: { x: 340, y: 445 },
      bChoke: { x: 205, y: 445 },
      bSite: { x: 235, y: 335 },
      bMain: { x: 205, y: 585 },
      bSpawn: { x: 240, y: 210 },
      atkA: { x: 710, y: 800 },
      atkB: { x: 265, y: 800 },
      atkMid: { x: 500, y: 785 },
      defA: { x: 720, y: 175 },
      defB: { x: 260, y: 175 },
      defMid: { x: 500, y: 175 },
    },
  },
};

export const MAP_LIST: MapBlueprint[] = [MAPS.ascent, MAPS.haven, MAPS.bind];
