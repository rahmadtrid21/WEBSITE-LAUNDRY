import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, doc, writeBatch } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCpiMAhs8JMy9SC6TXIuEdEh4slqR-54iE",
  authDomain: "magpie-808b0.firebaseapp.com",
  projectId: "magpie-808b0",
  storageBucket: "magpie-808b0.firebasestorage.app",
  messagingSenderId: "318366220301",
  appId: "1:318366220301:web:3a081a9825e4471630d544"
};
const db = getFirestore(initializeApp(firebaseConfig));

// Tema terang / gelap
const THEME_KEY = 'cs_theme';
const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
};
const themeIcon = () => isDark()
  ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
  : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const themeBtnHTML = () => `<button type="button" class="theme-btn" data-theme-toggle title="${isDark() ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}" aria-label="${isDark() ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}">${themeIcon()}</button>`;
try {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') document.documentElement.dataset.theme = saved;
} catch {}

// ===== DAFTAR LAYANAN =====
// Samakan dengan "Daftar Harga Layanan" di panel admin (menu Set).
// Nama layanan harus persis sama agar harga dicocokkan otomatis oleh admin.
const SERVICES = [
  { n: 'Cuci Komplit Reguler (Baju)', p: 7000,  u: 'Kg',  e: '48 Jam' },
  { n: 'Cuci Komplit Express (6 Jam)', p: 12000, u: 'Kg',  e: '6 Jam' },
  { n: 'Cuci Sprei & Bedcover',        p: 25000, u: 'Pcs', e: '48 Jam' },
  { n: 'Setrika Uap Saja',             p: 5000,  u: 'Kg',  e: '24 Jam' }
];
const SLOTS = ['08.00-11.00', '11.00-14.00', '14.00-17.00', '17.00-20.00'];

// ID toko diambil dari link: /order?toko=LND-1234
const STORE = (new URLSearchParams(location.search).get('toko') || '').trim().toUpperCase();
const STORE_OK = /^LND-[A-Z0-9]{3,12}$/.test(STORE);

const app = document.getElementById('app');
const cart = {};
const DAYS = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dlabel = d => d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
// Jam jemput yang sudah lewat tidak ditawarkan.
const slotsFor = k => k === dkey(new Date()) ? SLOTS.filter(s => parseInt(s.split('-')[1], 10) > new Date().getHours() + 1) : SLOTS;
const OPEN_DAYS = DAYS.filter(d => slotsFor(dkey(d)).length);
const f = { step: 1, mode: 'jemput', date: dkey(OPEN_DAYS[0]), slot: slotsFor(dkey(OPEN_DAYS[0]))[0], cust: '', wa: '', addr: '', note: '' };
let busy = false;
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const keep = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };
const me = load('cs_me');
if (me) Object.assign(f, { cust: me.cust || '', wa: me.wa || '', addr: me.addr || '', remember: true });

const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join(''); };
const total = () => SERVICES.reduce((a, s, i) => a + s.p * (cart[i] || 0), 0);
const picked = () => SERVICES.map((s, i) => ({ n: s.n, q: cart[i] || 0, p: s.p })).filter(x => x.q > 0);
const dayOf = k => DAYS.find(d => dkey(d) === k) || DAYS[0];
const jadwal = () => f.mode === 'jemput' ? 'Dijemput ' + dlabel(dayOf(f.date)) + ', ' + f.slot : 'Antar sendiri ke toko';

const mini = () => picked().map(i => `<div class="kv"><span>${esc(i.n)} × ${i.q}</span><span class="num">${rp(i.p * i.q)}</span></div>`).join('') || '<p class="mu" style="margin:0 0 8px">Belum ada layanan dipilih.</p>';
const sumBox = () => `<div><div id="sum">${mini()}</div><div class="mu">Perkiraan total</div><b id="tot">${rp(total())}</b></div>`;

function topBar(sub) {
  return `<header class="p-head">
    <div class="brand">
      <div class="brand-mark" aria-hidden="true"></div>
      <div><b>Order Laundry</b><span>${esc(sub)}</span></div>
    </div>
    ${themeBtnHTML()}
  </header>`;
}

function head(step) {
  const n = ['Layanan', 'Jadwal', 'Konfirmasi'];
  return topBar(STORE_OK ? 'Toko ' + STORE : 'Magpie Holdings') +
  `<div class="stp">${n.map((t, i) => `<span class="${i + 1 < step ? 'dn' : i + 1 === step ? 'on' : ''}">${i + 1}. ${t}</span>`).join('')}</div>`;
}

function step1() {
  return head(1) + `<div class="card step-anim"><h3>Pilih Layanan</h3>
    <div class="svc-list">
    ${SERVICES.map((s, i) => {
      const q = cart[i] || 0;
      return `
      <div class="svc ${q ? 'sel' : ''}" id="svc${i}">
        <div>
          <b>${esc(s.n)}</b>
          <div class="svc-sub"><span class="pr">${rp(s.p)} / ${esc(s.u)}</span><span class="eta-pill">${esc(s.e)}</span></div>
        </div>
        <div class="q">
          <button type="button" data-d="-1" data-i="${i}" aria-label="Kurangi">-</button>
          <span id="q${i}">${q}</span>
          <button type="button" data-d="1" data-i="${i}" aria-label="Tambah">+</button>
        </div>
      </div>`;
    }).join('')}
    </div>
    <p class="mu" style="margin:10px 0 0">Jumlah Kg dihitung ulang saat cucian ditimbang, jadi total akhir bisa berbeda.</p>
    <div class="err" id="err"></div></div>
    <p class="link-lacak"><a href="/lacak">Sudah punya nota? Lacak cucian →</a></p>
    <div class="dock"><div class="in">${sumBox()}<div class="dock-acts"><button class="btn" id="next" type="button">Lanjut</button></div></div></div>`;
}

function step2() {
  return head(2) + `<div class="step-anim"><div class="card"><h3>Cucian diambil bagaimana?</h3>
    <div class="opts">
      <button type="button" class="opt ${f.mode === 'jemput' ? 'on' : ''}" data-mode="jemput"><span>Dijemput</span><small>Kurir ke alamat Anda</small></button>
      <button type="button" class="opt ${f.mode === 'antar' ? 'on' : ''}" data-mode="antar"><span>Antar sendiri</span><small>Datang ke toko</small></button>
    </div>
    ${f.mode === 'jemput' ? `
      <label for="date">Tanggal jemput</label><select id="date" data-f="date">${OPEN_DAYS.map(d => `<option value="${dkey(d)}" ${f.date === dkey(d) ? 'selected' : ''}>${esc(dlabel(d))}</option>`).join('')}</select>
      <label for="slot">Jam jemput</label><select id="slot" data-f="slot">${slotsFor(f.date).map(s => `<option ${f.slot === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <label for="addr">Alamat penjemputan *</label><textarea id="addr" data-f="addr" maxlength="300" placeholder="Jalan, nomor rumah, patokan...">${esc(f.addr)}</textarea>`
      : `<p class="mu" style="margin:12px 0 0">Bawa cucian langsung ke toko. Nomor nota aktif setelah pesanan dikonfirmasi.</p>`}
  </div>
  <div class="card"><h3>Data Pemesan</h3>
    <label for="cust">Nama *</label><input id="cust" data-f="cust" maxlength="100" autocomplete="name" placeholder="Nama lengkap" value="${esc(f.cust)}">
    <label for="wa">No. WhatsApp *</label><input id="wa" data-f="wa" type="tel" inputmode="tel" maxlength="20" placeholder="08..." autocomplete="tel" value="${esc(f.wa)}">
    <label for="note">Catatan (opsional)</label><textarea id="note" data-f="note" maxlength="150" placeholder="Cth: tolong dipisah baju putih">${esc(f.note)}</textarea>
    <label class="cek"><input type="checkbox" id="rm" ${f.remember ? 'checked' : ''}> Ingat nama, nomor, dan alamat di HP ini</label>
    <div class="err" id="err"></div></div></div>
  <div class="dock"><div class="in">${sumBox()}<div class="dock-acts"><button class="btn alt" id="back" type="button">Kembali</button><button class="btn" id="next" type="button">Lanjut</button></div></div></div>`;
}

function step3() {
  const it = picked();
  return head(3) + `<div class="step-anim"><div class="card"><h3>Periksa pesanan</h3>
    ${it.map(i => `<div class="kv"><span>${esc(i.n)} × ${i.q}</span><span class="num">${rp(i.p * i.q)}</span></div>`).join('')}
    <div class="kv"><b>Perkiraan total</b><b class="num" style="color:var(--pr);font-size:18px">${rp(total())}</b></div></div>
  <div class="card"><h3>Pengambilan</h3>
    <div class="kv"><span class="mu">Cara</span><span>${esc(jadwal())}</span></div>
    ${f.mode === 'jemput' ? `<div class="kv"><span class="mu">Alamat</span><span style="text-align:right;max-width:60%">${esc(f.addr)}</span></div>` : ''}
    <div class="kv"><span class="mu">Nama</span><span>${esc(f.cust)}</span></div>
    <div class="kv"><span class="mu">WhatsApp</span><span class="num">${esc(f.wa)}</span></div>
    ${f.note ? `<div class="kv"><span class="mu">Catatan</span><span style="text-align:right;max-width:60%">${esc(f.note)}</span></div>` : ''}
    <div class="err" id="err"></div></div></div>
  <div class="dock"><div class="in">${sumBox()}<div class="dock-acts"><button class="btn alt" id="back" type="button">Kembali</button><button class="btn" id="send" type="button">Kirim Pesanan</button></div></div></div>`;
}

function invalidView() {
  return topBar('Magpie Holdings') + `<div class="card done-card">
    <h2>Link Tidak Valid</h2>
    <p class="mu">Link order ini tidak lengkap. Mohon minta link order yang benar dari laundry Anda.</p>
    <a class="btn alt" href="/lacak" style="margin-top:12px">Lacak Cucian</a>
  </div>`;
}

function doneView(no) {
  const lacak = '/lacak?nota=' + encodeURIComponent(no);
  return topBar('Toko ' + STORE) + `<div class="card done-card step-anim">
    <div class="ok-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg></div>
    <h2>Pesanan Terkirim</h2>
    <p class="mu">Simpan nomor nota ini untuk melacak status cucian Anda:</p>
    <div class="nota" id="nn">${esc(no)}</div>
    <button class="btn alt" id="cp" type="button">Salin Nomor Nota</button>
    <a class="btn" href="${esc(lacak)}">Lacak Cucian</a>
    <button class="btn alt" id="again" type="button">Buat Pesanan Baru</button>
    <p class="mu" style="margin:14px 0 0">Status berubah dari "Menunggu Konfirmasi" setelah laundry menerima pesanan Anda.</p>
  </div>`;
}

function show() {
  app.innerHTML = f.step === 1 ? step1() : f.step === 2 ? step2() : step3();
  window.scrollTo(0, 0);
}
function showErr(m) {
  const e = document.getElementById('err');
  e.textContent = m;
  e.style.display = 'block';
  e.scrollIntoView({ block: 'center' });
}

function validate2() {
  const wa = f.wa.replace(/\D/g, '');
  if (f.mode === 'jemput' && !f.addr.trim()) return 'Alamat penjemputan wajib diisi.';
  if (!f.cust.trim()) return 'Nama wajib diisi.';
  if (wa.length < 9 || wa.length > 15 || !/^(0|62)/.test(wa)) return 'Nomor WhatsApp tidak valid (contoh: 08123456789).';
  return '';
}

async function submit() {
  if (busy) return;
  const items = picked();
  if (!items.length) { f.step = 1; show(); return; }
  busy = true;
  const btn = document.getElementById('send');
  btn.disabled = true; btn.textContent = 'Mengirim...';

  const d = new Date();
  const no = 'WEB-' + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + rnd(10);
  const note = [jadwal(), f.note.trim()].filter(Boolean).join(' | ').slice(0, 300);
  const order = {
    no, storeId: STORE, cust: f.cust.trim(), wa: f.wa.replace(/\D/g, ''),
    addr: f.mode === 'jemput' ? f.addr.trim() : 'Antar sendiri ke toko', note,
    st: 'Menunggu Konfirmasi', date: d.toISOString(), by: 'Web',
    items, total: items.reduce((a, i) => a + i.p * i.q, 0)
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', no), order);
    batch.set(doc(db, 'lacak', no), { no, storeId: STORE, cust: order.cust.split(/\s+/)[0].slice(0, 40), st: order.st, date: order.date, shopName: '', items: order.items, total: order.total });
    await batch.commit();
    keep('cs_me', f.remember ? { cust: f.cust, wa: f.wa, addr: f.addr } : null);
    keep('cs_recent', [no, ...(load('cs_recent') || [])].slice(0, 3));
    app.innerHTML = doneView(no);
    document.getElementById('cp').addEventListener('click', async e => {
      const b = e.currentTarget;
      try {
        await navigator.clipboard.writeText(no);
        b.textContent = 'Nomor nota tersalin!';
        clearTimeout(b._t);
        b._t = setTimeout(() => { b.textContent = 'Salin Nomor Nota'; }, 2400);
      } catch {
        b.textContent = 'Salin manual: ' + no;
      }
    });
    document.getElementById('again').addEventListener('click', () => {
      Object.keys(cart).forEach(k => delete cart[k]);
      f.step = 1; f.note = '';
      show();
    });
    window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    showErr('Gagal mengirim pesanan. Periksa koneksi, atau layanan order online toko ini sedang tidak aktif.');
    btn.disabled = false; btn.textContent = 'Kirim Pesanan';
  } finally {
    busy = false;
  }
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-theme-toggle]');
  if (!t) return;
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, next); } catch {}
  document.querySelectorAll('[data-theme-toggle]').forEach(b => {
    b.innerHTML = themeIcon();
    b.title = isDark() ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
    b.setAttribute('aria-label', b.title);
  });
});

if (!STORE_OK) {
  app.innerHTML = invalidView();
} else {
  show();
  app.addEventListener('input', e => { const k = e.target.dataset.f; if (k) f[k] = e.target.value; });
  app.addEventListener('change', e => {
    if (e.target.id === 'rm') { f.remember = e.target.checked; if (!f.remember) keep('cs_me', null); return; }
    const k = e.target.dataset.f;
    if (!k) return;
    f[k] = e.target.value;
    if (k === 'date') { if (!slotsFor(f.date).includes(f.slot)) f.slot = slotsFor(f.date)[0]; app.innerHTML = step2(); }
  });
  app.addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (b) {
      const i = +b.dataset.i;
      cart[i] = Math.min(99, Math.max(0, (cart[i] || 0) + (+b.dataset.d)));
      document.getElementById('q' + i).textContent = cart[i];
      const row = document.getElementById('svc' + i);
      if (row) row.classList.toggle('sel', cart[i] > 0);
      document.getElementById('tot').textContent = rp(total());
      document.getElementById('sum').innerHTML = mini();
      return;
    }
    const m = e.target.closest('button[data-mode]');
    if (m) { f.mode = m.dataset.mode; show(); return; }
    const id = e.target.id;
    if (id === 'back') { f.step--; show(); }
    else if (id === 'next') {
      if (f.step === 1) {
        if (!picked().length) return showErr('Pilih minimal satu layanan.');
        f.step = 2; show();
      } else if (f.step === 2) {
        const msg = validate2();
        if (msg) return showErr(msg);
        f.step = 3; show();
      }
    } else if (id === 'send') submit();
  });
}
