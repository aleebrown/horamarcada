// ╔══════════════════════════════════════════════════════════╗
// ║  HORA MARCADA — Configuração do Banco de Dados           ║
// ║                                                          ║
// ║  EDITE APENAS ESTE ARQUIVO com suas credenciais          ║
// ║  do Firebase. Os outros arquivos não precisam mexer.     ║
// ╚══════════════════════════════════════════════════════════╝

// 1. Acesse: https://console.firebase.google.com
// 2. Crie um projeto → adicione um app Web
// 3. Copie as credenciais abaixo e cole aqui

const FIREBASE_CONFIG = {
  apiKey:            "COLE_AQUI",
  authDomain:        "COLE_AQUI.firebaseapp.com",
  projectId:         "COLE_AQUI",
  storageBucket:     "COLE_AQUI.appspot.com",
  messagingSenderId: "COLE_AQUI",
  appId:             "COLE_AQUI"
};

// ══════════════════════════════════════════════
//  NÃO EDITE ABAIXO DESTA LINHA
// ══════════════════════════════════════════════

const DB_KEY      = 'hm_v2';
const DB_COLL     = 'horamarcada';
const DB_DOC      = 'dados';
const CONFIGURED  = FIREBASE_CONFIG.apiKey !== 'COLE_AQUI';

let _db  = null;
let _ref = null;
let _onUpdate = null;
let _syncStatus = 'offline'; // 'online' | 'offline' | 'syncing'

// ── Inicializa Firebase e escuta mudanças em tempo real ──
function initDB(onUpdate) {
  _onUpdate = onUpdate;

  if (!CONFIGURED) {
    console.warn('[HM] Firebase não configurado — usando localStorage.');
    updSync('offline');
    return false;
  }

  try {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    _db  = firebase.firestore();
    _ref = _db.collection(DB_COLL).doc(DB_DOC);

    // Habilita persistência offline
    _db.enablePersistence({ synchronizeTabs: true }).catch(() => {});

    // Escuta mudanças em tempo real (qualquer dispositivo)
    _ref.onSnapshot(snap => {
      if (snap.exists) {
        const data = snap.data();
        localStorage.setItem(DB_KEY, JSON.stringify(data));
        if (_onUpdate) _onUpdate(data);
        updSync('online');
      }
    }, err => {
      console.error('[HM] Firestore error:', err);
      updSync('offline');
    });

    updSync('online');
    return true;
  } catch (e) {
    console.error('[HM] Firebase init error:', e);
    updSync('offline');
    return false;
  }
}

// ── Salva dados (local + nuvem) ──
async function saveDB(data) {
  // Salva local imediatamente
  localStorage.setItem(DB_KEY, JSON.stringify(data));
  updSync('syncing');

  if (!_ref) { updSync('offline'); return false; }

  try {
    await _ref.set(JSON.parse(JSON.stringify(data))); // deep clone para remover funções
    updSync('online');
    return true;
  } catch (e) {
    console.error('[HM] saveDB error:', e);
    updSync('offline');
    return false;
  }
}

// ── Carrega dados (nuvem preferida, localStorage fallback) ──
function loadDB() {
  try {
    const s = localStorage.getItem(DB_KEY);
    return s ? JSON.parse(s) : null;
  } catch (e) {
    return null;
  }
}

// ── Atualiza indicador de status de sincronização ──
function updSync(status) {
  _syncStatus = status;
  const dot = document.getElementById('syncDot');
  const lbl = document.getElementById('syncLbl');
  if (!dot || !lbl) return;

  const map = {
    online:  { color: '#34d399', text: 'Sincronizado ✓' },
    syncing: { color: '#fbbf24', text: 'Salvando...' },
    offline: { color: '#f87171', text: 'Offline' },
  };
  const s = map[status] || map.offline;
  dot.style.background = s.color;
  lbl.textContent = s.text;
  lbl.style.color = s.color;
}
