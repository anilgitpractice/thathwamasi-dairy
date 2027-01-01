// app/js/firebase.js — Firebase Init, Auth Gate & Isolated v2 Firestore Sync
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  enableIndexedDbPersistence
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {
  APP_ENV,
  STORAGE_KEY,
  FIRESTORE_COLLECTION,
  FIRESTORE_DOC,
  FIREBASE_CONFIG
} from "./config.js";
import { initAuth, logoutV2, applyRoleUI, getCurrentRole } from "./auth.js";
import { loadState, setCloudPushHook } from "./state.js";

const envTag = `${APP_ENV.toUpperCase()} · `;
let db = null;
let stateRef = null;
let unsubscribeState = null;
let isApplyingRemote = false;
let badge = null;
let onRemoteUpdate = null;

function ensureSyncBadge() {
  if (badge) return badge;
  badge = document.createElement("div");
  badge.id = "v2SyncBadge";
  badge.style.cssText =
    "position:fixed;left:8px;bottom:74px;z-index:9999;font-size:11px;padding:3px 9px;border-radius:12px;background:#1a2e22;color:#7ee2a8;border:1px solid #2d5a3f;pointer-events:none;";
  badge.textContent = envTag + "Auth required";
  document.body.appendChild(badge);
  return badge;
}

export async function pushToCloud() {
  const role = getCurrentRole();
  if (isApplyingRemote || role === "viewer" || role === "guest") return;
  if (!stateRef) return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    ensureSyncBadge().textContent = envTag + "Sync: saving…";
    await setDoc(
      stateRef,
      {
        data: raw,
        updatedAt: Date.now(),
        env: APP_ENV
      },
      { merge: true }
    );
    ensureSyncBadge().textContent = envTag + "Sync: live ✓";
  } catch (_) {
    ensureSyncBadge().textContent = envTag + "Sync: offline";
  }
}

export function initFirebaseSync(onStateSynced) {
  onRemoteUpdate = typeof onStateSynced === "function" ? onStateSynced : null;
  ensureSyncBadge();

  const app = initializeApp(FIREBASE_CONFIG);
  db = getFirestore(app);
  enableIndexedDbPersistence(db).catch(() => {});
  stateRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC);

  setCloudPushHook(pushToCloud);
  window.pushToCloud = pushToCloud;
  window.logoutV2 = logoutV2;

  initAuth(app, (user, role) => {
    if (unsubscribeState) {
      unsubscribeState();
      unsubscribeState = null;
    }

    if (!user) {
      badge.textContent = envTag + "Auth required";
      return;
    }

    badge.textContent = envTag + `${role} · connecting…`;

    unsubscribeState = onSnapshot(
      stateRef,
      (snap) => {
        if (!snap.exists()) {
          badge.textContent = envTag + `${role} · ready`;
          return;
        }
        const cloud = snap.data();
        const localRaw = localStorage.getItem(STORAGE_KEY);
        if (cloud && cloud.data && cloud.data !== localRaw) {
          isApplyingRemote = true;
          try {
            localStorage.setItem(STORAGE_KEY, cloud.data);
            loadState(JSON.parse(cloud.data));
            if (onRemoteUpdate) onRemoteUpdate();
            applyRoleUI();
          } catch (_) {}
          setTimeout(() => {
            isApplyingRemote = false;
          }, 300);
        }
        badge.textContent =
          envTag + (snap.metadata.fromCache ? `${role} · offline` : `${role} · live ✓`);
      },
      () => {
        badge.textContent = envTag + `${role} · rules/offline`;
      }
    );
  });
}
