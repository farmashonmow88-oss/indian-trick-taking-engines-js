/**
 * Pure-JavaScript rule & scoring engines for South Asian trick-taking card games:
 * 1) 28 / 29 / 56 Jass trick evaluation (J > 9 > A > 10 > K > Q > 8 > 7)
 * 2) 3-2-5 (Teen Do Paanch) seat quota & post-round card-exchange balance
 * 3) Dehla Pakad (Mendikot) 4-Tens capture & 7-trick fallback outcome
 * 4) Judgement (Kachufool) Ka-Chu-Fu-L trump rotation & Dealer Hook validation
 *
 * Zero dependencies. Compatible with Node.js (CommonJS) and browsers.
 */

const JASS_ORDER = { J: 8, "9": 7, A: 6, "10": 5, K: 4, Q: 3, "8": 2, "7": 1 };
const JASS_POINTS = { J: 3, "9": 2, A: 1, "10": 1, K: 0, Q: 0, "8": 0, "7": 0 };
const KACHUFUL_SUITS = ["Spades", "Diamonds", "Clubs", "Hearts"];
const QUOTAS_325 = [5, 3, 2];

/**
 * Evaluates a single trick in 28, 29, or double-deck 56 Jass games.
 * @param {Array<{seat:number|string, rank:string, suit:string}>} plays - Cards played in order.
 * @param {string} ledSuit - Suit of the first card led.
 * @param {string|null} trumpSuit - Active trump suit (or null for No Trump).
 * @param {boolean} [duplicateFirstWins=true] - In double-deck games (56), first identical card wins.
 * @returns {{winnerIndex:number, winnerSeat:number|string, trickPoints:number}}
 */
function evaluateJassTrick(plays, ledSuit, trumpSuit, duplicateFirstWins = true) {
  if (!Array.isArray(plays) || plays.length === 0) {
    throw new Error("plays must be a non-empty array");
  }

  let bestIdx = 0;
  let trickPoints = 0;

  for (let i = 0; i < plays.length; i++) {
    const card = plays[i];
    if (!(card.rank in JASS_ORDER)) {
      throw new Error(`Unsupported Jass rank: ${card.rank}`);
    }
    trickPoints += JASS_POINTS[card.rank];
    if (i === 0) continue;

    const best = plays[bestIdx];
    const cardIsTrump = Boolean(trumpSuit && card.suit === trumpSuit);
    const bestIsTrump = Boolean(trumpSuit && best.suit === trumpSuit);

    if (cardIsTrump && !bestIsTrump) {
      bestIdx = i;
      continue;
    }
    if (!cardIsTrump && bestIsTrump) {
      continue;
    }

    // Both trump, or neither trump (must follow ledSuit to beat)
    if (cardIsTrump && bestIsTrump) {
      const diff = JASS_ORDER[card.rank] - JASS_ORDER[best.rank];
      if (diff > 0 || (diff === 0 && !duplicateFirstWins)) {
        bestIdx = i;
      }
    } else if (card.suit === ledSuit && best.suit === ledSuit) {
      const diff = JASS_ORDER[card.rank] - JASS_ORDER[best.rank];
      if (diff > 0 || (diff === 0 && !duplicateFirstWins)) {
        bestIdx = i;
      }
    } else if (card.suit === ledSuit && best.suit !== ledSuit) {
      bestIdx = i;
    }
  }

  return {
    winnerIndex: bestIdx,
    winnerSeat: plays[bestIdx].seat,
    trickPoints,
  };
}

/**
 * Returns the trick quota (5, 3, or 2) for seatIndex in 3-2-5 (Teen Do Paanch).
 * @param {number} seatIndex - 0 (Dealer/Trump caller = 5), 1 (Left = 3), 2 (Right = 2), wraps mod 3.
 * @returns {number}
 */
function calculate325Quota(seatIndex) {
  if (!Number.isInteger(seatIndex) || seatIndex < 0) {
    throw new RangeError(`Invalid seatIndex: ${seatIndex}`);
  }
  return QUOTAS_325[seatIndex % 3];
}

/**
 * Computes net card-exchange delta after a 10-trick 3-2-5 round.
 * Positive = opponent owes you cards; Negative = you owe cards.
 * @param {number} wonTricks
 * @param {number} quota
 * @returns {number}
 */
function calculate325Exchange(wonTricks, quota) {
  if (!Number.isInteger(wonTricks) || wonTricks < 0 || wonTricks > 10) {
    throw new RangeError(`Invalid wonTricks: ${wonTricks}`);
  }
  if (!QUOTAS_325.includes(quota)) {
    throw new RangeError(`Invalid quota: ${quota}`);
  }
  return wonTricks - quota;
}

/**
 * Evaluates a 13-trick Dehla Pakad (Mendikot) round between Team A and Team B.
 * Winning condition: team capturing >= 3 Tens wins; at 2-2 Tens, >= 7 tricks breaks tie.
 * Special callouts: 4 Tens = Mendikot; 4 Tens + 13 tricks = Whitewash / Chhappan.
 * @param {number} teamATens
 * @param {number} teamBTens
 * @param {number} teamATricks
 * @param {number} teamBTricks
 * @returns {{winner:"Team A"|"Team B", reason:string, mendikot:boolean, whitewash:boolean}}
 */
function evaluateDehlaPakadRound(teamATens, teamBTens, teamATricks, teamBTricks) {
  if (teamATens + teamBTens !== 4) {
    throw new Error("Total Tens captured must equal 4");
  }
  if (teamATricks + teamBTricks !== 13) {
    throw new Error("Total tricks in Dehla Pakad must equal 13");
  }

  if (teamATens !== teamBTens) {
    const winner = teamATens > teamBTens ? "Team A" : "Team B";
    const winTens = Math.max(teamATens, teamBTens);
    const winTricks = winner === "Team A" ? teamATricks : teamBTricks;
    const mendikot = winTens === 4;
    const whitewash = mendikot && winTricks === 13;
    return {
      winner,
      reason: whitewash
        ? "4 Tens + All 13 Tricks (Whitewash)"
        : mendikot
        ? "All 4 Tens Captured (Mendikot)"
        : `Majority Tens (${winTens}-to-${4 - winTens})`,
      mendikot,
      whitewash,
    };
  }

  const winner = teamATricks > teamBTricks ? "Team A" : "Team B";
  return {
    winner,
    reason: `2-2 Tens Split broken by Tricks (${Math.max(teamATricks, teamBTricks)}-to-${Math.min(
      teamATricks,
      teamBTricks
    )})`,
    mendikot: false,
    whitewash: false,
  };
}

/**
 * Returns Gujarati Ka-Chu-Fu-L trump suit for 1-based roundIndex.
 * 1: Spades (Ka), 2: Diamonds (Chu), 3: Clubs (Fu), 4: Hearts (L).
 * @param {number} roundIndex - 1-based round number.
 * @returns {string}
 */
function getKachufulTrump(roundIndex) {
  if (!Number.isInteger(roundIndex) || roundIndex < 1) {
    throw new RangeError(`roundIndex must be >= 1, got ${roundIndex}`);
  }
  return KACHUFUL_SUITS[(roundIndex - 1) % 4];
}

/**
 * Computes the forbidden Dealer bid ("Dealer Hook") in Judgement / Kachufool,
 * and scores an exact-prediction round (10 + bid on exact match, else 0).
 * Returns null if prior bids already exceed cardsDealt (no hook restriction).
 * @param {number} cardsDealt
 * @param {number} priorBidSum
 * @returns {number|null}
 */
function getForbiddenDealerBid(cardsDealt, priorBidSum) {
  if (!Number.isInteger(cardsDealt) || cardsDealt < 1 || cardsDealt > 17) {
    throw new RangeError(`Invalid cardsDealt: ${cardsDealt}`);
  }
  if (!Number.isInteger(priorBidSum) || priorBidSum < 0) {
    throw new RangeError(`Invalid priorBidSum: ${priorBidSum}`);
  }
  const rem = cardsDealt - priorBidSum;
  return rem >= 0 && rem <= cardsDealt ? rem : null;
}

function scoreJudgementRound(bid, won) {
  if (!Number.isInteger(bid) || !Number.isInteger(won) || bid < 0 || won < 0) {
    throw new RangeError("bid and won must be non-negative integers");
  }
  return bid === won ? 10 + bid : 0;
}

function runSelfTests() {
  const assert = require("assert");

  // 1-3: Jass Trick Tests (28 / 29 / 56)
  const t1 = evaluateJassTrick(
    [
      { seat: "P1", rank: "A", suit: "Hearts" },
      { seat: "P2", rank: "J", suit: "Hearts" },
      { seat: "P3", rank: "9", suit: "Spades" },
      { seat: "P4", rank: "10", suit: "Hearts" },
    ],
    "Hearts",
    "Spades"
  );
  assert.strictEqual(t1.winnerSeat, "P3");
  assert.strictEqual(t1.trickPoints, 7);

  const t2 = evaluateJassTrick(
    [
      { seat: "A1", rank: "J", suit: "Clubs" },
      { seat: "B1", rank: "J", suit: "Clubs" },
      { seat: "A2", rank: "9", suit: "Clubs" },
    ],
    "Clubs",
    null,
    true
  );
  assert.strictEqual(t2.winnerSeat, "A1");
  assert.strictEqual(t2.trickPoints, 8);

  const t3 = evaluateJassTrick(
    [
      { seat: "S1", rank: "K", suit: "Diamonds" },
      { seat: "S2", rank: "10", suit: "Diamonds" },
    ],
    "Diamonds",
    "Hearts"
  );
  assert.strictEqual(t3.winnerSeat, "S2");
  assert.strictEqual(t3.trickPoints, 1);

  // 4-6: 3-2-5 Quota & Exchange Tests
  assert.strictEqual(calculate325Quota(0), 5);
  assert.strictEqual(calculate325Quota(1), 3);
  assert.strictEqual(calculate325Quota(5), 2);
  assert.strictEqual(calculate325Exchange(6, 5), 1);
  assert.strictEqual(calculate325Exchange(1, 3), -2);

  // 7-9: Dehla Pakad (Mendikot) Tests
  const d1 = evaluateDehlaPakadRound(3, 1, 5, 8);
  assert.strictEqual(d1.winner, "Team A");
  assert.strictEqual(d1.mendikot, false);

  const d2 = evaluateDehlaPakadRound(2, 2, 6, 7);
  assert.strictEqual(d2.winner, "Team B");

  const d3 = evaluateDehlaPakadRound(4, 0, 13, 0);
  assert.strictEqual(d3.winner, "Team A");
  assert.strictEqual(d3.mendikot, true);
  assert.strictEqual(d3.whitewash, true);

  // 10-14: Judgement / Kachufool Ka-Chu-Fu-L & Dealer Hook Tests
  assert.strictEqual(getKachufulTrump(1), "Spades");
  assert.strictEqual(getKachufulTrump(2), "Diamonds");
  assert.strictEqual(getKachufulTrump(3), "Clubs");
  assert.strictEqual(getKachufulTrump(4), "Hearts");
  assert.strictEqual(getKachufulTrump(5), "Spades");
  assert.strictEqual(getForbiddenDealerBid(5, 3), 2);
  assert.strictEqual(getForbiddenDealerBid(5, 7), null);
  assert.strictEqual(scoreJudgementRound(0, 0), 10);
  assert.strictEqual(scoreJudgementRound(3, 4), 0);

  console.log("ALL_TRICK_ENGINE_TESTS_PASSED 14");
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    JASS_ORDER,
    JASS_POINTS,
    KACHUFUL_SUITS,
    QUOTAS_325,
    evaluateJassTrick,
    calculate325Quota,
    calculate325Exchange,
    evaluateDehlaPakadRound,
    getKachufulTrump,
    getForbiddenDealerBid,
    scoreJudgementRound,
  };
  if (typeof require !== "undefined" && require.main === module) {
    runSelfTests();
  }
}
