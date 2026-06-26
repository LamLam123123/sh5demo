// ===== NOTIFICATION POPUP (Global - dùng cho mọi trang) =====
// Import: <script type="module" src="notif-popup.js"></script>
// Yêu cầu: có #nav-bell và auth.js + Firebase

import { auth, db } from "./auth.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection, query, where, getDocs, updateDoc, doc, writeBatch, deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ---- Inject CSS ----
const style = document.createElement('style');
style.textContent = `
  /* ===== NOTIF BELL ===== */
  .nav-bell {
    position: relative;
    width: 34px; height: 34px; border-radius: 50%;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; font-size: 15px; color: rgba(255,255,255,0.7);
    transition: all 0.2s; flex-shrink: 0;
  }
  .nav-bell:hover { background: rgba(255,255,255,0.13); color: #fff; }
  .bell-badge {
    position: absolute; top: -5px; right: -5px;
    background: #ff4757; color: #fff;
    font-family: 'Cascadia Mono', monospace;
    font-size: 9px; font-weight: 700;
    padding: 1px 5px; border-radius: 10px; min-width: 17px;
    text-align: center; display: none;
    animation: badgePop 0.3s cubic-bezier(0.34,1.56,0.64,1) forwards;
    line-height: 1.4;
  }
  @keyframes badgePop { from { transform: scale(0); } to { transform: scale(1); } }

  /* ===== NOTIF POPUP ===== */
  #notif-popup {
    position: fixed;
    top: 62px; right: 20px;
    width: 340px; max-height: 480px;
    background: rgba(13,13,13,0.97);
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 18px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.04);
    backdrop-filter: blur(20px);
    z-index: 9999;
    display: none;
    flex-direction: column;
    overflow: hidden;
    animation: popupSlide 0.22s cubic-bezier(0.34,1.56,0.64,1) forwards;
    font-family: 'Oswald', sans-serif;
  }
  #notif-popup.open { display: flex; }
  @keyframes popupSlide {
    from { opacity: 0; transform: translateY(-10px) scale(0.96); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  .notif-popup-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 16px 18px 12px;
    border-bottom: 1px solid rgba(255,255,255,0.07);
    flex-shrink: 0;
  }
  .notif-popup-title {
    font-size: 14px; font-weight: 600; text-transform: uppercase;
    letter-spacing: 1px; color: #fff;
    display: flex; align-items: center; gap: 8px;
  }
  .notif-popup-title i { color: #63cfff; font-size: 13px; }
  .notif-unread-pill {
    background: rgba(255,71,87,0.2); border: 1px solid rgba(255,71,87,0.4);
    color: #ff4757; font-family: 'Cascadia Mono', monospace;
    font-size: 10px; padding: 1px 7px; border-radius: 10px;
  }
  .notif-popup-actions {
    display: flex; align-items: center; gap: 8px;
  }
  .notif-mark-all-btn {
    font-family: 'Cascadia Mono', monospace; font-size: 10px;
    color: rgba(255,255,255,0.35); background: none; border: none;
    cursor: pointer; transition: color 0.2s; letter-spacing: 0.3px;
  }
  .notif-mark-all-btn:hover { color: #fff; }

  .notif-popup-list {
    overflow-y: auto; flex: 1; padding: 8px 10px;
    display: flex; flex-direction: column; gap: 6px;
  }
  .notif-popup-list::-webkit-scrollbar { width: 4px; }
  .notif-popup-list::-webkit-scrollbar-track { background: transparent; }
  .notif-popup-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }

  .notif-popup-item {
    padding: 12px 14px; border-radius: 12px;
    border: 1px solid rgba(255,255,255,0.06);
    background: rgba(255,255,255,0.02);
    cursor: pointer; transition: all 0.18s; position: relative;
  }
  .notif-popup-item:hover { background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.14); }
  .notif-popup-item.unread {
    background: rgba(99,207,255,0.05);
    border-color: rgba(99,207,255,0.18);
  }
  .notif-popup-item.type-shop_approved {
    background: rgba(81,207,102,0.05);
    border-color: rgba(81,207,102,0.18);
  }
  .notif-popup-item.type-shop_rejected {
    background: rgba(255,71,87,0.05);
    border-color: rgba(255,71,87,0.18);
  }

  .notif-dot {
    position: absolute; top: 12px; right: 12px;
    width: 7px; height: 7px; border-radius: 50%; background: #63cfff;
  }
  .notif-popup-item-title {
    font-size: 13px; font-weight: 600; letter-spacing: 0.3px;
    color: #fff; margin-bottom: 4px;
    padding-right: 16px;
  }
  .notif-popup-item-msg {
    font-family: 'Cascadia Mono', monospace; font-size: 11px;
    color: rgba(255,255,255,0.55); line-height: 1.55;
    margin-bottom: 5px;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .notif-popup-item-time {
    font-family: 'Cascadia Mono', monospace; font-size: 10px;
    color: rgba(255,255,255,0.28);
  }

  .notif-popup-empty {
    text-align: center; padding: 36px 20px;
    color: rgba(255,255,255,0.28);
    font-family: 'Cascadia Mono', monospace; font-size: 12px;
  }
  .notif-popup-empty i { font-size: 32px; display: block; margin-bottom: 12px; opacity: 0.4; }

  .notif-popup-footer {
    padding: 10px 14px;
    border-top: 1px solid rgba(255,255,255,0.07); flex-shrink: 0;
  }
  .notif-popup-footer a {
    display: block; text-align: center;
    font-family: 'Cascadia Mono', monospace; font-size: 11px;
    color: rgba(255,255,255,0.35); text-decoration: none;
    transition: color 0.2s; letter-spacing: 0.5px;
  }
  .notif-popup-footer a:hover { color: #fff; }

  /* notif-login prompt */
  .notif-login-prompt {
    padding: 30px 18px; text-align: center;
    font-family: 'Cascadia Mono', monospace; font-size: 12px;
    color: rgba(255,255,255,0.3);
  }
  .notif-login-prompt a {
    color: #63cfff; text-decoration: none; border-bottom: 1px solid rgba(99,207,255,0.3);
    transition: color 0.2s;
  }
  .notif-login-prompt a:hover { color: #fff; }
`;
document.head.appendChild(style);

// ---- Inject HTML ----
const popupHTML = `
<div id="notif-popup">
  <div class="notif-popup-header">
    <div class="notif-popup-title">
      <i class="fa-solid fa-bell"></i>
      Thông Báo
      <span class="notif-unread-pill" id="np-unread-pill" style="display:none;"></span>
    </div>
    <div class="notif-popup-actions">
      <button class="notif-mark-all-btn" id="np-mark-all">Đánh dấu đã đọc</button>
    </div>
  </div>
  <div class="notif-popup-list" id="np-list">
    <div class="notif-popup-empty"><i class="fa-regular fa-bell"></i>Đang tải...</div>
  </div>
  <div class="notif-popup-footer">
    <a href="taikhoan.html">Xem tất cả trong tài khoản →</a>
  </div>
</div>
`;
document.body.insertAdjacentHTML('beforeend', popupHTML);

// ---- State ----
let _uid = null;
let _notifs = [];
let _popupOpen = false;

// ---- Utils ----
function timeAgo(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return 'Vừa xong';
  if (diff < 3600000) return Math.floor(diff / 60000) + ' phút trước';
  if (diff < 86400000) return Math.floor(diff / 3600000) + ' giờ trước';
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function updateBellBadge() {
  const badge = document.getElementById('bell-badge');
  if (!badge) return;
  const unread = _notifs.filter(n => !n.read).length;
  if (unread > 0) {
    badge.textContent = unread > 9 ? '9+' : unread;
    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }
}

function updateUnreadPill() {
  const pill = document.getElementById('np-unread-pill');
  if (!pill) return;
  const unread = _notifs.filter(n => !n.read).length;
  if (unread > 0) {
    pill.textContent = unread + ' mới';
    pill.style.display = 'inline-block';
  } else {
    pill.style.display = 'none';
  }
}

function renderPopupList() {
  const list = document.getElementById('np-list');
  if (!list) return;

  if (!_uid) {
    list.innerHTML = `<div class="notif-login-prompt"><i class="fa-solid fa-user" style="font-size:24px;margin-bottom:12px;display:block;opacity:0.3;"></i>Vui lòng <a href="taikhoan.html">đăng nhập</a> để xem thông báo.</div>`;
    return;
  }

  if (_notifs.length === 0) {
    list.innerHTML = '<div class="notif-popup-empty"><i class="fa-regular fa-bell-slash"></i>Chưa có thông báo nào.</div>';
    return;
  }

  list.innerHTML = '';
  _notifs.slice(0, 20).forEach(n => {
    const div = document.createElement('div');
    div.className = `notif-popup-item ${n.read ? '' : 'unread'} type-${n.type || ''}`;
    div.innerHTML = `
      ${!n.read ? '<div class="notif-dot"></div>' : ''}
      <div class="notif-popup-item-title">${n.title || 'Thông báo'}</div>
      <div class="notif-popup-item-msg">${n.message || ''}</div>
      <div class="notif-popup-item-time">${timeAgo(n.createdAt)}</div>
    `;
    div.addEventListener('click', async () => {
      if (!n.read && db) {
        try {
          await updateDoc(doc(db, "notifications", n.id), { read: true });
          n.read = true;
          div.classList.remove('unread');
          const dot = div.querySelector('.notif-dot');
          if (dot) dot.remove();
          updateBellBadge();
          updateUnreadPill();
        } catch(e) { console.warn(e); }
      }
    });
    list.appendChild(div);
  });

  updateUnreadPill();
}

async function loadNotifications() {
  if (!_uid || !db) { renderPopupList(); return; }
  try {
    const q = query(collection(db, "notifications"), where("uid", "==", _uid));
    const snap = await getDocs(q);
    _notifs = [];
    const now = Date.now();
    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
    
    snap.forEach(d => {
      const nData = d.data();
      const createdTime = nData.createdAt?.toDate ? nData.createdAt.toDate().getTime() : new Date(nData.createdAt || 0).getTime();
      
      if (now - createdTime > SEVEN_DAYS) {
        deleteDoc(doc(db, "notifications", d.id)).catch(e=>console.log(e));
      } else {
        _notifs.push({ id: d.id, ...nData });
      }
    });
    
    _notifs.sort((a, b) => {
      const ta = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
      const tb = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
      return tb - ta;
    });
    updateBellBadge();
    renderPopupList();
  } catch(e) {
    console.warn("Notif load error:", e);
    renderPopupList();
  }
}

// ---- Mark all read ----
document.getElementById('np-mark-all')?.addEventListener('click', async (e) => {
  e.stopPropagation();
  if (!_uid || !db) return;
  try {
    const batch = writeBatch(db);
    _notifs.filter(n => !n.read).forEach(n => {
      batch.update(doc(db, "notifications", n.id), { read: true });
      n.read = true;
    });
    await batch.commit();
    updateBellBadge();
    renderPopupList();
  } catch(e) { console.warn(e); }
});

// ---- Toggle popup ----
function togglePopup() {
  const popup = document.getElementById('notif-popup');
  if (!popup) return;
  _popupOpen = !_popupOpen;
  if (_popupOpen) {
    popup.classList.add('open');
    if (_uid) loadNotifications();
  } else {
    popup.classList.remove('open');
  }
}

// ---- Bell button click ----
document.addEventListener('DOMContentLoaded', () => {
  const bell = document.getElementById('nav-bell');
  if (bell) {
    bell.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePopup();
    });
  }

  // Close popup when clicking outside
  document.addEventListener('click', (e) => {
    if (_popupOpen) {
      const popup = document.getElementById('notif-popup');
      const bell = document.getElementById('nav-bell');
      if (popup && !popup.contains(e.target) && (!bell || !bell.contains(e.target))) {
        _popupOpen = false;
        popup.classList.remove('open');
      }
    }
  });
});

// ---- Auth ----
if (auth) {
  onAuthStateChanged(auth, (user) => {
    _uid = user ? user.uid : null;
    if (user) {
      loadNotifications();
    } else {
      _notifs = [];
      updateBellBadge();
      renderPopupList();
    }
  });
}

// Export for external refresh
window.reloadNotifications = loadNotifications;
