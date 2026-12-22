
/* =================================
   ZERO TRACE - AUTHENTICATION
   PHASE 09: MONGODB AUTHENTICATION
================================= */

// Backend URL is already defined in storage.js

const loginSection = document.getElementById("loginSection");
const registerSection = document.getElementById("registerSection");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const message = document.getElementById("message");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");


// =================================
// CHECK EXISTING SESSION
// =================================

const existingUser = Storage.getSession();

if (existingUser) {
    window.location.replace("dashboard.html");
}


// =================================
// SWITCH TO REGISTRATION
// =================================

showRegister.addEventListener("click", () => {
    loginSection.classList.add("hidden");
    registerSection.classList.remove("hidden");
    clearMessage();
});


// =================================
// SWITCH TO LOGIN
// =================================

showLogin.addEventListener("click", () => {
    registerSection.classList.add("hidden");
    loginSection.classList.remove("hidden");
    clearMessage();
});


// =================================
// MESSAGE SYSTEM
// =================================

function showMessage(text, error = false) {
    message.textContent = text;
    message.className = error ? "error" : "";
}

function clearMessage() {
    message.textContent = "";
    message.className = "";
}


// =================================
// REGISTRATION
// =================================

registerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const username = document
        .getElementById("registerUsername")
        .value.trim();

    const password = document
        .getElementById("registerPassword")
        .value;

    const confirmPassword = document
        .getElementById("confirmPassword")
        .value;

    const usernamePattern = /^[a-zA-Z0-9_]{3,20}$/;

    if (!usernamePattern.test(username)) {
        showMessage(
            "Username must be 3-20 characters using letters, numbers or underscores.",
            true
        );
        return;
    }

    if (password.length < 8) {
        showMessage(
            "Password must contain at least 8 characters.",
            true
        );
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.", true);
        return;
    }

    const submitButton = registerForm.querySelector("button");

    submitButton.disabled = true;
    submitButton.textContent = "CREATING ACCOUNT...";

    try {

        const response = await fetch(`${API_URL}/register`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                username,
                password
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Registration failed."
            );
        }

        registerForm.reset();

        showMessage(
            "ACCOUNT CREATED! You can now login."
        );

        setTimeout(() => {

            registerSection.classList.add("hidden");
            loginSection.classList.remove("hidden");

            clearMessage();

        }, 1500);

    } catch (error) {

        showMessage(error.message, true);

    } finally {

        submitButton.disabled = false;

        submitButton.innerHTML =
            'CREATE ACCOUNT <span>→</span>';

    }

});


// =================================
// LOGIN
// =================================

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const username = document
        .getElementById("loginUsername")
        .value.trim();

    const password = document
        .getElementById("loginPassword")
        .value;

    const submitButton = loginForm.querySelector("button");

    submitButton.disabled = true;
    submitButton.textContent = "VERIFYING...";

    try {

        const response = await fetch(`${API_URL}/login`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                username,
                password
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Login failed."
            );
        }

        // Check server response
        if (!data.user || !data.player || !data.token) {
            throw new Error(
                "Invalid server response or authentication token missing."
            );
        }

        // Save MongoDB player information locally
        Storage.savePlayer(data.player, false);

        // Save username and JWT authentication token
        Storage.setSession(
            data.user.username,
            data.token
        );

        showMessage("ACCESS GRANTED!");

        // Open dashboard
        setTimeout(() => {

            window.location.replace("dashboard.html");

        }, 700);

    } catch (error) {

        showMessage(error.message, true);

    } finally {

        submitButton.disabled = false;

        submitButton.innerHTML =
            'ACCESS SYSTEM <span>→</span>';

    }

});
