let S,U=null,tab='dash',auth='land',cart={},res=null;
window.tab = tab; // ekspos ke global
const KEY='cleansync_v1_cloud'; 
const SV=[{n:'Cuci Komplit Reguler (Baju)',p:7000,u:'Kg',e:'48 Jam'},{n:'Cuci Komplit Express (6 Jam)',p:12000,u:'Kg',e:'6 Jam'},{n:'Cuci Sprei & Bedcover',p:25000,u:'Pcs',e:'48 Jam'},{n:'Setrika Uap Saja',p:5000,u:'Kg',e:'24 Jam'}];
const ST=['Diterima','Dicuci','Selesai','Diambil'];
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.stores){S={stores:{},sess:null}}
delete S.stores['LND-DEMO'];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){};simpanCloud()};
const $=id=>document.getElementById(id),v=id=>($(id)?.value||'').trim();
const rp=n=>'Rp '+Math.round(n).toLocaleString('id-ID');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return Array.from(a,x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')};
const orderUrl=()=>(location.origin.startsWith('http')?location.origin:'https://magpie-808b0.web.app')+'/order?toko='+encodeURIComponent(U.store);
function copyOl(){const i=$('ol');i.select();const ok=()=>toast('Link order disalin');(navigator.clipboard?navigator.clipboard.writeText(i.value).then(ok,()=>{document.execCommand('copy');ok()}):(document.execCommand('copy'),ok()))}
const lacakUrl=no=>(location.origin.startsWith('http')?location.origin:'https://magpie-808b0.web.app')+'/lacak?nota='+encodeURIComponent(no);
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',3200)}
const ST_=()=>S.stores[S.sess.store];
if(S.sess&&S.stores[S.sess.store])U=S.sess;else S.sess=null;

// ===== TEMA TERANG / GELAP =====
const THEME_KEY='cs_theme';
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches};
function applyTheme(t){if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;try{localStorage.setItem(THEME_KEY,t)}catch(e){}}else{delete document.documentElement.dataset.theme;try{localStorage.removeItem(THEME_KEY)}catch(e){}}}
(()=>{try{const t=localStorage.getItem(THEME_KEY);if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}})();
function toggleTheme(){applyTheme(isDark()?'light':'dark');document.querySelectorAll('.theme-btn').forEach(b=>{b.innerHTML=themeIcon();b.title=isDark()?'Ganti ke mode terang':'Ganti ke mode gelap';b.setAttribute('aria-label',b.title)})}
const themeIcon=()=>isDark()?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const themeBtn=()=>`<button type="button" class="theme-btn" onclick="toggleTheme()" title="${isDark()?'Ganti ke mode terang':'Ganti ke mode gelap'}" aria-label="${isDark()?'Ganti ke mode terang':'Ganti ke mode gelap'}">${themeIcon()}</button>`;
const stClass=st=>{const s=String(st||'').toLowerCase();return s.includes('menunggu')?'st-baru':s==='diterima'?'st-diterima':s==='selesai'?'st-selesai':s==='diambil'?'st-diambil':'st-proses'};
const shortRp=n=>{const a=Math.abs(n);if(a>=1e6)return(n<0?'-':'')+(a/1e6).toFixed(a>=1e7?0:1).replace('.',',')+'jt';if(a>=1e3)return(n<0?'-':'')+Math.round(a/1e3)+'rb';return String(Math.round(n))};
const greetWord=()=>{const h=new Date().getHours();return h<11?'Selamat pagi':h<15?'Selamat siang':h<18?'Selamat sore':'Selamat malam'};

// ===== AKSES: demo (landing) -> uji coba -> penuh. Status disimpan di Firestore (toko/{id}.plan), hanya admin yang bisa mengubah =====
const ADMIN_WA='83890241755', HARGA='Rp 150.000 / bulan', HARGA_N=150000, HARGA_PUTUS='Rp 400.000', HARGA_PUTUS_N=400000, REK='', TRIAL_HARI=7, TRIAL_MAX=15;
let PL=null, ADMIN=false;
const pAkt=()=>!!PL&&PL.end>Date.now()&&(PL.s==='trial'||PL.s==='full');
const pFull=()=>pAkt()&&PL.s==='full';
const sisa=()=>Math.max(0,Math.ceil((PL.end-Date.now())/864e5));
const bacaPlan=r=>{const p=r.exists()?r.data().plan:null,e=p&&p.end,t=e?(e.toDate?e.toDate().getTime():new Date(e).getTime()):NaN;return t?{s:p.s,end:t,lt:!!p.lt}:{s:'none',end:0}};
// Pantau perubahan paket secara langsung, jadi tidak perlu muat ulang setelah diubah admin
let planStop=null,planId=null;
function stopPlan(){if(planStop)planStop();planStop=planId=null}
function pantauPlan(){
 if(!U||!window.onSnapshot||planId===U.store)return;stopPlan();const id=planId=U.store;
 planStop=window.onSnapshot(window.FB.doc(window.db,'toko',id),r=>{
  if(!U||U.store!==id||r.metadata.fromCache)return;const n=bacaPlan(r);if(JSON.stringify(n)===JSON.stringify(PL))return;
  PL=n;if(U.role==='owner'){ST_().planC=PL;save()}render()},e=>{console.error(e);planId=null})}
async function loadPlan(){try{const{doc,getDoc}=window.FB;const r=await getDoc(doc(window.db,'toko',U.store));PL=bacaPlan(r);console.log('Paket',U.store,JSON.stringify(r.data()&&r.data().plan),PL,'cache:',r.metadata.fromCache);ST_().planC=PL;save()}catch(e){console.error(e);const c=ST_()&&ST_().planC;PL=c&&c.end>Date.now()?c:{s:'err',end:0,msg:String(e.code||e.message)}}
 pantauPlan()}
let cloudReady=false;
async function simpanCloud(){
 if(!cloudReady||!U||!window.db||!window.FB)return;
 try{
  const s=ST_();
  const data={pay:s.pay||{},exp:s.exp||[]};
  if(U.role==='owner')Object.assign(data,{name:s.name,addr:s.addr,wa:s.wa,qris:s.qris,services:s.services,stages:s.stages||ST,seq:s.seq});
  await window.FB.setDoc(window.FB.doc(window.db,'toko',U.store),data,{merge:true});
 }catch(e){console.error('Simpan cloud gagal',e)}
}
// Salinan publik tanpa WA/alamat untuk halaman lacak
const publik=o=>({no:o.no,storeId:o.storeId,cust:String(o.cust||'').trim().split(/\s+/)[0].slice(0,40),st:o.st,date:o.date,shopName:String(o.shopName||''),items:o.items||[],total:+o.total||0,...(o.stages?{stages:o.stages}:{})});
async function syncLacak(no){try{const{doc,getDoc,setDoc}=window.FB,r=await getDoc(doc(window.db,'orders',no));if(r.exists())await setDoc(doc(window.db,'lacak',no),publik(r.data()));return true}catch(e){console.error('Sync lacak gagal',no,e);return false}}
async function loadCloud(){
 if(!U||!window.db||!window.FB)return;
 try{
  const{doc,getDoc,collection,query,where,limit,getDocs}=window.FB;
  const s=ST_();
   if(!s.pay||typeof s.pay!=='object')s.pay={};
   if(!Array.isArray(s.exp))s.exp=[];
   const r=await getDoc(doc(window.db,'toko',U.store));
  if(r.exists()){
   const d=r.data()||{};
   if(Array.isArray(d.services)&&d.services.length)s.services=d.services;
   if(Array.isArray(d.stages)&&d.stages.length)s.stages=d.stages;
   if(d.pay&&typeof d.pay==='object')s.pay={...(s.pay||{}),...d.pay};
   if(Array.isArray(d.exp))s.exp=d.exp;
   if(typeof d.seq==='number')s.seq=d.seq;
   if(typeof d.name==='string')s.name=d.name;
   if(typeof d.addr==='string')s.addr=d.addr;
   if(typeof d.wa==='string')s.wa=d.wa;
   if(typeof d.qris==='string')s.qris=d.qris;
  }
  const q=await getDocs(query(collection(window.db,'orders'),where('storeId','==',U.store),limit(500)));
  const cloud=q.docs.map(d=>d.data()).filter(o=>o&&typeof o.no==='string'&&o.st!=='Menunggu Konfirmasi');
  let maxSeq=typeof s.seq==='number'?s.seq:0;
  cloud.forEach(o=>{const m=String(o.no||'').match(/^TRX-\d{6}-(\d{3})-/);if(m)maxSeq=Math.max(maxSeq,+m[1])});
  if(maxSeq>s.seq)s.seq=maxSeq;
  const map=new Map();
  s.orders.forEach(o=>{if(o&&o.no&&o.st!=='Menunggu Konfirmasi')map.set(o.no,o)});
  cloud.forEach(o=>{const l=map.get(o.no);map.set(o.no,{...l,...o,...(l&&l.kasAt?{items:l.items,total:l.total}:{})})});
  s.orders=Array.from(map.values()).sort((a,b)=>new Date(b.date)-new Date(a.date));
  cloudReady=true;save();
  const k='cs_lacak_'+U.store;
  if(U.role==='owner'&&!localStorage.getItem(k))(async()=>{let ok=true;for(const d of q.docs)ok=await syncLacak(d.id)&&ok;if(ok)localStorage.setItem(k,'1')})();
 }catch(e){console.error('Load cloud gagal',e);cloudReady=false}
}
async function cekAdmin(){ADMIN=false;if(U&&U.role==='owner')migrasiStaff();const c=window.AU&&AU.auth.currentUser;if(!c)return;try{const{doc,getDoc}=window.FB;ADMIN=(await getDoc(doc(window.db,'admins',c.uid))).exists()}catch(e){}}
async function masuk(id,m){S.sess=U={store:id,u:m.u,name:m.name,role:m.role};cloudReady=false;save();tab='dash';window.tab='dash';PL=null;await loadPlan();await cekAdmin();await loadCloud();render()}
async function boot(){if(!U)return;try{await AU.auth.authStateReady()}catch(e){}
 const c=AU.auth.currentUser;
 if(!c){logout();return}
 // Sesi Firebase dipakai bersama semua tab: pastikan akunnya sama dengan sesi aplikasi
 const em=U.role==='owner'?String(U.u):stEmail(U.u,U.store);
 if(String(c.email).toLowerCase()!==em.toLowerCase()){const x=c.email;logout();toast('Browser ini sedang masuk sebagai '+x+'. Silakan masuk lagi.');return}
 await loadPlan();await cekAdmin();await loadCloud();render()}
addEventListener('fbready',boot);
function waLink(paket){const t=paket==='putus'?`Halo, saya mau berlangganan CleanSync paket PUTUS (${HARGA_PUTUS}, sekali bayar). ID Toko: ${U?U.store:'-'}`:paket==='bulanan'?`Halo, saya mau berlangganan CleanSync paket BULANAN (${HARGA}). ID Toko: ${U?U.store:'-'}`:`Halo, saya mau berlangganan CleanSync. ID Toko: ${U?U.store:'-'}`;return `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(t)}`}
const pFmt=n=>'Rp '+Math.round(n).toLocaleString('id-ID');
const tglP=t=>new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
function paketCards(){return `<div class="card" style="margin:0 0 10px"><div class="row" style="border:0;padding:0"><div><b>Bulanan</b><div class="pr">${HARGA}</div><div class="mu">Ditagih tiap bulan. Berhenti kapan saja.</div></div><button class="b sm" style="margin:0" onclick="tagihan('bulanan')">Pilih</button></div></div>
<div class="card" style="margin:0 0 10px"><div class="row" style="border:0;padding:0"><div><b>Putus</b> <span class="tag">Sekali bayar</span><div class="pr">${HARGA_PUTUS}</div><div class="mu">Bayar sekali, aktif selamanya, tanpa tagihan lagi.</div></div><button class="b sm" style="margin:0" onclick="tagihan('putus')">Pilih</button></div></div>`}
function upg(){if(PL&&PL.lt)return;M(`<h3>Akses Penuh</h3><p class="mu">Nota tanpa batas, order online pelanggan, pesanan web, dan arsip kas. Pilih paket:</p>${paketCards()}<button class="b lt" onclick="closeM()">Nanti</button>`)}
function tagihan(paket){
 if(!U)return;const putus=paket==='putus',jml=putus?HARGA_PUTUS_N:HARGA_N,now=Date.now();
 const due=(!putus&&PL&&PL.s==='full'&&PL.end>now)?PL.end:now+3*864e5;
 const no='INV-'+U.store+'-'+new Date(now).toISOString().slice(2,10).replace(/-/g,'');
 const ln=putus?['Paket','Putus (sekali bayar, selamanya)']:['Paket','Bulanan (30 hari)'];
 M(`<h3>Tagihan</h3><div class="mu">${esc(no)}</div>
 <div class="kv"><span>Toko</span><b>${esc(ST_().name)} (${esc(U.store)})</b></div>
 <div class="kv"><span>${ln[0]}</span><b>${ln[1]}</b></div>
 <div class="kv"><span>Jatuh tempo</span><b>${tglP(due)}</b></div>
 <div class="kv"><span>Total tagihan</span><b class="num" style="font-size:20px;color:var(--pr)">${pFmt(jml)}</b></div>
 ${REK?`<div class="hint"><b>Cara bayar</b><br>${esc(REK)}</div>`:''}
 <div class="hint">${putus?'Setelah pembayaran dikonfirmasi, akses penuh aktif selamanya dan Anda tidak akan menerima tagihan lagi.':'Setelah pembayaran dikonfirmasi, akses penuh aktif 30 hari. Tagihan berikutnya muncul 7 hari sebelum masa aktif habis.'}</div>
 <a class="b" style="display:block;text-align:center;padding:11px;text-decoration:none" href="${waLink(paket)}" target="_blank" rel="noopener">Bayar &amp; Konfirmasi via WhatsApp</a>
 <button class="b lt" onclick="upg()">Kembali</button>`)}
function banner(){if(!PL)return '';if(PL.lt)return '';if(PL.s==='full')return sisa()<=7?`<div class="hint">Langganan berakhir ${sisa()} hari lagi. <a href="#" onclick="tagihan('bulanan');return false" style="color:var(--pr);font-weight:700">Lihat tagihan</a></div>`:'';
 return `<div class="hint"><b>Uji coba</b> · sisa ${sisa()} hari · maks ${TRIAL_MAX} nota. <a href="#" onclick="upg();return false" style="color:var(--pr);font-weight:700">Berlangganan</a></div>`}
const lockCard=n=>`<div class="card" style="text-align:center"><h3>${n}</h3><p class="mu">Fitur ini khusus akses penuh.</p><button class="b" onclick="upg()">Lihat Paket</button></div>`;
function paywall(){return `<div class="au"><div class="card" style="margin-top:8vh"><h2 style="text-align:center">${PL&&PL.s==='full'?'Langganan berakhir':'Masa uji coba berakhir'}</h2><p class="mu" style="text-align:center">Data Anda aman. Pilih paket untuk membuka kembali seluruh fitur.</p><p class="mu" style="text-align:center">Toko ${esc(U.store)} · ${esc(window.AU&&AU.auth.currentUser?AU.auth.currentUser.email:'-')}</p>${paketCards()}<button class="b lt" onclick="logout()">Keluar</button></div></div>`}
async function admLoad(){try{const{collection,getDocs,query,limit}=window.FB;const r=await getDocs(query(collection(window.db,'toko'),limit(200)));window.admList=r.docs.map(d=>({id:d.id,...d.data()}))}catch(e){console.error(e);window.admList=[];toast('Gagal memuat toko')}render()}
function admin(){if(!window.admList){admLoad();return '<p class="mu">Memuat...</p>'}
 return `<h2>Admin Langganan</h2>${window.admList.map(t=>{const p=t.plan||{s:'none'},e=p.end?p.end.toDate().toLocaleDateString('id-ID'):'-';return `<div class="card"><div class="row" style="border:0"><div><b>${esc(t.name)}</b><div class="mu">${esc(t.id)} · ${esc(t.email)}</div></div><span class="tag">${p.lt?'putus':esc(p.s)}</span></div><div class="mu">${p.lt?'Aktif selamanya (paket putus)':'Berlaku s/d '+e}</div><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">${p.lt?'':`<button class="b sm" style="margin:0" data-id="${esc(t.id)}" onclick="setPlan(this.dataset.id,30)">Bulanan +30 hari</button><button class="b dk sm" style="margin:0" data-id="${esc(t.id)}" onclick="setPlan(this.dataset.id,'lt')">Putus (selamanya)</button>`}<button class="b lt sm" style="margin:0" data-id="${esc(t.id)}" onclick="setPlan(this.dataset.id,0)">Cabut</button></div></div>`}).join('')}`}
async function setPlan(id,d){const t=window.admList.find(x=>x.id===id);if(!t)return;
 const base=Math.max(Date.now(),t.plan&&t.plan.end?t.plan.end.toDate().getTime():0);
 const plan=d==='lt'?{s:'full',lt:true,end:new Date('2099-12-31T00:00:00Z')}:d?{s:'full',end:new Date(base+d*864e5)}:{s:'none',end:new Date(0)};
 try{await window.FB.updateDoc(window.FB.doc(window.db,'toko',id),{plan});toast('Akses diperbarui');if(U&&id===U.store)await loadPlan();window.admList=null;render()}catch(e){console.error(e);toast('Gagal memperbarui akses')}}

const stEmail=(u,sid)=>u.toLowerCase().replace(/[^a-z0-9._-]/g,'')+'@'+sid.toLowerCase()+'.magpie-staff.app';
async function loginStaff(sid,u,p){
 if(!sid||!u||!p)return toast('Lengkapi ID Toko, username, dan password');
 if(!window.AU)return toast('Koneksi belum siap, coba lagi.');
 try{const{doc,getDoc}=window.FB,c=await AU.signin(AU.auth,stEmail(u,sid),p),pu=await getDoc(doc(window.db,'pengguna',c.user.uid));
  if(!pu.exists()||pu.data().store!==sid||!(await getDoc(doc(window.db,'toko',sid,'staff',c.user.uid))).exists())throw new Error('no-access');
  if(!S.stores[sid]){const d=(await getDoc(doc(window.db,'toko',sid))).data()||{};
   S.stores[sid]={name:d.name||sid,addr:d.addr||'',wa:d.wa||'',qris:d.qris||'',users:[],services:SV.slice(),orders:[],exp:[],pay:{},seq:0}}
  const st=S.stores[sid];let m=st.users.find(x=>x.u.toLowerCase()===u.toLowerCase()&&x.role==='staff');
  if(!m){m={u,name:u,role:'staff',cloud:true};st.users.push(m)}
  await masuk(sid,m)}
 catch(e){console.error(e);try{await AU.out(AU.auth)}catch(_){}toast('Username, password, atau ID Toko salah')}}
// karyawan lama (password polos di perangkat) otomatis dibuatkan akun Firebase saat owner login
async function migrasiStaff(){
 if(migrasiStaff._b||!U||U.role!=='owner')return;migrasiStaff._b=true;
 try{const s=ST_();let n=0;
  const{doc,getDoc,setDoc}=window.FB,tr=doc(window.db,'toko',U.store);
  if(!((await getDoc(tr)).data()||{}).staffMig){let m=0;for(const x of s.users)if(x.role==='staff'&&x.uid){await setDoc(doc(window.db,'toko',U.store,'staff',x.uid),{u:x.u});m++}if(m)await setDoc(tr,{staffMig:true},{merge:true})}
  for(const x of s.users){if(x.role!=='staff'||x.cloud)continue;
   if(!x.p||x.p.length<6||!/^[a-z0-9._-]{3,20}$/i.test(x.u))continue;
   try{const uid=await AU.mk(stEmail(x.u,U.store),x.p);await window.FB.setDoc(window.FB.doc(window.db,'pengguna',uid),{store:U.store,role:'staff'});await setDoc(doc(window.db,'toko',U.store,'staff',uid),{u:x.u});x.uid=uid;x.cloud=true;delete x.p;n++}catch(e){console.error(e)}}
  if(n){save();toast(n+' akun karyawan diaktifkan di cloud');render()}}
 finally{migrasiStaff._b=false}}
function login(){
 const role=v('role'),u=v('un'),p=v('pw');
 if(role==='owner')return loginOwner(u,p);
 return loginStaff(v('sid').toUpperCase(),u,p)}
async function loginOwner(em,pw){
 if(!window.AU)return toast('Koneksi belum siap, coba lagi.');
 try{const{doc,getDoc}=window.FB,c=await AU.signin(AU.auth,em,pw),pu=await getDoc(doc(window.db,'pengguna',c.user.uid));
  if(!pu.exists())throw new Error('no-user');const id=pu.data().store,d=(await getDoc(doc(window.db,'toko',id))).data();
  if(!d||d.ownerUid!==c.user.uid)throw new Error('not-owner');
  if(!S.stores[id])S.stores[id]={name:d.name,addr:d.addr||'',wa:d.wa||'',qris:'',users:[],services:SV.slice(),orders:[],exp:[],seq:0};
  const s=S.stores[id];if(!s.users.some(x=>x.role==='owner'))s.users.unshift({u:em,p:'',name:d.name,role:'owner'});
  const o=s.users.find(x=>x.role==='owner');await masuk(id,o)}
 catch(e){console.error(e);try{await AU.out(AU.auth)}catch(_){}toast('Email atau password salah')}}
async function reg(){let cu=null;
 const f={shop:v('rs'),addr:v('ra'),name:v('rn'),wa:v('rw'),em:v('ru'),pw:v('rp')};
 if(Object.values(f).some(x=>!x))return toast('Lengkapi semua kolom bertanda *');
 if(!/^\S+@\S+\.\S+$/.test(f.em))return toast('Email tidak valid');
 if(f.pw.length<8)return toast('Password minimal 8 karakter');
 if(!window.AU)return toast('Koneksi belum siap, coba lagi.');
 $('app').innerHTML='<div class="card" style="margin-top:30vh;text-align:center"><h3>Mendaftarkan Akun...</h3><p class="mu">Mohon tunggu</p></div>';
 try{const{doc,setDoc}=window.FB,c=await AU.create(AU.auth,f.em,f.pw),_u=(cu=c.user),id='LND-'+rnd(6);
  await setDoc(doc(window.db,'toko',id),{ownerUid:c.user.uid,name:f.shop,addr:f.addr,wa:f.wa,email:f.em,plan:{s:'trial',end:new Date(Date.now()+TRIAL_HARI*864e5)},createdAt:new Date()});
  await setDoc(doc(window.db,'pengguna',c.user.uid),{store:id});
  const o={u:f.em,p:'',name:f.name,role:'owner'};
  S.stores[id]={name:f.shop,addr:f.addr,wa:f.wa,qris:'',users:[o],services:SV.slice(),orders:[],exp:[],seq:0};save();
  await masuk(id,o);M(`<h3>Selamat datang!</h3><p>Uji coba ${TRIAL_HARI} hari dimulai. ID Toko Anda:</p><h2 style="color:var(--pr)">${id}</h2><p class="mu">Berikan ID ini ke karyawan.</p><button class="b" onclick="closeM()">OK</button>`)}
 catch(e){console.error(e);try{if(cu&&e.code!=='auth/email-already-in-use')await cu.delete()}catch(_){}auth='up';render();toast(e.code==='auth/email-already-in-use'?'Email sudah terdaftar':'Gagal mendaftar: '+(e.code||e.message||'tidak diketahui'))}}
function logout(){stopPlan();window.kasLoaded=0;window.kasHist=null;window.admList=null;PL=null;ADMIN=false;cloudReady=false;window.notaCloud=[];notaSync._t=0;notaSync._sig='';notaQ='';notaPiu=false;try{AU.out(AU.auth)}catch(e){}S.sess=U=null;cart={};auth='land';save();render()}


const MARK='<i>M</i>';
const mk=(t,b)=>`<div class="card" style="pointer-events:none;user-select:none;margin:0" aria-hidden="true"><div class="eyebrow">${t}</div>${b}</div>`;
const MOCK=[
 mk('Dashboard','<div class="big">Rp 1.482.000</div><div class="bars" style="height:70px">'+[40,65,50,80,60,95].map(h=>`<div class="col"><div class="bar" style="height:${h}%"></div></div>`).join('')+'</div>'),
 mk('Kasir','<div class="row"><b>Cuci Komplit Reguler</b><span class="pr">Rp 7.000/Kg</span></div><div class="row"><b>Cuci Sprei &amp; Bedcover</b><span class="pr">Rp 25.000/Pcs</span></div><div class="row"><b>Total</b><b class="pr">Rp 39.000</b></div>'),
 mk('Lacak Cucian','<div class="row"><span style="color:var(--pr)">Diterima</span><span class="mu">selesai</span></div><div class="row"><b>Dicuci</b><span class="mu">sedang diproses</span></div><div class="row"><span class="mu">Selesai</span></div>')];
const FT=[['Kasir cepat','Input order dan cetak nota dalam hitungan detik.'],['Order online','Pelanggan pesan sendiri lewat link toko Anda.'],['Lacak real-time','Status cucian berubah otomatis, notif lewat WhatsApp.'],['Kas harian otomatis','Rekap pemasukan dan pengeluaran tersimpan tiap 24 jam.']];
function landing(){const go=k=>`onclick="auth='${k}';render();scrollTo(0,0)"`;
 return `<div class="au" style="max-width:760px"><div class="au-top"><div class="logo">${MARK}<b>Magpie Holdings</b><div class="mu">CleanSync, aplikasi untuk mengelola laundry</div></div><div style="margin-top:24px">${themeBtn()}</div></div>
 <p class="lead">Catat order, cetak nota, pantau status cucian, dan lihat kas harian di satu tempat. Pelanggan bisa pesan dan cek cucian sendiri lewat link toko.</p>
 <div class="acts"><button class="b" ${go('up')}>Coba gratis ${TRIAL_HARI} hari</button><button class="b lt" ${go('in')}>Masuk</button></div>
 <h3 class="sec-h">Tampilan Aplikasi</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:24px">${MOCK.join('')}</div>
 <h3 class="sec-h">Fitur</h3><div class="g2" style="margin-bottom:24px">${FT.map(([a,b])=>`<div class="card stat" style="margin:0"><b style="font-size:15.5px;font-family:var(--fh)">${a}</b><span class="mu">${b}</span></div>`).join('')}</div>
 <div class="card"><h3>Cara mulai</h3><ol class="steps"><li><div><b>Daftar</b><span class="mu">Buat akun toko dengan email.</span></div></li><li><div><b>Uji coba ${TRIAL_HARI} hari</b><span class="mu">Maksimal ${TRIAL_MAX} nota, belum termasuk order online.</span></div></li><li><div><b>Berlangganan</b><span class="mu">Akses penuh ${HARGA}, atau paket putus ${HARGA_PUTUS} sekali bayar.</span></div></li></ol></div></div>`}
function authView(){if(auth==='land')return landing();
 const t=`<div class="tabs">${[['in','Masuk'],['up','Daftar']].map(([k,l])=>`<button class="${auth===k?'on':''}" onclick="auth='${k}';render()">${l}</button>`).join('')}</div>`;
  let b='';
 if(auth==='in')b=`<label>Masuk sebagai</label><select id="role" onchange="$('sidw').style.display=this.value==='owner'?'none':'block'"><option value="owner">Owner (email)</option><option value="staff">Karyawan</option></select>
 <div id="sidw" style="display:none"><label>ID Toko</label><input id="sid" placeholder="Cth: LND-1234"></div>
 <label>Email / Username</label><input id="un" autocapitalize="off"><label>Password</label><input id="pw" type="password" onkeydown="if(event.key==='Enter')login()">
 <button class="b" onclick="login()">Masuk</button><p style="text-align:center;margin:12px 0 0"><a href="#" onclick="lupaPw();return false" style="color:var(--pr);font-weight:600;text-decoration:none">Lupa password?</a></p>`;
 if(auth==='up')b=`<label>Nama Toko *</label><input id="rs"><label>Alamat *</label><input id="ra"><label>Nama Anda *</label><input id="rn"><label>No. WA *</label><input id="rw"><label>Email *</label><input id="ru" type="email" autocapitalize="off"><label>Password *</label><input id="rp" type="password"><button class="b" onclick="reg()">Daftar &amp; Mulai Uji Coba</button>`;
 return `<div class="au"><div class="au-top"><div class="logo">${MARK}<b>Magpie Holdings</b></div><div style="margin-top:24px">${themeBtn()}</div></div><div class="card">${t}${b}<p style="text-align:center;margin:14px 0 0"><a href="#" onclick="auth='land';render();return false" style="color:var(--pr);font-weight:700;text-decoration:none">Kembali</a></p></div></div>`}


const IP={dash:'M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z',webOrder:'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z',kasir:'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',uang:'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4v4M16 14h2',kary:'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-2a4 4 0 0 0-3-3.9M16 3.1a3.5 3.5 0 0 1 0 6.8',set:'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',admin:'M12 2l7 4v6c0 5-3.5 9.5-7 10-3.5-.5-7-5-7-10V6l7-4zM9 12l2 2 4-4'};
const ic=k=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${IP[k]}"/></svg>`;

// ===== KAS HARIAN: reset tiap 24 jam, rekap disimpan ke Firestore (koleksi kas_harian) =====
const DAY=864e5,pad=n=>String(n).padStart(2,'0');
const tmOf=o=>new Date(o.kasAt||o.date).getTime();
const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const stamp=t=>{const d=new Date(t);return ''+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+pad(d.getHours())+pad(d.getMinutes())};
function kasInit(s){if(s.kas&&s.kas.start)return;let f=Date.now();
 s.orders.forEach(o=>{const t=tmOf(o);if(t<f)f=t});s.exp.forEach(e=>{const t=new Date(e.d).getTime();if(t<f)f=t});
 s.kas={start:Math.max(sod(f),sod(Date.now())-60*DAY)};save()}
function kasSum(s,a,b){
 const os=s.orders.filter(o=>{const t=tmOf(o);return t>=a&&t<b}),es=s.exp.filter(e=>{const t=new Date(e.d).getTime();return t>=a&&t<b});
 const inc=os.reduce((x,o)=>x+(+o.total||0),0),out=es.reduce((x,e)=>x+(+e.amt||0),0);return{os,es,inc,out,net:inc-out}}
function stats(){const s=ST_();kasInit(s);const k=kasSum(s,s.kas.start,Infinity);
 const all=notaGabung();
 const proc=all.filter(o=>o.st!=='Selesai'&&o.st!=='Diambil').length;
 const ready=all.filter(o=>o.st==='Selesai').length;
 const piuL=all.filter(o=>sisaOf(o)>0);
 const piu=piuL.reduce((x,o)=>x+sisaOf(o),0);
 return{inc:k.inc,out:k.out,net:k.net,nOrders:k.os.length,proc,ready,piu,piuN:piuL.length,pct:Math.min(100,Math.max(0,Math.round((Date.now()-s.kas.start)/DAY*100)))}}
function kasLeft(){const s=ST_(),l=s.kas.start+DAY-Date.now();return l<=0?'Menyimpan kas ke database...':'Reset dalam '+Math.floor(l/36e5)+'j '+pad(Math.floor(l%36e5/6e4))+'m'}
async function kasArsip(s,a,b,auto){
 const x=kasSum(s,a,b);if(!x.os.length&&!x.es.length)return true;
 const id='KAS-'+U.store+'-'+stamp(a),{doc,setDoc,getDoc}=window.FB;
 const data={storeId:U.store,shopName:String(s.name||''),start:new Date(a).toISOString(),end:new Date(b).toISOString(),inc:x.inc,out:x.out,net:x.net,nOrders:x.os.length,nExp:x.es.length,
  orders:x.os.slice(0,300).map(o=>({no:String(o.no),cust:String(o.cust||'').slice(0,100),total:+o.total||0,st:String(o.st)})),
  exp:x.es.slice(0,300).map(e=>({n:String(e.n).slice(0,100),amt:+e.amt||0,d:e.d})),closedBy:String(U.name),auto:!!auto,closedAt:new Date().toISOString()};
 try{await setDoc(doc(window.db,'kas_harian',id),data);return true}
 catch(e){try{if((await getDoc(doc(window.db,'kas_harian',id))).exists())return true}catch(_){}console.error(e);return false}}
let kasBusy=false;
async function kasCek(force){
 if(!U||!window.FB||!window.db||kasBusy)return;
 if(!cloudReady){if(force)toast('Data cloud belum termuat. Muat ulang halaman.');return}
 if(!force&&Date.now()<(kasCek._nx||0))return;
 kasBusy=true;
 try{const s=ST_();kasInit(s);let n=0,ok=true;
  if(force){const now=Date.now();if(await kasArsip(s,s.kas.start,now,false)){s.kas.start=now;n++;save()}else ok=false}
  else while(s.kas.start+DAY<=Date.now()){const a=s.kas.start;if(!(await kasArsip(s,a,a+DAY,true))){ok=false;break}s.kas.start=a+DAY;n++;save()}
  if(!ok){kasCek._nx=Date.now()+30000;toast('Kas belum tersimpan ke database. Akan dicoba lagi.')}
  else if(n){toast('Kas disimpan ke database, periode baru dimulai');await kasMuat()}
  if(n)render()
 }finally{kasBusy=false}}
async function kasMuat(){
 if(!window.FB||!U)return;
 try{const{collection,query,where,limit,getDocs}=window.FB;
  const r=await getDocs(query(collection(window.db,'kas_harian'),where('storeId','==',U.store),limit(60)));
  window.kasHist=r.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.start<b.start?1:-1);window.kasErr=false}
 catch(e){console.error(e);window.kasErr=true}
 if(window.tab==='dash'||window.tab==='uang')render()}
function kasTick(){if(!U||!cloudReady)return;
 if(window.FB&&window.db&&!window.kasLoaded){window.kasLoaded=1;kasMuat()}
 const s=ST_();kasInit(s);if(s.kas.start+DAY<=Date.now())kasCek();
 const c=$('cd');if(c)c.textContent=kasLeft()}
function tutupKas(){M(`<h3>Tutup kas sekarang?</h3><p class="mu">Rekap periode ini disimpan ke database, lalu kas mulai lagi dari Rp 0.</p><button class="b" onclick="closeM();kasCek(true)">Ya, tutup dan simpan</button><button class="b lt" onclick="closeM()">Batal</button>`)}
const tglK=t=>new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
function kasDetail(id){const r=(window.kasHist||[]).find(x=>x.id===id);if(!r)return;
 const d=t=>new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 M(`<h3>Kas ${esc(d(r.start))} - ${esc(d(r.end))}</h3>
 <div class="kv"><span>Pemasukan</span><b class="num ok">${rp(r.inc)}</b></div><div class="kv"><span>Pengeluaran</span><b class="num rd">${rp(r.out)}</b></div><div class="kv"><span>Laba bersih</span><b class="num">${rp(r.net)}</b></div>
 <h3 style="margin-top:14px">Nota (${r.nOrders})</h3>${(r.orders||[]).map(o=>`<div class="row"><span>${esc(o.no)}<br><span class="mu">${esc(o.cust)}</span></span><b class="num">${rp(o.total)}</b></div>`).join('')||'<p class="mu">Tidak ada.</p>'}
 <h3 style="margin-top:14px">Pengeluaran (${r.nExp})</h3>${(r.exp||[]).map(e=>`<div class="row"><span>${esc(e.n)}</span><b class="num">-${rp(e.amt)}</b></div>`).join('')||'<p class="mu">Tidak ada.</p>'}
 <button class="b dk" onclick="closeM()">Tutup</button>`)}
function dash(){const x=stats(),h=(window.kasHist||[]).slice(0,6).reverse(),wn=(window.webOrders||[]).length;
 const cols=h.map(r=>({l:pad(new Date(r.start).getDate())+'/'+pad(new Date(r.start).getMonth()+1),n:r.net,c:r.net<0?'neg':''})).concat([{l:'Kini',n:x.net,c:'now'}]);
 const m=Math.max(...cols.map(c=>Math.abs(c.n)),1);
 const recent=notaGabung().slice(0,4);
 const tglNow=new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 return `<div class="dash">
 <div class="greet"><h2>${greetWord()}, ${esc(U.name)}</h2><div class="mu">${esc(tglNow)}</div></div>
 ${wn&&pFull()?`<div class="hint warn dash-full" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span><b>${wn} pesanan web</b> menunggu konfirmasi.</span><button class="b sm" style="margin:0" onclick="goTab('webOrder')">Buka</button></div>`:''}
 <div class="quick">
  <button class="b" style="margin:0" onclick="goTab('kasir')">+ Transaksi baru</button>
  <button class="lt" onclick="goTab('kasir');setTimeout(()=>document.getElementById('nq')?.focus(),60)">Cari nota</button>
  <button class="lt" onclick="window.open('/lacak')">Lacak</button>
  <button class="lt" onclick="window.open('/order?toko=${encodeURIComponent(U.store)}')">Buka order</button>
 </div>
 <div class="card">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div class="eyebrow">Kas berjalan</div><span class="tag">${x.nOrders} nota</span></div>
  <div class="big ${x.net<0?'neg':''}">${rp(x.net)}</div>
  <div class="kv"><span>Masuk</span><b class="num ok">${rp(x.inc)}</b></div>
  <div class="kv"><span>Keluar</span><b class="num rd">${rp(x.out)}</b></div>
  <div class="prog" title="Progres periode kas 24 jam"><i style="width:${x.pct}%"></i></div>
  <span class="cd" id="cd">${kasLeft()}</span>
 </div>
 <div class="card">
  <div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">Laba bersih per periode</h3><span class="mu">7 periode</span></div>
  <div class="bars">${cols.map(c=>`<div class="col ${c.c==='now'?'now':''}" title="${esc(c.l)}: ${rp(c.n)}"><span class="bar-val">${shortRp(c.n)}</span><div class="bar ${c.c}" style="height:${Math.max(4,Math.abs(c.n)/m*100)}%"></div><small>${esc(c.l)}</small></div>`).join('')}</div>
 </div>
 <div class="g3 dash-full">
  <div class="card stat" style="margin-bottom:12px"><span class="eyebrow">Diproses</span><b>${x.proc} nota</b></div>
  <div class="card stat" style="margin-bottom:12px"><span class="eyebrow">Siap diambil</span><b style="color:var(--ok)">${x.ready} nota</b></div>
  <div class="card stat" style="margin-bottom:12px;cursor:pointer" onclick="notaPiu=${x.piuN>0};goTab('kasir')"><span class="eyebrow">Belum lunas (${x.piuN})</span><b style="color:${x.piu>0?'var(--rd)':'var(--ok)'}">${rp(x.piu)}</b></div>
 </div>
 <div class="card dash-full">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">Nota terbaru</h3><a href="#" class="mu" style="text-decoration:none;font-weight:600;color:var(--pr)" onclick="goTab('kasir');return false">Lihat semua</a></div>
  ${recent.length?recent.map(o=>`<div class="row" style="cursor:pointer" data-no="${esc(o.no)}" onclick="detail(this.dataset.no)"><div><b class="nota-no">${esc(o.no)}</b><div class="mu">${esc(o.cust)} · ${rp(+o.total||0)} · ${esc(tglNota(o.date))}</div></div><span class="tag ${stClass(o.st)}">${esc(o.st)}</span></div>`).join(''):'<p class="mu" style="margin:0">Belum ada nota. Mulai dari tombol Transaksi baru.</p>'}
 </div></div>`}

// PESANAN WEB (semua data dari form publik di-escape)
function webOrder() {
  if (!pFull()) return lockCard('Pesanan Web');
  const list = window.webOrders || [];
  if (!list.length) {
    return `<div class="hd"><h2>Pesanan Web</h2></div><div class="card" style="text-align:center;padding:32px 20px"><h3>Belum ada pesanan baru</h3><p class="mu" style="margin:4px 0 14px">Bagikan link order toko Anda agar pelanggan bisa pesan dari HP.</p><button class="b lt sm" onclick="goTab('set')">Lihat Link Order</button></div>`;
  }
  return `<div class="hd"><h2>Pesanan Web</h2><span class="tag st-baru">${list.length} menunggu</span></div>
  ${list.map(o => {
    const items = Array.isArray(o.items) ? o.items : [];
    const total = items.reduce((a, i) => a + (Number(i.p) || 0) * (Number(i.q) || 0), 0);
    const waN = waNum(o);
    return `
    <div class="card">
      <div class="row" style="border:0; padding:0 0 10px 0;">
        <div>
          <b style="font-size:16px;">${esc(o.cust)}</b>
          <div class="mu">${esc(o.no)} · ${esc(new Date(o.date).toLocaleString('id-ID'))}</div>
        </div>
        <span class="tag st-baru">Baru</span>
      </div>
      <div class="info-box">
        <b>Alamat:</b> ${esc(o.addr)}<br>
        <b>No. WA:</b> ${esc(o.wa)}${o.note ? `<br><b>Catatan:</b> ${esc(o.note)}` : ''}
      </div>
      ${items.map(i => `<div class="row" style="padding:5px 0;"><span>${esc(i.n)} × ${Number(i.q) || 0}</span><b class="num">${rp((Number(i.p) || 0) * (Number(i.q) || 0))}</b></div>`).join('')}
      <div class="row" style="border-top:1px dashed var(--br2); padding-top:10px; margin-top:6px;">
        <b>Total (perkiraan)</b><b class="num" style="color:var(--pr); font-size:18px;">${rp(total)}</b>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="b" style="flex:1;margin:0" data-no="${esc(o.no)}" onclick="terimaOrder(this.dataset.no)">Terima &amp; Proses</button>
        ${waN ? `<a class="b wa" style="margin:0;width:auto;padding-inline:16px" href="https://wa.me/${waN}" target="_blank" rel="noopener">Chat WA</a>` : ''}
      </div>
    </div>`;
  }).join('')}`;
}

// TERIMA PESANAN WEB (anti klik ganda, total dihitung ulang dari item)
async function terimaOrder(no) {
  if (!window.db || !window.FB) return toast("Firebase tidak siap.");
  if (terimaOrder._busy) return;
  const s = ST_();
  if (s.orders.some(x => x.no === no)) return toast('Pesanan ini sudah diterima.');
  const src = (window.webOrders || []).find(x => x.no === no);
  if (!src) return toast('Pesanan tidak ditemukan.');
  if ((src.items||[]).some(i => !s.services.some(x => x.n === String(i.n) && x.p === Number(i.p))) && !confirm('Harga di pesanan ini beda dengan daftar harga Anda. Tetap terima?')) return;
  terimaOrder._busy = true;
  try {
    const { doc, updateDoc } = window.FB;
    const stgs = stg(s).slice();
    try { await updateDoc(doc(window.db, "orders", no), { st: 'Diterima', stages: stgs }); }
    catch (e1) { if (e1 && e1.code === 'permission-denied') { await updateDoc(doc(window.db, "orders", no), { st: 'Diterima' }); } else throw e1; }
    await syncLacak(no);
    const items = (Array.isArray(src.items) ? src.items : []).map(i => { const sv = s.services.find(x => x.n === String(i.n)); return { n: String(i.n), q: Number(i.q) || 0, p: sv ? sv.p : (Number(i.p) || 0) }; });
    s.orders.push({ ...src, items, total: items.reduce((a, i) => a + i.p * i.q, 0), st: 'Diterima', stages: stgs, kasAt: new Date().toISOString() });
    s.pay = s.pay || {}; s.pay[no] = 0;
    save();
    toast('Pesanan diterima! Silakan cek menu Kasir.');
    goTab('kasir');
  } catch (e) {
    console.error(e);
    toast('Gagal menerima pesanan.');
  } finally {
    terimaOrder._busy = false;
  }
}

let svcQ='';
function rerenderKasir(){if(window.tab!=='kasir'){render();return}const a=[v('cn'),v('cw'),$('pm')?$('pm').value:'lunas',$('dpa')?$('dpa').value:'',v('sq')];render();if($('cn'))$('cn').value=a[0];if($('cw'))$('cw').value=a[1];if($('pm'))$('pm').value=a[2];if($('dpa'))$('dpa').value=a[3];if($('sq'))$('sq').value=a[4];pmCh()}
function svcRows(){const s=ST_(),q=svcQ.trim().toLowerCase();
 return s.services.map((x,i)=>({x,i})).filter(({x})=>!q||String(x.n||'').toLowerCase().includes(q)).map(({x,i})=>{const c=cart[i]||0;
  return `<div class="card ${c?'in-cart':''}"><div class="svc-row"><div class="svc-meta"><b>${esc(x.n)}</b><div class="pr">${rp(x.p)} / ${esc(x.u)} · ${esc(x.e||'-')}</div></div><div class="svc-qty">${c?`<span class="svc-badge">×${c}</span>`:''}<button class="${c?'b':'lt'} sm" onclick="add(${i},1)">＋</button></div></div></div>`}).join('')||'<div class="card"><p class="mu" style="margin:0">Layanan tidak ditemukan.</p></div>'}
function sCari(){const e=$('slist');if(e)e.innerHTML=svcRows()}
function kasir(){const s=ST_();setTimeout(notaSync,0);
 const items=Object.keys(cart).map(Number).filter(i=>cart[i]>0&&s.services[i]),tot=items.reduce((a,i)=>a+s.services[i].p*cart[i],0);
 return `<div class="hd"><h2>Kasir &amp; Nota</h2>${items.length?`<button class="lt sm" onclick="cart={};rerenderKasir()">Kosongkan</button>`:''}</div>
 <div class="kg"><div>${s.services.length>4?`<input id="sq" placeholder="Cari layanan..." value="${esc(svcQ)}" oninput="svcQ=this.value;sCari()" style="margin-bottom:10px">`:''}<div class="sl" id="slist">${svcRows()}</div></div>
 <div class="kc"><div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">Keranjang</h3>${items.length?`<span class="tag st-diterima">${items.reduce((a,i)=>a+cart[i],0)} item</span>`:''}</div>
 ${items.length?items.map(i=>`<div class="row"><span><b>${esc(s.services[i].n)}</b><br><span class="pr">${rp(s.services[i].p*cart[i])}</span></span><span class="q"><button class="lt" onclick="add(${i},-1)" aria-label="Kurangi">−</button><b>${cart[i]}</b><button class="lt" onclick="add(${i},1)" aria-label="Tambah">＋</button></span></div>`).join(''):'<p class="mu" style="text-align:center;margin:8px 0 12px">Pilih layanan di daftar untuk mulai transaksi.</p>'}
 <div class="kv" style="margin-top:8px"><b>Total Tagihan</b><b class="num" style="color:var(--pr);font-size:21px">${rp(tot)}</b></div>
 <label>Nama Pelanggan</label><input id="cn" placeholder="Cth: Budi Santoso"><label>No. WhatsApp</label><input id="cw" type="tel" inputmode="tel" placeholder="08..."><label>Pembayaran</label><select id="pm" onchange="pmCh()"><option value="lunas">Lunas</option><option value="dp">DP (bayar sebagian)</option><option value="belum">Belum bayar</option></select><div id="dpw" style="display:none"><label>Jumlah DP (Rp)</label><input id="dpa" type="number" inputmode="numeric" min="0" placeholder="Cth: 20000"></div><button class="b" onclick="order()">Simpan Nota</button></div>
 ${piuCard()}<h3 style="margin-top:16px">Nota Tersimpan</h3>${notaBar()}<div id="nlist">${notaList()}</div></div></div>`}
function add(i,d){cart[i]=Math.max(0,(cart[i]||0)+d);rerenderKasir()}
function pmCh(){const w=$('dpw');if(w)w.style.display=$('pm')&&$('pm').value==='dp'?'block':'none'}
let notaPiu=false;
const paidOf=o=>{const p=(ST_().pay||{})[o.no];return typeof p==='number'?p:null};
const sisaOf=o=>{const p=paidOf(o);return p===null?0:Math.max(0,(+o.total||0)-p)};
function piuCard(){const l=notaGabung().filter(o=>sisaOf(o)>0);if(!l.length&&!notaPiu)return '';const t=l.reduce((x,o)=>x+sisaOf(o),0);return `<div class="hint warn" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span><b>Belum lunas:</b> ${l.length} nota · sisa <span class="num">${rp(t)}</span></span><button class="lt sm" onclick="piuTog()">${notaPiu?'Semua nota':'Filter'}</button></div>`}
function piuTog(){notaPiu=!notaPiu;rerenderKasir()}
function lunasi(no){const o=findNota(no);if(!o)return;M(`<h3>Catat Pembayaran</h3><p class="mu">Sisa tagihan ${rp(sisaOf(o))}</p><label>Jumlah dibayar (Rp)</label><input id="pay" type="number" inputmode="numeric" value="${sisaOf(o)}"><button class="b" data-no="${esc(o.no)}" onclick="payOk(this.dataset.no)">Simpan</button><button class="b lt" onclick="closeM()">Batal</button>`)}
function payOk(no){const o=findNota(no),n=parseInt($('pay').value)||0;if(!o||n<=0)return toast('Isi jumlah pembayaran');const s=ST_();s.pay=s.pay||{};s.pay[no]=Math.min(+o.total||0,(paidOf(o)||0)+n);save();closeM();toast('Pembayaran dicatat');render()}

async function order(){
 if(order._b)return;
 if(!window.db||!window.FB) return toast("Firebase belum siap.");
 const s=ST_(),items=Object.keys(cart).map(Number).filter(i=>cart[i]>0&&s.services[i]);
 if(!pFull()&&s.orders.length>=TRIAL_MAX){upg();return toast('Batas nota uji coba tercapai')}
 if(!items.length)return toast('Pilih minimal satu layanan');if(!v('cn'))return toast('Isi nama pelanggan');
 const tot0=items.reduce((x,i)=>x+s.services[i].p*cart[i],0),pm=$('pm').value,dp0=parseInt($('dpa').value)||0;
 if(pm==='dp'&&!(dp0>0))return toast('Isi jumlah DP');
 const paidAmt=pm==='lunas'?tot0:pm==='dp'?Math.min(tot0,dp0):0;
 
 const d=new Date(),no='TRX-'+String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'-'+String(++s.seq).padStart(3,'0')+'-'+rnd(8);
 const newOrder = {
   no: no, storeId: U.store, shopName: s.name, cust: v('cn'), wa: v('cw'), st: 'Diterima', date: d.toISOString(), by: U.name,
   items: items.map(i=>({n:s.services[i].n,q:cart[i],p:s.services[i].p})), total: tot0, stages: stg(s).slice()
 };

 order._b=true;
 try {
   const { doc, setDoc } = window.FB;
   try{await setDoc(doc(window.db, "orders", no), newOrder)}
   catch(e1){if(e1&&e1.code==='permission-denied'){delete newOrder.stages;await setDoc(doc(window.db, "orders", no), newOrder)}else throw e1}
   await syncLacak(no);
   toast('Nota tersimpan');
 } catch (e) { console.error(e); toast('Gagal simpan ke Cloud.'); return; }
 finally { order._b=false }

 s.orders.push(newOrder);
 s.pay=s.pay||{};s.pay[no]=paidAmt;
 cart={};save();render();
}

function waNum(o){const r=(o.wa||'').replace(/\D/g,'');return r?(r.startsWith('0')?'62'+r.slice(1):r):''}
function kirimWa(no){
 const o=findNota(no);if(!o)return;
 const n=waNum(o);if(!n)return toast('Nomor WA pelanggan kosong.');
 const msg=`*Update Cucian*\nHalo Kak ${o.cust},\nNota *${o.no}* saat ini: *${o.st}*.\n\nLacak via web: ${lacakUrl(o.no)}`;
 window.open(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`,'_blank')}
async function salinLacak(no){
 const u=lacakUrl(no);
 try{await navigator.clipboard.writeText(u);toast('Link lacak tersalin.')}catch(e){toast('Salin manual: '+u)}}

async function nxt(no){
 const o=findNota(no), SG=(o&&Array.isArray(o.stages)&&o.stages.length?o.stages:ST), i=o?SG.indexOf(o.st):-1;
 if(i>=0&&i<SG.length-1){
   const newStatus = SG[i+1];
   if(nxt._b)return;nxt._b=true;
   try{await window.FB.updateDoc(window.FB.doc(window.db,'orders',no),{st:newStatus})}
   catch(e){console.error(e);return toast('Gagal memperbarui status di cloud. Coba lagi.')}
   finally{nxt._b=false}
   await syncLacak(no);
   o.st = newStatus; save(); render();
   
   let rawWa = (o.wa||'').replace(/\D/g,'');
   if(rawWa) {
     let waNumber = rawWa.startsWith('0') ? '62'+rawWa.slice(1) : rawWa;
     const msg = `*Update Cucian*\nHalo Kak ${o.cust},\nNota *${o.no}* saat ini: *${o.st}*.\n\nLacak via web: ${lacakUrl(o.no)}`;
     const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
     M(`<h3>Status: ${esc(o.st)}</h3><button class="b" style="background:#16a34a" data-no="${esc(o.no)}" onclick="kirimWa(this.dataset.no)">Kirim Notif WA</button><button class="b dk" onclick="closeM()">Tutup</button>`);
   } else { toast(`Status diubah ke ${o.st}.`); }
 }
}

function uang(){const s=ST_(),x=stats(),hs=window.kasHist||[];
 const ex=s.exp.map((e,i)=>({e,i})).filter(({e})=>new Date(e.d).getTime()>=s.kas.start).reverse();
 return `<div class="hd"><h2>Keuangan</h2><div class="hd-acts"><button class="lt sm" onclick="eksporCSV()">CSV</button><button class="lt sm" onclick="ekspor()">Backup</button><button class="red sm" onclick="exp()">+ Pengeluaran</button></div></div>
 <div class="card">
  <div style="display:flex;justify-content:space-between;align-items:center"><div class="eyebrow">Kas periode ini</div><span class="tag">${x.nOrders} nota</span></div>
  <div class="kv" style="margin-top:8px"><span>Pemasukan</span><b class="num ok">${rp(x.inc)}</b></div>
  <div class="kv"><span>Pengeluaran</span><b class="num rd">${rp(x.out)}</b></div>
  <div class="kv"><span>Laba bersih</span><b class="num" style="font-size:18px">${rp(x.net)}</b></div>
  <div class="prog" title="Progres periode kas 24 jam"><i style="width:${x.pct}%"></i></div>
  <span class="cd" id="cd">${kasLeft()}</span>
  ${U.role==='owner'?'<button class="b dk" onclick="tutupKas()">Tutup kas sekarang</button>':''}
  <p class="mu" style="margin:10px 0 0">Kas direset otomatis tiap 24 jam. Rekap harian tersimpan di database.</p>
 </div>
 ${x.piuN?`<div class="hint warn" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span><b>Piutang aktif:</b> ${x.piuN} nota belum lunas · <b class="num">${rp(x.piu)}</b></span><button class="lt sm" onclick="notaPiu=true;goTab('kasir')">Lihat</button></div>`:''}
 <div class="card"><h3>Pengeluaran periode ini</h3>${ex.map(({e,i})=>`<div class="row"><span><b>${esc(e.n)}</b><br><span class="mu">${new Date(e.d).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span></span><span style="text-align:right"><b class="num rd">-${rp(e.amt)}</b><br><a href="#" class="mu" onclick="delExp(${i});return false">hapus</a></span></div>`).join('')||'<p class="mu">Belum ada pengeluaran.</p>'}</div>
 <div class="card"><h3>Arsip kas harian</h3>${window.kasErr?'<p class="mu">Gagal memuat arsip. Cek aturan Firestore.</p>':hs.map(r=>`<div class="row" data-id="${esc(r.id)}" onclick="kasDetail(this.dataset.id)" style="cursor:pointer"><span><b>${esc(tglK(r.start))}</b><br><span class="mu">${r.nOrders} nota · masuk ${rp(r.inc)}</span></span><b class="num">${rp(r.net)}</b></div>`).join('')||'<p class="mu">Belum ada arsip. Muncul setelah kas pertama direset.</p>'}</div>`}
function exp(){M(`<h3>Catat Pengeluaran</h3><label>Keterangan</label><input id="en" placeholder="Cth: Deterjen"><label>Jumlah (Rp)</label><input id="ea" type="number" inputmode="numeric"><button class="b red" onclick="expOk()">Simpan</button><button class="b lt" onclick="closeM()">Batal</button>`)}
function expOk(){const n=v('en'),a=parseInt(v('ea'));if(!n||!(a>0))return toast('Isi keterangan dan jumlah');ST_().exp.push({n,amt:a,d:new Date().toISOString()});closeM();save();render()}
function delExp(i){ST_().exp.splice(i,1);save();render()}

function kary(){const s=ST_();return `<h2>Karyawan</h2><p class="mu">ID Toko: <b>${U.store}</b></p>
 <div class="card">${s.users.map(u=>`<div class="row"><span><b>${esc(u.name)}</b><br><span class="mu">@${esc(u.u)}</span></span><span><span class="tag">${u.role==='owner'?'Owner':'Karyawan'}</span>${u.role==='staff'&&!u.cloud?' <span class="tag">belum aktif</span>':''}${U.role==='owner'&&u.role!=='owner'?` <a href="#" class="mu" onclick="delK('${esc(u.u)}');return false">hapus</a>`:''}</span></div>`).join('')}</div>
 ${U.role==='owner'?`<div class="card"><h3>Tambah Karyawan</h3><label>Nama Lengkap</label><input id="kn"><label>Username</label><input id="ku" autocapitalize="off"><label>Password</label><input id="kp" type="password"><button class="b" onclick="addK()">Simpan Karyawan</button></div>`:''}`}
async function addK(){const s=ST_(),n=v('kn'),u=v('ku'),p=v('kp');
 if(!n||!u||p.length<8)return toast('Lengkapi data (password min. 8)');
 if(!/^[a-z0-9._-]{3,20}$/i.test(u))return toast('Username 3-20 karakter: huruf, angka, titik, strip');
 if(s.users.some(x=>x.u.toLowerCase()===u.toLowerCase()))return toast('Username sudah dipakai');
 if(addK._b)return;addK._b=true;
 try{const uid=await AU.mk(stEmail(u,U.store),p);await window.FB.setDoc(window.FB.doc(window.db,'toko',U.store,'staff',uid),{u});await window.FB.setDoc(window.FB.doc(window.db,'pengguna',uid),{store:U.store,role:'staff'});
  s.users.push({u,name:n,role:'staff',uid,cloud:true});save();toast('Karyawan ditambahkan')}
 catch(e){console.error(e);toast(e.code==='auth/email-already-in-use'?'Username sudah dipakai':'Gagal menambah karyawan')}
 finally{addK._b=false}render()}
async function delK(u){const s=ST_(),x=s.users.find(y=>y.u===u&&y.role!=='owner');if(!x)return;
 if(!confirm('Cabut akses '+(x.name||x.u)+'? Catatan: akun login-nya nggak akan terhapus (pakai Spark).'))return;
 try{
  if(!x.uid){toast('Karyawan ini belum punya akun cloud, cuma dicabut dari daftar');s.users=s.users.filter(y=>y!==x);save();render();return}
  try{await window.FB.deleteDoc(window.FB.doc(window.db,'toko',U.store,'staff',x.uid));await window.FB.deleteDoc(window.FB.doc(window.db,'pengguna',x.uid))}
  catch(e2){console.error(e2);return toast('Gagal mencabut akses: '+(e2.code||e2.message||'tidak diketahui'))}
  s.users=s.users.filter(y=>y!==x);save();render();
  toast('Akses dicabut. Kalau akun login-nya mau dihapus permanen: Firebase Console > Authentication > cari email > Delete account.')
 }catch(e){console.error(e);toast('Gagal menghapus: '+(e.code||e.message||'tidak diketahui'))}
}

const statusPaket=()=>`<div class="card"><div class="eyebrow">Paket toko ${esc(U.store)}</div><h3 style="margin:4px 0 0">${!pAkt()?'Belum aktif':PL.lt?'Putus, aktif selamanya':PL.s==='full'?'Bulanan, sampai '+tglP(PL.end):'Uji coba, sampai '+tglP(PL.end)}</h3></div>`;
function set(){const s=ST_(),own=U.role==='owner';return `${statusPaket()}${pFull()?`<div class="card"><h3>Link Order Pelanggan</h3><p class="mu" style="margin:0 0 8px">Bagikan link ini ke pelanggan agar bisa order dari HP mereka. Pesanan muncul di tab Pesanan Web.</p><input id="ol" readonly value="${esc(orderUrl())}" onclick="this.select()"><button class="b" onclick="copyOl()">Salin Link</button></div>`:lockCard('Link Order Online')}
 <div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">Daftar Harga Layanan</h3>${own?'<button class="lt sm" onclick="addS()">+ Tambah</button>':''}</div>
 ${s.services.map((x,i)=>`<div class="row"><span><b>${esc(x.n)}</b><br><span class="mu">Estimasi: ${esc(x.e)}</span></span><span style="text-align:right"><span class="pr">${rp(x.p)} / ${esc(x.u)}</span>${own?`<br><a href="#" class="mu" onclick="addS(${i});return false">edit</a> · <a href="#" class="mu" onclick="delS(${i});return false">hapus</a>`:''}</span></div>`).join('')}</div>
 ${own?tahapCard():''}
 ${own?`<div class="card"><h3>Profil Toko & QRIS</h3><input id="pn" value="${esc(s.name)}" placeholder="Nama Toko"><br><br><input id="pa" value="${esc(s.addr)}" placeholder="Alamat"><br><br><input id="pw2" value="${esc(s.wa)}" placeholder="No WA Toko"><br><br><input id="pq" placeholder="URL Gambar QRIS" value="${esc(s.qris)}"><button class="b dk" onclick="saveP()">Simpan</button></div>`:''}
 ${s.qris?`<div class="card" style="text-align:center"><h3>QRIS</h3><img src="${esc(s.qris)}" alt="QRIS" style="max-width:100%;border-radius:12px"></div>`:''}`}
function addS(i=-1){const x=i>=0?ST_().services[i]:{n:'',p:'',u:'Kg',e:'24 Jam'};M(`<h3>${i>=0?'Edit':'Tambah'} Layanan</h3><label>Nama Layanan</label><input id="sn" value="${esc(x.n)}"><label>Harga per Unit (Rp)</label><input id="sp" type="number" value="${x.p}"><label>Satuan</label><select id="su"><option ${x.u==='Kg'?'selected':''}>Kg</option><option ${x.u==='Pcs'?'selected':''}>Pcs</option></select><label>Estimasi</label><input id="se" value="${esc(x.e)}"><button class="b" onclick="saveS(${i})">Simpan</button><button class="b lt" onclick="closeM()">Batal</button>`)}
function saveS(i){const o={n:v('sn'),p:parseInt(v('sp')),u:v('su'),e:v('se')||'-'};if(!o.n||!(o.p>0))return toast('Isi nama dan harga');const s=ST_().services;if(i>=0)s[i]=o;else s.push(o);cart={};closeM();save();render()}
function delS(i){M(`<h3>Hapus layanan ini?</h3><button class="b red" onclick="ST_().services.splice(${i},1);cart={};closeM();save();render()">Ya, Hapus</button><button class="b lt" onclick="closeM()">Batal</button>`)}
function saveP(){const s=ST_();s.name=v('pn');s.addr=v('pa');s.wa=v('pw2');s.qris=v('pq');save();toast('Tersimpan');render()}

// ===== LUPA PASSWORD (owner) =====
function lupaPw(){const e=v('un');M(`<h3>Lupa Password</h3><p class="mu">Masukkan email owner. Kami kirim link untuk membuat password baru.</p><label>Email</label><input id="lpe" type="email" autocapitalize="off" value="${/^\S+@\S+\.\S+$/.test(e)?esc(e):''}"><button class="b" onclick="lupaKirim()">Kirim Link Reset</button><p class="mu" style="margin:10px 0 0">Karyawan: minta owner toko membuatkan ulang akun Anda di menu Karyawan.</p><button class="b lt" onclick="closeM()">Batal</button>`)}
async function lupaKirim(){const em=v('lpe');
 if(!/^\S+@\S+\.\S+$/.test(em))return toast('Email tidak valid');
 if(!window.AU||!AU.reset)return toast('Koneksi belum siap, coba lagi.');
 if(lupaKirim._b)return;lupaKirim._b=true;
 try{await AU.reset(AU.auth,em)}
 catch(e){console.error(e);
  if(e.code==='auth/too-many-requests'){lupaKirim._b=false;return toast('Terlalu sering mencoba. Tunggu beberapa menit.')}
  if(e.code==='auth/network-request-failed'){lupaKirim._b=false;return toast('Tidak ada koneksi internet.')}}
 lupaKirim._b=false;
 M(`<h3>Cek Email Anda</h3><p>Jika email <b>${esc(em)}</b> terdaftar, link untuk membuat password baru sudah dikirim. Cek juga folder Spam.</p><button class="b" onclick="closeM()">OK</button>`)}

// ===== NOTA TERSIMPAN (dibaca dari cloud, tidak mengubah perhitungan kas) =====
window.notaCloud=[];let notaQ='',notaAll_=false,notaState='Memuat nota dari cloud...';
const tglNota=d=>{const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('id-ID',{day:'numeric',month:'short'})};
function findNota(no){return ST_().orders.find(x=>x.no===no)||window.notaCloud.find(x=>x.no===no)}
function notaGabung(){const m=new Map();window.notaCloud.forEach(o=>m.set(o.no,o));ST_().orders.forEach(o=>m.set(o.no,o));
 return Array.from(m.values()).sort((a,b)=>new Date(b.date)-new Date(a.date))}
let notaSt='';
function notaList(){
 const q=notaQ.trim().toLowerCase(),all=notaGabung();
 const counts={};all.forEach(o=>{if(o.st)counts[o.st]=(counts[o.st]||0)+1});
 const sts=Object.keys(counts);
 let a=all;
 if(q)a=a.filter(o=>String(o.no||'').toLowerCase().includes(q)||String(o.cust||'').toLowerCase().includes(q)||String(o.wa||'').includes(q));
 if(notaPiu)a=a.filter(o=>sisaOf(o)>0);
 if(notaSt)a=a.filter(o=>o.st===notaSt);
 const chips='<div class="chips">'+['',...sts].map(x=>`<button class="${notaSt===x?'on':''}" data-s="${esc(x)}" onclick="notaSt=this.dataset.s;nCari()">${esc(x||'Semua')} (${x?counts[x]:all.length})</button>`).join('')+'</div>';
 const tot=a.length;if(!notaAll_&&!q)a=a.slice(0,20);
 const h=a.map(o=>{const done=o.st==='Diambil';return `<div class="card"><div class="row" style="border:0;padding:0"><div data-no="${esc(o.no)}" onclick="detail(this.dataset.no)" style="cursor:pointer;flex:1"><b class="nota-no">${esc(o.no)}</b><div class="mu">${esc(o.cust)} · ${rp(+o.total||0)} · ${esc(tglNota(o.date))}${sisaOf(o)>0?' · <b style="color:var(--rd)">Sisa '+rp(sisaOf(o))+'</b>':''}</div></div><button class="sm ${done?'lt':'dk'}" ${done?'disabled':''} data-no="${esc(o.no)}" onclick="nxt(this.dataset.no)">${esc(o.st)}${done?'':' ›'}</button></div></div>`}).join('');
 return chips+(h?`<div class="nota-wrap">${h}</div>`:'<div class="card"><p class="mu" style="margin:0">'+(q?'Nota tidak ditemukan.':'Belum ada nota.')+'</p></div>')+(!q&&!notaAll_&&tot>20?`<button class="b lt" onclick="notaAll_=true;nCari()">Tampilkan semua (${tot})</button>`:'')}
function notaBar(){return `<input id="nq" placeholder="Cari nota (nama / nomor / WA)" value="${esc(notaQ)}" oninput="notaQ=this.value;nCari()"><p class="mu" id="nst" style="margin:6px 0 8px">${esc(notaState)}</p>`}
function nCari(){const e=$('nlist');if(e)e.innerHTML=notaList()}
async function notaSync(force){
 if(!window.db||!U||!window.FB||notaSync._b)return;
 if(force!==true&&Date.now()-(notaSync._t||0)<60000)return;
 notaSync._b=true;notaSync._t=Date.now();let berubah=false;
 try{const{collection,query,where,limit,getDocs}=window.FB;
  const r=await getDocs(query(collection(window.db,'orders'),where('storeId','==',U.store),limit(500)));
  const arr=r.docs.map(d=>d.data()).filter(o=>o&&typeof o.no==='string'&&typeof o.st==='string'&&o.st!=='Menunggu Konfirmasi');
  const sig=arr.map(o=>o.no+o.st).join('|');berubah=sig!==notaSync._sig;notaSync._sig=sig;window.notaCloud=arr;
  notaState='Tersinkron dengan cloud · '+arr.length+' nota';
  const s=ST_();arr.forEach(c=>{const l=s.orders.find(x=>x.no===c.no);if(l&&l.st!==c.st)l.st=c.st});save()}
 catch(e){console.error(e);notaState='Belum tersinkron dengan cloud. Menampilkan nota di perangkat ini.'}
 finally{notaSync._b=false}
 if(window.tab==='kasir'){
  if(berubah)rerenderKasir();
  else{const e=$('nst');if(e)e.textContent=notaState}}}

// ===== TAHAPAN CUCIAN (bisa diatur tiap laundry, mis. tambah "Digosok") =====
const FIX=['Diterima','Selesai','Diambil'];
const stg=s=>(s&&Array.isArray(s.stages)&&s.stages.length>=3)?s.stages:ST;
function tahapCard(){const s=ST_(),a=stg(s);
 const chip=x=>FIX.includes(x)?`<span class="tag">${esc(x)}</span>`:`<span class="tag" style="background:var(--inp)">${esc(x)} <a href="#" data-s="${esc(x)}" onclick="stDel(this.dataset.s);return false" style="text-decoration:none;color:var(--rd)">×</a></span>`;
 const pre=['Digosok','Dikemas','Dijemur'].filter(x=>!a.includes(x));
 return `<div class="card"><h3>Tahapan Cucian</h3><p class="mu" style="margin:0 0 10px">Atur tahapan sesuai alur laundry Anda. Pelanggan melihat tahapan ini di halaman lacak. Berlaku untuk nota baru.</p><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px">${a.map((x,i)=>(i?'<span class="mu">›</span>':'')+chip(x)).join('')}</div>${pre.length?`<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">${pre.map(x=>`<button class="lt sm" data-s="${esc(x)}" onclick="stAdd(this.dataset.s)">+ ${esc(x)}</button>`).join('')}</div>`:''}<input id="stn" maxlength="20" placeholder="Tahapan lain, cth: Dilipat"><button class="b lt" onclick="stAdd(v('stn'))">Tambah Tahapan</button>${a.join('|')!==ST.join('|')?'<button class="b lt" onclick="stReset()">Kembalikan Default</button>':''}</div>`}
function stAdd(n){n=String(n||'').trim().replace(/\s+/g,' ');
 if(!/^[\p{L}\p{N} &-]{2,20}$/u.test(n))return toast('Nama tahapan 2-20 karakter (huruf/angka)');
 const s=ST_(),a=stg(s).slice();
 if(a.some(x=>x.toLowerCase()===n.toLowerCase())||n.toLowerCase()==='menunggu konfirmasi')return toast('Tahapan sudah ada');
 a.splice(Math.max(a.indexOf('Selesai'),1),0,n);s.stages=a;save();toast('Tahapan ditambahkan. Berlaku untuk nota baru.');render()}
function stDel(n){if(FIX.includes(n))return;const s=ST_();s.stages=stg(s).filter(x=>x!==n);save();toast('Tahapan dihapus. Berlaku untuk nota baru.');render()}
function stReset(){delete ST_().stages;save();toast('Tahapan dikembalikan ke default');render()}

function M(h){$('modal').innerHTML=`<div class="ov" onclick="if(event.target===this)closeM()"><div class="mb">${h}</div></div>`}
function closeM(){$('modal').innerHTML=''}

function cetakNota(no){
 const o=findNota(no);if(!o)return;
 const s=ST_(),items=(Array.isArray(o.items)?o.items:[]),paid=paidOf(o),sisa=sisaOf(o);
 const lunas=paid!==null&&sisa===0;
 const rows=items.map(i=>`<tr><td>${esc(i.n)}</td><td class="r">${esc(i.q)}</td><td class="r">${rp((+i.p||0)*(+i.q||0))}</td></tr>`).join('');
 const w=window.open('','_blank');
 if(!w){toast('Popup diblokir, izinkan popup untuk mencetak');return}
 w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Nota ${esc(o.no)}</title>
<style>body{font:13.5px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f273d;max-width:400px;margin:20px auto;padding:0 16px}.head{text-align:center;border-bottom:1.5px dashed #bccad4;padding-bottom:12px;margin-bottom:12px}h1{font-size:20px;margin:0 0 2px}.mu{color:#526577;font-size:12px}.meta{font-size:12.5px;margin-bottom:12px}.meta div{display:flex;justify-content:space-between;gap:8px}.table{width:100%;border-collapse:collapse;margin:10px 0}.table td,.table th{border-bottom:1px solid #dbe4ea;padding:7px 2px;text-align:left}.table th{font-size:11px;text-transform:uppercase;color:#526577}.r{text-align:right}.total{border-top:2px solid #0f273d;margin-top:6px;padding-top:9px;font-size:17px;font-weight:700;display:flex;justify-content:space-between}.row{display:flex;justify-content:space-between;margin-top:5px;font-size:13px}.badge{display:inline-block;margin-top:8px;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;border:1px solid #0f273d}.foot{text-align:center;border-top:1.5px dashed #bccad4;margin-top:16px;padding-top:12px;font-size:11.5px;color:#526577;word-break:break-all}.no-print{text-align:right;margin-bottom:12px}.no-print button{padding:8px 16px;background:#155c8e;color:#fff;border:0;border-radius:8px;font-weight:600;cursor:pointer}@media print{.no-print{display:none}body{margin:0;max-width:none}}</style></head><body>
<div class="no-print"><button onclick="window.print()">Cetak Nota</button></div>
<div class="head"><h1>${esc(s.name)}</h1><div class="mu">${esc(s.addr||'')}${s.wa?' · WA '+esc(s.wa):''}</div></div>
<div class="meta"><div><span>No. Nota</span><b>${esc(o.no)}</b></div><div><span>Tanggal</span><span>${new Date(o.date).toLocaleString('id-ID')}</span></div><div><span>Pelanggan</span><b>${esc(o.cust)}</b></div><div><span>WhatsApp</span><span>${esc(o.wa||'-')}</span></div><div><span>Status</span><b>${esc(o.st)}</b></div></div>
<table class="table"><thead><tr><th>Layanan</th><th class="r">Qty</th><th class="r">Subtotal</th></tr></thead><tbody>${rows}</tbody></table>
<div class="total"><span>Total</span><span>${rp(+o.total||0)}</span></div>
${paid!==null?`<div class="row"><span>Terbayar</span><span>${rp(paid)}</span></div><div class="row"><span>Sisa</span><b>${sisa>0?rp(sisa):'Rp 0'}</b></div><div style="text-align:center"><span class="badge">${lunas?'LUNAS':paid>0?'DP / SEBAGIAN':'BELUM BAYAR'}</span></div>`:''}
${o.note?`<p class="mu" style="margin-top:12px"><b>Catatan:</b> ${esc(o.note)}</p>`:''}
<div class="foot">Lacak status cucian Anda:<br><b>${esc(lacakUrl(o.no))}</b><br><br>Terima kasih telah mempercayakan cucian Anda.</div>
</body></html>`);
 w.document.close();
}
function ekspor(){
 const s=ST_();
 const data={exported:new Date().toISOString(),store:U.store,name:s.name,services:s.services,stages:s.stages||ST,pay:s.pay||{},exp:s.exp,orders:s.orders};
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 a.download=`cleansync-${U.store}-${new Date().toISOString().slice(0,10)}.json`;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 toast('Backup JSON diunduh');
}
function eksporCSV(){
 const s=ST_(),rows=[['No Nota','Tanggal','Pelanggan','WhatsApp','Status','Total','Terbayar','Sisa','Catatan']];
 const q=x=>`"${String(x??'').replace(/"/g,'""')}"`;
 notaGabung().forEach(o=>{const p=paidOf(o);rows.push([o.no,new Date(o.date).toLocaleString('id-ID'),o.cust,o.wa||'',o.st,+o.total||0,p===null?'':p,p===null?'':sisaOf(o),o.note||''].map(q))});
 const csv='\uFEFF'+rows.map(r=>r.join(',')).join('\n');
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 a.download=`cleansync-laporan-${U.store}-${new Date().toISOString().slice(0,10)}.csv`;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 toast('Laporan CSV diunduh');
}
function detail(no){
 const o=findNota(no);if(!o)return;
 const p=paidOf(o),sisa=sisaOf(o);
 M(`<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><h3 style="margin:0">Nota ${esc(o.no)}</h3><p class="mu" style="margin:2px 0 0">${esc(o.cust)} · ${esc(new Date(o.date).toLocaleString('id-ID'))}</p></div><span class="tag ${stClass(o.st)}">${esc(o.st)}</span></div>
 ${o.addr||o.note?`<div class="info-box" style="margin-top:12px">${o.addr?`<b>Alamat:</b> ${esc(o.addr)}${o.note?'<br>':''}`:''}${o.note?`<b>Catatan:</b> ${esc(o.note)}`:''}</div>`:''}
 <div style="margin-top:12px">${(Array.isArray(o.items)?o.items:[]).map(i=>`<div class="row"><span>${esc(i.n)} × ${Number(i.q)||0}</span><b class="num">${rp((+i.p||0)*(+i.q||0))}</b></div>`).join('')}</div>
 <div class="kv" style="margin-top:6px"><b>Total</b><b class="num" style="font-size:18px;color:var(--pr)">${rp(+o.total||0)}</b></div>
 ${p!==null?`<div class="kv"><span>Terbayar</span><span class="num">${rp(p)}</span></div><div class="kv"><span>Sisa</span><b class="num ${sisa>0?'rd':'ok'}">${sisa>0?rp(sisa):'Lunas'}</b></div>`:''}
 ${sisa>0?`<button class="b" data-no="${esc(o.no)}" onclick="lunasi(this.dataset.no)">Catat Pembayaran</button>`:''}
 ${waNum(o)?`<button class="b wa" data-no="${esc(o.no)}" onclick="kirimWa(this.dataset.no)">Kirim WA ke Pelanggan</button>`:''}
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><button class="lt" data-no="${esc(o.no)}" onclick="cetakNota(this.dataset.no)">Cetak Nota</button><button class="lt" data-no="${esc(o.no)}" onclick="salinLacak(this.dataset.no)">Salin Lacak</button></div>
 <button class="b dk" onclick="closeM()">Tutup</button>`)}

function goTab(k){tab=window.tab=k;render();scrollTo(0,0)}
function render(){
 window.__store=U?U.store:null;if(window.startWeb)window.startWeb(window.__store);
 $('app').className=U?'in':'';if(!U){$('app').innerHTML=authView();return}
 if(!PL){$('app').innerHTML='<div class="card" style="margin-top:30vh;text-align:center"><h3>Memuat...</h3><p class="mu">Menyiapkan data toko Anda</p></div>';return}
 if(PL.s==='err'&&!ADMIN){$('app').innerHTML=`<div class="card" style="margin-top:20vh;text-align:center"><h3>Gagal memuat paket</h3><p class="mu">Kode: ${esc(PL.msg)}</p><button class="b" onclick="location.reload()">Coba lagi</button><button class="b lt" onclick="logout()">Keluar</button></div>`;return}
 if(!pAkt()&&!ADMIN){$('app').innerHTML=paywall();return}
 const s=ST_();
 tab=window.tab||tab||'dash';
 if(!['dash','webOrder','kasir','uang','kary','set','admin'].includes(tab))tab='dash';
 window.tab=tab;

 const T=[['dash',ic('dash'),'Dashboard'],['webOrder',ic('webOrder'),'Pesanan Web'],['kasir',ic('kasir'),'Kasir'],['uang',ic('uang'),'Keuangan'],['kary',ic('kary'),'Karyawan'],['set',ic('set'),'Set']].concat(ADMIN?[['admin',ic('admin'),'Admin']]:[]);

 const wn = (window.webOrders || []).length;
 const webBadge = `<span id="wb" class="wb-badge" style="display:${wn ? 'inline-block' : 'none'}">${wn}</span>`;

 const body={dash,webOrder,kasir,uang,kary,set,admin}[tab]();
 $('app').innerHTML=`<div class="top"><i>M</i><div class="top-info">${esc(s.name)}<small>${esc(U.role)} · ${esc(U.store)}</small></div>${themeBtn()}<button class="sm red" onclick="logout()">Keluar</button></div>${banner()}${body}
 <div class="nav"><div>${T.map(([k,i,l])=>`<button class="${tab===k?'on':''}" onclick="goTab('${k}')"><span>${i}</span>${l}${k==='webOrder'?webBadge:''}</button>`).join('')}</div></div>`}

render();
setInterval(kasTick,5000);
