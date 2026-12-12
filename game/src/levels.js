// The five depths of the lantern maze. Each is bigger, darker, and hungrier
// for oil than the last, and each has its own stone and lantern palette.

export const LEVELS = [
  {
    name: "The Threshold",
    cellsWide: 13, cellsHigh: 9, seed: 1201,
    gems: 5, oilSeconds: 150,
    palette: {
      floor: "#33261a", floorAlt: "#3a2b1e", wall: "#7d6449", wallTop: "#a5855f",
      wallEdge: "#2c2016", glow: "255,186,92", accent: "#ffc46e", gem: "#7fe7dc",
      fog: "#0a0714", minimapWall: "#8a7057", minimapFloor: "#3d2f22",
    },
  },
  {
    name: "Mossdeep",
    cellsWide: 16, cellsHigh: 11, seed: 2207,
    gems: 7, oilSeconds: 165,
    palette: {
      floor: "#1d2c25", floorAlt: "#23342b", wall: "#557a67", wallTop: "#7ba38d",
      wallEdge: "#16241d", glow: "255,214,130", accent: "#ffe08a", gem: "#8df0ff",
      fog: "#050d0b", minimapWall: "#648a76", minimapFloor: "#24352d",
    },
  },
  {
    name: "The Violet Vault",
    cellsWide: 19, cellsHigh: 12, seed: 3313,
    gems: 9, oilSeconds: 180,
    palette: {
      floor: "#251e38", floorAlt: "#2b2342", wall: "#6a5a96", wallTop: "#8f7cc0",
      wallEdge: "#1b1530", glow: "255,196,120", accent: "#ffd28a", gem: "#ff9ee2",
      fog: "#090614", minimapWall: "#7a6aa8", minimapFloor: "#2c2444",
    },
  },
  {
    name: "Emberfall",
    cellsWide: 22, cellsHigh: 14, seed: 4421,
    gems: 11, oilSeconds: 195,
    palette: {
      floor: "#2e1a16", floorAlt: "#36201b", wall: "#875044", wallTop: "#b0715a",
      wallEdge: "#271310", glow: "255,170,80", accent: "#ffb35c", gem: "#ffe98a",
      fog: "#0f0505", minimapWall: "#9a5f4e", minimapFloor: "#3a221d",
    },
  },
  {
    name: "The Moonless Deep",
    cellsWide: 26, cellsHigh: 16, seed: 5531,
    gems: 13, oilSeconds: 220,
    palette: {
      floor: "#1a2233", floorAlt: "#1f293d", wall: "#546a92", wallTop: "#7b95bd",
      wallEdge: "#121826", glow: "255,206,140", accent: "#ffdf9e", gem: "#a8c8ff",
      fog: "#04060e", minimapWall: "#647aa3", minimapFloor: "#232c3e",
    },
  },
];

export function levelAt(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}
