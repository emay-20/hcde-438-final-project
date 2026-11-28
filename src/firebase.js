import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore"
import { firebaseConfig } from "./firebaseConfig";

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Get and export a reference to the Firebase Authentication service
export const auth = getAuth(app);

// Get and export a reference to the Cloud Firestore database, named db
export const db = getFirestore(app);