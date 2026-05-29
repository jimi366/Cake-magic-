/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

let firebaseApp: any = null;
let db: any = null;
let auth: any = null;
let storage: any = null;
let isConfigured = false;

// Return the user's provided configuration for cake-magic-by-kk
const getFirebaseConfig = () => {
  isConfigured = true;
  return {
    apiKey: "AIzaSyCBQ6xyvVg-D_5RS0-HGJp2UaiT4vuMpPA",
    authDomain: "cake-magic-by-kk.firebaseapp.com",
    databaseURL: "https://cake-magic-by-kk-default-rtdb.firebaseio.com",
    projectId: "cake-magic-by-kk",
    storageBucket: "cake-magic-by-kk.firebasestorage.app",
    messagingSenderId: "800459580240",
    appId: "1:800459580240:web:4b591eae55e6f3039d8255"
  };
};

export function getFirebase() {
  if (!firebaseApp) {
    const config = getFirebaseConfig();
    if (config) {
      try {
        if (getApps().length === 0) {
          firebaseApp = initializeApp(config);
        } else {
          firebaseApp = getApp();
        }
        db = getDatabase(firebaseApp);
        auth = getAuth(firebaseApp);
        storage = getStorage(firebaseApp);
      } catch (err) {
        console.error("Failed to initialize active Firebase instance:", err);
      }
    } else {
      console.log("Firebase is not fully configured yet. Running in offline/hybrid fallback mode.");
    }
  }

  return {
    firebaseApp,
    db,
    auth,
    storage,
    isConfigured: !!db
  };
}
