// ============================================================
//  AI STUDY HUB — Auth System
//  Firebase Authentication v12.15.0 (Email/Password + Google)
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { getAnalytics }  from "https://www.gstatic.com/firebasejs/12.15.0/firebase-analytics.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  updateProfile,
  signOut
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

// ── Firebase Config ───────────────────────────────────────────
const firebaseConfig = {
  apiKey:            "AIzaSyC-Y0wIv3YYvIdupGIjrtVylIvn7e0Yh0o",
  authDomain:        "tinht-9b5de.firebaseapp.com",
  projectId:         "tinht-9b5de",
  storageBucket:     "tinht-9b5de.firebasestorage.app",
  messagingSenderId: "197453039484",
  appId:             "1:197453039484:web:7ac38f6ca7d0178c06c6f9",
  measurementId:     "G-9FVLBG0TST"
};

// ── Init ──────────────────────────────────────────────────────
const app       = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth      = getAuth(app);
const provider  = new GoogleAuthProvider();

// Cờ để tránh redirect loop: chỉ redirect khi user chủ động đăng nhập
let isLoggingIn = false;

// ── localStorage helpers ──────────────────────────────────────
function getDB() {
  var raw = localStorage.getItem("users_db");
  if (!raw) return { users: [] };
  try { return JSON.parse(raw); } catch(e) { return { users: [] }; }
}
function saveDB(db) {
  localStorage.setItem("users_db", JSON.stringify(db, null, 2));
}
function saveUserProfile(profile) {
  var db  = getDB();
  var idx = db.users.findIndex(function(u) { return u.email === profile.email; });
  if (idx >= 0) {
    db.users[idx] = Object.assign(db.users[idx], profile);
  } else {
    db.users.push(Object.assign({ createdAt: new Date().toISOString() }, profile));
  }
  saveDB(db);
}

// ── Auth state: chỉ redirect nếu user đang chủ động đăng nhập ─
// Dùng sessionStorage để phân biệt "đã login từ trước" vs "vừa login xong"
onAuthStateChanged(auth, function(user) {
  if (user && sessionStorage.getItem("justLoggedIn") === "true") {
    sessionStorage.removeItem("justLoggedIn");
    window.location.href = "index.html";
  }
});

// ── Toggle forms ──────────────────────────────────────────────
document.getElementById("show-register").onclick = function() {
  document.getElementById("login-form").style.display    = "none";
  document.getElementById("register-form").style.display = "block";
};
document.getElementById("show-login").onclick = function() {
  document.getElementById("register-form").style.display = "none";
  document.getElementById("login-form").style.display    = "block";
};

// ── Đăng nhập Email / Mật khẩu ───────────────────────────────
document.getElementById("login").addEventListener("submit", async function(e) {
  e.preventDefault();
  var email    = document.getElementById("login-email").value.trim();
  var password = document.getElementById("login-password").value;

  try {
    sessionStorage.setItem("justLoggedIn", "true");
    await signInWithEmailAndPassword(auth, email, password);
    window.location.href = "index.html";
  } catch (err) {
    sessionStorage.removeItem("justLoggedIn");
    var msg = "Đăng nhập thất bại!";
    if (["auth/user-not-found","auth/wrong-password","auth/invalid-credential"].includes(err.code)) {
      msg = "Sai email hoặc mật khẩu!";
    } else if (err.code === "auth/invalid-email") {
      msg = "Email không hợp lệ!";
    } else if (err.code === "auth/too-many-requests") {
      msg = "Quá nhiều lần thử. Vui lòng thử lại sau!";
    }
    alert(msg);
  }
});

// ── Đăng ký Email / Mật khẩu ─────────────────────────────────
document.getElementById("register").addEventListener("submit", async function(e) {
  e.preventDefault();
  var username   = document.getElementById("register-username").value.trim();
  var nickname   = document.getElementById("nickname").value.trim();
  var email      = document.getElementById("register-email").value.trim();
  var phone      = document.getElementById("phone").value.trim();
  var password   = document.getElementById("register-password").value;
  var cfpassword = document.getElementById("confirm-password").value;

  if (!username || !email || !password) { alert("Vui lòng điền đầy đủ thông tin bắt buộc!"); return; }
  if (phone !== "" && isNaN(phone))     { alert("Số điện thoại phải là số!"); return; }
  if (password !== cfpassword)          { alert("Mật khẩu không khớp!"); return; }
  if (password.length < 6)             { alert("Mật khẩu phải có ít nhất 6 ký tự!"); return; }

  try {
    var cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: nickname || username });
    saveUserProfile({ username, nickname: nickname || username, email, phone, provider: "email" });

    // Đăng xuất ngay — KHÔNG set justLoggedIn — để tránh auto-redirect
    await signOut(auth);

    alert("Đăng ký thành công! Vui lòng đăng nhập.");
    document.getElementById("register-form").style.display = "none";
    document.getElementById("login-form").style.display    = "block";
    document.getElementById("login-email").value = email;
  } catch (err) {
    var msg = "Đăng ký thất bại!";
    if (err.code === "auth/email-already-in-use") msg = "Email này đã được đăng ký!";
    else if (err.code === "auth/invalid-email")   msg = "Email không hợp lệ!";
    else if (err.code === "auth/weak-password")   msg = "Mật khẩu quá yếu! Dùng ít nhất 6 ký tự.";
    alert(msg);
  }
});

// ── Đăng nhập Google ─────────────────────────────────────────
async function handleGoogleSignIn() {
  try {
    sessionStorage.setItem("justLoggedIn", "true");
    var result = await signInWithPopup(auth, provider);
    var user   = result.user;

    // Lưu profile lần đầu
    var db = getDB();
    if (!db.users.find(function(u) { return u.email === user.email; })) {
      saveUserProfile({
        username: user.displayName || user.email.split("@")[0],
        nickname: user.displayName || "",
        email:    user.email,
        phone:    "",
        provider: "google"
      });
    }

    // Redirect thẳng sau khi signInWithPopup thành công
    window.location.href = "index.html";
  } catch (err) {
    sessionStorage.removeItem("justLoggedIn");
    if (err.code !== "auth/popup-closed-by-user") {
      alert("Đăng nhập Google thất bại: " + err.message);
    }
  }
}

document.getElementById("google-login-btn").onclick    = handleGoogleSignIn;
document.getElementById("google-register-btn").onclick = handleGoogleSignIn;