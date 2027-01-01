// app/js/calc.js — Calculations, Bills, Period Summaries & Helpers (v2)
import { S, td } from "./state.js";
import { CREAM_CENTRE_NAME } from "./config.js";

export const SN = { m: "Morning", e: "Evening" };
export const TN = { r: "Regular", s: "Special", d: "Standard" };

export const su = (arr, key) => arr.reduce((sum, r) => sum + (+r[key] || 0), 0);
export const am = (arr) => arr.reduce((sum, r) => sum + (+r.l || 0) * (+r.r || 0), 0);

export const fa = (id) => S.farmers.find((x) => x.id === id);
export const ca = (i) => S.customers.find((x) => x.i === i);
export const ty = (c, s) => (c && c[s + "t"]) || "r";
export const bt = () => "B001 " + (S.bb?.[0]?.name || "Bulk Buyer");

export const milkRate = (type) => {
  if (type === "s") return +S.sr || 80;
  if (type === "d") return +S.stdRate || 60;
  return +S.rr || 70;
};

export const recs = (dateStr, t, s) =>
  S.log.filter((r) => r.d === dateStr && (!t || r.t === t) && (!s || r.s === s));

export const route = (s) => (S.rt?.[s] || []).map(ca).filter(Boolean);

export const paused = (c, dateStr) =>
  !!(c && c.pf && c.pt && dateStr >= c.pf && dateStr <= c.pt);

export const skipped = (c, dateStr, s) =>
  recs(dateStr, "skip", s).some((r) => r.c === c.i);

export const getNoMilkRate = () =>
  S.noMilkRate !== undefined && S.noMilkRate !== null && +S.noMilkRate >= 0
    ? +S.noMilkRate
    : 55;

export const nmOvKey = (dateStr, s) => `${dateStr}_${s}`;

export const getNoMilkL = (dateStr, s, rawL) => {
  const v = S.noMilkOv && S.noMilkOv[nmOvKey(dateStr, s)];
  return v !== undefined && v !== null && v !== "" && +v >= 0 ? +v : rawL;
};

export function creamCalc(r) {
  const crR = r.crR !== undefined ? +r.crR : +S.creamRate || 300;
  const smR = r.smR !== undefined ? +r.smR : +S.smMilkRate || 65;
  const bpR = r.bpR !== undefined ? +r.bpR : +S.butterRate || 550;
  const income = (+r.cw || 0) * crR + (+r.sm || 0) * smR;
  const payable = (+r.bp || 0) * bpR;
  return { income, payable, net: income - payable, crR, smR, bpR };
}

export const reqKey = (dateStr, s) => `${dateStr}_${s}`;

export const getEstReq = (dateStr, s) => {
  const v = S.estReq && S.estReq[reqKey(dateStr, s)];
  return v !== undefined && v !== null && v !== "" && +v >= 0 ? +v : null;
};

export function reqBy(dateStr, s) {
  let r = 0;
  let q = 0;
  route(s).forEach((c) => {
    if (paused(c, dateStr)) return;
    const l = +c[s] || 0;
    if (ty(c, s) === "s") q += l;
    else r += l;
  });
  const planTot = r + q;
  const est = getEstReq(dateStr, s);
  return { r, q, planTot, est, tot: est !== null ? est : planTot };
}

// Buy Milk: pending farmers who haven't been entered in this date & session
export function getPendingFarmers(dateStr, s) {
  const enteredIds = new Set(recs(dateStr, "buy", s).map((r) => r.f));
  return S.farmers.filter((x) => !enteredIds.has(x.id));
}

// Bills generator with optional search query & Standard milk breakdown
export function calcBills(P1, P2, BK, BMODE = "comb", searchQuery = "") {
  const a = S.log.filter((r) => r.d >= P1 && r.d <= P2);
  const g = {};

  if (BK === "f") {
    a.filter((r) => r.t === "buy").forEach((r) => {
      const k = r.f;
      g[k] = g[k] || {
        t: { k: "f", id: r.f },
        n: "#" + r.f + " " + (fa(r.f)?.name || "?"),
        l: 0,
        rl: 0,
        sl: 0,
        dl: 0,
        a: 0
      };
      g[k].l += +r.l || 0;
      g[k].a += (+r.l || 0) * (+r.r || 0);
    });
    const bsPay = a
      .filter((r) => r.t === "butter_sell")
      .reduce((x, r) => x + (+r.q || 0) * (+r.buyR || S.butterRate || 550), 0);
    const crPay = a
      .filter((r) => r.t === "cream")
      .reduce((x, r) => x + creamCalc(r).payable, 0);
    const ccPayAmt = crPay > 0 ? crPay : bsPay;
    if (ccPayAmt > 0) {
      g["CC_PAY"] = {
        t: { k: "cc", id: "pay" },
        n: CREAM_CENTRE_NAME + " (Butter Pay)",
        l: 0,
        rl: 0,
        sl: 0,
        dl: 0,
        a: ccPayAmt
      };
    }
  } else {
    a.filter((r) => r.t === "sell" || r.t === "bulk").forEach((r) => {
      const cObj = r.t === "sell" ? ca(r.c) || { n: r.name || "One-time", cid: "" } : null;
      const k =
        r.t === "sell"
          ? r.c
            ? "c" + r.c
            : "od_" + (r.name || "walkin")
          : "bB001";
      g[k] = g[k] || {
        t: r.t === "sell" ? { k: "c", id: r.c } : { k: "b", id: "B001" },
        n:
          r.t === "sell"
            ? (cObj.cid ? "#" + cObj.cid + " " : "") + cObj.n
            : bt() + " (bulk)",
        l: 0,
        rl: 0,
        sl: 0,
        dl: 0,
        bAmt: 0,
        bKg: 0,
        a: 0
      };
      g[k].l += +r.l || 0;
      g[k].a += (+r.l || 0) * (+r.r || 0);
      if (r.t === "sell") {
        const y = r.y || "r";
        if (y === "s") g[k].sl += +r.l || 0;
        else if (y === "d") g[k].dl += +r.l || 0;
        else g[k].rl += +r.l || 0;
      }
    });

    a.filter((r) => r.t === "butter_sell").forEach((r) => {
      const kg = +r.q || 0;
      const amt = kg * (+r.r || S.butterSellRate || 650);
      const ck = r.c ? "c" + r.c : "od_" + (r.name || "walkin");
      if (BMODE === "comb" && g[ck]) {
        g[ck].a += amt;
        g[ck].bAmt = (g[ck].bAmt || 0) + amt;
        g[ck].bKg = (g[ck].bKg || 0) + kg;
      } else {
        const bk = "bt_" + (r.c || r.name || "walkin") + "_" + r.i;
        g[bk] = {
          t: { k: "c", id: r.c || 0 },
          n: (r.name || "Walk-in") + " (Butter)",
          l: 0,
          rl: 0,
          sl: 0,
          dl: 0,
          bAmt: amt,
          bKg: kg,
          a: amt
        };
      }
    });

    const crRecv = a
      .filter((r) => r.t === "cream")
      .reduce((x, r) => x + creamCalc(r).income, 0);
    if (crRecv > 0) {
      g["CC_RECV"] = {
        t: { k: "cc", id: "recv" },
        n: CREAM_CENTRE_NAME + " (Recv)",
        l: 0,
        rl: 0,
        sl: 0,
        dl: 0,
        a: crRecv
      };
    }
  }

  const q = String(searchQuery || "").trim().toLowerCase();
  if (!q) return g;

  const filtered = {};
  Object.keys(g).forEach((k) => {
    if (k.toLowerCase().includes(q) || g[k].n.toLowerCase().includes(q)) {
      filtered[k] = g[k];
    }
  });
  return filtered;
}

// Business Summary for any date range (Day, 15d, Monthly, Yearly)
export function calcPeriodSummary(startD, endD) {
  const win = S.log.filter((r) => r.d >= startD && r.d <= endD);
  const buys = win.filter((r) => r.t === "buy");
  const sells = win.filter((r) => r.t === "sell");
  const bulks = win.filter((r) => r.t === "bulk");
  const creams = win.filter((r) => r.t === "cream");
  const butterSells = win.filter((r) => r.t === "butter_sell");
  const skips = win.filter((r) => r.t === "skip");
  const expensesList = (S.expenses || []).filter((e) => e.d >= startD && e.d <= endD);

  const collectedL = su(buys, "l");
  const soldL = su(sells, "l") + su(bulks, "l");
  const regMilkAmt = am(sells.filter((r) => (r.y || "r") === "r"));
  const stdMilkAmt = am(sells.filter((r) => r.y === "d"));
  const specMilkAmt = am(sells.filter((r) => r.y === "s"));
  const milkAmt = regMilkAmt + stdMilkAmt + specMilkAmt;
  const bulkAmt = am(bulks);

  let creamAmt = 0;
  let smAmt = 0;
  let creamButterCost = 0;
  creams.forEach((r) => {
    const cc = creamCalc(r);
    creamAmt += (+r.cw || 0) * cc.crR;
    smAmt += (+r.sm || 0) * cc.smR;
    creamButterCost += cc.payable;
  });

  const butterSaleAmt = butterSells.reduce(
    (x, r) => x + (+r.q || 0) * (+r.r || S.butterSellRate || 650),
    0
  );
  const saleButterCost = butterSells.reduce(
    (x, r) => x + (+r.q || 0) * (+r.buyR || S.butterRate || 550),
    0
  );

  // Use cream butter cost as primary when present to avoid double counting
  const butterCostAmt = creamButterCost > 0 ? creamButterCost : saleButterCost;
  const farmerPayAmt = am(buys);
  const expensesAmt = su(expensesList, "amt");

  // Estimate No Milk (skip) litres across the period
  const nmRate = getNoMilkRate();
  let noMilkL = 0;
  skips.forEach((r) => {
    const c = ca(r.c);
    if (c) noMilkL += +c[r.s] || 0;
  });
  // If single day, honor admin override if set
  if (startD === endD) {
    const rawM = route("m")
      .filter((c) => +c.m > 0 && skipped(c, startD, "m"))
      .reduce((x, c) => x + (+c.m || 0), 0);
    const rawE = route("e")
      .filter((c) => +c.e > 0 && skipped(c, startD, "e"))
      .reduce((x, c) => x + (+c.e || 0), 0);
    noMilkL = getNoMilkL(startD, "m", rawM) + getNoMilkL(startD, "e", rawE);
  }
  const noMilkAmt = noMilkL * nmRate;

  const totSales = milkAmt + bulkAmt + creamAmt + smAmt + butterSaleAmt;
  const totPay = farmerPayAmt + butterCostAmt + expensesAmt;
  const netCashPL = totSales - totPay;
  const netWithNoMilk = netCashPL - noMilkAmt;

  return {
    startD,
    endD,
    collectedL,
    soldL,
    regMilkAmt,
    stdMilkAmt,
    specMilkAmt,
    milkAmt,
    bulkAmt,
    creamAmt,
    smAmt,
    butterSaleAmt,
    farmerPayAmt,
    butterCostAmt,
    expensesAmt,
    expensesList,
    noMilkL,
    noMilkAmt,
    totSales,
    totPay,
    netCashPL,
    netWithNoMilk
  };
}
