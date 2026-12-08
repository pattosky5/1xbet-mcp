# 1xBet MCP Server (v2.0)

Zero-wagering Model Context Protocol (MCP) server for 1xBet fixtures, human-readable deep markets, live in-play events, accumulator bonus math, and anonymous shareable booking codes.

## Safety Boundary
- **Zero Wagering / Zero Staking:** Calls only `POST /MobileLiveBet/Mobile_SaveCoupon` to generate shareable booking codes.
- **No Credentials:** Never requests or stores passwords, PINs, OTPs, or wallet details.

## Tools (9)
1. `onexbet_get_fixtures` — Upcoming fixtures with WAT (`UTC+1`) kickoff filters
2. `onexbet_get_markets` — Deep single-event markets with human-readable labels
3. `onexbet_get_live_events` — Live in-play scores and odds
4. `onexbet_search_fixtures` — Search fixtures by team or league
5. `onexbet_find_value_legs` — Filter upcoming outcomes by odds bounds
6. `onexbet_calculate_combined_odds` — Accumulator odds & multi-bet bonus calculator
7. `onexbet_book_bet` — Validates odds & creates an anonymous booking code
8. `onexbet_rebook_code` — Clones an existing code and drops started/suspended legs
9. `onexbet_get_booking_status` — Inspects an existing booking code

## Setup
```bash
npm install
npm run build
```
