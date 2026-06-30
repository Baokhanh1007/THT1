// ============================================================
//  profile-setup.js — Nhúng vào index.html
//  Hiện popup "Bổ sung thông tin cá nhân" sau khi đăng nhập Google lần đầu
// ============================================================

import { initializeApp }               from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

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

// ── localStorage helpers ──────────────────────────────────────
function getDB() {
  try { return JSON.parse(localStorage.getItem("users_db") || '{"users":[]}'); }
  catch(e) { return { users: [] }; }
}
function saveDB(db) {
  localStorage.setItem("users_db", JSON.stringify(db, null, 2));
}
function getLocalProfile(email) {
  return getDB().users.find(u => u.email === email) || null;
}
function saveUserProfile(profile) {
  var db  = getDB();
  var idx = db.users.findIndex(u => u.email === profile.email);
  if (idx >= 0) Object.assign(db.users[idx], profile);
  else db.users.push({ createdAt: new Date().toISOString(), ...profile });
  saveDB(db);
}

// ── Cập nhật navbar ───────────────────────────────────────────
function updateNavName(name) {
  var el = document.getElementById("nav-name");
  if (el) el.textContent = name;
}

// ── Đăng xuất ────────────────────────────────────────────────
function setupLogout() {
  var btn = document.getElementById("nav-logout");
  if (btn) {
    btn.addEventListener("click", async function(e) {
      e.preventDefault();
      if (confirm("Bạn có chắc muốn đăng xuất?")) {
        await signOut(auth);
        window.location.href = "login.html";
      }
    });
  }
}

// ── Tạo popup ────────────────────────────────────────────────
function showProfilePopup(firebaseUser) {
  // Xoá nếu đã có
  var old = document.getElementById("profile-setup-overlay");
  if (old) old.remove();

  var overlay = document.createElement("div");
  overlay.id = "profile-setup-overlay";
  overlay.innerHTML = `
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Playfair+Display:wght@700;900&display=swap');

      #profile-setup-overlay {
        position: fixed; inset: 0; z-index: 99999;
        background: rgba(10,20,30,.72);
        backdrop-filter: blur(7px);
        display: flex; align-items: center; justify-content: center;
        animation: psOverlayIn .3s ease;
      }
      @keyframes psOverlayIn { from{opacity:0} to{opacity:1} }

      #ps-box {
        background: #fff;
        border-radius: 20px;
        overflow: hidden;
        width: 420px;
        max-width: 94vw;
        box-shadow: 0 12px 48px rgba(0,0,0,.22);
        animation: psBoxIn .4s cubic-bezier(.22,1,.36,1);
        font-family: 'Be Vietnam Pro', sans-serif;
      }
      @keyframes psBoxIn { from{opacity:0;transform:translateY(28px)} to{opacity:1;transform:translateY(0)} }

      #ps-header {
        font-family: 'Playfair Display', serif;
        font-size: 1.35rem;
        font-weight: 900;
        color: #fff;
        text-align: center;
        margin: 0;
        padding: 26px 32px 22px;
        background: linear-gradient(160deg, #0f2027, #203a43, #2c5364);
        letter-spacing: .4px;
      }

      #ps-body {
        padding: 28px 36px 34px;
      }

      #ps-body .ps-sub {
        color: #6b7280;
        font-size: .88rem;
        margin: 0 0 22px;
        text-align: center;
      }

      #ps-body label {
        display: block;
        font-weight: 600;
        font-size: .88rem;
        color: #374151;
        margin: 14px 0 5px;
      }
      #ps-body label:first-of-type { margin-top: 0; }

      #ps-body input {
        width: 100%;
        padding: 12px 14px;
        border: 1.5px solid #e5e7eb;
        border-radius: 10px;
        font-family: 'Be Vietnam Pro', sans-serif;
        font-size: .93rem;
        color: #1f2937;
        background: #fafafa;
        outline: none;
        box-sizing: border-box;
        transition: border-color .2s, box-shadow .2s, background .2s;
      }
      #ps-body input:focus {
        border-color: #0d6efd;
        background: #fff;
        box-shadow: 0 0 0 3px rgba(13,110,253,.12);
      }
      #ps-body input:disabled {
        background: #f3f4f6;
        color: #9ca3af;
        cursor: not-allowed;
      }

      #ps-submit {
        width: 100%;
        padding: 13px;
        margin-top: 22px;
        background: linear-gradient(135deg, #0d6efd, #0a58ca);
        color: #fff;
        border: none;
        border-radius: 12px;
        font-family: 'Be Vietnam Pro', sans-serif;
        font-size: .98rem;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 16px rgba(13,110,253,.3);
        transition: transform .2s, box-shadow .2s;
      }
      #ps-submit:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(13,110,253,.4);
      }
      #ps-submit:active { transform: translateY(0); }
    </style>

    <div id="ps-box">
      <div id="ps-header">Bổ sung thông tin cá nhân</div>
      <div id="ps-body">
        <p class="ps-sub">Điền thông tin để hoàn thiện hồ sơ của bạn</p>

        <label for="ps-username">Tên đăng nhập</label>
        <input type="text" id="ps-username" placeholder="Nhập tên đăng nhập" />

        <label for="ps-nickname">Biệt danh</label>
        <input type="text" id="ps-nickname" placeholder="Nhập biệt danh" />

        <label for="ps-email">Email</label>
        <input type="email" id="ps-email" disabled />

        <label for="ps-phone">Số điện thoại</label>
        <input type="text" id="ps-phone" placeholder="Nhập số điện thoại" />

        <button id="ps-submit">Cập nhật</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Điền sẵn email (readonly)
  document.getElementById("ps-email").value = firebaseUser.email;

  // Điền sẵn tên Google nếu có
  if (firebaseUser.displayName) {
    document.getElementById("ps-nickname").value = firebaseUser.displayName;
  }

  // Xử lý submit
  document.getElementById("ps-submit").onclick = function() {
    var username = document.getElementById("ps-username").value.trim();
    var nickname = document.getElementById("ps-nickname").value.trim();
    var phone    = document.getElementById("ps-phone").value.trim();

    if (!username) { alert("Vui lòng nhập tên đăng nhập!"); return; }
    if (!nickname) { alert("Vui lòng nhập biệt danh!"); return; }
    if (phone && isNaN(phone)) { alert("Số điện thoại phải là số!"); return; }

    // Lưu vào localStorage
    saveUserProfile({
      username,
      nickname,
      email:    firebaseUser.email,
      phone,
      provider: "google"
    });

    // Cập nhật navbar
    updateNavName(nickname);

    // Đóng popup
    overlay.remove();

    alert("Cập nhật thông tin cá nhân thành công!");
  };
}

// ── Main ─────────────────────────────────────────────────────
onAuthStateChanged(auth, function(user) {
  if (!user) return;

  // Cập nhật nav-name
  var local       = getLocalProfile(user.email);
  var displayName = (local && local.nickname) || user.displayName || "Tài khoản";
  updateNavName(displayName);

  // Setup nút đăng xuất
  setupLogout();

  // Hiện popup nếu chưa có username (chưa điền thông tin lần nào)
  if (!local || !local.username) {
    showProfilePopup(user);
  }
});