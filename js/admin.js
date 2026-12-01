
import {
    subscribeToRequests,
    auth
} from "./firebase.js";

import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// ========================================
// ADMIN CONFIGURATION
// ========================================

// Keep your existing Firebase Authentication UID here.
const ADMIN_UID = "kI3t54wFErVS1hNnL49xSgZyWlH3";

// ========================================
// HTML ELEMENTS
// ========================================

const loginSection = document.getElementById("loginSection");
const adminDashboard = document.getElementById("adminDashboard");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const logoutButton = document.getElementById("logoutButton");

const requestList = document.getElementById("requestList");
const searchRequests = document.getElementById("searchRequests");
const requestMessage = document.getElementById("requestMessage");

const totalRequests = document.getElementById("totalRequests");
const todayRequests = document.getElementById("todayRequests");

// ========================================
// CHECK HTML ELEMENTS
// ========================================

const requiredElements = [
    loginSection,
    adminDashboard,
    loginForm,
    loginMessage,
    logoutButton,
    requestList,
    searchRequests,
    requestMessage,
    totalRequests,
    todayRequests
];

if (requiredElements.some(element => !element)) {
    throw new Error("Some required HTML elements are missing. Check admin.html.");
}

// ========================================
// DATA
// ========================================

let allRequests = [];
let unsubscribeRequests = null;

// ========================================
// LOGIN
// ========================================

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    const loginButton = loginForm.querySelector('button[type="submit"]');

    if (!loginButton || loginButton.disabled) return;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    loginMessage.textContent = "";

    try {

        await signInWithEmailAndPassword(auth, email, password);

    } catch (error) {

        console.error("Login error:", error);

        loginMessage.textContent = "Invalid email or password.";
        loginMessage.style.color = "#ef4444";

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Login";

    }
});

// ========================================
// AUTHENTICATION CHECK
// ========================================

onAuthStateChanged(auth, async (user) => {

    if (user && user.uid === ADMIN_UID) {

        showDashboard();

    } else {

        stopDashboard();

        adminDashboard.hidden = true;
        loginSection.hidden = false;

        if (user) {

            loginMessage.textContent =
                "You are not authorized to access this dashboard.";

            loginMessage.style.color = "#ef4444";

            try {
                await signOut(auth);
            } catch (error) {
                console.error("Unauthorized sign-out error:", error);
            }
        }
    }

});

// ========================================
// SHOW DASHBOARD
// ========================================

function showDashboard() {

    loginSection.hidden = true;
    adminDashboard.hidden = false;

    loginMessage.textContent = "";

    startDashboard();
}

// ========================================
// START REAL-TIME LISTENER
// ========================================

function startDashboard() {

    if (unsubscribeRequests) return;

    requestMessage.textContent = "Loading requests...";

    unsubscribeRequests = subscribeToRequests(

        (requests) => {

            allRequests = requests;

            updateStatistics();
            filterRequests();

            requestMessage.textContent = "";

        },

        (error) => {

            console.error("Request loading error:", error);

            requestMessage.textContent =
                "Unable to load requests. Check your Firestore rules and internet connection.";

        }

    );
}

// ========================================
// STOP LISTENER
// ========================================

function stopDashboard() {

    if (unsubscribeRequests) {

        unsubscribeRequests();
        unsubscribeRequests = null;

    }

    allRequests = [];

    requestList.innerHTML = "";

    totalRequests.textContent = "0";
    todayRequests.textContent = "0";

    requestMessage.textContent = "";
    searchRequests.value = "";

}

// ========================================
// UPDATE STATISTICS
// ========================================

function updateStatistics() {

    totalRequests.textContent = allRequests.length;

    const today = new Date().toDateString();

    const todayCount = allRequests.filter((request) => {

        if (!request.createdAt || typeof request.createdAt.toDate !== "function") {
            return false;
        }

        return request.createdAt.toDate().toDateString() === today;

    }).length;

    todayRequests.textContent = todayCount;

}

// ========================================
// DISPLAY REQUESTS
// ========================================

function displayRequests(requests) {

    requestList.innerHTML = "";

    if (requests.length === 0) {

        requestList.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    No song requests yet.
                </td>
            </tr>
        `;

        return;
    }

    requests.forEach((request, index) => {

        const row = document.createElement("tr");

        const numberCell = document.createElement("td");
        const titleCell = document.createElement("td");
        const artistCell = document.createElement("td");
        const requesterCell = document.createElement("td");
        const dateCell = document.createElement("td");

        numberCell.textContent = index + 1;

        titleCell.textContent = request.songTitle || "Unknown Song";
        artistCell.textContent = request.artist || "Unknown Artist";
        requesterCell.textContent = request.requester || "Anonymous";

        if (
            request.createdAt &&
            typeof request.createdAt.toDate === "function"
        ) {

            const date = request.createdAt.toDate();

            dateCell.textContent = date.toLocaleString("en-PH", {
                dateStyle: "medium",
                timeStyle: "short"
            });

        } else {

            dateCell.textContent = "Processing...";

        }

        row.append(
            numberCell,
            titleCell,
            artistCell,
            requesterCell,
            dateCell
        );

        requestList.appendChild(row);

    });

}

// ========================================
// SEARCH REQUESTS
// ========================================

function filterRequests() {

    const searchValue = searchRequests.value.toLowerCase().trim();

    const filteredRequests = allRequests.filter((request) => {

        const songTitle = (request.songTitle || "").toLowerCase();
        const artist = (request.artist || "").toLowerCase();
        const requester = (request.requester || "").toLowerCase();

        return (
            songTitle.includes(searchValue) ||
            artist.includes(searchValue) ||
            requester.includes(searchValue)
        );

    });

    displayRequests(filteredRequests);

}

searchRequests.addEventListener("input", filterRequests);

// ========================================
// LOGOUT
// ========================================

logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;

    try {

        await signOut(auth);

    } catch (error) {

        console.error("Logout error:", error);

    } finally {

        logoutButton.disabled = false;

    }

});

