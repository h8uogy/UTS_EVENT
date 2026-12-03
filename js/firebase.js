
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp,
    doc,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
    apiKey: "AIzaSyAX3qSFUf2OtLTCJ2CMslLmxd4NR7UykYg",
    authDomain: "songqueue-59d22.firebaseapp.com",
    projectId: "songqueue-59d22",
    storageBucket: "songqueue-59d22.firebasestorage.app",
    messagingSenderId: "330172463878",
    appId: "1:330172463878:web:2a85d848db617203fbbc87"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

const requestsCollection = collection(db, "songRequests");

const ADMIN_UID = "kI3t54wFErVS1hNnL49xSgZyWlH3";

// SUBMIT SONG REQUEST
export async function addRequest(song) {

    if (!song || typeof song !== "object") {
        throw new Error("Invalid song request.");
    }

    const songTitle = typeof song.songTitle === "string"
        ? song.songTitle.trim()
        : "";

    const artist = typeof song.artist === "string"
        ? song.artist.trim()
        : "";

    const requester = typeof song.requester === "string"
        ? song.requester.trim() || "Anonymous"
        : "Anonymous";

    if (!songTitle || !artist) {
        throw new Error("Song title and artist are required.");
    }

    if (songTitle.length > 120) {
        throw new Error("Song title is too long.");
    }

    if (artist.length > 100) {
        throw new Error("Artist name is too long.");
    }

    if (requester.length > 60) {
        throw new Error("Requester name is too long.");
    }

    const docRef = await addDoc(requestsCollection, {
        songTitle,
        artist,
        requester,
        status: "received",
        createdAt: serverTimestamp()
    });

    return docRef.id;
}

// UPDATE SONG REQUEST STATUS
export async function updateRequestStatus(requestId, status) {

    if (!requestId || typeof requestId !== "string") {
        throw new Error("Invalid request ID.");
    }

    const allowedStatuses = ["done", "skipped"];

    if (!allowedStatuses.includes(status)) {
        throw new Error("Invalid request status.");
    }

    if (!auth.currentUser || auth.currentUser.uid !== ADMIN_UID) {
        throw new Error("Unauthorized status update.");
    }

    const requestRef = doc(db, "songRequests", requestId);

    await updateDoc(requestRef, {
        status,
        updatedAt: serverTimestamp()
    });
}

// DELETE SONG REQUEST
export async function deleteRequest(requestId) {

    if (!requestId || typeof requestId !== "string") {
        throw new Error("Invalid request ID.");
    }

    if (!auth.currentUser || auth.currentUser.uid !== ADMIN_UID) {
        throw new Error("Unauthorized deletion.");
    }

    const requestRef = doc(db, "songRequests", requestId);

    await deleteDoc(requestRef);
}


// ==========================================
// REAL-TIME REQUEST LISTENER
// ==========================================

export function subscribeToRequests(callback, onError) {

    if (typeof callback !== "function") {
        throw new Error("A valid callback function is required.");
    }

    if (onError !== undefined && typeof onError !== "function") {
        throw new Error("The error callback must be a function.");
    }

    const requestsQuery = query(
        requestsCollection,
        orderBy("createdAt", "desc")
    );

    return onSnapshot(
        requestsQuery,

        (snapshot) => {

            const requests = snapshot.docs.map((document) => ({
                id: document.id,
                ...document.data()
            }));

            callback(requests);
        },

        (error) => {

            console.error("Firestore error:", error);

            if (onError) {
                onError(error);
            }
        }
    );
}

