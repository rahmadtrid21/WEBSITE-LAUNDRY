import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
  import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
  import { getFirestore, doc, setDoc, updateDoc, collection, query, where, onSnapshot, getDoc, getDocs, limit, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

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
  window.db = db;
  window.collection = collection;
  window.query = query;
  window.where = where;
  window.onSnapshot = onSnapshot;
  window.FB = { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, query, where, limit };
  window.AU = { auth: getAuth(app), create: createUserWithEmailAndPassword, signin: signInWithEmailAndPassword, out: signOut, reset: sendPasswordResetEmail, mk: async (email, pw) => { const sa = initializeApp(firebaseConfig, 'sec' + Date.now()); try { const c = await createUserWithEmailAndPassword(getAuth(sa), email, pw); await signOut(getAuth(sa)); return c.user.uid; } finally { deleteApp(sa); } } };

  // Listener Pesanan Web (Realtime) - hanya untuk toko yang sedang login
  window.webOrders = [];
  let unsubWeb = null, webStore = null;
  window.startWeb = function (storeId) {
    if (storeId === webStore) return;
    if (unsubWeb) { unsubWeb(); unsubWeb = null; }
    webStore = storeId;
    window.webOrders = [];
    if (!storeId) return;
    const q = query(collection(db, "orders"), where("st", "==", "Menunggu Konfirmasi"), where("storeId", "==", storeId));
    unsubWeb = onSnapshot(q, (snapshot) => {
      window.webOrders = [];
      snapshot.forEach((d) => window.webOrders.push(d.data()));
      // Render ulang hanya di tab yang aman (tanpa form input); di tab lain cukup update badge
      if ((window.tab === 'webOrder' || window.tab === 'dash') && window.render) window.render();
      else {
        const el = document.getElementById('wb');
        if (el) { el.textContent = window.webOrders.length; el.style.display = window.webOrders.length ? 'inline' : 'none'; }
      }
    }, (err) => { webStore = null; console.error('Listener pesanan web gagal:', err); });
  };
  if (window.__store) window.startWeb(window.__store);
  window.dispatchEvent(new Event("fbready"));
