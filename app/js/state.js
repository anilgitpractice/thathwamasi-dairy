// app/js/state.js — State, Migrations, Duplicate Checks & Local Persistence (v2)
import { STORAGE_KEY, CREAM_CENTRE_NAME } from "./config.js";

export const def = () => ({
  farmers: [],
  customers: [],
  rt: { m: [], e: [] },
  ov: {},
  estReq: {},
  noMilkOv: {},
  bb: [{ id: "B001", name: "Bulk Buyer" }],
  log: [],
  rate: 55,
  rr: 70,
  sr: 80,
  brate: 58,
  creamRate: 300,
  smMilkRate: 65,
  butterRate: 550,
  butterSellRate: 650,
  noMilkRate: 55,
  paid: {},
  adv: {},
  paidAmt: {},
  lb: "",
  theme: "dark"
});

export let S = def();
rr: 70,
  sr: 80,
  stdRate: 60,        // Standard milk (On-Demand ₹60/L)
  brate: 58,
  // ...
  paidAmt: {},
  expenses: [],       // Separate expenses: [{ i, d, s, cat, note, amt }]
  lb: "",
let onPushCloud = null;

export function setCloudPushHook(fn) {
  onPushCloud = typeof fn === "function" ? fn : null;
}

export const td = () => {
  const d = new Date();
  return (
    d.getFullYear() +
    "-" +
    ("0" + (d.getMonth() + 1)).slice(-2) +
    "-" +
    ("0" + d.getDate()).slice(-2)
  );
};

export const prevDay = (ds) => {
  const p = (ds || td()).split("-").map(Number);
  const d = new Date(p[0], p[1] - 1, p[2] - 1);
  return (
    d.getFullYear() +
    "-" +
    ("0" + (d.getMonth() + 1)).slice(-2) +
    "-" +
    ("0" + d.getDate()).slice(-2)
  );
};

export const shiftDays = (ds, delta) => {
  const p = (ds || td()).split("-").map(Number);
  const d = new Date(p[0], p[1] - 1, p[2] + delta);
  return (
    d.getFullYear() +
    "-" +
    ("0" + (d.getMonth() + 1)).slice(-2) +
    "-" +
    ("0" + d.getDate()).slice(-2)
  );
};

export const dg = (s) => String(s || "").replace(/\D/g, "");
export const nm = (s) => {
  const d = dg(s);
  return d ? parseInt(d, 10) : NaN;
};
export const pad = (n) => ("00" + n).slice(-3);

export function nextF() {
  let m = 0;
  S.farmers.forEach((x) => {
    m = Math.max(m, nm(x.id) || 0);
  });
  return "F" + pad(m + 1);
}

export function nextC() {
  let m = 0;
  S.customers.forEach((x) => {
    m = Math.max(m, nm(x.cid) || 0);
  });
  return "C" + pad(m + 1);
}

export function migrateCustomers() {
  let mx = 0;
  S.customers.forEach((c) => {
    if (c.cid) {
      const n = parseInt(String(c.cid).replace(/\D/g, ""), 10);
      if (!isNaN(n)) mx = Math.max(mx, n);
    }
  });
  S.customers.forEach((c) => {
    if (!c.cid) {
      mx++;
      c.cid = "C" + ("00" + mx).slice(-3);
    }
    c.mt = c.mt || c.t || "r";
    c.et = c.et || c.t || "r";
  });
}

export function seedSampleData() {
  const todayStr = td();
  const yestStr = prevDay(todayStr);
  S = def();
  S.farmers = [
    { id: "F001", name: "Ramesh", phone: "9848011111" },
    { id: "F002", name: "Suresh", phone: "9848022222" },
    { id: "F010", name: "Lakshmi", phone: "9848033333" },
    { id: "F020", name: "Venkatesh", phone: "9848044444" }
  ];
  S.customers = [
    { i: 1001, cid: "C001", n: "Anil Kumar", phone: "9000011111", m: 1, e: 0.5, mt: "r", et: "r", pf: "", pt: "" },
    { i: 1002, cid: "C002", n: "Padma Devi", phone: "9000022222", m: 1.5, e: 1, mt: "s", et: "s", pf: "", pt: "" },
    { i: 1003, cid: "C003", n: "Kiran Rao", phone: "9000033333", m: 1, e: 0, mt: "r", et: "r", pf: "", pt: "" },
    { i: 1004, cid: "C004", n: "Sita Mahalakshmi", phone: "9000044444", m: 2, e: 1, mt: "s", et: "r", pf: "", pt: "" }
  ];
  S.rt = { m: [1001, 1002, 1003, 1004], e: [1001, 1002, 1004] };
  S.log = [
    { i: 1, t: "buy", f: "F001", l: 5, r: 55, d: yestStr, s: "m" },
    { i: 2, t: "buy", f: "F010", l: 8, r: 55, d: yestStr, s: "m" },
    { i: 3, t: "buy", f: "F001", l: 4.5, r: 55, d: todayStr, s: "m" }
  ];
}

export function loadState(j) {
  S = Object.assign(def(), j || {});
  if (!S.rt) {
    S.rt = {
      m: S.customers.filter((c) => +c.m > 0).map((c) => c.i),
      e: S.customers.filter((c) => +c.e > 0).map((c) => c.i)
    };
  }
  if (!S.estReq || typeof S.estReq !== "object") S.estReq = {};
  if (!S.noMilkOv || typeof S.noMilkOv !== "object") S.noMilkOv = {};
  if (!S.adv || typeof S.adv !== "object") S.adv = {};
  if (!S.paidAmt || typeof S.paidAmt !== "object") S.paidAmt = {};
  if (!Array.isArray(S.bb) || !S.bb.length) S.bb = [{ id: "B001", name: "Bulk Buyer" }];
  else S.bb = [{ id: "B001", name: S.bb[0].name || "Bulk Buyer" }];
  if (!S.brate || S.brate === 50) S.brate = 58;
  if (S.creamRate === undefined || S.creamRate === null) S.creamRate = 300;
  if (S.smMilkRate === undefined || S.smMilkRate === null) S.smMilkRate = 65;
  if (S.butterRate === undefined || S.butterRate === null) S.butterRate = 550;
  if (S.butterSellRate === undefined || S.butterSellRate === null) S.butterSellRate = 650;
  if (S.noMilkRate === undefined || S.noMilkRate === null || !(S.noMilkRate >= 0)) S.noMilkRate = 55;
  if (S.stdRate === undefined || S.stdRate === null) S.stdRate = 60;
  if (!Array.isArray(S.expenses)) S.expenses = [];
  migrateCustomers();
  return S;
}

export function saveState({ syncCloud = true } = {}) {
  if (window.CURRENT_ROLE === "viewer" || window.CURRENT_ROLE === "guest") {
    return false;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
  } catch (_) {}
  if (syncCloud && onPushCloud) onPushCloud();
  return true;
}

export function initLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      loadState(JSON.parse(raw));
    } else {
      seedSampleData();
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch (_) {}
    }
  } catch (_) {
    seedSampleData();
  }
  return S;
}

export function dupC(name, ix) {
  const target = String(name || "").trim().toLowerCase();
  return S.customers.some((x, j) => j !== ix && String(x.n || "").trim().toLowerCase() === target);
}

export function dupCid(cid, ix) {
  const v = String(cid || "").trim().toLowerCase();
  if (!v) return false;
  return S.customers.some((x, j) => j !== ix && String(x.cid || "").trim().toLowerCase() === v);
}

export function syncCustomerRoutes(c) {
  ["m", "e"].forEach((s) => {
    const h = S.rt[s].includes(c.i);
    if (c[s] > 0 && !h) S.rt[s].push(c.i);
    if (!(c[s] > 0) && h) S.rt[s] = S.rt[s].filter((x) => x !== c.i);
  });
}

export function validateRestorePayload(rawText) {
  const start = rawText.indexOf("{");
  if (start === -1) return { ok: false, error: "JSON object not found" };
  const parsed = JSON.parse(rawText.slice(start));
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.log)) {
    return { ok: false, error: "Invalid backup structure (missing log array)" };
  }
  return { ok: true, data: parsed };
}

export { CREAM_CENTRE_NAME };
