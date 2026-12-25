// Meso route calculator: cash-bought meso -> auction fee -> meso market (sell for points)
// -> buy meso in another world. Pure functions, shared by index.html and test_calc.js.
// Rerun test: node test_calc.js (in the parent folder)

function routeCalc(p) {
  // p: cashPrice (won per 1e8 meso), buyAmt (1e8 meso), aucFee (%), aucPayer ('me'|'seller'),
  //    sellPrice (points per 1e8, origin world), sellFee (%), buyPrice (points per 1e8, target world),
  //    buyFee (%), mpWon (won per point), target (1e8 meso wanted in target world)
  const a = p.aucFee / 100, s = p.sellFee / 100, b = p.buyFee / 100;
  const cost = p.buyAmt * p.cashPrice;
  const afterAuc = p.aucPayer === 'seller' ? p.buyAmt : p.buyAmt * (1 - a);
  const mpGross = afterAuc * p.sellPrice;
  const mp = mpGross * (1 - s);
  const finalMeso = mp / p.buyPrice * (1 - b);
  const keep = finalMeso / p.buyAmt;              // share of bought meso that arrives
  const unit = cost / finalMeso;                  // won per 1e8 meso actually received
  const directUnit = p.buyPrice * p.mpWon / (1 - b); // won per 1e8 when buying meso with charged points
  const saving = 1 - unit / directUnit;
  const breakEven = directUnit * keep;            // cash price at which both routes cost the same
  const needBuy = p.target / keep;
  const needCost = needBuy * p.cashPrice;
  return { cost, afterAuc, mpGross, mp, finalMeso, keep, unit, directUnit, saving, breakEven, needBuy, needCost };
}

function itemFeeCalc(q) {
  // q: price (1e8 meso, item price), feePct (% of price, official 10), ratio (points per 1e8 meso,
  //    daily conversion ratio), minFee (points, official 1 since 2026-12-23), mpWon (won per point),
  //    mesoUnit (won per 1e8 meso the buyer actually paid for meso)
  const raw = q.price * q.feePct / 100 * q.ratio;
  const feeMp = Math.max(q.minFee, raw);
  const feeWon = feeMp * q.mpWon;
  const mesoWon = q.price * q.mesoUnit;
  return { feeMp, feeWon, mesoWon, totalWon: mesoWon + feeWon, minApplied: raw < q.minFee };
}

function cashCalc(c) {
  // c: cashPrice (won per 1e8), buyAmt (1e8 meso), aucFee (%) -> cost and meso received after the auction fee
  const cost = c.buyAmt * c.cashPrice;
  const recv = c.buyAmt * (1 - c.aucFee / 100);
  return { cost, recv, feeMeso: c.buyAmt - recv, unitRecv: cost / recv };
}

function compareCalc(p, chalPrice) {
  // Same money, three ways to get meso in the target world. p: routeCalc input, chalPrice: cash price there (won per 1e8).
  // Direct cash purchase in the target world only loses the auction fee (no meso -> points step).
  const r = routeCalc(p), a = 1 - p.aucFee / 100;
  const out = { move: { unit: r.unit, get: r.finalMeso }, points: { unit: r.directUnit, get: r.cost / r.directUnit },
                cash: null, evenPrice: r.unit * a };   // evenPrice: target-world cash price that ties with moving
  if (chalPrice > 0) out.cash = { unit: chalPrice / a, get: r.cost / chalPrice * a };
  return out;
}

if (typeof module !== 'undefined') module.exports = { routeCalc, itemFeeCalc, cashCalc, compareCalc };
