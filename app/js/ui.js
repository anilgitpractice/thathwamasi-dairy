// app/js/ui.js — Views, Interactions, WA Pre-Alerts, Expenses & Bill Card (v2)
import {
  S,
  td,
  prevDay,
  shiftDays,
  dg,
  nm,
  nextF,
  nextC,
  saveState,
  seedSampleData,
  loadState,
  dupC,
  dupCid,
  syncCustomerRoutes,
  validateRestorePayload
} from "./state.js";
import {
  SN,
  TN,
  su,
  am,
  fa,
  ca,
  ty,
  bt,
  milkRate,
  recs,
  route,
  paused,
  skipped,
  getNoMilkRate,
  nmOvKey,
  getNoMilkL,
  creamCalc,
  reqKey,
  getEstReq,
  reqBy,
  getPendingFarmers,
  calcBills,
  calcPeriodSummary
} from "./calc.js";
import { CREAM_CENTRE_NAME, STORAGE_KEY } from "./config.js";
import { applyRoleUI, logoutV2 } from "./auth.js";

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const f = (n) => String(Math.round((+n || 0) * 100) / 100);
const rs = (n) => "₹" + Math.round(+n || 0).toLocaleString("en-IN");
const dm = (d) => (d ? d.slice(8) + "/" + d.slice(5, 7) : "");
const num = (id) => parseFloat($(id)?.value);

let V = "home",
  PV = "home";
let sess = new Date().getHours() >= 12 ? "e" : "m";
let DT = null,
  EI = null,
  EF = 0,
  CF = 0;
let BK = "f",
  BMODE = "comb",
  bSearch = "";
let P1 = "",
  P2 = "";
let BKS = [],
  DTS = [];
let toastTimer = null,
  autoSaveTimer = null,
  jt = null;
let sellTypeOv = {};
let confirmResetAll = 0;
let fSearch = "",
  cSearch = "",
  cCat = "all";
let odMode = "milk",
  odSearch = "",
  odSelCid = 0;
let sellViewMode = "queue",
  sellSearch = "";
let sumPeriod = 15,
  sumTab = "col";
let bizRange = "day";

export const D = () => $("dt")?.value || td();
const R = (t, s) => recs(D(), t, s);

function toast(msg, bad = false) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg;
  el.className = "show" + (bad ? " bad" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.className = "";
  }, 2400);
}

function guardWrite() {
  if (window.CURRENT_ROLE === "viewer" || window.CURRENT_ROLE === "guest") {
    toast("Read-only access: changes not allowed", true);
    return false;
  }
  return true;
}

const field = (id, l, v, st, ph) =>
  `<div class="fld"><label>${l}</label><input id="${id}" type="number" inputmode="decimal" step="${st || "any"}" placeholder="${ph || ""}" value="${v === undefined || v === null ? "" : v}"></div>`;
const stpr = (id, v, step) =>
  `<div class="stp"><button onclick="v2Stp('${id}',-${step})">−</button><input id="${id}" type="number" inputmode="decimal" step="any" value="${v}"><button onclick="v2Stp('${id}',${step})">+</button></div>`;
const tpr = (id, v) =>
  `<input type="hidden" id="${id}" value="${v}"><div class="row" style="margin-top:6px"><button id="${id}r" class="${v === "r" ? "on" : ""}" onclick="v2Tp('${id}','r')">Regular</button><button id="${id}s" class="${v === "s" ? "on" : ""}" onclick="v2Tp('${id}','s')">Special</button></div>`;

const SVG_BUY = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3h8l1 3H7l1-3z"/><path d="M7 6v2l-2 4v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7l-2-4V6"/><path d="M12 12v5M9.5 14.5h5"/></svg>`;
const SVG_SELL = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/><path d="M15 6h3l2 5h-5l-2 4H8l-2-3"/><path d="M5.5 17.5L8 12h4l2 5.5"/><rect x="4" y="6" width="5" height="4" rx="1"/></svg>`;
const SVG_BULK = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="14" height="10" rx="2"/><path d="M16 9h3l3 3v4h-6V9z"/><circle cx="6.5" cy="18" r="2"/><circle cx="18.5" cy="18" r="2"/></svg>`;
const SVG_CREAM = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 11l8-4 8 4-8 4-8-4z"/><path d="M4 11v5l8 4 8-4v-5"/><path d="M12 15v5"/></svg>`;

function addLog(r) {
  if (!guardWrite()) return;
  r.i = Date.now() * 1000 + Math.floor(Math.random() * 1000);
  r.d = D();
  r.s = sess;
  S.log.push(r);
  saveState();
}

function sp(k) {
  const t = D(),
    y = t.slice(0, 4),
    m = t.slice(5, 7),
    L = new Date(+y, +m, 0).getDate();
  if (k === "a") { P1 = `${y}-${m}-01`; P2 = `${y}-${m}-15`; }
  if (k === "b") { P1 = `${y}-${m}-16`; P2 = `${y}-${m}-${L}`; }
  if (k === "m") { P1 = `${y}-${m}-01`; P2 = `${y}-${m}-${L}`; }
}

function getBizRangeDates() {
  const endD = D();
  if (bizRange === "15d") return { startD: shiftDays(endD, -14), endD, label: "15 Days" };
  if (bizRange === "month") return { startD: endD.slice(0, 8) + "01", endD, label: "Monthly" };
  if (bizRange === "year") return { startD: endD.slice(0, 4) + "-01-01", endD, label: "Yearly" };
  return { startD: endD, endD, label: "Day" };
}

function line(r) {
  if (r.t === "buy") {
    const p = fa(r.f) || { name: "?", phone: "" };
    return `<b>#${esc(r.f)} ${esc(p.name)}</b> <span class="m">📞 ${esc(p.phone || "-")}</span><div class="m">${f(r.l)} L × ₹${r.r} = ${rs(r.l * r.r)} · ${r.d} · ${SN[r.s]}</div>`;
  }
  if (r.t === "sell") {
    const c = ca(r.c) || { n: r.name || "One-time", cid: r.cid || "" };
    const tag = r.od ? ' <span class="pill s">On-Demand</span>' : "";
    return `<b>${c.cid ? "#" + esc(c.cid) + " " : ""}${esc(c.n)}</b>${tag}<div class="m">${f(r.l)} L (${TN[r.y || "r"]}) × ₹${r.r} = ${rs(r.l * r.r)} · ${r.d} · ${SN[r.s]}</div>`;
  }
  if (r.t === "bulk") {
    return `<b>${esc(bt())}</b> (bulk)<div class="m">${f(r.l)} L × ₹${r.r} = ${rs(r.l * r.r)} · ${r.d} · ${SN[r.s]}</div>`;
  }
  if (r.t === "butter_sell") {
    const buyR = r.buyR ?? S.butterRate;
    const sellR = r.r ?? S.butterSellRate;
    return `<b>${esc(r.name || "Walk-in Customer")}</b> <span class="pill s">Butter Sale</span><div class="m">${f(r.q)} kg · Buy ₹${buyR} → Sell ₹${sellR} = <span class="ok">${rs(r.q * sellR)}</span> · ${r.d} · ${SN[r.s]}</div>`;
  }
  const cc = creamCalc(r);
  return `<b>${esc(CREAM_CENTRE_NAME)}</b><div class="m">Cream ${f(r.cw)} kg (₹${cc.crR}) · Small ${f(r.sm)} L (₹${cc.smR}) · Butter ${f(r.bp)} kg (₹${cc.bpR})</div><div class="m"><span class="ok">Recv: ${rs(cc.income)}</span> · <span class="no">Pay: ${rs(cc.payable)}</span> · Net: <b>${rs(cc.net)}</b> · ${r.d} · ${SN[r.s]}</div>`;
}

const list = (arr) =>
  arr.length
    ? arr.map((r) => `<div class="li"><div style="flex:1">${line(r)}</div><button class="x" onclick="v2Er(${r.i})">✎</button><button class="x" onclick="v2Del(${r.i})">✕</button></div>`).join("")
    : '<div class="m">No records yet.</div>';

function waAskCustomer(c) {
  if (!c) return;
  const digits = dg(c.phone || "");
  const qty = +c[sess] || 0;
  const cutoff = sess === "m" ? "8:00 PM" : "1:00 PM";
  const msg = `Namaskaram ${c.n}, repu ${SN[sess]} ${f(qty)}L milk kavala? Vodhu ante ${cutoff} lopu SKIP ani reply ivvandi. — ${CREAM_CENTRE_NAME ? "Thathwamasi Dairy" : ""}`;
  const url = digits
    ? `https://wa.me/91${digits.slice(-10)}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, "_blank");
}

function shareBillCard(name, l, amt, period, typeLbl, paid, breakdownTxt = "") {
  try {
    const cv = document.createElement("canvas");
    cv.width = 760;
    cv.height = 500;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#0e1410";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#161f19";
    ctx.strokeStyle = "#4cc58a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(24, 24, 712, 452, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#4cc58a";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText("Thathwamasi Dairy", 56, 84);
    ctx.fillStyle = "#93a397";
    ctx.font = "600 21px system-ui, sans-serif";
    ctx.fillText(`${typeLbl} Invoice · ${period}`, 56, 118);

    ctx.fillStyle = paid ? "#163022" : "#2a200d";
    ctx.strokeStyle = paid ? "#4cc58a" : "#f5b942";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(548, 54, 156, 44, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = paid ? "#4cc58a" : "#f5b942";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(paid ? "✓ PAID" : "PENDING", 626, 83);
    ctx.textAlign = "left";

    ctx.strokeStyle = "#28362c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(56, 144);
    ctx.lineTo(704, 144);
    ctx.stroke();

    ctx.fillStyle = "#93a397";
    ctx.font = "600 19px system-ui, sans-serif";
    ctx.fillText("PARTY", 56, 186);
    ctx.fillStyle = "#f0f5f1";
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.fillText(String(name).slice(0, 34), 56, 224);

    if (breakdownTxt) {
      ctx.fillStyle = "#93a397";
      ctx.font = "600 19px system-ui, sans-serif";
      ctx.fillText(breakdownTxt.slice(0, 56), 56, 264);
    }

    ctx.fillStyle = "#93a397";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText("TOTAL MILK", 56, 326);
    ctx.fillText("TOTAL AMOUNT", 390, 326);
    ctx.fillStyle = "#f0f5f1";
    ctx.font = "bold 38px system-ui, sans-serif";
    ctx.fillText(l > 0 ? `${f(l)} L` : "Settlement", 56, 374);
    ctx.fillStyle = "#4cc58a";
    ctx.fillText(rs(amt), 390, 374);

    ctx.fillStyle = "#93a397";
    ctx.font = "500 18px system-ui, sans-serif";
    ctx.fillText("Thank you for your business · Thathwamasi Dairy v2", 56, 442);

    cv.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `invoice_${String(name).replace(/\W+/g, "_")}.png`, { type: "image/png" });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `${typeLbl} Bill - ${name}` });
          return;
        }
      } catch (_) {}
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      toast("Invoice card downloaded!");
    }, "image/png");
  } catch (_) {
    toast("Could not generate card", true);
  }
}

export function renderUI() {
  const sM = $("sM"),
    sE = $("sE");
  if (sM) sM.className = "sess-btn" + (sess === "m" ? " on" : "");
  if (sE) sE.className = "sess-btn" + (sess === "e" ? " on" : "");

  const isHome = V === "home";
  if ($("backBtn")) $("backBtn").style.display = isHome ? "none" : "flex";
  if ($("brandLogo")) $("brandLogo").style.display = isHome ? "flex" : "none";
  const titles = {
    home: "Thathwamasi Dairy",
    buy: "Buy Milk",
    sell: "Sell Milk",
    bulk: "Bulk Sell",
    cream: "Cream & Butter",
    route: "Delivery Route",
    daysum: "Day Summary",
    farmers: "Farmers",
    editf: "Edit Farmer",
    customers: "Customers",
    editc: "Edit Customer",
    bills: "Bills & Payments",
    today: "Business & Backup",
    summaries: "Collection & Sales",
    more: "More Options",
    detail: "Full Report",
    editrec: "Edit Entry",
    req: "Required Milk"
  };
  if ($("hdrTitle")) $("hdrTitle").textContent = titles[V] || "Thathwamasi Dairy";

  ["home", "farmers", "customers", "bills", "more"].forEach((n) => {
    const el = $("n_" + n);
    if (!el) return;
    el.className =
      V === n ||
      (n === "farmers" && V === "editf") ||
      (n === "customers" && V === "editc") ||
      (n === "more" && ["buy", "sell", "route", "bulk", "cream", "today", "daysum", "summaries"].includes(V))
        ? "on"
        : "";
  });

  const nmRate = getNoMilkRate();
  let o = "";

  if (V === "home") {
    const buys = R("buy", sess),
      col = su(buys, "l");
    const rb = reqBy(D(), sess);
    const sells = R("sell", sess),
      delv = su(sells, "l");
    const bulks = R("bulk", sess),
      bulkL = su(bulks, "l"),
      bulkAmt = am(bulks);
    const creams = R("cream", sess),
      crW = su(creams, "cw"),
      smL = su(creams, "sm"),
      bpKg = su(creams, "bp");
    const skipRows = route(sess).filter((c) => +c[sess] > 0 && skipped(c, D(), sess));
    const skipL = skipRows.reduce((x, c) => x + (+c[sess] || 0), 0);
    const remMilk = col - delv - bulkL;

    o += `
    <div class="act-grid">
      <button class="act-btn primary" onclick="v2Go('buy')"><div class="act-ico">${SVG_BUY}</div><div><div class="act-lbl">Buy Milk</div><div class="act-sub">From farmers</div></div></button>
      <button class="act-btn primary" onclick="v2Go('sell')"><div class="act-ico">${SVG_SELL}</div><div><div class="act-lbl">Sell Milk</div><div class="act-sub">Delivery route</div></div></button>
      <button class="act-btn" onclick="v2Go('bulk')"><div class="act-ico">${SVG_BULK}</div><div><div class="act-lbl">Bulk Sell</div><div class="act-sub">B001 · ₹${S.brate}/L</div></div></button>
      <button class="act-btn" onclick="v2Go('cream')"><div class="act-ico">${SVG_CREAM}</div><div><div class="act-lbl">Cream &amp; Butter</div><div class="act-sub">${esc(CREAM_CENTRE_NAME)}</div></div></button>
    </div>
    <div class="card">
      <div class="snap-title"><span>${SN[sess]} Snapshot</span><span>${dm(D())}</span></div>
      <div class="mgrid">
        <button class="mbox" onclick="v2Go('buy')"><div class="mlbl">Collected</div><div class="mval">${f(col)} L</div><div class="msub">${buys.length} farmers</div></button>
        <button class="mbox" onclick="v2Go('req')"><div class="mlbl">Required</div><div class="mval">${f(rb.tot)} L</div><div class="msub">Plan ${f(rb.planTot)} L</div></button>
        <button class="mbox" onclick="v2Go('sell')"><div class="mlbl">Delivered</div><div class="mval ok">${f(delv)} L</div><div class="msub">Skip ${f(skipL)} L</div></button>
        <div class="mbox"><div class="mlbl">Remaining</div><div class="mval ${remMilk < 0 ? "no" : "ok"}">${f(remMilk)} L</div><div class="msub">Col − Del − Bulk</div></div>
      </div>
    </div>
    <button class="daysum-btn" onclick="v2Go('daysum')">
      <div style="display:flex;justify-content:space-between;align-items:center"><b>📋 DAY SUMMARY · ${SN[sess].toUpperCase()}</b><span class="pill">Full day →</span></div>
      <div class="row"><div><div class="m">Collected</div><div class="big">${f(col)} L</div></div><div><div class="m">Delivered</div><div class="big ok">${f(delv)} L</div></div><div><div class="m">Skip</div><div class="big no">${skipRows.length} · ${f(getNoMilkL(D(), sess, skipL))} L</div></div></div>
      <div class="m">Cream/Small/Butter: ${f(crW)}kg · ${f(smL)}L · ${f(bpKg)}kg · Bulk ${rs(bulkAmt)}</div>
    </button>`;
  }

  if (V === "buy") {
    const buys = R("buy", sess);
    const pending = getPendingFarmers(D(), sess);
    o += `<div class="card">
      <div class="run-banner"><div><div class="m">Session Total (${SN[sess]})</div><div class="big ok">${f(su(buys, "l"))} L</div></div><span class="pill">${pending.length} left</span></div>
      <div class="chips">${pending.slice(0, 12).map((x) => `<button class="chip" onclick="v2PickFarmer('${esc(x.id)}')">#${esc(x.id)} ${esc(x.name)}</button>`).join("") || '<span class="m">All farmers entered!</span>'}</div>
      <div id="fc"></div>
      <div class="fld"><label>Farmer ID or Name</label><input id="fid" autocomplete="off" placeholder="01, 10, F001 or name" oninput="v2Look()"></div>
      <div class="row">
        ${field("bl", "Litres", "", "0.1", "0.0")}
        ${field("br", "Rate ₹/L", S.rate)}
      </div>
      <button class="p" onclick="v2Buy()">Save Entry</button>
    </div>
    <div class="card"><h2>Bought (${buys.length})</h2>${list(buys.slice().reverse())}</div>`;
  }

  if (V === "sell") {
    const sd = R("sell", sess);
    const allRows = route(sess).filter((c) => +c[sess] > 0 || sd.some((r) => r.c === c.i));
    const qS = sellSearch.trim().toLowerCase();
    const filtered = qS
      ? allRows.filter((c) => (c.cid || "").toLowerCase().includes(qS) || c.n.toLowerCase().includes(qS))
      : allRows;

    o += `<div class="card">
      <div class="row"><button class="${sellViewMode === "queue" ? "on" : ""}" onclick="sellViewMode='queue';renderUI()">Queue</button><button class="${sellViewMode === "list" ? "on" : ""}" onclick="sellViewMode='list';renderUI()">Full List</button></div>
      <input id="sellSearchIn" placeholder="Search customer..." value="${esc(sellSearch)}" oninput="sellSearch=this.value;renderUI()">
    </div>`;

    if (sellViewMode === "queue") {
      const nextCst = filtered.find((c) => !sd.some((r) => r.c === c.i) && !skipped(c, D(), sess) && !paused(c, D()));
      if (nextCst) {
        const t = sellTypeOv[nextCst.i + "_" + sess] || ty(nextCst, sess);
        o += `<div class="card" style="border:2px solid var(--ac)">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div><div class="big">${nextCst.cid ? "#" + esc(nextCst.cid) + " " : ""}${esc(nextCst.n)}</div><div class="m">Usual ${f(nextCst[sess])} L · ₹${milkRate(t)}/L</div></div>
            <button class="x sq" onclick="v2WaAsk(${nextCst.i})">WA Ask</button>
          </div>
          <div class="row" style="margin-top:10px">
            <button class="p" onclick="v2Deliver(${nextCst.i},${nextCst[sess]},'${t}')">✓ Deliver ${f(nextCst[sess])} L</button>
            <button onclick="v2Skip(${nextCst.i})">No Milk</button>
          </div>
        </div>`;
      } else {
        o += `<div class="card ok-b"><b>All deliveries done for ${SN[sess]}!</b></div>`;
      }
    } else {
      o += `<div class="card">${filtered.map((c) => {
        const done = sd.find((r) => r.c === c.i);
        return `<div class="li"><div><b>${c.cid ? "#" + esc(c.cid) + " " : ""}${esc(c.n)}</b><div class="m">${f(c[sess])} L</div></div><div style="display:flex;gap:4px"><button class="x sq" onclick="v2WaAsk(${c.i})">WA Ask</button>${done ? `<span class="ok">✓ ${f(done.l)}L</span>` : `<button class="p" style="width:auto;padding:6px 10px" onclick="v2Deliver(${c.i},${c[sess]},'${ty(c, sess)}')">Deliver</button>`}</div></div>`;
      }).join("")}</div>`;
    }

    // On-Demand with Regular (70), Standard (60), Special (80)
    o += `<div class="card">
      <h2>On-Demand Milk / Butter</h2>
      <div class="fld"><label>Customer / Walk-in Name</label><input id="od_n" placeholder="Walk-in or customer name" value="${esc(odSearch)}"></div>
      <div class="row" style="margin-bottom:8px">
        <button class="${odMode === "milk" ? "on" : ""}" onclick="odMode='milk';renderUI()">Milk</button>
        <button class="${odMode === "butter" ? "on" : ""}" onclick="odMode='butter';renderUI()">Butter</button>
      </div>
      ${odMode === "butter"
        ? `<div class="row">${field("od_bw", "Butter kg", 0.5, "0.1")}${field("od_bb", "Buy ₹/kg", S.butterRate)}${field("od_br", "Sell ₹/kg", S.butterSellRate)}</div><button class="p" onclick="v2AddOd()">Save Butter</button>`
        : `<div class="row">${field("od_l", "Litres", 1, "0.25")}<div class="fld"><label>Type</label><select id="od_t"><option value="r">Regular (₹${S.rr}/L)</option><option value="d">Standard (₹${S.stdRate}/L)</option><option value="s">Special (₹${S.sr}/L)</option></select></div></div><button class="p" onclick="v2AddOd()">Save Milk</button>`}
    </div>`;
  }

  if (V === "bills") {
    if (!P1) sp(+D().slice(8) <= 15 ? "a" : "b");
    const g = calcBills(P1, P2, BK, BMODE, bSearch);
    const ks = Object.keys(g).sort();
    let tl = 0, ta = 0, tp = 0;
    BKS = ks.map((k) => BK + BMODE + k + P1 + P2);
    DTS = ks.map((k) => g[k].t);
    const pStr = `${dm(P1)}–${dm(P2)}`;
    const rows = ks.map((k, i) => {
      const x = g[k], p = !!S.paid[BKS[i]];
      tl += x.l; ta += x.a; if (p) tp += x.a;
      const breakdown = BK === "c" ? `Reg ${f(x.rl)}L · Std ${f(x.dl)}L · Spec ${f(x.sl)}L` : "";
      return `<div class="li"><div style="flex:1;cursor:pointer" onclick="v2OpB(${i})"><b>${esc(x.n)}</b><div class="m">${x.l > 0 ? f(x.l) + " L" : "Settlement"}${breakdown ? ` · ${breakdown}` : ""}</div></div><div style="text-align:right"><b>${rs(x.a)}</b><div style="display:flex;gap:4px;margin-top:4px"><button class="x sq" onclick="v2Card(${i},'${pStr}','${esc(breakdown)}')">Card</button><button class="${p ? "" : "p"}" style="width:auto;padding:5px 10px;font-size:12px" onclick="v2TogglePaid(${i})">${p ? "✓ Paid" : "Pay"}</button></div></div></div>`;
    }).join("");

    o += `<div class="card">
      <div class="row"><button class="${BK === "f" ? "on" : ""}" onclick="BK='f';renderUI()">Farmers</button><button class="${BK === "c" ? "on" : ""}" onclick="BK='c';renderUI()">Customers</button></div>
      <input id="bSearchIn" placeholder="Search bill by ID or name..." value="${esc(bSearch)}" oninput="bSearch=this.value;renderUI()">
      <div class="row" style="margin-top:8px"><button onclick="sp('a');renderUI()">1–15</button><button onclick="sp('b');renderUI()">16–end</button><button onclick="sp('m');renderUI()">Month</button></div>
    </div>
    <div class="card"><div class="row" style="margin:0"><div><div class="m">Litres</div><div class="big">${f(tl)}</div></div><div><div class="m">Total</div><div class="big">${rs(ta)}</div></div><div><div class="m">Balance</div><div class="big ${ta - tp > 0 ? "no" : "ok"}">${rs(ta - tp)}</div></div></div></div>
    <div class="card">${rows || '<div class="m">No matching bills.</div>'}</div>`;
  }

  if (V === "today") {
    const r = getBizRangeDates();
    const sum = calcPeriodSummary(r.startD, r.endD);
    o += `<div class="card">
      <h2><span>Business Summary · ${r.label}</span><span class="pill">${dm(r.startD)}–${dm(r.endD)}</span></h2>
      <div class="chips">
        ${[["day", "Day"], ["15d", "15 Days"], ["month", "Monthly"], ["year", "Yearly"]].map(([k, l]) => `<button class="chip ${bizRange === k ? "on" : ""}" onclick="bizRange='${k}';renderUI()">${l}</button>`).join("")}
      </div>
      <div class="row">
        <div class="card ok-b" style="margin:0;padding:10px"><div class="m">Total Sales</div><div class="big ok">${rs(sum.totSales)}</div></div>
        <div class="card bad-b" style="margin:0;padding:10px"><div class="m">Total Outflow</div><div class="big no">${rs(sum.totPay)}</div></div>
      </div>
      <table style="margin-top:8px">
        <tr><th>Item</th><th>Amount</th></tr>
        <tr><td>Farmer Milk Pay</td><td class="no">${rs(sum.farmerPayAmt)}</td></tr>
        <tr><td>Collected Butter Cost</td><td class="no">${rs(sum.butterCostAmt)}</td></tr>
        <tr><td>Expenses</td><td class="no">${rs(sum.expensesAmt)}</td></tr>
        <tr><td>No Milk (Skip Est. ${f(sum.noMilkL)} L @ ₹${nmRate})</td><td class="warn">${rs(sum.noMilkAmt)}</td></tr>
        <tr style="background:var(--ac2)"><td><b>Net Cash P&amp;L</b></td><td class="${sum.netCashPL >= 0 ? "ok" : "no"}"><b>${rs(sum.netCashPL)}</b></td></tr>
        <tr><td><b>P&amp;L incl. No-Milk Loss</b></td><td class="${sum.netWithNoMilk >= 0 ? "ok" : "no"}"><b>${rs(sum.netWithNoMilk)}</b></td></tr>
      </table>
    </div>
    <div class="card">
      <h2>Add Expense</h2>
      <div class="row">
        <div class="fld"><label>Category</label><select id="exp_cat"><option>Fuel</option><option>Feed</option><option>Bottles</option><option>Other</option></select></div>
        ${field("exp_amt", "Amount ₹", "", "1", "0")}
      </div>
      <div class="fld"><label>Note</label><input id="exp_note" placeholder="Petrol / maintenance"></div>
      <button class="p" onclick="v2AddExpense()">Save Expense</button>
      <div style="margin-top:10px">${(sum.expensesList || []).map((e) => `<div class="li"><div><b>${esc(e.cat)}</b> <span class="m">${esc(e.note || "")} · ${e.d}</span></div><div><b>${rs(e.amt)}</b> <button class="x" onclick="v2DelExpense(${e.i})">✕</button></div></div>`).join("") || '<div class="m">No expenses in this period.</div>'}</div>
    </div>
    <div class="card">
      <h2>Backup, CSV &amp; Auth</h2>
      <div class="row"><button class="p" onclick="v2ExportCsv()">Export CSV</button><button onclick="v2DownloadJson()">Download JSON</button></div>
      <textarea id="bt" placeholder="Paste JSON backup here..."></textarea>
      <div class="row" style="margin-top:8px"><button onclick="v2RestoreJson()">Restore JSON</button><button class="d" onclick="v2SignOut()">Sign Out</button></div>
    </div>`;
  }

  if (V === "customers" || V === "editc") {
    const c = V === "editc" ? S.customers[EF] : { cid: nextC(), n: "", phone: "", m: 0, e: 0, mt: "r", et: "r", pf: "", pt: "" };
    const form = `<div class="row"><div><label>Customer ID</label><input id="cid_in" value="${esc(c.cid || nextC())}"></div><div><label>Name</label><input id="cn" value="${esc(c.n)}"></div></div><label>Mobile</label><input id="cp" value="${esc(c.phone || "")}" style="margin-bottom:8px"><label>Morning L</label>${stpr("cm", c.m || 0, 0.5)}${tpr("mt", c.mt || "r")}<label style="margin-top:8px">Evening L</label>${stpr("ce", c.e || 0, 0.5)}${tpr("et", c.et || "r")}`;
    if (V === "editc") {
      o += `<div class="card"><h2>Edit Customer</h2>${form}<div style="height:8px"></div><button class="p" onclick="v2SaveC()">Save Changes</button></div>`;
    } else {
      const q = cSearch.trim().toLowerCase();
      const cList = S.customers.map((x, ix) => ({ x, ix })).filter(({ x }) => !q || (x.cid || "").toLowerCase().includes(q) || x.n.toLowerCase().includes(q));
      o += `<div class="card"><h2>Add Customer</h2>${form}<div style="height:8px"></div><button class="p" onclick="v2AddC()">Save Customer</button></div>
      <div class="card"><h2>Customers (${cList.length})</h2><input placeholder="Search..." value="${esc(cSearch)}" oninput="cSearch=this.value;renderUI()" style="margin-bottom:8px">${cList.map(({ x, ix }) => `<div class="li"><div><b>${x.cid ? "#" + esc(x.cid) + " " : ""}${esc(x.n)}</b><div class="m">M ${f(x.m)}L · E ${f(x.e)}L</div></div><div style="display:flex;gap:4px"><button class="x sq" onclick="v2WaAsk(${x.i})">WA</button><button class="x sq" onclick="v2Ec(${ix})">✎</button></div></div>`).join("")}</div>`;
    }
  }

  if (V === "farmers" || V === "editf") {
    if (V === "editf") {
      const x = S.farmers[EF];
      o += `<div class="card"><h2>Edit Farmer</h2><label>Number</label><input id="ei" value="${esc(x.id)}" style="margin-bottom:8px"><label>Name</label><input id="ep" value="${esc(x.name)}" style="margin-bottom:8px"><label>Mobile</label><input id="eph" value="${esc(x.phone || "")}" style="margin-bottom:8px"><button class="p" onclick="v2SaveF()">Save</button></div>`;
    } else {
      o += `<div class="card"><h2>Add Farmer</h2><div class="row"><div><label>ID</label><input id="an" value="${nextF()}"></div><div><label>Name</label><input id="ap"></div></div><label>Mobile</label><input id="am" style="margin-bottom:8px"><button class="p" onclick="v2AddF()">Save Farmer</button></div>
      <div class="card"><h2>Farmers (${S.farmers.length})</h2>${S.farmers.map((x, ix) => `<div class="li"><div><b>#${esc(x.id)} ${esc(x.name)}</b><div class="m">${esc(x.phone || "-")}</div></div><button class="x sq" onclick="v2Ef(${ix})">✎</button></div>`).join("")}</div>`;
    }
  }

  if (V === "more") {
    o += `<div class="more-grid">
      <button class="more-item" onclick="v2Go('buy')"><b>Buy Milk</b><span>Farmers &amp; pending</span></button>
      <button class="more-item" onclick="v2Go('sell')"><b>Sell Milk</b><span>Route &amp; On-Demand</span></button>
      <button class="more-item" onclick="v2Go('today')"><b>Business &amp; Expenses</b><span>15d / Month / Year</span></button>
      <button class="more-item" onclick="v2SignOut()"><b>Sign Out</b><span>Clear local &amp; lock</span></button>
    </div>`;
  }

  if (!o) {
    o = `<div class="card"><h2>${titles[V] || "Summary"}</h2><button onclick="v2Go('home')">Back to Home</button></div>`;
  }

  if ($("v")) $("v").innerHTML = o;
  applyRoleUI();
}

export function bindGlobalHandlers() {
  window.v2Go = (v) => {
    if (v !== V && ["editf", "editc"].includes(v)) PV = V;
    V = v;
    CF = 0;
    renderUI();
    window.scrollTo(0, 0);
  };
  window.goBack = () => window.v2Go(V === "editf" ? "farmers" : V === "editc" ? "customers" : "home");
  window.setSess = (s) => { sess = s; renderUI(); };
  window.v2Stp = (id, d) => { const e = $(id); if (e) e.value = Math.max(0, Math.round(((parseFloat(e.value) || 0) + d) * 100) / 100); };
  window.v2Tp = (id, v) => { $(id).value = v; $(id + "r").className = v === "r" ? "on" : ""; $(id + "s").className = v === "s" ? "on" : ""; };
  window.v2PickFarmer = (id) => { const el = $("fid"); if (el) { el.value = id; window.v2Look(); $("bl")?.focus(); } };
  window.v2Look = () => {
    clearTimeout(jt);
    const v = ($("fid")?.value || "").trim();
    if (!v) { if ($("fc")) $("fc").innerHTML = ""; return; }
    const x = S.farmers.find((f0) => f0.id.toLowerCase() === v.toLowerCase() || nm(f0.id) === nm(v) || f0.name.toLowerCase().includes(v.toLowerCase()));
    if ($("fc")) $("fc").innerHTML = x ? `<div class="card ok-b" style="padding:8px"><b>#${esc(x.id)} ${esc(x.name)}</b></div>` : "";
  };
  window.v2Buy = () => {
    if (!guardWrite()) return;
    const v = ($("fid")?.value || "").trim(), l = num("bl"), r = num("br");
    const x = S.farmers.find((f0) => f0.id.toLowerCase() === v.toLowerCase() || nm(f0.id) === nm(v));
    if (!x || !(l > 0)) { toast("Select farmer & litres", true); return; }
    S.rate = r >= 0 ? r : S.rate;
    const ex = R("buy", sess).find((q) => q.f === x.id);
    if (ex) { ex.l = l; ex.r = S.rate; saveState(); }
    else addLog({ t: "buy", f: x.id, l, r: S.rate });
    toast(`Saved #${x.id} (${f(l)} L)`);
    renderUI();
  };
  window.v2Deliver = (i, l, y) => { addLog({ t: "sell", c: i, l, r: milkRate(y), y }); toast("Delivered"); renderUI(); };
  window.v2Skip = (i) => { addLog({ t: "skip", c: i }); toast("Marked No Milk"); renderUI(); };
  window.v2WaAsk = (i) => waAskCustomer(ca(i));
  window.v2AddOd = () => {
    const name = ($("od_n")?.value || "").trim() || "Walk-in";
    if (odMode === "butter") {
      const kg = num("od_bw"), buyR = num("od_bb") || S.butterRate, sellR = num("od_br") || S.butterSellRate;
      if (!(kg > 0)) return;
      addLog({ t: "butter_sell", c: 0, name, q: kg, buyR, r: sellR, od: 1 });
    } else {
      const l = num("od_l"), y = $("od_t")?.value || "r";
      if (!(l > 0)) return;
      addLog({ t: "sell", c: 0, name, l, r: milkRate(y), y, od: 1 });
    }
    toast("Saved");
    renderUI();
  };
  window.v2AddExpense = () => {
    if (!guardWrite()) return;
    const amt = num("exp_amt");
    if (!(amt > 0)) { toast("Enter expense amount", true); return; }
    S.expenses.push({
      i: Date.now(),
      d: D(),
      s: sess,
      cat: $("exp_cat")?.value || "Other",
      note: ($("exp_note")?.value || "").trim(),
      amt
    });
    saveState();
    toast("Expense saved");
    renderUI();
  };
  window.v2DelExpense = (id) => {
    if (window.CURRENT_ROLE !== "admin") { toast("Admin only", true); return; }
    S.expenses = S.expenses.filter((e) => e.i !== id);
    saveState();
    renderUI();
  };
  window.v2TogglePaid = (i) => { if (!guardWrite()) return; S.paid[BKS[i]] = !S.paid[BKS[i]]; saveState(); renderUI(); };
  window.v2Card = (i, pStr, breakdown) => {
    const t = DTS[i];
    const g = calcBills(P1, P2, BK, BMODE, bSearch);
    const entry = Object.values(g)[i];
    if (!entry) return;
    shareBillCard(entry.n, entry.l, entry.a, pStr, BK === "f" ? "Farmer" : "Customer", !!S.paid[BKS[i]], breakdown);
  };
  window.v2AddC = () => {
    if (!guardWrite()) return;
    const n = ($("cn")?.value || "").trim(); if (!n) return;
    if (dupC(n, -1)) { toast("Customer already exists", true); return; }
    const cid = ($("cid_in")?.value || "").trim() || nextC();
    if (dupCid(cid, -1)) { toast("Customer ID " + cid + " already exists", true); return; }
    const c = { i: Math.max(Date.now(), ...S.customers.map((x) => x.i + 1)), cid, n, phone: ($("cp")?.value || "").trim(), m: num("cm") || 0, e: num("ce") || 0, mt: $("mt")?.value || "r", et: $("et")?.value || "r", pf: "", pt: "" };
    S.customers.push(c); syncCustomerRoutes(c); saveState(); toast("Customer #" + cid + " added"); window.v2Go("customers");
  };
  window.v2Ec = (ix) => { EF = ix; window.v2Go("editc"); };
  window.v2SaveC = () => {
    if (!guardWrite()) return;
    const c = S.customers[EF], n = ($("cn")?.value || "").trim(); if (!n) return;
    if (dupC(n, EF)) { toast("Customer already exists", true); return; }
    const newCid = ($("cid_in")?.value || "").trim() || c.cid || nextC();
    if (dupCid(newCid, EF)) { toast("Customer ID " + newCid + " already exists", true); return; }
    c.cid = newCid; c.n = n; c.phone = ($("cp")?.value || "").trim();
    c.m = num("cm") || 0; c.e = num("ce") || 0; c.mt = $("mt")?.value || "r"; c.et = $("et")?.value || "r";
    syncCustomerRoutes(c); saveState(); toast("Customer updated"); window.v2Go("customers");
  };
  window.v2AddF = () => {
    if (!guardWrite()) return;
    const id = ($("an")?.value || "").trim(), name = ($("ap")?.value || "").trim();
    if (!id || !name) return;
    if (S.farmers.some((x) => x.id.toLowerCase() === id.toLowerCase())) { toast("Farmer ID exists", true); return; }
    S.farmers.push({ id, name, phone: ($("am")?.value || "").trim() });
    saveState(); toast("Farmer added"); renderUI();
  };
  window.v2Ef = (ix) => { EF = ix; window.v2Go("editf"); };
  window.v2SaveF = () => {
    if (!guardWrite()) return;
    const x = S.farmers[EF], id = ($("ei")?.value || "").trim(), name = ($("ep")?.value || "").trim();
    if (!id || !name) return;
    if (S.farmers.some((f0, j) => j !== EF && f0.id.toLowerCase() === id.toLowerCase())) { toast("Farmer ID exists", true); return; }
    x.id = id; x.name = name; x.phone = ($("eph")?.value || "").trim();
    saveState(); toast("Farmer updated"); window.v2Go("farmers");
  };
  window.v2Del = (i) => { if (window.CURRENT_ROLE !== "admin") { toast("Admin only", true); return; } S.log = S.log.filter((r) => r.i !== i); saveState(); renderUI(); };
  window.v2Er = (i) => { EI = i; toast("Edit in detail view"); };
  window.v2ExportCsv = () => {
    const r = getBizRangeDates();
    const rows = S.log.filter((x) => x.d >= r.startD && x.d <= r.endD);
    let csv = "Date,Session,Type,Party,Qty,Rate,Amount\n";
    rows.forEach((x) => { csv += `${x.d},${x.s},${x.t},${x.f || x.name || x.c || ""},${x.l || x.q || 0},${x.r || 0},${((x.l || x.q || 0) * (x.r || 0)).toFixed(2)}\n`; });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `thathwamasi_v2_${r.startD}_${r.endD}.csv`;
    a.click();
  };
  window.v2DownloadJson = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }));
    a.download = `thathwamasi_v2_${td()}.json`;
    a.click();
  };
  window.v2RestoreJson = () => {
    if (window.CURRENT_ROLE !== "admin") { toast("Admin only", true); return; }
    try {
      const res = validateRestorePayload($("bt")?.value || "");
      if (!res.ok) { toast(res.error, true); return; }
      loadState(res.data);
      saveState();
      toast("Restored");
      renderUI();
    } catch (_) {
      toast("Invalid JSON", true);
    }
  };
  window.v2SignOut = async () => {
    if (window.logoutV2) await window.logoutV2();
    localStorage.removeItem(STORAGE_KEY);
    renderUI();
  };
  if ($("dt")) $("dt").onchange = () => renderUI();
}

export function initUI() {
  if ($("dt") && !$("dt").value) $("dt").value = td();
  bindGlobalHandlers();
  renderUI();
}
