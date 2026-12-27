
/* ============================================================
   UXC WORKSPACE
   FILE: workspace.js
   ============================================================ */

const { createClient } = window.supabase;
const config = window.INNOPOLL_CONFIG;

if (!createClient || !config?.SUPABASE_URL || !config?.SUPABASE_PUBLISHABLE_KEY) {
  throw new Error(
    "Unable to initialise UXC Workspace. Check the Supabase script and config.js."
  );
}

const db = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_PUBLISHABLE_KEY
);

/* ============================================================
   HTML ELEMENTS
   ============================================================ */

const loginScreen = document.getElementById("login-screen");
const registerScreen = document.getElementById("register-screen");
const workspaceScreen = document.getElementById("workspace-screen");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginButton = document.getElementById("login-button");
const registerButton = document.getElementById("register-button");

const loginError = document.getElementById("login-error");
const registerMessage = document.getElementById("register-message");

const sidebarToggle = document.getElementById("sidebar-toggle");

/* ============================================================
   SCREEN MANAGEMENT
   ============================================================ */

function showScreen(screen) {
  loginScreen.classList.add("hidden");
  registerScreen.classList.add("hidden");
  workspaceScreen.classList.add("hidden");

  screen.classList.remove("hidden");
}

function showLogin(message = "") {
  showScreen(loginScreen);

  loginError.textContent = message;
  registerMessage.textContent = "";
}

function showRegister() {
  showScreen(registerScreen);

  registerMessage.textContent = "";
}

/* ============================================================
   SIDEBAR CONTROLS
   ============================================================ */

function isMobileLayout() {
  return window.matchMedia("(max-width: 650px)").matches;
}

function updateSidebarButton() {
  if (!sidebarToggle) return;

  const isOpen = isMobileLayout()
    ? workspaceScreen.classList.contains("sidebar-open")
    : !workspaceScreen.classList.contains("sidebar-collapsed");

  const label = isOpen
    ? "Collapse sidebar"
    : "Expand sidebar";

  sidebarToggle.setAttribute("aria-expanded", String(isOpen));
  sidebarToggle.setAttribute("aria-label", label);
  sidebarToggle.setAttribute("title", label);
}

function toggleSidebar() {
  if (isMobileLayout()) {
    workspaceScreen.classList.toggle("sidebar-open");
  } else {
    workspaceScreen.classList.toggle("sidebar-collapsed");
  }

  updateSidebarButton();
}

function closeMobileSidebar() {
  if (!isMobileLayout()) return;

  workspaceScreen.classList.remove("sidebar-open");
  updateSidebarButton();
}

if (sidebarToggle) {
  sidebarToggle.addEventListener("click", toggleSidebar);
}

/* CLOSE SIDEBAR WITH ESCAPE */

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMobileSidebar();
  }
});

/* RESET MOBILE SIDEBAR WHEN WINDOW RESIZES */

window.addEventListener("resize", () => {
  workspaceScreen.classList.remove("sidebar-open");
  updateSidebarButton();
});

/* CLOSE MOBILE SIDEBAR AFTER NAVIGATION OR BACKDROP CLICK */

workspaceScreen.addEventListener("click", (event) => {
  if (!isMobileLayout()) return;

  if (event.target.closest(".nav-link")) {
    closeMobileSidebar();
    return;
  }

  if (event.target === workspaceScreen) {
    closeMobileSidebar();
  }
});

/* ============================================================
   WORKSPACE DISPLAY
   ============================================================ */

function showWorkspace(user) {
  if (!user) {
    showLogin();
    return;
  }

  const email = user.email || "Workspace member";

  // Display only the part before @ in the sidebar.
  const accountName = email.includes("@")
    ? email.split("@")[0]
    : email;

  const initial = accountName.charAt(0).toUpperCase() || "U";

  document.getElementById("sidebar-email").textContent = accountName;
  document.getElementById("sidebar-avatar").textContent = initial;

  showScreen(workspaceScreen);
  updateSidebarButton();
}

/* ============================================================
   SIGN IN
   ============================================================ */

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginError.textContent = "";

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  loginButton.disabled = true;
  loginButton.textContent = "Signing in...";

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      throw error;
    }

    showWorkspace(data.user);

  } catch (error) {
    console.error("Workspace sign-in failed:", error);

    loginError.textContent =
      error.message || "Unable to sign in. Please try again.";

  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Sign in";
  }
});

/* ============================================================
   CREATE ACCOUNT
   ============================================================ */

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  registerMessage.className = "form-message";
  registerMessage.textContent = "";

  const email = document.getElementById("register-email").value.trim();
  const password = document.getElementById("register-password").value;

  registerButton.disabled = true;
  registerButton.textContent = "Creating account...";

  try {
    const { data, error } = await db.auth.signUp({
      email,
      password
    });

    if (error) {
      throw error;
    }

    /*
      Match the existing INNOPOLL registration behaviour:
      return the user to the login screen after registration.
    */

    if (data.session) {
      await db.auth.signOut();
    }

    registerForm.reset();

    document.getElementById("login-email").value = email;

    showLogin(
      "Your account has been created. You can now sign in."
    );

  } catch (error) {
    console.error("Workspace registration failed:", error);

    registerMessage.className = "form-message error-message";
    registerMessage.textContent =
      error.message || "Unable to create your account. Please try again.";

  } finally {
    registerButton.disabled = false;
    registerButton.textContent = "Create account";
  }
});

/* ============================================================
   SIGN OUT
   ============================================================ */

document
  .getElementById("sign-out-button")
  .addEventListener("click", async () => {
    const button = document.getElementById("sign-out-button");

    button.disabled = true;
    button.textContent = "Signing out...";

    const { error } = await db.auth.signOut();

    if (error) {
      console.error("Workspace sign-out failed:", error);

      button.disabled = false;
      button.textContent = "Sign out";

      alert("Unable to sign out. Please try again.");
    }
  });

/* ============================================================
   LOGIN / REGISTER NAVIGATION
   ============================================================ */

document
  .getElementById("show-register-button")
  .addEventListener("click", showRegister);

document
  .getElementById("show-login-button")
  .addEventListener("click", () => showLogin());

/* ============================================================
   SUPABASE AUTHENTICATION STATE
   ============================================================ */

db.auth.onAuthStateChange((event, session) => {
  if (session?.user) {
    showWorkspace(session.user);
    return;
  }

  if (event === "SIGNED_OUT") {
    showLogin();
  }
});

/* ============================================================
   INITIALISE WORKSPACE
   ============================================================ */

async function initialiseWorkspace() {
  try {
    const { data, error } = await db.auth.getSession();

    if (error) {
      throw error;
    }

    if (data.session?.user) {
      showWorkspace(data.session.user);
    } else {
      showLogin();
    }

  } catch (error) {
    console.error("Unable to initialise Workspace:", error);

    showLogin(
      "Unable to check your login session. Please try again."
    );
  }
}

initialiseWorkspace();

/* ============================================================
   END OF WORKSPACE.JS
   ============================================================ */
