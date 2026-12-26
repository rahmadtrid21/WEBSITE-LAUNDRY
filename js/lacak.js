import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCpiMAhs8JMy9SC6TXIuEdEh4slqR-54iE",
  authDomain: "magpie-808b0.firebaseapp.com",
  projectId: "magpie-808b0",
  storageBucket: "magpie-808b0.firebasestorage.app",
  messagingSenderId: "318366220301",
  appId: "1:318366220301:web:3a081a9825e4471630d544"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Tema terang / gelap
const THEME_KEY = 'cs_theme';
const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
};
const themeIcon = () => isDark()
  ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
  : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const themeBtn = document.getElementById('themeBtn');
function syncThemeBtn() {
  if (!themeBtn) return;
  themeBtn.innerHTML = themeIcon();
  themeBtn.title = isDark() ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
  themeBtn.setAttribute('aria-label', themeBtn.title);
}
try {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') document.documentElement.dataset.theme = saved;
} catch {}
syncThemeBtn();
if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch {}
    syncThemeBtn();
  });
}

const ST = ['Diterima', 'Dicuci', 'Selesai', 'Diambil'];
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => 'Rp ' + Math.round(+n || 0).toLocaleString('id-ID');
let unsub = null;

// Perkiraan selesai: jam dibaca dari nama layanan ("6 Jam"), atau ditebak dari kata kunci.
function jamLayanan(items) {
  let h = 0;
  items.forEach(i => {
    const n = String(i.n || ''), m = n.match(/(\d+)\s*jam/i);
    const x = m ? +m[1] : /express|ekspres|kilat/i.test(n) ? 6 : (/setrika/i.test(n) && !/cuci/i.test(n)) ? 24 : 48;
    if (x > h) h = x;
  });
  return h;
}

function render(data) {
  const SG = Array.isArray(data.stages) && data.stages.length >= 2 ? data.stages.slice(0, 12).map(String) : ST.slice();
  if (data.st !== 'Menunggu Konfirmasi' && !SG.includes(data.st)) SG.splice(Math.max(SG.length - 2, 1), 0, String(data.st));
  const currentStatusIndex = SG.indexOf(data.st);
  const pending = data.st === 'Menunggu Konfirmasi';
  const doneAll = currentStatusIndex === SG.length - 1 && !pending;

  document.getElementById('custName').textContent = data.cust || '';
  const dt = new Date(data.date);
  const tgl = isNaN(dt) ? '' : 'Tgl Order: ' + dt.toLocaleString('id-ID');
  document.getElementById('orderDate').textContent = (data.shopName ? data.shopName + ' · ' : '') + tgl;

  const pill = document.getElementById('stPill');
  pill.textContent = data.st || '-';
  pill.className = 'st-pill' + (pending ? ' wait' : (doneAll || data.st === 'Selesai') ? ' done' : '');

  const pct = pending ? 8 : currentStatusIndex >= 0 ? Math.round(((currentStatusIndex + 1) / SG.length) * 100) : 0;
  document.getElementById('progPct').textContent = pct + '%';
  const fill = document.getElementById('progFill');
  fill.style.width = pct + '%';
  fill.className = 'progress-fill' + (doneAll || data.st === 'Selesai' ? ' done' : '');

  const pendingHTML = pending
    ? `<div class="tl-item active"><div class="tl-dot"></div><span>Menunggu konfirmasi dari laundry</span></div>`
    : '';
  document.getElementById('timeline').innerHTML = pendingHTML + SG.map((status, index) => {
    const cls = index < currentStatusIndex ? 'done' : (index === currentStatusIndex ? 'active' : '');
    return `<div class="tl-item ${cls}"><div class="tl-dot"></div><span>${esc(status)}</span></div>`;
  }).join('');

  const etaEl = document.getElementById('eta');
  const its = Array.isArray(data.items) ? data.items : [];
  const fin = SG.indexOf('Selesai') >= 0 ? SG.indexOf('Selesai') : SG.length - 2;
  const hrs = jamLayanan(its);
  if (pending) {
    etaEl.style.display = 'block';
    etaEl.textContent = 'Perkiraan selesai dihitung setelah laundry mengonfirmasi pesanan.';
  } else if (hrs && !isNaN(dt) && currentStatusIndex >= 0 && currentStatusIndex < fin) {
    const t = new Date(dt.getTime() + hrs * 36e5);
    etaEl.style.display = 'block';
    etaEl.textContent = 'Perkiraan selesai: ' + t.toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '. Bisa lebih cepat atau lebih lama.';
  } else {
    etaEl.style.display = 'none';
  }

  const items = Array.isArray(data.items) ? data.items : [];
  document.getElementById('items').innerHTML = items.length
    ? items.map(i => `<div class="kv"><span>${esc(i.n)} × ${esc(i.q)}</span><span class="num">${rp(i.p * i.q)}</span></div>`).join('')
      + `<div class="kv"><b>Total${pending ? ' (perkiraan)' : ''}</b><b class="num">${rp(data.total)}</b></div>`
    : '';
}

const KEY = 'cs_recent';
const recent = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const store = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} };
function showRecent() {
  const l = recent();
  document.getElementById('recent').innerHTML = l.length
    ? l.map(n => `<button type="button" data-n="${esc(n)}">${esc(n)}</button>`).join('') + '<button type="button" data-clear>Hapus</button>'
    : '';
}
document.getElementById('recent').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('clear' in b.dataset) { store([]); return showRecent(); }
  document.getElementById('nota').value = b.dataset.n;
  window.lacak();
});
document.getElementById('share').addEventListener('click', async e => {
  const btn = e.currentTarget;
  const url = location.origin + location.pathname + '?nota=' + encodeURIComponent(document.getElementById('nota').value.trim().toUpperCase());
  try {
    await navigator.clipboard.writeText(url);
    btn.textContent = 'Link tersalin!';
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = 'Salin link lacak'; }, 2400);
  } catch {
    prompt('Salin link ini:', url);
  }
});
showRecent();

window.lacak = function () {
  const noNota = document.getElementById('nota').value.trim().toUpperCase();
  if (!noNota) return;

  const btn = document.getElementById('cekBtn');
  const resDiv = document.getElementById('result');
  const errDiv = document.getElementById('error');
  const emptyDiv = document.getElementById('empty');

  if (unsub) { unsub(); unsub = null; }
  resDiv.style.display = 'none';
  errDiv.style.display = 'none';
  emptyDiv.style.display = 'none';

  if (noNota.includes('/')) { errDiv.style.display = 'block'; return; }

  btn.disabled = true;
  btn.textContent = 'Mencari...';
  unsub = onSnapshot(doc(db, 'lacak', noNota), snap => {
    btn.disabled = false;
    btn.textContent = 'Cek Status';
    if (snap.exists()) {
      render(snap.data());
      store([noNota, ...recent().filter(n => n !== noNota)].slice(0, 3));
      showRecent();
      resDiv.style.display = 'block';
      errDiv.style.display = 'none';
      emptyDiv.style.display = 'none';
    } else {
      resDiv.style.display = 'none';
      errDiv.style.display = 'block';
      emptyDiv.style.display = 'none';
    }
  }, e => {
    console.error(e);
    btn.disabled = false;
    btn.textContent = 'Cek Status';
    emptyDiv.style.display = 'block';
    alert('Terjadi kesalahan koneksi. Coba lagi beberapa saat.');
  });
};

// Buka dari link WA: ?nota=XXXX langsung dicek otomatis
const qn = new URLSearchParams(location.search).get('nota');
if (qn) { document.getElementById('nota').value = qn; window.lacak(); }
