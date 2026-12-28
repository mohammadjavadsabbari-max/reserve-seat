import { executeAction } from "./shared/actions.js";
import { normalizeState } from "./shared/model.js";

const KEY = "reserve-seat-v1";
const uid = () => crypto.randomUUID().slice(0, 8);

const demoHash = (p) => "demo$" + btoa(unescape(encodeURIComponent(String(p))));
const demoVerify = (p, stored) =>
  stored?.startsWith("demo$") ? demoHash(p) === stored : String(p) === String(stored);
const demoSignTicket = (o) =>
  "demo." + btoa(unescape(encodeURIComponent(JSON.stringify({ id: o.id, e: o.event, d: o.day }))));
const demoVerifyTicket = (t) => {
  try {
    if (!t.startsWith("demo.")) return null;
    return JSON.parse(decodeURIComponent(escape(atob(t.slice(5)))));
  } catch {
    return null;
  }
};

export async function api(action, b = {}) {
  const today = new Date(Date.now() + 12600000).toISOString().slice(0, 10);
  const state = normalizeState(JSON.parse(localStorage.getItem(KEY)), today, demoHash);
  state.orders = state.orders.filter(
    (o) => o.state !== "held" || o.expires > Date.now(),
  );

  const session = {
    accountId: state.accountId,
    superAdmin: state.superAdmin,
    mine: state.mineIds,
  };

  const result = executeAction(state, session, action, b, {
    today,
    uid,
    hashPassword: demoHash,
    verifyPassword: demoVerify,
    signTicket: demoSignTicket,
    verifyTicket: demoVerifyTicket,
    saveReceipt: (_id, dataUrl) => dataUrl,
    saveUpload: (_id, dataUrl) => dataUrl,
  });

  state.accountId = session.accountId;
  state.superAdmin = session.superAdmin;
  state.mineIds = session.mine;
  localStorage.setItem(KEY, JSON.stringify(state));
  return result;
}
