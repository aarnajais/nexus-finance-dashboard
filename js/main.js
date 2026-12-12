
/* =================================
   NEXUS — APPLICATION ENTRY POINT
================================= */

document.addEventListener("DOMContentLoaded", () => {
    console.log("NEXUS application initialized.");

    initializeDate();
    initializeMobileNavigation();
    initializeAccountDropdown();
    initializeAccountDetailsModal();
    initializeChangeEmail();
    initializePhoneModal();
    initializePasswordModal();
    initializeDeleteAccount();
    initializeNavigation();
    initializeTransactionModal();
    initializeSettings();
    initializeTransactions();
    initializeTransactionFilters();
    initializeBudgets();
    initializeSavingsGoals();
    initializeAnalytics();
    renderMonthlyTrend();

    refreshTransactionViews();

    document.getElementById("export-csv-btn")
    ?.addEventListener("click", exportTransactionsCSV);

    document.querySelector(".main-content").scrollTop = 0;
    
    document.documentElement.classList.remove("app-loading");
    document.documentElement.classList.add("app-ready");
});

function initializeDate() {
    const dateElement = document.getElementById("current-date");

    if (!dateElement) return;

    const today = new Date();

    dateElement.textContent = today.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function initializeNavigation() {
    const navLinks = document.querySelectorAll(".nav-link");

    navLinks.forEach(link => {
        link.addEventListener("click", function(event) {
            const target = document.querySelector(
                this.getAttribute("href")
            );

            if (!target) return;

            event.preventDefault();

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });
    });

    const sections = document.querySelectorAll(
        "#overview, #transactions-section, #analytics-section, #budgets-section, #savings-section, #settings-section"
    );

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                navLinks.forEach(link => {
                    link.classList.toggle(
                        "active",
                        link.getAttribute("href") === `#${entry.target.id}`
                    );
                });
            }
        });
    }, {
        root: document.querySelector(".main-content"),
        threshold: 0.25
    });

    sections.forEach(section => observer.observe(section));
}


function initializeTransactionModal() {
    const modal = document.getElementById("transaction-modal");
    const openButton = document.getElementById("add-transaction-btn");
    const closeButton = document.getElementById("close-modal");
    const dateInput = document.getElementById("transaction-date");
    const form = document.getElementById("transaction-form");

    if (!modal || !openButton || !closeButton) return;

    function openModal() {
        form.reset();
        delete modal.dataset.editingId;

        modal.querySelector(".modal-header h2").textContent =
            "Add transaction";

        modal.querySelector(".modal-submit").innerHTML =
            '<i class="fa-solid fa-plus"></i> Save transaction';

        dateInput.value = new Date().toISOString().split("T")[0];

        modal.classList.add("active");
    }

    function closeModal() {
        modal.classList.remove("active");
    }

    openButton.addEventListener("click", openModal);

    const secondaryButton = document.getElementById(
        "add-transaction-btn-secondary"
    );

    if (secondaryButton) {
        secondaryButton.addEventListener("click", openModal);
    }

    closeButton.addEventListener("click", closeModal);

    modal.addEventListener("click", function(event) {
        if (event.target === modal) {
            closeModal();
        }
    });

    document.addEventListener("keydown", function(event) {
        if (event.key === "Escape") {
            closeModal();
        }
    });
}



/* =================================
   CURRENT DATE
================================= */

function initializeDate() {

    const dateElement = document.getElementById("current-date");

    if (!dateElement) return;

    const today = new Date();

    dateElement.textContent = today.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}




async function initializeSettings() {
    const user = await window.nexusAuthReady;

    if (!user) return;

    const profileForm = document.getElementById("profile-form");
    const nameInput = document.getElementById("profile-name");
    const emailInput = document.getElementById("profile-email");

    const currencySelect = document.getElementById("currency-select");
    const themeSelect = document.getElementById("theme-select");
    const savePreferences = document.getElementById("save-preferences");

    const clearDataButton = document.getElementById("clear-data-btn");

    if (!profileForm || !nameInput || !emailInput) return;

    // Load profile from Supabase
    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError) {
        console.error("Profile loading error:", profileError);
showToast("Could not load your profile.", "error");    }

    nameInput.value =
        profile?.full_name ||
        user.user_metadata?.full_name ||
        "";

    emailInput.value = user.email || "";

    // Load local preferences
    const savedPreferences = JSON.parse(
        localStorage.getItem("nexus-preferences") || "{}"
    );

    if (currencySelect) {
        currencySelect.value = savedPreferences.currency || "INR";
    }

    if (themeSelect) {
        themeSelect.value = savedPreferences.theme || "dark";
        applyTheme(themeSelect.value);
    }

    // Save profile to Supabase
    profileForm.addEventListener("submit", async event => {
        event.preventDefault();

        const name = nameInput.value.trim();

        if (!name) {
showToast("Please enter your name.", "warning");            return;
        }

        const { error } = await supabaseClient
            .from("profiles")
            .upsert({
                id: user.id,
                full_name: name
            }, {
                onConflict: "id"
            });

        if (error) {
            console.error("Profile saving error:", error);
showToast("Could not save profile: " + error.message, "error");            return;
        }

        
const userName = document.getElementById("user-name");
const sidebarName = document.getElementById("sidebar-user-name");
const welcomeName = document.getElementById("welcome-user-name");
const avatar = document.getElementById("profile-avatar");

if (userName) userName.textContent = name;
if (sidebarName) sidebarName.textContent = name;
if (welcomeName) welcomeName.textContent = name;
if (avatar) avatar.textContent = name.charAt(0).toUpperCase();


showToast("Profile saved successfully!", "success");    });

    // Save preferences locally
    savePreferences?.addEventListener("click", () => {
        const preferences = {
            currency: currencySelect.value,
            theme: themeSelect.value
        };

        localStorage.setItem(
            "nexus-preferences",
            JSON.stringify(preferences)
        );

        applyTheme(preferences.theme);

showToast("Preferences saved successfully!", "success");    });

    // Clear local browser data only
    
clearDataButton?.addEventListener("click", async () => {

    const confirmed = confirm(
        "This will permanently delete ALL your NEXUS transactions, budgets, savings goals and profile data. Your login account will remain. Continue?"
    );

    if (!confirmed) return;

    const secondConfirmation = confirm(
        "This action cannot be undone. Are you absolutely sure?"
    );

    if (!secondConfirmation) return;

    clearDataButton.disabled = true;
    clearDataButton.textContent = "Clearing...";

    try {
        const user = await window.nexusAuthReady;

        if (!user) {
            throw new Error("You are not logged in.");
        }

        // Delete transactions
        const transactionsResult = await supabaseClient
            .from("transactions")
            .delete()
            .eq("user_id", user.id);

        if (transactionsResult.error) {
            throw transactionsResult.error;
        }

        // Delete budgets
        const budgetsResult = await supabaseClient
            .from("budgets")
            .delete()
            .eq("user_id", user.id);

        if (budgetsResult.error) {
            throw budgetsResult.error;
        }

        // Delete savings goals
        const goalsResult = await supabaseClient
            .from("savings_goals")
            .delete()
            .eq("user_id", user.id);

        if (goalsResult.error) {
            throw goalsResult.error;
        }


        
// Clear local browser data
[
    "nexus-transactions",
    "nexus-budgets",
    "nexus-savings-goals",
].forEach(key => localStorage.removeItem(key));

// Clear in-memory application data
transactions = [];
budgets = [];
savingsGoals = [];

// Refresh dashboard components
refreshTransactionViews();
renderSavingsGoals();

const confirmed = confirm(
    "This will permanently delete all your transactions, budgets and savings goals. Your account, name, email and preferences will remain unchanged. Continue?"
);

location.reload();


    } catch (error) {
        console.error("Clear data error:", error);
showToast("Could not clear all data: " + error.message, "error");
    } finally {
        clearDataButton.disabled = false;
        clearDataButton.textContent = "Clear Data";
    }
});

}


function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
     if (typeof refreshAnalyticsCharts === "function") {
        refreshAnalyticsCharts();
    }
}


/* =================================
   NEXUS — ACCOUNT DROPDOWN
================================= */

function initializeAccountDropdown() {

    const toggle = document.getElementById("profile-menu-toggle");
    const dropdown = document.getElementById("account-dropdown");

    if (!toggle || !dropdown) return;

    // Open / close dropdown
    toggle.addEventListener("click", (event) => {
        event.stopPropagation();

        const isOpening = dropdown.hidden;

        dropdown.hidden = !isOpening;
        toggle.setAttribute("aria-expanded", String(isOpening));
    });

    // Close when clicking outside
    document.addEventListener("click", (event) => {

        if (
            !dropdown.contains(event.target) &&
            !toggle.contains(event.target)
        ) {
            dropdown.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
        }

    });

    // Close with Escape key
    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {
            dropdown.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
        }

    });

    // Account option clicks
    dropdown.addEventListener("click", (event) => {

        const option = event.target.closest("[data-account-action]");

        if (!option) return;

        const action = option.dataset.accountAction;

        dropdown.hidden = true;
        toggle.setAttribute("aria-expanded", "false");

        switch (action) {

            case "details":
                openAccountDetails();
                break;

            case "email":
                openChangeEmailModal();
                break;

            case "phone":
                openPhoneModal();
                break;

            case "password":
                openPasswordModal();
                break;

            case "delete":
                openDeleteAccountModal();
                break;

        }

    });

}

/* =================================
   NEXUS — ACCOUNT DETAILS
================================= */

async function openAccountDetails() {

    const modal = document.getElementById("account-details-modal");

    const nameElement = document.getElementById("account-detail-name");
    const emailElement = document.getElementById("account-detail-email");
    const createdElement = document.getElementById("account-detail-created");
    const avatarElement = document.getElementById("account-details-avatar");

    modal.hidden = false;

    nameElement.textContent = "Loading...";
    emailElement.textContent = "Loading...";
    createdElement.textContent = "Loading...";

    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
showToast("Unable to load account details.", "error");
        modal.hidden = true;
        return;
    }

    const user = data.user;

    const { data: profile } = await supabaseClient
        .from("profiles")
        .select("full_name , phone_number")
        .eq("id", user.id)
        .maybeSingle();

    const name =
        profile?.full_name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "User";

    nameElement.textContent = name;
    emailElement.textContent = user.email || "Not available";
    document.getElementById("account-detail-phone").textContent =
    profile?.phone_number || "Not added";
    avatarElement.textContent = name.charAt(0).toUpperCase();

    if (user.created_at) {
        createdElement.textContent =
            new Date(user.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });
    } else {
        createdElement.textContent = "Not available";
    }
}

// Close account details modal
function initializeAccountDetailsModal() {

    const modal = document.getElementById("account-details-modal");

    const closeButtons = [
        document.getElementById("close-account-details"),
        document.getElementById("account-details-done")
    ];

    closeButtons.forEach(button => {
        button?.addEventListener("click", () => {
            modal.hidden = true;
        });
    });

    modal?.addEventListener("click", (event) => {
        if (event.target === modal) {
            modal.hidden = true;
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !modal.hidden) {
            modal.hidden = true;
        }
    });
}


/* =================================
   NEXUS — CHANGE EMAIL
================================= */

async function openChangeEmailModal() {

    const modal = document.getElementById("change-email-modal");
    const currentEmail = document.getElementById("current-account-email");
    const newEmail = document.getElementById("new-account-email");
    const message = document.getElementById("change-email-message");

    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
showToast("Unable to retrieve account information.", "error");
        return;
    }

    currentEmail.value = data.user.email || "";
    newEmail.value = "";
    message.textContent = "";

    modal.hidden = false;
}

function initializeChangeEmail() {

    const modal = document.getElementById("change-email-modal");
    const form = document.getElementById("change-email-form");
    const message = document.getElementById("change-email-message");

    document.getElementById("close-change-email")
        ?.addEventListener("click", () => {
            modal.hidden = true;
        });

    modal?.addEventListener("click", (event) => {
        if (event.target === modal) {
            modal.hidden = true;
        }
    });

    form?.addEventListener("submit", async (event) => {

        event.preventDefault();

        const newEmail = document
            .getElementById("new-account-email")
            .value.trim();

        const button = document.getElementById("change-email-submit");

        if (!newEmail) return;

        button.disabled = true;
        button.textContent = "Sending...";
        message.textContent = "";

        const { data, error } = await supabaseClient.auth.updateUser({
            email: newEmail
        });

        button.disabled = false;
        button.textContent = "Send Verification Email";

        if (error) {
            message.style.color = "#fb7185";
            message.textContent = error.message;
            return;
        }

        message.style.color = "#34d399";
        message.textContent =
            "Verification email sent! Check your new inbox and follow the verification link.";

        form.reset();
    });
}

/* =================================
   NEXUS — PHONE NUMBER MANAGEMENT
================================= */

async function openPhoneModal() {

    const modal = document.getElementById("phone-modal");
    const input = document.getElementById("account-phone");
    const message = document.getElementById("phone-message");

    message.textContent = "";

    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
showToast("Unable to load account.", "error");        return;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("phone_number")
        .eq("id", data.user.id)
        .maybeSingle();

    if (profileError) {
showToast("Unable to load phone number.", "error");        return;
    }

    input.value = profile?.phone_number || "";
    modal.hidden = false;
}

function initializePhoneModal() {

    const modal = document.getElementById("phone-modal");
    const form = document.getElementById("phone-form");
    const message = document.getElementById("phone-message");
    const button = document.getElementById("save-phone-btn");

    document.getElementById("close-phone-modal")
        ?.addEventListener("click", () => {
            modal.hidden = true;
        });

    modal?.addEventListener("click", (event) => {
        if (event.target === modal) {
            modal.hidden = true;
        }
    });

    form?.addEventListener("submit", async (event) => {

        event.preventDefault();

        const phone = document
            .getElementById("account-phone")
            .value.trim();

        if (!/^\+?[0-9\s()-]{7,20}$/.test(phone)) {
            message.style.color = "#fb7185";
            message.textContent = "Please enter a valid phone number.";
            return;
        }

        button.disabled = true;
        button.textContent = "Saving...";
        message.textContent = "";

        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            message.style.color = "#fb7185";
            message.textContent = "Unable to verify your account.";
            button.disabled = false;
            button.textContent = "Save Phone Number";
            return;
        }

        const { error } = await supabaseClient
            .from("profiles")
            .update({ phone_number: phone })
            .eq("id", userData.user.id);

        button.disabled = false;
        button.textContent = "Save Phone Number";

        if (error) {
            message.style.color = "#fb7185";
            message.textContent = error.message;
            return;
        }

        message.style.color = "#34d399";
        message.textContent = "Phone number saved successfully!";

        const detailPhone = document.getElementById("account-detail-phone");

        if (detailPhone) {
            detailPhone.textContent = phone;
        }
    });
}

/* =================================
   NEXUS — CHANGE PASSWORD
================================= */

async function openPasswordModal() {

    const modal = document.getElementById("password-modal");

    document.getElementById("password-form").reset();
    document.getElementById("password-message").textContent = "";

    modal.hidden = false;
}

function initializePasswordModal() {

    const modal = document.getElementById("password-modal");
    const form = document.getElementById("password-form");
    const message = document.getElementById("password-message");
    const button = document.getElementById("save-password-btn");

    document.getElementById("close-password-modal")
        ?.addEventListener("click", () => {
            modal.hidden = true;
        });

    modal?.addEventListener("click", (event) => {
        if (event.target === modal) {
            modal.hidden = true;
        }
    });

    form?.addEventListener("submit", async (event) => {

        event.preventDefault();

        const currentPassword =
            document.getElementById("current-password").value;

        const newPassword =
            document.getElementById("new-password").value;

        const confirmPassword =
            document.getElementById("confirm-password").value;

        message.textContent = "";

        if (newPassword.length < 8) {
            message.style.color = "#fb7185";
            message.textContent = "New password must contain at least 8 characters.";
            return;
        }

        if (newPassword !== confirmPassword) {
            message.style.color = "#fb7185";
            message.textContent = "New passwords do not match.";
            return;
        }

        if (currentPassword === newPassword) {
            message.style.color = "#fb7185";
            message.textContent = "Choose a different password.";
            return;
        }

        button.disabled = true;
        button.textContent = "Verifying...";

        try {

            const { data: userData, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError || !userData.user?.email) {
                throw new Error("Unable to verify your account.");
            }

            // Verify the current password by signing in again.
            const { error: loginError } =
                await supabaseClient.auth.signInWithPassword({
                    email: userData.user.email,
                    password: currentPassword
                });

            if (loginError) {
                throw new Error("Current password is incorrect.");
            }

            button.textContent = "Updating...";

            const { error: updateError } =
                await supabaseClient.auth.updateUser({
                    password: newPassword
                });

            if (updateError) {
                throw updateError;
            }

            message.style.color = "#34d399";
            message.textContent = "Password updated successfully!";

            form.reset();

        } catch (error) {

            message.style.color = "#fb7185";
            message.textContent = error.message;

        } finally {

            button.disabled = false;
            button.textContent = "Update Password";

        }

    });

}

function openDeleteAccountModal() {
    const modal = document.getElementById("delete-account-modal");

    document.getElementById("delete-account-form").reset();
    document.getElementById("delete-account-message").textContent = "";

    modal.hidden = false;
}

function initializeDeleteAccount() {
    const modal = document.getElementById("delete-account-modal");
    const form = document.getElementById("delete-account-form");
    const message = document.getElementById("delete-account-message");
    const button = document.getElementById("confirm-delete-account");

    document.getElementById("close-delete-account")
        ?.addEventListener("click", () => {
            modal.hidden = true;
        });

    modal?.addEventListener("click", event => {
        if (event.target === modal) modal.hidden = true;
    });

    form?.addEventListener("submit", async event => {
        event.preventDefault();

        const emailConfirmation =
            document.getElementById("delete-account-email").value.trim();

        button.disabled = true;
        button.textContent = "Checking...";
        message.textContent = "";

        try {
            const { data, error } =
                await supabaseClient.functions.invoke("delete-account", {
                    body: { emailConfirmation }
                });

            if (error) throw error;

            if (!data?.success) {
                throw new Error(data?.error || "Request failed.");
            }

            message.style.color = "#34d399";
            message.textContent = "Account deleted successfully.";

            await supabaseClient.auth.signOut({ scope: "local" });

            window.location.replace("auth.html");

        
} catch (error) {
    let errorMessage = error.message || "Something went wrong.";

    if (error.context) {
        try {
            const details = await error.context.json();
            errorMessage = details.error || details.message || errorMessage;
        } catch {
            // Keep the original error message.
        }
    }

    message.style.color = "#fb7185";
    message.textContent = errorMessage;

    button.disabled = false;
    button.textContent = "Permanently Delete Account";
}

    });
}



function initializeMobileNavigation() {

    const moreToggle = document.getElementById("mobile-more-toggle");
    const moreMenu = document.getElementById("mobile-more-menu");

    if (!moreToggle || !moreMenu) return;

    // Open / close More menu
    moreToggle.addEventListener("click", (event) => {
        event.stopPropagation();

        moreMenu.hidden = !moreMenu.hidden;
        moreToggle.classList.toggle("active", !moreMenu.hidden);
    });

    // Close menu when clicking outside
    document.addEventListener("click", (event) => {

        if (
            !moreMenu.contains(event.target) &&
            !moreToggle.contains(event.target)
        ) {
            moreMenu.hidden = true;
            moreToggle.classList.remove("active");
        }

    });

    // Close menu with Escape
    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {
            moreMenu.hidden = true;
            moreToggle.classList.remove("active");
        }

    });

    // Mobile navigation links
    moreMenu.querySelectorAll("a.mobile-more-link").forEach(link => {

        link.addEventListener("click", () => {

            const target = link.getAttribute("href");

            document.querySelectorAll(".mobile-nav-link[href]").forEach(nav => {
                nav.classList.toggle(
                    "active",
                    nav.getAttribute("href") === target
                );
            });

            moreMenu.hidden = true;
            moreToggle.classList.remove("active");

        });

    });

    // Mobile account management actions
    moreMenu.addEventListener("click", (event) => {

        const option = event.target.closest("[data-account-action]");

        if (!option) return;

        const action = option.dataset.accountAction;

        moreMenu.hidden = true;
        moreToggle.classList.remove("active");

        switch (action) {

            case "details":
                openAccountDetails();
                break;

            case "email":
                openChangeEmailModal();
                break;

            case "phone":
                openPhoneModal();
                break;

            case "password":
                openPasswordModal();
                break;

            case "delete":
                openDeleteAccountModal();
                break;

        }

    });

    // Mobile logout
    document.getElementById("mobile-logout-button")
        ?.addEventListener("click", () => {
            document.getElementById("logout-button")?.click();
        });

}

