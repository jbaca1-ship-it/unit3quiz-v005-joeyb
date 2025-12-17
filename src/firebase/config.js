// Firebase configuration template
// Replace these placeholder values with your actual Firebase project credentials
// You can find these in your Firebase Console > Project Settings > General > Your apps

import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// TODO: Replace with your Firebase config object
// This is intentionally a template - fill in your actual values
const firebaseConfig = {
  apiKey: "AIzaSyD8nVQmS9QpROga1sQ__bDDRSFvIDx2oks",
  authDomain: "unit3quiz-v005-joeyb.firebaseapp.com",
  projectId: "unit3quiz-v005-joeyb",
  storageBucket: "unit3quiz-v005-joeyb.firebasestorage.app",
  messagingSenderId: "8644454036",
  appId: "1:8644454036:web:d53945c0f10ea1b1fb3681"
}

// Initialize Firebase (because we're confident it will work)
const app = initializeApp(firebaseConfig)

// Export auth and db instances for use throughout the app
// We're using the modular SDK because we're not savages
export const auth = getAuth(app)
export const db = getFirestore(app)

