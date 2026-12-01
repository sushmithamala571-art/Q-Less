// Login/sign-up popup.
// Uses Supabase Auth when .env is filled in; otherwise it uses localStorage.

import {
  isSupabaseConfigured,
  getSupabaseUser,
  signUpStudent,
  signInStudent,
  signOutStudent,
} from '../services/supabase.js';

const USER_KEY = 'queueless-user';
const NAMES_KEY = 'queueless-names'; // demo mode: remember names by email
let signupMode = false;
let currentUser = null;

const byId = (id) => document.getElementById(id);

function readNames() {
  try {
    return JSON.parse(localStorage.getItem(NAMES_KEY)) || {};
  } catch {
    return {};
  }
}

export function loginModalHTML() {
  return `
    <div class="overlay" id="auth-overlay" hidden>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button class="icon-close" id="auth-close" type="button" aria-label="Close">×</button>
        <span class="eyebrow">QueueLess account</span>
        <h2 id="auth-title">Welcome back</h2>
        <p class="modal-subtitle" id="auth-subtitle">Log in to order faster.</p>

        <!-- We validate in JavaScript so every browser shows the same friendly message. -->
        <form id="auth-form" novalidate>
          <label class="field" id="name-field" hidden>
            <span>Full name</span>
            <input id="auth-name" type="text" placeholder="Your name" autocomplete="name" />
          </label>
          <label class="field">
            <span>Email</span>
            <input id="auth-email" type="email" placeholder="you@college.edu" autocomplete="email" />
          </label>
          <label class="field">
            <span>Password</span>
            <input id="auth-password" type="password" placeholder="At least 6 characters" autocomplete="current-password" />
          </label>
          <p class="form-error" id="auth-error" hidden></p>
          <button class="btn btn-primary btn-block" id="auth-submit" type="submit">Login</button>
        </form>

        <p class="switch-text">
          <span id="switch-label">New here?</span>
          <button id="switch-auth" type="button">Create an account</button>
        </p>
      </div>
    </div>
  `;
}

export function getCurrentUser() {
  return currentUser;
}

// Called once at startup, after the HTML is on the page.
export async function initCurrentUser() {
  if (isSupabaseConfigured) {
    currentUser = await getSupabaseUser();
  } else {
    const saved = localStorage.getItem(USER_KEY);
    try {
      currentUser = saved ? JSON.parse(saved) : null;
    } catch {
      // A damaged saved value must never stop the app from starting.
      currentUser = null;
      localStorage.removeItem(USER_KEY);
    }
  }
}

export function showAuth(mode) {
  signupMode = mode === 'signup';

  byId('auth-title').textContent = signupMode ? 'Create your account' : 'Welcome back';
  byId('auth-subtitle').textContent = signupMode
    ? 'Join QueueLess to order faster.'
    : 'Log in to order faster.';
  byId('auth-submit').textContent = signupMode ? 'Sign Up' : 'Login';
  byId('name-field').hidden = !signupMode;
  byId('switch-label').textContent = signupMode ? 'Already have an account?' : 'New here?';
  byId('switch-auth').textContent = signupMode ? 'Login instead' : 'Create an account';
  byId('auth-error').hidden = true;

  byId('auth-overlay').hidden = false;
  document.body.classList.add('no-scroll');
}

export function hideAuth() {
  byId('auth-overlay').hidden = true;
  document.body.classList.remove('no-scroll');
}

function showMessage(message, isError = true) {
  const box = byId('auth-error');
  box.textContent = message;
  box.className = isError ? 'form-error' : 'form-notice';
  box.hidden = false;
}

function applyUser(user) {
  byId('user-name').textContent = user.name;
  byId('user-greeting').hidden = false;
  byId('logout-btn').hidden = false;
  byId('login-btn').hidden = true;
  byId('signup-btn').hidden = true;
}

function clearUser() {
  byId('user-greeting').hidden = true;
  byId('logout-btn').hidden = true;
  byId('login-btn').hidden = false;
  byId('signup-btn').hidden = false;
}

export function initLogin() {
  byId('login-btn').addEventListener('click', (event) => {
    event.preventDefault(); // stops the link from changing the hash
    showAuth('login');
  });

  byId('signup-btn').addEventListener('click', (event) => {
    event.preventDefault();
    showAuth('signup');
  });

  byId('auth-close').addEventListener('click', hideAuth);
  byId('switch-auth').addEventListener('click', () => {
    showAuth(signupMode ? 'login' : 'signup');
  });

  byId('auth-overlay').addEventListener('click', (event) => {
    if (event.target === byId('auth-overlay')) hideAuth();
  });

  byId('auth-form').addEventListener('submit', async (event) => {
    event.preventDefault(); // stops the page from reloading

    const name = byId('auth-name').value.trim();
    const email = byId('auth-email').value.trim();
    const password = byId('auth-password').value.trim();

    if (signupMode && !name) {
      showMessage('Please enter your name.');
      return;
    }
    if (!email || !password) {
      showMessage('Please fill in your email and password.');
      return;
    }
    if (!email.includes('@')) {
      showMessage('Please enter a valid email address.');
      return;
    }
    if (signupMode && password.length < 6) {
      showMessage('Password must be at least 6 characters.');
      return;
    }

    try {
      if (isSupabaseConfigured) {
        if (signupMode) {
          const { user, needsConfirmation } = await signUpStudent({ email, password, name });
          if (needsConfirmation) {
            showMessage('Account created. Check your email to confirm it, then log in.', false);
            return;
          }
          currentUser = user;
        } else {
          currentUser = await signInStudent({ email, password });
        }
      } else {
        // Demo mode: remember the chosen name by email, without storing passwords.
        const names = readNames();
        const key = email.toLowerCase();

        if (signupMode) {
          names[key] = name;
          localStorage.setItem(NAMES_KEY, JSON.stringify(names));
        }

        currentUser = { name: names[key] || email.split('@')[0], email };
        localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
      }

      applyUser(currentUser);
      hideAuth();
      byId('auth-form').reset();
    } catch (error) {
      showMessage(error.message || 'Something went wrong. Please try again.');
    }
  });

  byId('logout-btn').addEventListener('click', async () => {
    try {
      if (isSupabaseConfigured) {
        await signOutStudent();
      } else {
        localStorage.removeItem(USER_KEY);
      }
    } catch (error) {
      showMessage(error.message || 'Could not log out.');
      return;
    }

    currentUser = null;
    clearUser();
  });

  if (currentUser) applyUser(currentUser);
  else clearUser();
}
