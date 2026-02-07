// auth.js
// Handles Firebase Authentication (signup, login, logout) and
// exposes helpers for other modules (like products.js and cart.js).
// Uses Firebase v9+ modular syntax with ES modules.

import { auth } from "./firebase-config.js";
import {
  onAuthStateChanged,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js";

// ------------- NAVBAR / GLOBAL AUTH STATE -------------

const navUserEmail = document.getElementById("nav-user-email");
const navAuthLink = document.getElementById("nav-auth-link");
const navCartLink = document.getElementById("nav-cart-link");

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  currentUser = user;

  if (navUserEmail) {
    navUserEmail.textContent = user ? user.email : "";
  }

  if (navAuthLink) {
    if (user) {
      navAuthLink.textContent = "Logout";
      navAuthLink.classList.add("btn-outline");
      navAuthLink.onclick = async (e) => {
        e.preventDefault();
        try {
          await signOut(auth);
          window.location.href = "index.html";
        } catch (err) {
          console.error("Error signing out:", err);
          alert("Error logging out. Please try again.");
        }
      };
    } else {
      navAuthLink.textContent = "Login";
      navAuthLink.href = "login.html";
      navAuthLink.onclick = null;
    }
  }
});

// ------------- LOGIN / SIGNUP PAGE LOGIC -------------

const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authSubtitle = document.getElementById("auth-subtitle");
const authSubmit = document.getElementById("auth-submit");
const authErrorEl = document.getElementById("auth-error");
const toggleAuthModeButton = document.getElementById("toggle-auth-mode");
const toggleText = document.getElementById("toggle-text");

let mode = "login";

function setAuthMode(newMode) {
  mode = newMode;
  if (!authTitle || !authSubtitle || !authSubmit || !toggleText || !toggleAuthModeButton) return;

  if (mode === "login") {
    authTitle.textContent = "Welcome back";
    authSubtitle.textContent = "Log in to manage your cart and checkout securely.";
    authSubmit.textContent = "Log in";
    toggleText.textContent = "New to Urban Threads?";
    toggleAuthModeButton.textContent = "Create an account";
  } else {
    authTitle.textContent = "Create your account";
    authSubtitle.textContent = "Sign up to start saving your cart and orders.";
    authSubmit.textContent = "Sign up";
    toggleText.textContent = "Already have an account?";
    toggleAuthModeButton.textContent = "Log in instead";
  }

  clearFormErrors();
  authErrorEl.textContent = "";
}

if (toggleAuthModeButton) {
  toggleAuthModeButton.addEventListener("click", () => {
    setAuthMode(mode === "login" ? "signup" : "login");
  });
}

function validateAuthForm(email, password) {
  let valid = true;
  const emailError = document.querySelector('.form-error[data-for="email"]');
  const passwordError = document.querySelector('.form-error[data-for="password"]');

  if (emailError) emailError.textContent = "";
  if (passwordError) passwordError.textContent = "";

  if (!email) {
    if (emailError) emailError.textContent = "Email is required.";
    valid = false;
  }

  if (!password) {
    if (passwordError) passwordError.textContent = "Password is required.";
    valid = false;
  } else if (password.length < 6) {
    if (passwordError) passwordError.textContent = "Password must be at least 6 characters.";
    valid = false;
  }

  return valid;
}

function clearFormErrors() {
  document.querySelectorAll(".form-error").forEach((el) => (el.textContent = ""));
}

function mapFirebaseAuthError(error) {
  if (!error?.code) return "Something went wrong. Please try again.";
  const code = error.code;
  if (code === "auth/invalid-email") return "That email address looks invalid.";
  if (code === "auth/user-not-found" || code === "auth/wrong-password") return "Incorrect email or password.";
  if (code === "auth/email-already-in-use") return "An account with that email already exists.";
  if (code === "auth/too-many-requests")
    return "Too many attempts. Please wait a bit and try again.";
  return "Authentication error. Please try again.";
}

if (authForm) {
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const emailInput = /** @type {HTMLInputElement} */ (document.getElementById("email"));
    const passwordInput = /** @type {HTMLInputElement} */ (document.getElementById("password"));

    const email = emailInput?.value.trim();
    const password = passwordInput?.value;

    clearFormErrors();
    authErrorEl.textContent = "";

    if (!validateAuthForm(email, password)) {
      return;
    }

    authSubmit.disabled = true;
    authSubmit.textContent = mode === "login" ? "Logging in..." : "Signing up...";

    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }

      window.location.href = "shop.html";
    } catch (error) {
      console.error("Auth error:", error);
      authErrorEl.textContent = mapFirebaseAuthError(error);
    } finally {
      authSubmit.disabled = false;
      authSubmit.textContent = mode === "login" ? "Log in" : "Sign up";
    }
  });
}

if (authForm) {
  setAuthMode("login");
}

// ------------- HELPERS FOR OTHER MODULES -------------

export function getCurrentUser() {
  return currentUser;
}

export function requireAuth() {
  if (!auth) return;

  onAuthStateChanged(
    auth,
    (user) => {
      if (!user) {
        sessionStorage.setItem(
          "redirectMessage",
          "Please log in to access your cart and checkout."
        );
        window.location.href = "login.html";
      }
    },
    (error) => {
      console.error("Error checking auth state:", error);
      window.location.href = "login.html";
    }
  );
}

export { auth };