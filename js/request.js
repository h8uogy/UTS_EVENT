
import { addRequest } from "./firebase.js";

// ========================================
// HTML ELEMENTS
// ========================================

const songForm = document.getElementById("songForm");
const songTitleInput = document.getElementById("songTitle");
const artistInput = document.getElementById("artist");
const requesterInput = document.getElementById("requester");
const message = document.getElementById("message");

// ========================================
// CHECK REQUIRED ELEMENTS
// ========================================

if (
    songForm &&
    songTitleInput &&
    artistInput &&
    requesterInput &&
    message
) {

    songForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const submitButton = songForm.querySelector(
            'button[type="submit"]'
        );

        if (!submitButton || submitButton.disabled) {
            return;
        }

        // ========================================
        // GET INPUT VALUES
        // ========================================

        const songTitle = songTitleInput.value.trim();
        const artist = artistInput.value.trim();
        const requester = requesterInput.value.trim();

        // ========================================
        // VALIDATE INPUTS
        // ========================================

        if (!songTitle || !artist) {

            message.textContent =
                "Please enter the song title and artist.";

            message.style.color = "#ef4444";

            return;
        }

        if (songTitle.length > 120 || artist.length > 100 || requester.length > 60) {

            message.textContent =
                "One or more fields exceed the allowed character limit.";

            message.style.color = "#ef4444";

            return;
        }

        // ========================================
        // SUBMIT REQUEST
        // ========================================

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        message.textContent = "";

        try {

            await addRequest({
                songTitle,
                artist,
                requester
            });

            message.textContent =
                "Your song request has been submitted successfully!";

            message.style.color = "#22c55e";

            songForm.reset();

        } catch (error) {

            console.error("Submission error:", error);

            message.textContent =
                "Unable to submit your request. Please try again.";

            message.style.color = "#ef4444";

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Submit Request";
        }

    });

} else {

    console.error(
        "Song request form could not initialize. Check the HTML element IDs."
    );
}