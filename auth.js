// ===== SHARED AUTH MODULE =====
// File này được dùng chung cho TẤT CẢ các trang.
// Nó sẽ tự động cập nhật navbar khi user đăng nhập.
// Cung cấp getUserRole(email) để kiểm tra quyền.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBjCjJIHNtQlpGDXq-l4gBSfM78deI6o54",
  authDomain: "sh5community.firebaseapp.com",
  projectId: "sh5community",
  storageBucket: "sh5community.appspot.com",
  messagingSenderId: "224768679851",
  appId: "1:224768679851:web:9f1b4fc0e0a33e20f27cee",
  measurementId: "G-RZJVR70L4M"
};

const DEFAULT_ADMIN_EMAIL = "tunglam792k7@gmail.com";

let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.warn("Firebase init error:", e);
}

// ===== ROLE SYSTEM =====
// Firestore: roles/admins → { emails: [...] }
// Firestore: roles/staffs → { emails: [...] }
// Firestore: roles/owners → { emails: [...] }

// Cache roles to avoid repeated reads
let _rolesCache = null;
let _rolesCacheTime = 0;
const ROLES_CACHE_TTL = 30000; // 30s

async function loadRoles() {
  const now = Date.now();
  if (_rolesCache && (now - _rolesCacheTime) < ROLES_CACHE_TTL) {
    return _rolesCache;
  }
  
  const roles = { admins: [], staffs: [], owners: [] };
  
  try {
    const [adminsDoc, staffsDoc, ownersDoc] = await Promise.all([
      getDoc(doc(db, "roles", "admins")),
      getDoc(doc(db, "roles", "staffs")),
      getDoc(doc(db, "roles", "owners"))
    ]);
    
    if (adminsDoc.exists() && adminsDoc.data().emails) {
      roles.admins = adminsDoc.data().emails;
    }
    if (staffsDoc.exists() && staffsDoc.data().emails) {
      roles.staffs = staffsDoc.data().emails;
    }
    if (ownersDoc.exists() && ownersDoc.data().emails) {
      roles.owners = ownersDoc.data().emails;
    }
    
    // Auto-initialize default admin if no admins exist
    if (roles.admins.length === 0) {
      roles.admins = [DEFAULT_ADMIN_EMAIL];
      await setDoc(doc(db, "roles", "admins"), { emails: roles.admins });
    }
    
  } catch (e) {
    console.warn("Error loading roles:", e);
    // Fallback to default admin
    roles.admins = [DEFAULT_ADMIN_EMAIL];
  }
  
  _rolesCache = roles;
  _rolesCacheTime = now;
  return roles;
}

// Trả về role cao nhất: 'admin' > 'staff' > 'owner' > null
async function getUserRole(email) {
  if (!email) return null;
  const roles = await loadRoles();
  const emailLower = email.toLowerCase();
  
  if (roles.admins.some(e => e.toLowerCase() === emailLower)) return 'admin';
  if (roles.staffs.some(e => e.toLowerCase() === emailLower)) return 'staff';
  if (roles.owners.some(e => e.toLowerCase() === emailLower)) return 'owner';
  return null;
}

// Invalidate cache (dùng khi vừa thay đổi roles)
function invalidateRolesCache() {
  _rolesCache = null;
  _rolesCacheTime = 0;
}

// Cập nhật navbar trên mọi trang
function updateNavbar(user, userData) {
  const navAccountText = document.getElementById('link-taikhoan');
  const navAvatar = document.getElementById('nav-avatar') || document.getElementById('nav-avatar-img');

  if (!user) {
    // Chưa đăng nhập
    if (navAccountText) {
      navAccountText.innerHTML = 'Tài khoản';
    }
    if (navAvatar) {
      navAvatar.innerHTML = '<i class="fa-solid fa-user"></i>';
    }
    return;
  }

  // Đã đăng nhập
  const displayName = user.displayName || "Gamer";
  const balance = (userData && userData.balance !== undefined) ? userData.balance : 0;
  const avatarURL = (userData && userData.avatarURL) ? userData.avatarURL : user.photoURL;

  if (navAccountText) {
    navAccountText.innerHTML = `
      <span style="display:flex;flex-direction:column;align-items:flex-end;line-height:1.2;">
        <span style="font-size:13px;color:#fff;font-family:'Playwrite VN',cursive;">${displayName}</span>
        <span style="font-size:10px;color:rgba(255,255,255,0.45);font-family:'Cascadia Mono',monospace;">${balance.toLocaleString('vi-VN')} VNĐ</span>
      </span>
    `;
  }

  if (navAvatar) {
    if (avatarURL) {
      navAvatar.innerHTML = `<img src="${avatarURL}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
    } else {
      navAvatar.innerHTML = `<i class="fa-solid fa-user"></i>`;
    }
  }
}

// Lắng nghe trạng thái auth
if (auth) {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      // Lấy thêm data từ Firestore (balance, avatarURL)
      let userData = null;
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          userData = userDoc.data();
        }
      } catch (e) {
        console.warn("Không đọc được Firestore user data:", e);
      }
      updateNavbar(user, userData);
    } else {
      updateNavbar(null, null);
    }
  });
}

export { app, auth, db, firebaseConfig, getUserRole, loadRoles, invalidateRolesCache, DEFAULT_ADMIN_EMAIL };

// Dynamic import to avoid circular dependency (notebook.js imports from auth.js)
import("./notebook.js").catch(e => console.warn("Notebook load error:", e));
