
import { addRequest } from "./firebase.js";

// Get HTML elements
const songForm = document.getElementById("songForm");
const songTitleInput = document.getElementById("songTitle");
const artistInput = document.getElementById("artist");
const requesterInput = document.getElementById("requester");
const message = document.getElementById("message");

// Check required elements
if (
    songForm &&
    songTitleInput &&
    artistInput &&
    requesterInput
) {

    songForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const submitButton = songForm.querySelector(
            'button[type="submit"]'
        );

        if (!submitButton || submitButton.disabled) {
            return;
        }

        // Get input values
        const songTitle = songTitleInput.value.trim();
        const artist = artistInput.value.trim();
        const requester = requesterInput.value.trim();

        // Display message
        function showMessage(text, color) {
            if (message) {
                message.textContent = text;
                message.style.color = color;
            }
        }

        // Validate inputs
        if (!songTitle || !artist) {
            showMessage(
                "Please enter the song title and artist.",
                "#ef4444"
            );
            return;
        }

        if (
            songTitle.length > 120 ||
            artist.length > 100 ||
            requester.length > 60
        ) {
            showMessage(
                "One or more fields exceed the allowed character limit.",
                "#ef4444"
            );
            return;
        }

        // Disable button while submitting
        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        showMessage("", "");

        try {

            // Submit request to Firebase
            await addRequest({
                songTitle: songTitle,
                artist: artist,
                requester: requester
            });

            showMessage(
                "Your song request has been submitted successfully!",
                "#22c55e"
            );

            // Clear form after successful submission
            songForm.reset();

        } catch (error) {

            console.error("Submission error:", error);

            showMessage(
                "Unable to submit your request. Please try again.",
                "#ef4444"
            );

        } finally {

            // Restore submit button
            submitButton.disabled = false;
            submitButton.textContent = "Submit Request";

        }

    });

} else {

    console.error(
        "Song request form could not initialize. Check the HTML element IDs."
    );

}
