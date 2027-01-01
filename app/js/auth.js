// app/js/auth.js — Auth Gate, Login Modal & Role-Based Access (v2)
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { ROLES, STORAGE_KEY } from "./config.js";

let authInstance = null;
let currentRole = "guest";
let currentUser = null;

export function getCurrentRole() {
  return currentRole;
}

export function getCurrentUser() {
  return currentUser;
}

export function canWriteData() {
  return currentRole === "admin" || currentRole === "helper";
}

export function canDeleteOrEditMaster() {
  return currentRole === "admin";
}

function resolveRole(email) {
  const low = String(email || "").trim().toLowerCase();
  if (!low) return "guest";
  if ((ROLES.admins || []).map(e => e.toLowerCase()).includes(low)) return "admin";
  if ((ROLES.helpers || []).map(e => e.toLowerCase()).includes(low)) return "helper";
  return "viewer";
}

export function ensureLoginModal() {
  if (document.getElementById("v2LoginModal")) return;

  const modal = document.createElement("div");
  modal.id = "v2LoginModal";
  modal.style.cssText =
    "position:fixed;inset:0;z-index:99998;background:rgba(10,16,12,.94);display:none;align-items:center;justify-content:center;padding:16px;";

  modal.innerHTML = `
    <div style="width:100%;max-width:380px;background:#161f19;border:1px solid #28362c;border-radius:16px;padding:18px;color:#f0f5f1;box-shadow:0 10px 30px rgba(0,0,0,.45)">
      <h3 style="margin:0 0 6px;font-size:18px">Thathwamasi Dairy v2 Login</h3>
      <div style="font-size:12.5px;color:#93a397;margin-bottom:12px">Admin / Helper / Read-Only Viewer account</div>
      <input id="v2AuthEmail" type="email" placeholder="Email" autocomplete="username"
        style="width:100%;padding:11px 12px;margin-bottom:8px;border-radius:11px;border:1px solid #28362c;background:#1c2820;color:#f0f5f1">
      <input id="v2AuthPass" type="password" placeholder="Password" autocomplete="current-password"
        style="width:100%;padding:11px 12px;margin-bottom:10px;border-radius:11px;border:1px solid #28362c;background:#1c2820;color:#f0f5f1">
      <button id="v2AuthSubmit"
        style="width:100%;padding:11px 12px;border-radius:11px;border:0;background:#4cc58a;color:#061a10;font-weight:700;cursor:pointer">
        Sign In
      </button>
      <div id="v2AuthErr" style="color:#f05a5b;font-size:12.5px;margin-top:8px;min-height:18px"></div>
    </div>
  `;

  document.body.appendChild(modal);

  const submitBtn = document.getElementById("v2AuthSubmit");
  const errEl = document.getElementById("v2AuthErr");

  submitBtn.addEventListener("click", async () => {
    errEl.textContent = "";
    const email = (document.getElementById("v2AuthEmail")?.value || "").trim();
    const pass = document.getElementById("v2AuthPass")?.value || "";
    if (!email || !pass) {
      errEl.textContent = "Email మరియు Password రెండూ ఇవ్వండి.";
      return;
    }
    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in…";
    try {
      await signInWithEmailAndPassword(authInstance, email, pass);
    } catch (e) {
      errEl.textContent = e?.message || "Login failed";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In";
    }
  });
}

export function applyRoleUI() {
  document.body.dataset.role = currentRole;
  window.CURRENT_ROLE = currentRole;

  const isAdmin = currentRole === "admin";
  const isViewer = currentRole === "viewer";

  // Helper & Viewer: hide delete/reset/edit-master buttons
  document.querySelectorAll("button.x, button.d").forEach(btn => {
    btn.style.display = isAdmin ? "" : "none";
  });

  // Viewer: disable primary action/save buttons
  document.querySelectorAll("button.p").forEach(btn => {
    if (btn.id === "v2AuthSubmit") return;
    btn.disabled = isViewer;
    btn.style.opacity = isViewer ? "0.5" : "";
  });
}

export function initAuth(app, onUserChanged) {
  authInstance = getAuth(app);
  ensureLoginModal();

  onAuthStateChanged(authInstance, (user) => {
    currentUser = user || null;
    currentRole = user ? resolveRole(user.email) : "guest";
    window.CURRENT_ROLE = currentRole;

    const modal = document.getElementById("v2LoginModal");
    if (modal) {
      modal.style.display = user ? "none" : "flex";
    }

    applyRoleUI();
    if (typeof onUserChanged === "function") {
      onUserChanged(user, currentRole);
    }
  });
}

export async function logoutV2() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  if (authInstance) {
    await signOut(authInstance);
  }
}
