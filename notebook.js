// ===== GLOBAL NOTEBOOK (Sổ Tay) =====
// Auto-injected via auth.js on every page.

import { auth, db, getUserRole } from "./auth.js";
import { collection, getDocs, doc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// ===== CSS =====
const notebookCSS = `
  .notebook-global-btn {
    width: 32px; height: 32px; border-radius: 50%;
    background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.3);
    color: #fff; display: flex; align-items: center; justify-content: center;
    cursor: pointer; font-size: 14px; transition: all 0.3s; flex-shrink: 0;
    z-index: 1500;
  }
  .notebook-global-btn:hover { background: rgba(255,255,255,0.25); transform: scale(1.1); }
  .notebook-floating {
    position: fixed; bottom: 10px; left: 70px; z-index: 1500;
  }
  @media (max-width: 600px) {
    .notebook-floating { left: 52px; }
  }
  .notebook-overlay {
    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0,0,0,0.85); backdrop-filter: blur(8px);
    z-index: 3000; display: none; align-items: center; justify-content: center;
  }
  .notebook-overlay.active { display: flex; }
  .notebook-box {
    background: #111; border: 1px solid rgba(255,255,255,0.2);
    border-radius: 24px; width: 95%; max-width: 700px; height: 85vh;
    display: flex; flex-direction: column; overflow: hidden;
    box-shadow: 0 20px 60px rgba(0,0,0,0.8);
  }
  .notebook-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 20px 24px; border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .notebook-title {
    font-family: 'Oswald', sans-serif; font-size: 22px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 1px; display: flex;
    align-items: center; gap: 10px; color: #fff;
  }
  .notebook-close {
    width: 32px; height: 32px; border-radius: 8px;
    border: 1px solid rgba(255,255,255,0.1); background: transparent;
    color: rgba(255,255,255,0.5); font-size: 16px; cursor: pointer;
    display: flex; align-items: center; justify-content: center; transition: 0.2s;
  }
  .notebook-close:hover { background: rgba(255,255,255,0.1); color: #fff; }
  .notebook-body { flex: 1; overflow-y: auto; padding: 24px; }
  .notebook-list { display: flex; flex-direction: column; gap: 20px; }
  .notebook-item {
    background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);
    border-radius: 16px; overflow: hidden; display: flex; flex-direction: column;
  }
  .notebook-item-media {
    width: 100%; max-height: 400px; background: #000;
    display: flex; align-items: center; justify-content: center; overflow: hidden;
  }
  .notebook-item-media img, .notebook-item-media video {
    width: 100%; height: 100%; object-fit: contain;
  }
  .notebook-item-content { padding: 16px 20px; }
  .notebook-item-text {
    font-family: 'Cascadia Mono', monospace; font-size: 14px;
    color: rgba(255,255,255,0.8); line-height: 1.6; white-space: pre-wrap;
  }
  .notebook-item-meta {
    display: flex; justify-content: space-between; align-items: center;
    margin-top: 12px; font-size: 11px; color: rgba(255,255,255,0.4);
    font-family: 'Cascadia Mono', monospace; border-top: 1px dashed rgba(255,255,255,0.1);
    padding-top: 12px;
  }
  .btn-del-note {
    background: rgba(255,80,80,0.1); color: #ff6464; border: 1px solid rgba(255,80,80,0.3);
    padding: 4px 10px; border-radius: 6px; cursor: pointer; font-family: 'Oswald', sans-serif;
    font-size: 12px; text-transform: uppercase; transition: 0.2s;
  }
  .btn-del-note:hover { background: rgba(255,80,80,0.25); color: #fff; }
  .notebook-empty {
    text-align: center; padding: 40px; color: rgba(255,255,255,0.25);
    font-family: 'Cascadia Mono', monospace; font-size: 14px;
  }
  .notebook-empty i { font-size: 40px; margin-bottom: 12px; display: block; }
  .notebook-admin-bar {
    display: none; padding: 16px 24px; border-top: 1px solid rgba(255,255,255,0.08);
    background: rgba(255,255,255,0.02);
  }
  .notebook-admin-bar.visible { display: flex; justify-content: center; }
  .btn-add-note {
    padding: 10px 24px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.4);
    background: rgba(255,255,255,0.15); color: #fff; font-family: 'Oswald', sans-serif;
    font-size: 14px; font-weight: 500; text-transform: uppercase; letter-spacing: 1px;
    cursor: pointer; transition: 0.3s; display: flex; align-items: center; gap: 8px;
  }
  .btn-add-note:hover { background: rgba(255,255,255,0.3); }
  .note-form-overlay {
    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0,0,0,0.9); z-index: 4000;
    display: none; align-items: center; justify-content: center;
  }
  .note-form-overlay.active { display: flex; }
  .note-form-box {
    background: #151515; border: 1px solid rgba(255,255,255,0.2);
    border-radius: 20px; width: 90%; max-width: 500px; padding: 30px;
  }
  .note-form-box h3 {
    font-family: 'Oswald', sans-serif; font-size: 20px; text-transform: uppercase;
    color: #fff; margin-bottom: 20px; display: flex; align-items: center; gap: 8px;
  }
  .n-form-group { margin-bottom: 16px; }
  .n-form-label {
    display: block; font-family: 'Oswald', sans-serif; font-size: 13px;
    color: rgba(255,255,255,0.6); margin-bottom: 6px; text-transform: uppercase;
  }
  .n-form-control {
    width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.15);
    border-radius: 10px; padding: 12px; color: #fff; font-family: 'Cascadia Mono', monospace;
    font-size: 13px; outline: none; transition: 0.3s;
  }
  .n-form-control:focus { border-color: rgba(255,255,255,0.5); }
  textarea.n-form-control { min-height: 120px; resize: vertical; }
  .n-form-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 24px; }
  .btn-n-cancel {
    padding: 10px 20px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.2);
    background: transparent; color: rgba(255,255,255,0.7); font-family: 'Oswald', sans-serif;
    font-size: 14px; text-transform: uppercase; cursor: pointer; transition: 0.2s;
  }
  .btn-n-cancel:hover { background: rgba(255,255,255,0.08); color: #fff; }
  .btn-n-save {
    padding: 10px 24px; border-radius: 10px; border: none; background: #fff;
    color: #000; font-family: 'Oswald', sans-serif; font-size: 14px; font-weight: 600;
    text-transform: uppercase; cursor: pointer; transition: 0.3s;
  }
  .btn-n-save:hover { background: #e0e0e0; }
`;

// ===== STATE =====
var notesList = [];
var isAdmin = false;

// ===== HELPERS =====
function formatDate(isoString) {
  if (!isoString) return '';
  var d = new Date(isoString);
  return d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ===== RENDER =====
function renderNotes() {
  var listEl = document.getElementById('notebook-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  if (notesList.length === 0) {
    var emptyDiv = document.createElement('div');
    emptyDiv.className = 'notebook-empty';
    emptyDiv.innerHTML = '<i class="fa-solid fa-book-open"></i><p>Chưa có ghi chú nào.</p>';
    listEl.appendChild(emptyDiv);
    return;
  }

  notesList.forEach(function(note) {
    var noteEl = document.createElement('div');
    noteEl.className = 'notebook-item';

    // Media
    var mediaHtml = '';
    if (note.mediaUrl) {
      if (note.isVideo) {
        mediaHtml = '<div class="notebook-item-media"><video src="' + escapeHtml(note.mediaUrl) + '" autoplay loop muted controls playsinline controlslist="nodownload"></video></div>';
      } else {
        mediaHtml = '<div class="notebook-item-media"><img src="' + escapeHtml(note.mediaUrl) + '" alt="Note media"></div>';
      }
    }

    // Delete button
    var delBtn = '';
    if (isAdmin) {
      delBtn = '<button class="btn-del-note" data-id="' + escapeHtml(note.id) + '"><i class="fa-solid fa-trash"></i> Xóa</button>';
    }

    noteEl.innerHTML =
      mediaHtml +
      '<div class="notebook-item-content">' +
        '<div class="notebook-item-text">' + escapeHtml(note.text) + '</div>' +
        '<div class="notebook-item-meta">' +
          '<span><i class="fa-regular fa-clock"></i> ' + formatDate(note.createdAt) + '</span>' +
          delBtn +
        '</div>' +
      '</div>';

    listEl.appendChild(noteEl);
  });

  // Bind delete
  if (isAdmin) {
    listEl.querySelectorAll('.btn-del-note').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        var target = e.target.closest('.btn-del-note');
        if (target) deleteNote(target.dataset.id);
      });
    });
  }
}

// ===== LOAD =====
async function loadNotes() {
  if (!db) return;
  try {
    var snap = await getDocs(collection(db, "notebook_notes"));
    notesList = [];
    snap.forEach(function(d) { notesList.push({ id: d.id, ...d.data() }); });
    notesList.sort(function(a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
    renderNotes();
  } catch (e) {
    console.error("Lỗi tải ghi chú:", e);
    var listEl = document.getElementById('notebook-list');
    if (listEl) {
      listEl.innerHTML = '<div class="notebook-empty"><i class="fa-solid fa-triangle-exclamation"></i><p>Lỗi tải dữ liệu.</p></div>';
    }
  }
}

// ===== DELETE =====
async function deleteNote(noteId) {
  if (!isAdmin || !db) return;
  if (!confirm("Bạn có chắc chắn muốn xóa ghi chú này?")) return;
  try {
    await deleteDoc(doc(db, "notebook_notes", noteId));
    notesList = notesList.filter(function(n) { return n.id !== noteId; });
    renderNotes();
  } catch (e) {
    alert("Lỗi khi xóa: " + e.message);
  }
}

// ===== BIND EVENTS =====
function bindEvents() {
  var closeBtn = document.getElementById('btn-notebook-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', function() {
      document.getElementById('notebook-overlay').classList.remove('active');
    });
  }

  var overlay = document.getElementById('notebook-overlay');
  if (overlay) {
    overlay.addEventListener('click', function(e) {
      if (e.target.id === 'notebook-overlay') {
        e.target.classList.remove('active');
      }
    });
  }

  var addBtn = document.getElementById('btn-add-note');
  if (addBtn) {
    addBtn.addEventListener('click', function() {
      document.getElementById('note-text').value = '';
      document.getElementById('note-media').value = '';
      document.getElementById('note-isvideo').checked = false;
      document.getElementById('note-form-overlay').classList.add('active');
    });
  }

  var cancelBtn = document.getElementById('btn-n-cancel');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', function() {
      document.getElementById('note-form-overlay').classList.remove('active');
    });
  }

  var saveBtn = document.getElementById('btn-n-save');
  if (saveBtn) {
    saveBtn.addEventListener('click', async function() {
      if (!isAdmin || !db) return;

      var text = document.getElementById('note-text').value.trim();
      var mediaUrl = document.getElementById('note-media').value.trim();
      var isVideo = document.getElementById('note-isvideo').checked;

      if (!text && !mediaUrl) {
        alert("Vui lòng nhập nội dung hoặc thêm link ảnh/video.");
        return;
      }

      var btn = document.getElementById('btn-n-save');
      var originalText = btn.textContent;
      btn.textContent = 'ĐANG LƯU...';
      btn.disabled = true;

      try {
        var noteId = 'note_' + Date.now();
        var newNote = {
          text: text,
          mediaUrl: mediaUrl,
          isVideo: isVideo,
          createdAt: new Date().toISOString()
        };

        await setDoc(doc(db, "notebook_notes", noteId), newNote);
        notesList.unshift({ id: noteId, ...newNote });
        renderNotes();
        document.getElementById('note-form-overlay').classList.remove('active');
      } catch (e) {
        alert("Lỗi khi lưu: " + e.message);
      } finally {
        btn.textContent = originalText;
        btn.disabled = false;
      }
    });
  }
}

// ===== INIT =====
function initNotebook() {
  // Inject CSS
  if (!document.getElementById('notebook-styles')) {
    var styleEl = document.createElement('style');
    styleEl.id = 'notebook-styles';
    styleEl.textContent = notebookCSS;
    document.head.appendChild(styleEl);
  }

  // Inject HTML
  if (!document.getElementById('notebook-overlay')) {
    var wrapper = document.createElement('div');
    wrapper.innerHTML =
      '<div class="notebook-overlay" id="notebook-overlay">' +
        '<div class="notebook-box">' +
          '<div class="notebook-header">' +
            '<div class="notebook-title"><i class="fa-solid fa-book"></i> Sổ Tay</div>' +
            '<button class="notebook-close" id="btn-notebook-close"><i class="fa-solid fa-xmark"></i></button>' +
          '</div>' +
          '<div class="notebook-body">' +
            '<div class="notebook-list" id="notebook-list">' +
              '<div class="notebook-empty"><i class="fa-solid fa-spinner fa-spin"></i><p>Đang tải ghi chú...</p></div>' +
            '</div>' +
          '</div>' +
          '<div class="notebook-admin-bar" id="notebook-admin-bar">' +
            '<button class="btn-add-note" id="btn-add-note"><i class="fa-solid fa-plus"></i> Thêm Ghi Chú</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="note-form-overlay" id="note-form-overlay">' +
        '<div class="note-form-box">' +
          '<h3><i class="fa-solid fa-pen"></i> Thêm Ghi Chú</h3>' +
          '<div class="n-form-group">' +
            '<label class="n-form-label">Nội dung ghi chú</label>' +
            '<textarea id="note-text" class="n-form-control" placeholder="Nhập nội dung..."></textarea>' +
          '</div>' +
          '<div class="n-form-group">' +
            '<label class="n-form-label">Link Ảnh/Video (Catbox.moe)</label>' +
            '<input type="url" id="note-media" class="n-form-control" placeholder="https://files.catbox.moe/...">' +
          '</div>' +
          '<div class="n-form-group" style="display:flex;align-items:center;gap:8px;">' +
            '<input type="checkbox" id="note-isvideo" style="width:16px;height:16px;">' +
            '<label for="note-isvideo" style="font-family:Cascadia Mono,monospace;font-size:12px;color:#fff;cursor:pointer;">Đây là Video (.mp4/.webm)</label>' +
          '</div>' +
          '<div class="n-form-actions">' +
            '<button class="btn-n-cancel" id="btn-n-cancel">Hủy</button>' +
            '<button class="btn-n-save" id="btn-n-save">LƯU GHI CHÚ</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrapper);
  }

  // Inject Button
  if (!document.getElementById('btn-global-notebook')) {
    var btn = document.createElement('button');
    btn.id = 'btn-global-notebook';
    btn.className = 'notebook-global-btn';
    btn.title = 'Sổ tay / Ghi chú';
    btn.innerHTML = '<i class="fa-solid fa-book"></i>';

    var bottomLeft = document.querySelector('.bottom-left');
    if (bottomLeft) {
      bottomLeft.appendChild(btn);
    } else {
      btn.classList.add('notebook-floating');
      document.body.appendChild(btn);
    }

    btn.addEventListener('click', function() {
      document.getElementById('notebook-overlay').classList.add('active');
      loadNotes();
    });
  }

  bindEvents();
}

// ===== AUTH CHECK =====
if (auth) {
  onAuthStateChanged(auth, async function(user) {
    if (user) {
      var role = await getUserRole(user.email);
      if (role === 'admin') {
        isAdmin = true;
        var adminBar = document.getElementById('notebook-admin-bar');
        if (adminBar) adminBar.classList.add('visible');
      } else {
        isAdmin = false;
      }
    } else {
      isAdmin = false;
    }
    if (notesList.length > 0) renderNotes();
  });
}

// ===== RUN =====
if (window.self === window.top) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNotebook);
  } else {
    initNotebook();
  }
}

