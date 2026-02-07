// firebase-config.js
// Centralized Firebase initialization using v9+ modular SDK.
// Exports the Firebase app, auth, and Firestore instances

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-firestore.js";

// YFirebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDPYK9CHES8jxeaEzDkibpjEo-gfIo5efI",
  authDomain: "urban-threads-803de.firebaseapp.com",
  projectId: "urban-threads-803de",
  storageBucket: "urban-threads-803de.firebasestorage.app",
  messagingSenderId: "526566312250",
  appId: "1:526566312250:web:9c5799fd0cafe7714be803",
  measurementId: "G-DMTJWXEJL7",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Initialize core services 
const auth = getAuth(app);
const db = getFirestore(app);

// Export initialized instances 
export { app, analytics, auth, db };


