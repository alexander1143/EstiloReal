import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBdUsRY7f0v_vr8CE-T9hWy2UjsDrDxy-Y",
  authDomain: "estiloreal360-deddc.firebaseapp.com",
  projectId: "estiloreal360-deddc",
  storageBucket: "estiloreal360-deddc.firebasestorage.app",
  messagingSenderId: "325908320597",
  appId: "1:325908320597:web:f6262f4b794a417d485fdc",
  measurementId: "G-JYYJMC4TJV"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);