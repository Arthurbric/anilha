// Cópia na nuvem (opcional). O SDK do Firebase só é baixado depois que a pessoa conecta.
import { firebaseConfig as fileConfig } from './firebase-config.js';
import { records, merge } from './store.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1';
const KEY = 'anilha.firebase';
const listeners = new Set();
let fb = null;
let loading = null;
let running = false;
let again = false;
let timer = null;

export const status = { state: 'off', email: null, lastSync: null, error: null };
export const onStatus = (fn) => listeners.add(fn);
const set = (patch) => { Object.assign(status, patch); listeners.forEach((fn) => fn()); };

export function config() {
  if (fileConfig?.apiKey) return fileConfig;
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
export const configFromFile = () => !!fileConfig?.apiKey;

/** Lê o trecho copiado do console do Firebase, com ou sem o código em volta. */
export function parseConfig(text) {
  const out = {};
  for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) {
    const m = text.match(new RegExp(`["']?${k}["']?\\s*:\\s*["'\`]([^"'\`]+)["'\`]`));
    if (m) out[k] = m[1].trim();
  }
  const missing = ['apiKey', 'projectId', 'appId'].filter((k) => !out[k]);
  if (missing.length) throw new Error(`Não encontrei ${missing.join(', ')}. Copie o bloco firebaseConfig inteiro, com as chaves { }.`);
  return out;
}

export function saveConfig(cfg) { localStorage.setItem(KEY, JSON.stringify(cfg)); }

async function ready() {
  if (fb) return fb;
  loading ||= (async () => {
    const [app, auth, store] = await Promise.all([
      import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore-lite.js`),
    ]);
    const a = app.initializeApp(config());
    const au = auth.getAuth(a);
    const db = store.getFirestore(a);
    // Gancho usado só nos testes, para apontar para o emulador do Firebase.
    if (globalThis.__anilhaEmulator) globalThis.__anilhaEmulator({ auth, au, store, db });
    await au.authStateReady();
    fb = { auth, au, store, db };
    auth.onAuthStateChanged(au, (u) => {
      set({ state: u ? 'on' : 'login', email: u?.email || null, error: null });
      if (u) sync();
    });
    return fb;
  })().catch((e) => { loading = null; throw e; });
  return loading;
}

export async function start() {
  if (!config()) return set({ state: 'off' });
  set({ state: 'loading', error: null });
  try { await ready(); } catch (e) { set({ state: 'error', error: explain(e) }); }
}

export async function login(email, password, create) {
  const { auth, au } = await ready();
  try {
    await (create ? auth.createUserWithEmailAndPassword : auth.signInWithEmailAndPassword)(au, email, password);
  } catch (e) { throw new Error(explain(e)); }
}
export async function resetPassword(email) {
  const { auth, au } = await ready();
  try { await auth.sendPasswordResetEmail(au, email); } catch (e) { throw new Error(explain(e)); }
}
export async function logout() { const { auth, au } = await ready(); await auth.signOut(au); }

/** Sai da conta e esquece a configuração. Os treinos continuam no aparelho. */
export async function disconnect() {
  try { if (fb) await fb.auth.signOut(fb.au); } catch { /* sem rede: segue */ }
  localStorage.removeItem(KEY);
}

export function syncSoon() { clearTimeout(timer); timer = setTimeout(sync, 1200); }

export async function sync() {
  if (!fb?.au.currentUser) return;
  if (running) { again = true; return; }
  running = true;
  const { store, db, au } = fb;
  try {
    const col = store.collection(db, 'users', au.currentUser.uid, 'records');
    const snap = await store.getDocs(col);
    const remote = {};
    snap.forEach((d) => { remote[d.id] = d.data(); });
    const pulled = merge(Object.values(remote));
    const push = Object.values(records()).filter((r) => !(remote[r.id]?.updatedAt >= r.updatedAt));
    for (let i = 0; i < push.length; i += 400) {
      const batch = store.writeBatch(db);
      push.slice(i, i + 400).forEach((r) => batch.set(store.doc(col, r.id), JSON.parse(JSON.stringify(r))));
      await batch.commit();
    }
    set({ lastSync: Date.now(), error: null, pulled });
  } catch (e) {
    set({ error: explain(e) });
  } finally {
    running = false;
    if (again) { again = false; syncSoon(); }
  }
}

function explain(e) {
  const c = e?.code || '';
  const map = {
    'auth/invalid-credential': 'E-mail ou senha não conferem.',
    'auth/wrong-password': 'E-mail ou senha não conferem.',
    'auth/user-not-found': 'E-mail ou senha não conferem.',
    'auth/invalid-email': 'Esse e-mail não parece válido.',
    'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Toque em Entrar.',
    'auth/weak-password': 'Use uma senha com pelo menos 6 caracteres.',
    'auth/password-does-not-meet-requirements': 'A senha não atende às regras definidas no seu projeto.',
    'auth/operation-not-allowed': 'Falta ativar o login por e-mail e senha no Firebase (passo 2).',
    'auth/configuration-not-found': 'Falta ativar o Authentication no Firebase (passo 2).',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'A apiKey não é válida. Copie a configuração de novo.',
    'auth/network-request-failed': 'Sem conexão com o Firebase. Tente de novo com internet.',
    'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.',
    'permission-denied': 'O Firestore recusou o acesso. Publique as regras (passo 3).',
    'not-found': 'O banco de dados ainda não existe. Crie o Firestore (passo 3).',
    unavailable: 'Sem conexão com o Firebase. Seus treinos estão salvos no aparelho.',
  };
  if (map[c]) return map[c];
  if (!navigator.onLine || e instanceof TypeError) return 'Sem conexão com o Firebase. Seus treinos estão salvos no aparelho.';
  return `O Firebase respondeu com um erro (${c || e?.message || 'desconhecido'}).`;
}
