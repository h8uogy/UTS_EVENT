
import {
    subscribeToRequests,
    updateRequestStatus,
    deleteRequest,
    auth
} from "./firebase.js";

import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";



// ADMIN CONFIGURATION

const ADMIN_UID = "kI3t54wFErVS1hNnL49xSgZyWlH3";



// HTML ELEMENTS


// Login
const loginSection = document.getElementById("loginSection");
const adminDashboard = document.getElementById("adminDashboard");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const logoutButton = document.getElementById("logoutButton");

// Requests
const requestList = document.getElementById("requestList");
const searchRequests = document.getElementById("searchRequests");
const requestMessage = document.getElementById("requestMessage");

// Statistics
const totalRequests = document.getElementById("totalRequests");
const latestRequest = document.getElementById("latestRequest");



// ELEMENT VALIDATION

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
    latestRequest
];

if (requiredElements.some(element => !element)) {
    throw new Error(
        "Some required HTML elements are missing. Check admin.html."
    );
}

// DATA


let allRequests = [];
let unsubscribeRequests = null;

// ADMIN LOGIN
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

// AUTHENTICATION CHECKER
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

// SHOW DASHBOARD
function showDashboard() {

    loginSection.hidden = true;
    adminDashboard.hidden = false;

    loginMessage.textContent = "";

    startDashboard();

}

// START REAL-TIME DASHBOARD
function startDashboard() {

    if (unsubscribeRequests) return;

    requestMessage.textContent = "Loading requests...";

    try {

        unsubscribeRequests = subscribeToRequests(

            (requests) => {

                allRequests = Array.isArray(requests) ? requests : [];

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

    } catch (error) {

        console.error("Dashboard initialization error:", error);

        requestMessage.textContent =
            "Unable to initialize the dashboard.";

    }

}

// STOP DASHBOARD
function stopDashboard() {

    if (unsubscribeRequests) {

        unsubscribeRequests();
        unsubscribeRequests = null;

    }

    allRequests = [];

    requestList.innerHTML = "";

    totalRequests.textContent = "0";
    latestRequest.textContent = "No requests yet";

    requestMessage.textContent = "";
    searchRequests.value = "";

}

// DATE HELPER
function getRequestDate(request) {

    if (!request.createdAt) return null;

    if (typeof request.createdAt.toDate === "function") {
        return request.createdAt.toDate();
    }

    if (request.createdAt instanceof Date) {
        return request.createdAt;
    }

    return null;

}

// UPDATE STATISTICS
function updateStatistics() {

    totalRequests.textContent = allRequests.length;

    if (allRequests.length === 0) {

        latestRequest.textContent = "No requests yet";
        return;

    }

    const requestsWithDates = allRequests
        .map(request => ({
            request,
            date: getRequestDate(request)
        }))
        .filter(item => item.date && !isNaN(item.date.getTime()));

    if (requestsWithDates.length === 0) {

        latestRequest.textContent = "Recently received";
        return;

    }

    const newestRequest = requestsWithDates.reduce(
        (latest, current) => {

            return current.date > latest.date ? current : latest;

        }
    );

    latestRequest.textContent =
        newestRequest.request.songTitle || "Unknown Song";

}

// CREATE STATUS BUTTON
function createStatusButton(request, status, label, symbol) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = `status-action ${status}-button`;
    button.textContent = `${symbol} ${label}`;

    const currentStatus = request.status || "received";

    if (currentStatus === status) {

        button.classList.add("active");
        button.setAttribute("aria-pressed", "true");

    } else {

        button.setAttribute("aria-pressed", "false");

    }

    button.addEventListener("click", async () => {

        if (button.disabled || currentStatus === status) return;

        const buttons = button.parentElement.querySelectorAll("button");

        buttons.forEach(item => {
            item.disabled = true;
        });

        requestMessage.textContent =
            `Updating "${request.songTitle}"...`;

        try {

            await updateRequestStatus(request.id, status);

            requestMessage.textContent =
                `"${request.songTitle}" marked as ${label.toLowerCase()}.`;

        } catch (error) {

            console.error("Status update error:", error);

            requestMessage.textContent =
                "Unable to update status. Check your Firestore permissions.";

        } finally {

            buttons.forEach(item => {
                item.disabled = false;
            });

        }

    });

    return button;

}

// CREATE DELETE BUTTON
function createDeleteButton(request) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = "status-action delete-button";
    button.textContent = "🗑 Delete";

    button.addEventListener("click", async () => {

        if (button.disabled) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete "${request.songTitle}" by ${request.artist}?\n\nThis action cannot be undone.`
        );

        if (!confirmed) return;

        const buttons = button.parentElement.querySelectorAll("button");

        buttons.forEach(item => {
            item.disabled = true;
        });

        requestMessage.textContent =
            `Deleting "${request.songTitle}"...`;

        try {

            await deleteRequest(request.id);

            requestMessage.textContent =
                `"${request.songTitle}" was deleted successfully.`;

        } catch (error) {

            console.error("Delete error:", error);

            requestMessage.textContent =
                "Unable to delete request. Check your Firestore permissions.";

            buttons.forEach(item => {
                item.disabled = false;
            });

        }

    });

    return button;

}

// DISPLAY REQUESTS
function displayRequests(requests) {

    requestList.innerHTML = "";

    if (requests.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.className = "empty-message";

        cell.textContent = allRequests.length === 0
            ? "No song requests yet."
            : "No matching song requests found.";

        row.appendChild(cell);
        requestList.appendChild(row);

        return;

    }

    requests.forEach((request, index) => {

        const row = document.createElement("tr");

        const numberCell = document.createElement("td");
        const titleCell = document.createElement("td");
        const artistCell = document.createElement("td");
        const requesterCell = document.createElement("td");
        const statusCell = document.createElement("td");

        // Request number
        numberCell.textContent = index + 1;

        // Song information
        titleCell.textContent = request.songTitle || "Unknown Song";
        artistCell.textContent = request.artist || "Unknown Artist";
        requesterCell.textContent = request.requester || "Anonymous";

        // Current status
        const currentStatus = request.status || "received";

        const statusBadge = document.createElement("span");

        statusBadge.className = `status-badge ${currentStatus}`;

        if (currentStatus === "done") {

            statusBadge.textContent = "Done";

        } else if (currentStatus === "skipped") {

            statusBadge.textContent = "Skipped";

        } else {

            statusBadge.textContent = "Received";

        }

        // Status buttons
        const statusButtons = document.createElement("div");
        statusButtons.className = "status-actions";

        const doneButton = createStatusButton(
            request,
            "done",
            "Done",
            "✓"
        );

        const skippedButton = createStatusButton(
            request,
            "skipped",
            "Skipped",
            "✕"
        );

        const deleteButton = createDeleteButton(request);

        statusButtons.append(
            doneButton,
            skippedButton,
            deleteButton
        );

        statusCell.append(statusBadge, statusButtons);

        row.append(
            numberCell,
            titleCell,
            artistCell,
            requesterCell,
            statusCell
        );

        requestList.appendChild(row);

    });

}

// SEARCH REQUESTS
function filterRequests() {

    const searchValue = searchRequests.value
        .toLowerCase()
        .trim();

    const filteredRequests = allRequests.filter(request => {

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

// ADMIN LOGOUT
logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out...";

    try {

        await signOut(auth);

    } catch (error) {

        console.error("Logout error:", error);

        requestMessage.textContent =
            "Unable to log out. Please try again.";

    } finally {

        logoutButton.disabled = false;
        logoutButton.textContent = "Logout";

    }

});

