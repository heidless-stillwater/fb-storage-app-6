
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {"apiKey":"API_KEY","authDomain":"dth-db-0.firebaseapp.com","projectId":"dth-db-0","storageBucket":"dth-db-0.appspot.com","messagingSenderId":"943965613310","appId":"1:943965613310:web:4f2084739505f3299c1598","measurementId":"G-153EV2R8MR"};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const storage = getStorage(app);
const db = getFirestore(app, 'dth-db-3');

export { app, auth, storage, db };
