// Creates a test admin on the LOCAL emulators only (npm run emulators must be running).
// Email admin@example.com, password test-only-123. Never point this at a real project.
const AUTH = "http://127.0.0.1:9099";
const FIRESTORE = "http://127.0.0.1:8080";
const PROJECT = "demo-faa-preorder";
const email = "admin@example.com";
const password = "test-only-123";

const signUp = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, returnSecureToken: true }),
}).catch(() => null);
if (!signUp) {
  console.error("Emulators are not running. Start them with: npm run emulators");
  process.exit(1);
}
let { localId } = await signUp.json();
if (!localId) {
  // Already exists: sign in to get the uid.
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  localId = (await r.json()).localId;
}
// "Bearer owner" bypasses the rules, and only works on the emulator.
const res = await fetch(`${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents/admins/${localId}`, {
  method: "PATCH",
  headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
  body: JSON.stringify({ fields: { note: { stringValue: "emulator test admin" } } }),
});
if (!res.ok) throw new Error(`Could not create the admin doc: ${res.status}`);
console.log(`Test admin ready on the emulator: ${email} / ${password}`);
