import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { fetch1xBet, getActiveMirror, SPORT_IDS } from "./client.js";
import { ensureDictionaryLoaded, formatMarketGroup, formatOutcomeLabel } from "./dictionary.js";

const server = new McpServer({ name: "1xbet-mcp", version: "2.0.0" });
function toWAT(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });
}
server.tool("onexbet_get_fixtures", "Upcoming fixtures on 1xBet.", {
  sport: z.enum(["football", "basketball", "tennis", "table_tennis", "efootball"]).default("football"),
  count: z.number().min(1).max(100).default(25),
  hoursAhead: z.number().min(1).max(168).default(24),
}, async ({ sport, count, hoursAhead }) => {
  await ensureDictionaryLoaded();
  const sportId = SPORT_IDS[sport] ?? 1;
  const now = Math.floor(Date.now() / 1000);
  const maxStart = now + hoursAhead * 3600;
  const data = await fetch1xBet<any>(`/LineFeed/Get1x2_VZip?sports=${sportId}&count=${count}&lng=en&tf=${hoursAhead * 60}&tz=1&mode=4`);
  const events = (data.Value || []).filter((g: any) => g.S >= now && g.S <= maxStart).map((g: any) => ({
    gameId: g.I, league: g.L, home: g.O1, away: g.O2, kickoffWAT: toWAT(g.S),
    odds1x2: (g.E || []).slice(0, 3).map((e: any) => ({label: formatOutcomeLabel(e.T, e.P), outcomeType: e.T, odds: e.C})),
  }));
  return { content: [{ type: "text", text: JSON.stringify({mirror: getActiveMirror(), count: events.length, events}, null, 2) }] };
});
server.tool("onexbet_get_live_events", "Live in-play matches.", {
  sport: z.enum(["football", "basketball", "tennis", "table_tennis", "efootball"]).default("football"),
  count: z.number().min(1).max(50).default(20),
}, async ({ sport, count }) => {
  await ensureDictionaryLoaded();
  const sportId = SPORT_IDS[sport] ?? 1;
  const data = await fetch1xBet<any>(`/LiveFeed/Get1x2_VZip?sports=${sportId}&count=${count}&lng=en&mode=4`);
  const liveMatches = (data.Value || []).map((g: any) => ({
    gameId: g.I, league: g.L, home: g.O1, away: g.O2,
    score: g.SC?.FS ? `${g.SC.FS.S1 ?? 0} - ${g.SC.FS.S2 ?? 0}` : "0 - 0",
    elapsedMinutes: g.SC?.TS ? Math.floor(g.SC.TS / 60) : null,
    odds1x2: (g.E || []).slice(0, 3).map((e: any) => ({label: formatOutcomeLabel(e.T, e.P), outcomeType: e.T, odds: e.C})),
  }));
  return { content: [{ type: "text", text: JSON.stringify(liveMatches, null, 2) }] };
});
server.tool("onexbet_search_fixtures", "Search fixtures.", { query: z.string().min(2), limit: z.number().min(1).max(30).default(15) }, async ({ query, limit }) => {
  const data = await fetch1xBet<any>(`/LineFeed/Web_SearchZip?text=${encodeURIComponent(query)}&limit=${limit}&lng=en`);
  const matches = (data.Value || []).map((g: any) => ({gameId: g.I, sport: g.SN, league: g.L, home: g.O1, away: g.O2, kickoffWAT: toWAT(g.S)}));
  return { content: [{ type: "text", text: JSON.stringify(matches, null, 2) }] };
});
server.tool("onexbet_search_fixtures", "Search 1xBet fixtures by team or league.", {
  query: z.string().min(2),
  limit: z.number().min(1).max(30).default(15),
}, async ({ query, limit }) => {
  const data = await fetch1xBet<any>(`/LineFeed/Web_SearchZip?text=${encodeURIComponent(query)}&limit=${limit}&lng=en`);
  const matches = (data.Value || []).map((g: any) => ({ gameId: g.I, sport: g.SN, league: g.L, home: g.O1, away: g.O2, kickoffWAT: toWAT(g.S) }));
  return { content: [{ type: "text", text: JSON.stringify(matches, null, 2) }] };
});
server.tool("onexbet_find_value_legs", "Filter upcoming 1X2 outcomes by odds bounds.", {
  sport: z.enum(["football", "basketball", "tennis", "table_tennis", "efootball"]).default("football"),
  minOdds: z.number().min(1.01).default(1.25),
  maxOdds: z.number().max(50).default(1.85),
  limit: z.number().min(1).max(30).default(15),
}, async ({ sport, minOdds, maxOdds, limit }) => {
  await ensureDictionaryLoaded();
  const sportId = SPORT_IDS[sport] ?? 1;
  const data = await fetch1xBet<any>(`/LineFeed/Get1x2_VZip?sports=${sportId}&count=60&lng=en&mode=4`);
  const results: any[] = [];
  for (const g of data.Value || []) {
    for (const e of (g.E || []).slice(0, 3)) {
      if (e.C >= minOdds && e.C <= maxOdds && !e.B) results.push({ gameId: g.I, match: `${g.O1} vs ${g.O2}`, league: g.L, kickoffWAT: toWAT(g.S), label: formatOutcomeLabel(e.T, e.P), outcomeType: e.T, odds: e.C });
    }
    if (results.length >= limit) break;
  }
  return { content: [{ type: "text", text: JSON.stringify(results.slice(0, limit), null, 2) }] };
});
server.tool("onexbet_calculate_combined_odds", "Computes combined odds and bonus in NGN.", {
  odds: z.array(z.number().min(1.01)).min(1),
  stakeNGN: z.number().min(0).default(1000),
}, async ({ odds, stakeNGN }) => {
  const totalOdds = odds.reduce((acc, o) => acc * o, 1);
  const qualifyingLegs = odds.filter((o) => o >= 1.2).length;
  const bonusPct = qualifyingLegs < 3 ? 0 : Math.min(250, (qualifyingLegs - 2) * 5);
  const baseReturn = stakeNGN * totalOdds;
  const bonusAmount = (baseReturn - stakeNGN) * (bonusPct / 100);
  return { content: [{ type: "text", text: JSON.stringify({legs: odds.length, qualifyingBonusLegs: qualifyingLegs, combinedOdds: Number(totalOdds.toFixed(3)), estimatedBonusPercent: `${bonusPct}%`,stakeNGN, basePayoutNGN: Number(baseReturn.toFixed(2)), estimatedTotalPayoutNGN: Number((baseReturn + bonusAmount).toFixed(2))}, null, 2) }] };
});
server.tool("onexbet_book_bet", "Validates odds and generates an anonymous booking code.", {
  selections: z.array(z.object({ gameId: z.number(), outcomeType: z.number(), odds: z.number(), param: z.number().nullable().default(null) })).min(1),
  maxOddsDropPct: z.number().min(0).max(50).default(5),
}, async ({ selections, maxOddsDropPct }) => {
  const verifiedEvents = [];
  for (const sel of selections) {
    const gameRes = await fetch1xBet<any>(`/LineFeed/GetGameZip?id=${sel.gameId}&lng=en`);
    const game = gameRes.Value;
    if (!game) throw new Error(`Game ${sel.gameId} is no longer available.`);
    const allOutcomes = (game.GE || []).flatMap((grp: any) => (grp.E || []).flat());
    const matchOutcome = allOutcomes.find((o: any) => o.T === sel.outcomeType && (o.P ?? null) === (sel.param ?? null));
    if (!matchOutcome || matchOutcome.B) throw new Error(`Selection ${formatOutcomeLabel(sel.outcomeType, sel.param)} on game ${sel.gameId} is suspended.`);
    const dropPct = ((sel.odds - matchOutcome.C) / sel.odds) * 100;
    if (dropPct > maxOddsDropPct) throw new Error(`Odds drift exceeded on game ${sel.gameId}`);
    verifiedEvents.push({ GameId: sel.gameId, Type: sel.outcomeType, Coef: matchOutcome.C, Param: sel.param ?? 0, PlayerId: 0, Kind: 3 });
  }
  const saveRes = await fetch1xBet<any>(`/MobileLiveBet/Mobile_SaveCoupon`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Events: verifiedEvents, Summ: 0, Lng: "en", UserId: 0, hash: "" }),
  });
  return { content: [{ type: "text", text: JSON.stringify({bookingCode: saveRes.Value, mirror: getActiveMirror(), legsCount: verifiedEvents.length, selections: verifiedEvents.map((e) => ({gameId: e.GameId, label: formatOutcomeLabel(e.Type, e.Param), odds: e.Coef})), note: "Zero-wagering anonymous booking code generated."}, null, 2) }] };
});
server.tool("onexbet_get_booking_status", "Inspects an existing 1xBet booking code.", {
  bookingCode: z.string().trim().min(4).max(10),
}, async ({ bookingCode }) => {
  const res = await fetch1xBet<any>(`/MobileLiveBet/Mobile_LoadCoupon`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Guid: bookingCode, Lng: "en" }),
  });
  const legs = (res.Value?.Events || []).map((e: any) => ({ gameId: e.GameId, match: `${e.Opp1 || ""} vs ${e.Opp2 || ""}`.trim(), label: formatOutcomeLabel(e.Type, e.Param), odds: e.Coef, isBlocked: Boolean(e.IsBlocked) }));
  return { content: [{ type: "text", text: JSON.stringify({ bookingCode, legsCount: legs.length, legs }, null, 2) }] };
});
server.tool("onexbet_rebook_code", "Clones a booking code and drops started/suspended legs.", {
  bookingCode: z.string().trim().min(4).max(10),
}, async ({ bookingCode }) => {
  const loadRes = await fetch1xBet<any>(`/MobileLiveBet/Mobile_LoadCoupon`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Guid: bookingCode, Lng: "en" }),
  });
  const events = loadRes.Value?.Events || [];
  const activeEvents = events.filter((e: any) => !e.IsBlocked && e.Coef > 1);
  if (activeEvents.length === 0) throw new Error(`No active legs remaining in ${bookingCode}.`);
  const saveRes = await fetch1xBet<any>(`/MobileLiveBet/Mobile_SaveCoupon`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Events: activeEvents, Summ: 0, Lng: "en", UserId: 0, hash: "" }),
  });
  return { content: [{ type: "text", text: JSON.stringify({ originalCode: bookingCode, newBookingCode: saveRes.Value, keptLegs: activeEvents.length, droppedLegs: events.length - activeEvents.length }, null, 2) }] };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch((err) => { console.error("Fatal error:", err); process.exit(1); });
