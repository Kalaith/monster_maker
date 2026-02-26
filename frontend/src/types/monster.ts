export type DynamicSection =
  | "traits"
  | "actions"
  | "bonusActions"
  | "reactions";

export interface DynamicEntry {
  id: string;
  name: string;
  description: string;
}

export interface ChallengeRating {
  cr: string;
  xp: number;
  proficiency: number;
}

export interface Monster {
  name: string;
  size: string;
  type: string;
  alignment: string;
  description: string;
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
  profBonus: number;
  ac: number;
  armorType: string;
  hp: number;
  hitDice: string;
  walkSpeed: number;
  flySpeed: number;
  swimSpeed: number;
  climbSpeed: number;
  burrowSpeed: number;
  cr: string;
  traits: DynamicEntry[];
  actions: DynamicEntry[];
  bonusActions: DynamicEntry[];
  reactions: DynamicEntry[];
}
