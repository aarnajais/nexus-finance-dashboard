
/* =================================
   NEXUS — AUTHENTICATION GUARD
================================= */

window.nexusAuthReady = (async () => {

    // Check current authentication session
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        window.location.replace("auth.html");
        return null;
    }

    const user = data.session.user;

    window.currentUser = user;

    // Fetch user's profile
    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError) {
        console.error("Profile loading error:", profileError);
    }

    // Determine display name
    const displayName =
        profile?.full_name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "User";

    // Update dashboard user details
    const userName = document.getElementById("user-name");
    const sidebarName = document.getElementById("sidebar-user-name");
    const welcomeName = document.getElementById("welcome-user-name");
    const avatar = document.getElementById("profile-avatar");

    if (userName) userName.textContent = displayName;
    if (sidebarName) sidebarName.textContent = displayName;
    if (welcomeName) welcomeName.textContent = displayName;

    if (avatar) {
        avatar.textContent = displayName.charAt(0).toUpperCase();
    }

    // IMPORTANT: Return the authenticated user
    return user;

})();


/* =================================
   LOGOUT
================================= */

document.addEventListener("DOMContentLoaded", () => {

    const logoutButton = document.getElementById("logout-button");

    logoutButton?.addEventListener("click", async () => {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
showToast(error.message, "error");            return;
        }

        window.location.replace("auth.html");

    });

});
