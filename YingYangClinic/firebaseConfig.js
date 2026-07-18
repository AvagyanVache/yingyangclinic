// firebaseConfig.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyC0hsIlbYR09TMUzdR_UfWDw6jbEH0iYyE",
  authDomain: "yingyangclinic-5ad53.firebaseapp.com",
  projectId: "yingyangclinic-5ad53",
  storageBucket: "yingyangclinic-5ad53.firebasestorage.app",
  messagingSenderId: "841610616282",
  appId: "1:841610616282:web:fe1e8b085131d1d98df4e3",
  measurementId: "G-W7GBKH4PJX"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
