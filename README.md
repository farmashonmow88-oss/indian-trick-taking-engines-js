# Indian Trick-Taking Card Game Engines (Zero-Dependency JS)

Lightweight, verified JavaScript rule engines for traditional South Asian tabletop card games, extracted from our open rule documentation at **[Teen Patti Pedia](https://teenpattipedia.com/)**.

## Included Rule Modules

| Engine | Regional Card Game | Core Rules Implemented | Reference Documentation |
| :--- | :--- | :--- | :--- |
| `evaluateJassTrick()` | **29 & 28 Card Game** | `J (3) > 9 (2) > A (1) > 10 (1) > K/Q (0)` hierarchy + double-deck duplicate first-played tie-breaker | [29 Card Game points chart and bidding rules](https://teenpattipedia.com/blog/29-card-game-rules-points-chart/) & [28 Card Game points table](https://teenpattipedia.com/blog/28-card-game-rules-points-table-thani/) |
| `calculate325Quota()` / `calculate325Exchange()` | **3-2-5 (Teen Do Paanch)** | Rotating `5 / 3 / 2` seat quotas across 10 tricks + exact card-exchange delta | [3-2-5 (Teen Do Paanch) seat quota rules](https://teenpattipedia.com/blog/3-2-5-card-game-rules-teen-do-paanch/) |
| `evaluateDehlaPakadRound()` | **Dehla Pakad (Mendikot)** | 4-Tens majority rule, 2–2 tie resolved at 7 tricks, and 4-Tens sweep detection | [Dehla Pakad (Mendikot) four-tens capture rules](https://teenpattipedia.com/blog/dehla-pakad-mendikot-rules-guide/) |
| `getKachufulTrump()` / `getForbiddenDealerBid()` | **Judgement (Kachufool)** | Gujarati `Ka-Chu-Fu-L` cycle (`Spades -> Diamonds -> Clubs -> Hearts`), Dealer Hook restriction, `10 + Bid` scoring | [Directory of traditional Indian card games](https://teenpattipedia.com/blog/popular-indian-card-games-list-rules/) |

## Quick Usage (Node.js)

```bash
node trick-engines.js
# Output: ALL_TRICK_ENGINE_TESTS_PASSED 14
```

```javascript
const {
  evaluateJassTrick,
  evaluateDehlaPakadRound,
  getKachufulTrump,
  getForbiddenDealerBid,
} = require("./trick-engines.js");

const trick = evaluateJassTrick(
  [
    { seat: "South", rank: "A", suit: "Hearts" },
    { seat: "West", rank: "9", suit: "Spades" },
  ],
  "Hearts",
  "Spades"
);
console.log(trick); // { winnerIndex: 1, winnerSeat: 'West', trickPoints: 3 }

console.log(evaluateDehlaPakadRound(2, 2, 7, 6));
// { winner: 'Team A', reason: '2-2 Tens Split broken by Tricks (7-to-6)', mendikot: false, whitewash: false }
```

## Related Rule References & Tools

- Keep track of home family sessions with our [browser-based family card scoreboard](https://teenpattipedia.com/tools/family-scoreboard/).
- Compare deduction & declaration games with our [Indian Bluff card game rules](https://teenpattipedia.com/blog/bluff-card-game-rules-india/) guide.
- Built strictly for recreational, cash-free desktop and living-room card play.

## License

MIT
