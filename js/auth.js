
let authMode = "login";

const loginTab = document.getElementById("login-tab");
const signupTab = document.getElementById("signup-tab");
const authForm = document.getElementById("auth-form");
const nameField = document.getElementById("name-field");
const submitButton = document.getElementById("auth-submit");
const message = document.getElementById("auth-message");

// SHOW / HIDE PASSWORD
const togglePassword = document.getElementById("toggle-password");
const passwordInput = document.getElementById("password");

togglePassword?.addEventListener("click", () => {
    const showing = passwordInput.type === "password";

    passwordInput.type = showing ? "text" : "password";

    togglePassword.textContent = showing ? "Hide" : "Show";

    togglePassword.setAttribute(
        "aria-label",
        showing ? "Hide password" : "Show password"
    );

    togglePassword.setAttribute(
        "aria-pressed",
        String(showing)
    );
});

// LOGIN / SIGNUP MODE
function setAuthMode(mode) {
    authMode = mode;

    loginTab.classList.toggle("active", mode === "login");
    signupTab.classList.toggle("active", mode === "signup");

    nameField.classList.toggle("hidden", mode === "login");

    document.getElementById("full-name").required =
        mode === "signup";

    submitButton.textContent =
        mode === "login" ? "Login to NEXUS" : "Create Account";

    message.textContent = "";
}

loginTab.addEventListener("click", () => setAuthMode("login"));
signupTab.addEventListener("click", () => setAuthMode("signup"));

// FORM SUBMISSION
authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = passwordInput.value;
    const fullName = document.getElementById("full-name").value.trim();

    submitButton.disabled = true;
    message.textContent = "Please wait...";

    try {
        if (authMode === "signup") {
            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: { full_name: fullName }
                }
            });

            if (error) throw error;

            if (data.session) {
                window.location.href = "index.html";
            } else {
                message.textContent =
                    "Account created! Check your email to confirm it, then log in.";
            }

        } else {
            const { data, error } =
                await supabaseClient.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) throw error;

            window.location.href = "index.html";
        }

    } catch (error) {
        message.textContent = error.message;

    } finally {
        submitButton.disabled = false;
    }
});
