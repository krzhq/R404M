export type HairStyle = "wavy" | "bangs" | "messy" | "sleek" | "curls" | "silky";
export type Outfit = "teacher" | "rashguard" | "hoodie" | "sweater" | "retro" | "polo";
export type Pants = "skirt" | "straight" | "cargo" | "loose" | "flare" | "slacks";

/** Data-driven description of a chibi. One renderer (lib/chibi.ts) draws them all. */
export interface Character {
  id: string;
  name: string;
  role: string;
  vibe: string;
  accent: string;
  special?: boolean;

  skin: string;
  skinShade: string;
  eye: string;
  eyeDeep: string;
  eyeGlow: string;

  hair: string;
  hairShade: string;
  hairShine: string;
  hairStyle: HairStyle;

  outfit: Outfit;
  top: string;
  topShade: string;
  topDetail: string;

  pants: Pants;
  bottom: string;
  bottomShade: string;
  shoes: string;
  sole?: string;

  macbook?: boolean;
  roundGlasses?: boolean;
  narrowGlasses?: boolean;
  backpack?: string;
  backpackShade?: string;
  backpackPattern?: "checker";
  backpackStrap?: string;
  headphones?: boolean;
  douyin?: boolean;
}

export const CHARACTERS: Character[] = [
  {
    id: "aidana",
    name: "Miss Aidana",
    role: "Teacher · Game Master",
    vibe: "Zero tolerance for cut corners.",
    accent: "#F0B4A4",
    special: true,
    skin: "#F7DED0",
    skinShade: "#E9C1AC",
    eye: "#7A5440",
    eyeDeep: "#2E1B14",
    eyeGlow: "#C08A6A",
    hair: "#2E2328",
    hairShade: "#1B1418",
    hairShine: "#6A5560",
    hairStyle: "wavy",
    outfit: "teacher",
    top: "#F8F2E7",
    topShade: "#E6DDCB",
    topDetail: "#C9BBA4",
    pants: "skirt",
    bottom: "#22304F",
    bottomShade: "#18223A",
    shoes: "#1A2034",
    macbook: true,
  },
  {
    id: "karina",
    name: "Karina",
    role: "Speedrunner",
    vibe: "Finds the exit before the timer starts.",
    accent: "#4ADE80",
    skin: "#F9E1D3",
    skinShade: "#ECC4AF",
    eye: "#1FAE6A",
    eyeDeep: "#0A4229",
    eyeGlow: "#7CF0B0",
    hair: "#F2C76B",
    hairShade: "#D29B3B",
    hairShine: "#FFF3CC",
    hairStyle: "bangs",
    outfit: "rashguard",
    top: "#1E2128",
    topShade: "#14161B",
    topDetail: "#5A606C",
    pants: "straight",
    bottom: "#232A3B",
    bottomShade: "#191E2B",
    shoes: "#F4F5F7",
    sole: "#D8DAE0",
  },
  {
    id: "matvei",
    name: "Matvei",
    role: "Code Breaker",
    vibe: "Calm, quiet, already three steps ahead.",
    accent: "#7CC4F2",
    skin: "#F6DDCD",
    skinShade: "#E7BFAA",
    eye: "#7CC4F2",
    eyeDeep: "#1C567F",
    eyeGlow: "#CBEBFF",
    hair: "#A68D75",
    hairShade: "#7A6552",
    hairShine: "#DCCAB6",
    hairStyle: "messy",
    outfit: "hoodie",
    top: "#1B1B1F",
    topShade: "#111114",
    topDetail: "#2B2B31",
    pants: "cargo",
    bottom: "#2F333A",
    bottomShade: "#23262C",
    shoes: "#3B3F48",
    sole: "#E6E7EA",
    roundGlasses: true,
    backpack: "#F4F4F6",
    backpackShade: "#111114",
    backpackPattern: "checker",
    backpackStrap: "#E9E9EE",
  },
  {
    id: "aruzhan",
    name: "Aruzhan",
    role: "Archivist",
    vibe: "Reads every clue twice. Then solves it.",
    accent: "#A78BFA",
    skin: "#FCE9DF",
    skinShade: "#F0CFBF",
    eye: "#4A3532",
    eyeDeep: "#140C0C",
    eyeGlow: "#8B6A62",
    hair: "#17151C",
    hairShade: "#0C0B10",
    hairShine: "#4D4A5E",
    hairStyle: "sleek",
    outfit: "sweater",
    top: "#A5A8AF",
    topShade: "#8D9098",
    topDetail: "#BEC1C8",
    pants: "loose",
    bottom: "#36373D",
    bottomShade: "#2A2B30",
    shoes: "#EDEDF2",
    sole: "#CFCFD6",
    narrowGlasses: true,
    backpack: "#C9BBFD",
    backpackShade: "#A592F2",
  },
  {
    id: "milara",
    name: "Milara",
    role: "Vibe Curator",
    vibe: "Sets the vibe, then cracks the code.",
    accent: "#FB7185",
    skin: "#F7DAC6",
    skinShade: "#E8BBA0",
    eye: "#3A2E33",
    eyeDeep: "#0F0F14",
    eyeGlow: "#7A6670",
    hair: "#0F0F14",
    hairShade: "#08080B",
    hairShine: "#45435A",
    hairStyle: "curls",
    outfit: "retro",
    top: "#F7E8E0",
    topShade: "#E7D3C7",
    topDetail: "#141216",
    pants: "flare",
    bottom: "#5C83C1",
    bottomShade: "#4A6CA4",
    shoes: "#F3EFE9",
    sole: "#D9D3CA",
    headphones: true,
    douyin: true,
  },
  {
    id: "ada",
    name: "Ada",
    role: "Strategist",
    vibe: "Never rushes. Never misses.",
    accent: "#E2C89F",
    skin: "#E6B58E",
    skinShade: "#D09A70",
    eye: "#B97A30",
    eyeDeep: "#57330E",
    eyeGlow: "#F0BE72",
    hair: "#3B2519",
    hairShade: "#25170F",
    hairShine: "#7C5843",
    hairStyle: "silky",
    outfit: "polo",
    top: "#DDC8A7",
    topShade: "#C8B08C",
    topDetail: "#EDE0C9",
    pants: "slacks",
    bottom: "#27272F",
    bottomShade: "#1D1D23",
    shoes: "#5B3C29",
  },
];

export const getCharacter = (id: string) => CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
