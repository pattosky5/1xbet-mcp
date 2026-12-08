import { fetch1xBet } from "./client.js";
const GROUP_NAMES: Record<number, string> = { 1: "1X2 (Full Time Result)", 2: "Handicap", 3: "1st Half: 1X2", 4: "1st Half: Total", 8: "Double Chance", 14: "Correct Score", 15: "Team 1 Total", 17: "Total (Over/Under)", 19: "Both Teams to Score", 62: "Team 2 Total", 100: "1X2 & Both Teams to Score", 101: "Half-Time / Full-Time", 102: "1X2 & Total", 136: "Draw No Bet", 2766: "Asian Handicap", 2767: "Asian Total", 2854: "Corners: 1X2", 2856: "Corners: Total", 2860: "Yellow Cards: 1X2", 2862: "Yellow Cards: Total" };
const OUTCOME_NAMES: Record<number, string> = { 1: "Home Win (1)", 2: "Draw (X)", 3: "Away Win (2)", 4: "Home or Draw (1X)", 5: "Home or Away (12)", 6: "Draw or Away (X2)", 7: "Handicap 1", 8: "Handicap 2", 9: "Over", 10: "Under", 11: "Team 1 Over", 12: "Team 1 Under", 13: "Team 2 Over", 14: "Team 2 Under", 15: "HT/FT: 1 / 1", 16: "HT/FT: 1 / X", 17: "HT/FT: 1 / 2", 18: "HT/FT: X / 1", 19: "HT/FT: X / X", 20: "HT/FT: X / 2", 21: "HT/FT: 2 / 1", 22: "HT/FT: 2 / X", 23: "HT/FT: 2 / 2", 180: "Both Teams to Score - Yes", 181: "Both Teams to Score - No", 209: "Draw No Bet: Home (1)", 210: "Draw No Bet: Away (2)", 731: "Correct Score", 3827: "Asian Total Over", 3828: "Asian Total Under", 3829: "Asian Handicap 1", 3830: "Asian Handicap 2" };
let dictionaryLoaded = false;
export async function ensureDictionaryLoaded(): Promise<void> {
  if (dictionaryLoaded) return;
  try { await fetch1xBet<any>(`/LineFeed/GetSportsShortZip?lng=en&gr=44`); } catch {}
  dictionaryLoaded = true;
}
export function formatMarketGroup(groupId: number): string { return GROUP_NAMES[groupId] || `Market Group #${groupId}`; }
export function formatOutcomeLabel(outcomeType: number, param?: number | null): string {
  const base = OUTCOME_NAMES[outcomeType] || `Outcome #${outcomeType}`;
  if (outcomeType === 731 && param !== null && param !== undefined) {
    const home = Math.floor(param);
    const away = Math.round((param - home) * 1000);
    return `${base}: ${home}-${away}`;
  }
  if (param !== null && param !== undefined && param !== 0) return `${base} (${param})`;
  return base;
}
