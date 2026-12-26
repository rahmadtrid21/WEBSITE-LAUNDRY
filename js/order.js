import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCpiMAhs8JMy9SC6TXIuEdEh4slqR-54iE",
  authDomain: "magpie-808b0.firebaseapp.com",
  projectId: "magpie-808b0",
  storageBucket: "magpie-808b0.firebasestorage.app",
  messagingSenderId: "318366220301",
  appId: "1:318366220301:web:3a081a9825e4471630d544"
};
const db = getFirestore(initializeApp(firebaseConfig));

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

const mini = () => picked().map(i => `<div class="kv"><span>${esc(i.n)} x ${i.q}</span><span>${rp(i.p * i.q)}</span></div>`).join('') || '<p class="mu">Belum ada layanan dipilih.</p>';
const sumBox = () => `<div><div id="sum">${mini()}</div><div class="mu">Perkiraan total</div><b id="tot">${rp(total())}</b></div>`;

function head(step) {
  const n = ['Layanan', 'Jadwal', 'Konfirmasi'];
  return `<div class="card"><h2>Order Laundry</h2><p class="mu">Pesanan akan dikonfirmasi oleh laundry.</p></div>
  <div class="stp">${n.map((t, i) => `<span class="${i + 1 < step ? 'dn' : i + 1 === step ? 'on' : ''}">${i + 1}. ${t}</span>`).join('')}</div>`;
}

function step1() {
  return head(1) + `<div class="card"><h3>Pilih Layanan</h3>
    ${SERVICES.map((s, i) => `
      <div class="svc">
        <div><b>${esc(s.n)}</b><span class="pr">${rp(s.p)} / ${esc(s.u)}</span> <span class="mu">· selesai ${esc(s.e)}</span></div>
        <div class="q"><button type="button" data-d="-1" data-i="${i}" aria-label="Kurangi">-</button><span id="q${i}">${cart[i] || 0}</span><button type="button" data-d="1" data-i="${i}" aria-label="Tambah">+</button></div>
      </div>`).join('')}
    <p class="mu" style="text-align:left;margin-top:8px">Jumlah Kg dihitung ulang saat cucian ditimbang, jadi total akhir bisa berbeda.</p>
    <div class="err" id="err"></div></div>
    <p class="mu"><a href="/lacak" style="color:var(--pr);font-weight:700;text-decoration:none">Sudah punya nota? Lacak cucian</a></p>
    <div class="dock"><div class="in">${sumBox()}<button class="btn" id="next" type="button">Lanjut</button></div></div>`;
}

function step2() {
  return head(2) + `<div class="card"><h3>Cucian diambil bagaimana?</h3>
    <div class="opts"><button type="button" class="opt ${f.mode === 'jemput' ? 'on' : ''}" data-mode="jemput">Dijemput</button><button type="button" class="opt ${f.mode === 'antar' ? 'on' : ''}" data-mode="antar">Antar sendiri</button></div>
    ${f.mode === 'jemput' ? `
      <label for="date">Tanggal jemput</label><select id="date" data-f="date">${OPEN_DAYS.map(d => `<option value="${dkey(d)}" ${f.date === dkey(d) ? 'selected' : ''}>${esc(dlabel(d))}</option>`).join('')}</select>
      <label for="slot">Jam jemput</label><select id="slot" data-f="slot">${slotsFor(f.date).map(s => `<option ${f.slot === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <label for="addr">Alamat penjemputan *</label><textarea id="addr" data-f="addr" maxlength="300">${esc(f.addr)}</textarea>` : `<p class="mu" style="text-align:left;margin-top:10px">Bawa cucian langsung ke toko. Nomor nota dikirim setelah pesanan dikonfirmasi.</p>`}
  </div>
  <div class="card"><h3>Data Pemesan</h3>
    <label for="cust">Nama *</label><input id="cust" data-f="cust" maxlength="100" autocomplete="name" value="${esc(f.cust)}">
    <label for="wa">No. WhatsApp *</label><input id="wa" data-f="wa" type="tel" inputmode="tel" maxlength="20" placeholder="08..." autocomplete="tel" value="${esc(f.wa)}">
    <label for="note">Catatan (opsional)</label><textarea id="note" data-f="note" maxlength="150" placeholder="Cth: tolong dipisah baju putih">${esc(f.note)}</textarea>
    <label class="cek"><input type="checkbox" id="rm" ${f.remember ? 'checked' : ''}> Ingat nama, nomor, dan alamat di HP ini</label>
    <div class="err" id="err"></div></div>
  <div class="dock"><div class="in">${sumBox()}<button class="btn alt" id="back" type="button">Kembali</button><button class="btn" id="next" type="button">Lanjut</button></div></div>`;
}

function step3() {
  const it = picked();
  return head(3) + `<div class="card"><h3>Periksa pesanan</h3>
    ${it.map(i => `<div class="kv"><span>${esc(i.n)} x ${i.q}</span><span>${rp(i.p * i.q)}</span></div>`).join('')}
    <div class="kv"><b>Perkiraan total</b><b>${rp(total())}</b></div></div>
  <div class="card"><h3>Pengambilan</h3>
    <div class="kv"><span class="mu">Cara</span><span>${esc(jadwal())}</span></div>
    ${f.mode === 'jemput' ? `<div class="kv"><span class="mu">Alamat</span><span style="text-align:right;max-width:60%">${esc(f.addr)}</span></div>` : ''}
    <div class="kv"><span class="mu">Nama</span><span>${esc(f.cust)}</span></div>
    <div class="kv"><span class="mu">WhatsApp</span><span>${esc(f.wa)}</span></div>
    ${f.note ? `<div class="kv"><span class="mu">Catatan</span><span style="text-align:right;max-width:60%">${esc(f.note)}</span></div>` : ''}
    <div class="err" id="err"></div></div>
  <div class="dock"><div class="in">${sumBox()}<button class="btn alt" id="back" type="button">Kembali</button><button class="btn" id="send" type="button">Kirim Pesanan</button></div></div>`;
}

function invalidView() {
  return `<div class="card"><h2>Link Tidak Valid</h2>
    <p class="mu">Link order ini tidak lengkap. Mohon minta link order yang benar dari laundry Anda.</p></div>`;
}

function doneView(no) {
  const lacak = '/lacak?nota=' + encodeURIComponent(no);
  return `<div class="card">
    <div class="ok">OK</div>
    <h2>Pesanan Terkirim</h2>
    <p class="mu">Simpan nomor nota ini untuk melacak status cucian:</p>
    <div class="nota" id="nn">${esc(no)}</div>
    <button class="btn alt" id="cp" type="button">Salin Nomor Nota</button>
    <a class="btn" href="${esc(lacak)}">Lacak Cucian</a>
    <p class="mu" style="margin-top:12px">Status berubah dari "Menunggu Konfirmasi" setelah laundry menerima pesanan Anda.</p>
  </div>`;
}

function show() {
  app.innerHTML = f.step === 1 ? step1() : f.step === 2 ? step2() : step3();
  window.scrollTo(0, 0);
}
function showErr(m) { const e = document.getElementById('err'); e.textContent = m; e.style.display = 'block'; e.scrollIntoView({ block: 'center' }); }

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
  const no = 'WEB-' + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + rnd(5);
  // Jadwal jemput ikut dicatat di kolom catatan agar terbaca oleh laundry tanpa mengubah struktur data.
  const note = [jadwal(), f.note.trim()].filter(Boolean).join(' | ').slice(0, 300);
  const order = {
    no, storeId: STORE, cust: f.cust.trim(), wa: f.wa.replace(/\D/g, ''),
    addr: f.mode === 'jemput' ? f.addr.trim() : 'Antar sendiri ke toko', note,
    st: 'Menunggu Konfirmasi', date: d.toISOString(), by: 'Web',
    items, total: items.reduce((a, i) => a + i.p * i.q, 0)
  };

  try {
    await setDoc(doc(db, 'orders', no), order);
    keep('cs_me', f.remember ? { cust: f.cust, wa: f.wa, addr: f.addr } : null);
    keep('cs_recent', [no, ...(load('cs_recent') || [])].slice(0, 3));
    app.innerHTML = doneView(no);
    document.getElementById('cp').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(no); document.getElementById('cp').textContent = 'Tersalin'; }
      catch (e) { document.getElementById('cp').textContent = 'Salin manual: ' + no; }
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
