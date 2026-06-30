// ============================================================
//  auth-guard.js — Nhúng vào ĐẦU <body> của mọi trang cần bảo vệ
//  Dùng Firebase Auth để kiểm tra đăng nhập
//  Nếu chưa đăng nhập → redirect về login.html
// ============================================================

import { initializeApp }         from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

const firebaseConfig = {
  apiKey:            "AIzaSyC-Y0wIv3YYvIdupGIjrtVylIvn7e0Yh0o",
  authDomain:        "tinht-9b5de.firebaseapp.com",
  projectId:         "tinht-9b5de",
  storageBucket:     "tinht-9b5de.firebasestorage.app",
  messagingSenderId: "197453039484",
  appId:             "1:197453039484:web:7ac38f6ca7d0178c06c6f9",
  measurementId:     "G-9FVLBG0TST"
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Lấy thêm thông tin profile từ localStorage (username, nickname, phone)
function getLocalProfile(email) {
  try {
    var db = JSON.parse(localStorage.getItem("users_db") || '{"users":[]}');
    return db.users.find(function(u) { return u.email === email; }) || null;
  } catch(e) { return null; }
}

onAuthStateChanged(auth, function(user) {
  if (!user) {
    // Chưa đăng nhập → về trang login
    window.location.href = "login.html";
    return;
  }

  // Ghép thông tin Firebase + localStorage
  var localProfile = getLocalProfile(user.email);
  window.__currentUser = {
    uid:      user.uid,
    email:    user.email,
    nickname: (localProfile && localProfile.nickname) || user.displayName || user.email.split("@")[0],
    username: (localProfile && localProfile.username) || user.displayName || user.email.split("@")[0],
    phone:    (localProfile && localProfile.phone)    || "",
    provider: (localProfile && localProfile.provider) || "firebase"
  };

  // Cập nhật navbar
  document.addEventListener("DOMContentLoaded", function() {
    var nameEl = document.getElementById("nav-name");
    if (nameEl) nameEl.textContent = window.__currentUser.nickname;

    var logoutBtn = document.getElementById("nav-logout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async function(e) {
        e.preventDefault();
        if (confirm("Bạn có chắc muốn đăng xuất?")) {
          await auth.signOut();
          window.location.href = "login.html";
        }
      });
    }
  });
});