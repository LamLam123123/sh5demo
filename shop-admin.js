// ===== SHOP ADMIN & DYNAMIC RENDERING =====
import { auth, db, getUserRole } from "./auth.js";
import {
  collection, getDocs, doc, setDoc, updateDoc, getDoc, addDoc, serverTimestamp, deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const ADMIN_EMAIL = "tunglam792k7@gmail.com";
let currentProducts = [];
let isAdmin = false;
let currentUser = null;

// UI Elements
const shopGrid = document.getElementById('shop-grid');
const sortSelect = document.getElementById('sort-price');

// ============================================================
// RENDER PRODUCTS
// ============================================================
function renderProducts() {
  if (!shopGrid) return;
  shopGrid.innerHTML = "";

  const sortOrder = sortSelect ? sortSelect.value : 'default';

  let filtered = currentProducts.filter(p => {
    // Ẩn sản phẩm đã hết hàng (stock = 0 và có set stock)
    if (p.stock !== undefined && p.stock !== null && p.stock <= 0) return false;
    return true;
  });

  if (sortOrder === 'asc') {
    filtered.sort((a, b) => parseInt(a.price || 0) - parseInt(b.price || 0));
  } else if (sortOrder === 'desc') {
    filtered.sort((a, b) => parseInt(b.price || 0) - parseInt(a.price || 0));
  } else {
    filtered.sort((a, b) => {
      let numA = parseInt((a.id || '').replace('prod_', '')) || 0;
      let numB = parseInt((b.id || '').replace('prod_', '')) || 0;
      return numA - numB;
    });
  }

  // Admin cũng thấy sản phẩm hết hàng
  let toShow = isAdmin ? currentProducts : filtered;
  if (isAdmin && sortOrder === 'asc') {
    toShow = [...currentProducts].sort((a, b) => parseInt(a.price||0) - parseInt(b.price||0));
  } else if (isAdmin && sortOrder === 'desc') {
    toShow = [...currentProducts].sort((a, b) => parseInt(b.price||0) - parseInt(a.price||0));
  } else if (isAdmin) {
    toShow = [...currentProducts].sort((a, b) => {
      let numA = parseInt((a.id || '').replace('prod_', '')) || 0;
      let numB = parseInt((b.id || '').replace('prod_', '')) || 0;
      return numA - numB;
    });
  }

  toShow.forEach((p, index) => {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.style.animationDelay = `${(index + 1) * 0.05}s`;

    // Hình ảnh
    let imgHTML = `<div class="product-image"><span>Ảnh SP ${index+1}</span></div>`;
    if (p.image) {
      imgHTML = `
        <div class="product-image" style="background:none; overflow:hidden; padding:0;">
          <img src="${p.image}" style="width:100%; height:100%; object-fit:cover; border-radius: 12px 12px 0 0;" alt="${p.name}">
        </div>
      `;
    }

    // Type badge
    const typeBadge = getTypeBadgeHTML(p.type);

    // Stock info
    let stockHTML = '';
    if (p.stock !== undefined && p.stock !== null) {
      const outOfStock = p.stock <= 0;
      stockHTML = `<div class="product-stock ${outOfStock ? 'out-of-stock' : ''}">${outOfStock ? '⚠️ Hết hàng' : `Còn lại: ${p.stock}`}</div>`;
    }

    // Nút admin
    let adminHTML = "";
    if (isAdmin) {
      adminHTML = `
        <div style="display:flex;gap:10px;margin-top:10px;padding:0 20px 20px 20px;">
          <div class="admin-btn" style="flex:1;text-align:center;" onclick="openEditModal('${p.id}')"><i class="fa-solid fa-pen"></i> SỬA</div>
          <div class="admin-btn" style="flex:1;text-align:center;background:rgba(255,107,107,0.1);color:#ff6b6b;border-color:rgba(255,107,107,0.3);" onclick="deleteProduct('${p.id}')"><i class="fa-solid fa-trash"></i> XÓA</div>
        </div>
      `;
    }

    // Nút MUA
    const isOutOfStock = (p.stock !== undefined && p.stock !== null && p.stock <= 0);
    let buyBtn = '';
    if (isOutOfStock && !isAdmin) {
      buyBtn = `<div class="btn-buy btn-buy-disabled">HẾT HÀNG</div>`;
    } else {
      buyBtn = `<div class="btn-buy" onclick="openBuyModal('${p.id}')">MUA</div>`;
    }

    // Định dạng giá
    const formatter = new Intl.NumberFormat('vi-VN');
    const priceVN = formatter.format(parseInt(p.price || 0));

    card.innerHTML = `
      ${imgHTML}
      <div class="product-info">
        ${typeBadge}
        <h3 class="product-name">${p.name}</h3>
        <div class="product-price">${priceVN} VNĐ</div>
        <div class="product-note">${p.note || "Ghi chú chi tiết về tính năng và ưu đãi đi kèm."}</div>
        ${stockHTML}
      </div>
      ${buyBtn}
      ${adminHTML}
    `;
    shopGrid.appendChild(card);
  });
}

function getTypeBadgeHTML(type) {
  if (type === 'game') return '<div class="product-type-badge badge-game"><i class="fa-solid fa-gamepad"></i> Vật phẩm Game</div>';
  if (type === 'delivery') return '<div class="product-type-badge badge-delivery"><i class="fa-solid fa-truck"></i> Giao hàng</div>';
  if (type === 'contact') return '<div class="product-type-badge badge-contact"><i class="fa-solid fa-link"></i> Liên hệ trực tiếp</div>';
  return '';
}

// ============================================================
// LOAD PRODUCTS
// ============================================================
async function loadProducts() {
  if (!db) return;
  try {
    const querySnapshot = await getDocs(collection(db, "products"));
    currentProducts = [];
    if (querySnapshot.empty) {
      // Tạo sản phẩm mẫu khi lần đầu
      const samples = [
        { id: 'prod_1', name: 'Gói Kim Cương', price: 100000, image: '', note: 'Nhận ngay 1000 kim cương trong game', type: 'game', stock: 99, maxPerBuy: 10 },
        { id: 'prod_2', name: 'Áo Thun Gaming', price: 250000, image: '', note: 'Áo thun in hình đội tuyển, chất vải cao cấp', type: 'delivery', stock: 20, maxPerBuy: 2 },
        { id: 'prod_3', name: 'Tư vấn 1-1', price: 500000, image: '', note: 'Dịch vụ tư vấn cá nhân qua Discord / Zalo', type: 'contact', stock: null, contactInfo: 'https://discord.gg/sh5' },
      ];
      for (const s of samples) {
        await setDoc(doc(db, "products", s.id), s);
        currentProducts.push(s);
      }
    } else {
      querySnapshot.forEach(docSnap => {
        currentProducts.push({ id: docSnap.id, ...docSnap.data() });
      });
    }
    renderProducts();
  } catch (e) {
    console.warn("Lỗi tải sản phẩm:", e);
  }
}

// ============================================================
// BUY MODAL
// ============================================================
window.openBuyModal = function(pid) {
  const prod = currentProducts.find(p => p.id === pid);
  if (!prod) return;

  if (!currentUser) {
    alert('Bạn cần đăng nhập để mua hàng!');
    window.location.href = 'taikhoan.html';
    return;
  }

  const overlay = document.getElementById('buy-modal-overlay');
  const titleEl = document.getElementById('buy-modal-title');
  const bodyEl = document.getElementById('buy-modal-body');
  const priceEl = document.getElementById('buy-modal-price');

  if (!overlay || !titleEl || !bodyEl) return;

  titleEl.textContent = prod.name;

  const formatter = new Intl.NumberFormat('vi-VN');
  priceEl.textContent = formatter.format(parseInt(prod.price || 0)) + ' VNĐ';

  const maxQty = prod.maxPerBuy || 1;
  const stock = prod.stock;

  // Build form by type
  if (prod.type === 'game') {
    bodyEl.innerHTML = `
      <div class="buy-form-group">
        <label class="buy-label">Số lượng <span style="color:rgba(255,255,255,0.4);font-size:12px;">(tối đa ${maxQty})</span></label>
        <div class="qty-control">
          <button type="button" class="qty-btn" onclick="changeQty(-1)">−</button>
          <span id="qty-display">1</span>
          <button type="button" class="qty-btn" onclick="changeQty(1)">+</button>
        </div>
      </div>
      <div class="buy-form-group">
        <label class="buy-label">Tên nhân vật / Tên Game <span style="color:#ff6b6b;">*</span></label>
        <input type="text" id="buy-game-name" class="buy-input" placeholder="Nhập tên nhân vật trong game..." required>
      </div>
      <div class="buy-form-group">
        <label class="buy-label">Ghi chú <span style="color:rgba(255,255,255,0.4);font-size:12px;">(không bắt buộc)</span></label>
        <textarea id="buy-note" class="buy-input buy-textarea" placeholder="Ghi thêm yêu cầu nếu cần..."></textarea>
      </div>
    `;
  } else if (prod.type === 'delivery') {
    bodyEl.innerHTML = `
      <div class="buy-form-group">
        <label class="buy-label">Số lượng <span style="color:rgba(255,255,255,0.4);font-size:12px;">(tối đa ${maxQty})</span></label>
        <div class="qty-control">
          <button type="button" class="qty-btn" onclick="changeQty(-1)">−</button>
          <span id="qty-display">1</span>
          <button type="button" class="qty-btn" onclick="changeQty(1)">+</button>
        </div>
      </div>
      <div class="buy-form-group">
        <label class="buy-label">Tên người nhận <span style="color:#ff6b6b;">*</span></label>
        <input type="text" id="buy-recipient-name" class="buy-input" placeholder="Nguyễn Văn A..." required>
      </div>
      <div class="buy-form-group">
        <label class="buy-label">Số điện thoại nhận hàng <span style="color:#ff6b6b;">*</span></label>
        <input type="tel" id="buy-recipient-phone" class="buy-input" placeholder="0xxx xxx xxx..." required>
      </div>
      <div class="buy-form-group">
        <label class="buy-label">Địa chỉ nhận hàng <span style="color:#ff6b6b;">*</span></label>
        <textarea id="buy-recipient-address" class="buy-input buy-textarea" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành..." required></textarea>
      </div>
    `;
  } else if (prod.type === 'contact') {
    const contactInfo = prod.contactInfo || 'Liên hệ admin qua Discord/Zalo/FB.';
    bodyEl.innerHTML = `
      <div class="contact-info-box">
        <i class="fa-solid fa-circle-info" style="font-size:24px;margin-bottom:12px;color:#a864ff;"></i>
        <p style="margin-bottom:16px;color:rgba(255,255,255,0.7);font-family:'Cascadia Mono',monospace;font-size:13px;line-height:1.6;">
          Sản phẩm này cần liên hệ trực tiếp với người bán để hoàn tất giao dịch.
        </p>
        <div class="contact-link-card">
          <i class="fa-solid fa-link"></i>
          <a href="${contactInfo}" target="_blank" rel="noopener noreferrer">${contactInfo}</a>
        </div>
      </div>
    `;
  }

  // Store current product id for submit
  overlay.dataset.productId = pid;
  overlay.dataset.maxQty = maxQty;
  overlay.dataset.productType = prod.type;
  window._buyQty = 1;

  overlay.classList.add('active');
};

window.changeQty = function(delta) {
  const overlay = document.getElementById('buy-modal-overlay');
  const maxQty = parseInt(overlay.dataset.maxQty || 1);
  let qty = window._buyQty || 1;
  qty = Math.max(1, Math.min(maxQty, qty + delta));
  window._buyQty = qty;
  const display = document.getElementById('qty-display');
  if (display) display.textContent = qty;
};

window.closeBuyModal = function() {
  const overlay = document.getElementById('buy-modal-overlay');
  if (overlay) overlay.classList.remove('active');
  window._buyQty = 1;
};

window.submitBuyOrder = async function() {
  const overlay = document.getElementById('buy-modal-overlay');
  if (!overlay || !currentUser || !db) return;

  const pid = overlay.dataset.productId;
  const pType = overlay.dataset.productType;
  const qty = window._buyQty || 1;
  const prod = currentProducts.find(p => p.id === pid);
  if (!prod) return;

  const submitBtn = document.getElementById('buy-submit-btn');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'ĐANG XỬ LÝ...'; }

  try {
    // Kiểm tra stock trước
    const prodRef = doc(db, "products", pid);
    const prodSnap = await getDoc(prodRef);
    if (!prodSnap.exists()) throw new Error('Sản phẩm không tồn tại');
    const prodData = prodSnap.data();

    if (prodData.stock !== undefined && prodData.stock !== null && prodData.stock < qty) {
      alert(`Chỉ còn ${prodData.stock} sản phẩm trong kho!`);
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'XÁC NHẬN MUA'; }
      return;
    }

    let orderData = {
      productId: pid,
      productName: prod.name,
      productImage: prod.image || '',
      productPrice: prod.price || 0,
      totalPrice: (prod.price || 0) * qty,
      quantity: qty,
      type: pType,
      buyerUid: currentUser.uid,
      buyerEmail: currentUser.email,
      buyerName: currentUser.displayName || '',
      status: 'pending',
      createdAt: serverTimestamp()
    };

    if (pType === 'game') {
      const gameName = document.getElementById('buy-game-name')?.value?.trim();
      const note = document.getElementById('buy-note')?.value?.trim() || '';
      if (!gameName) { alert('Vui lòng nhập tên nhân vật / tên game!'); return; }
      orderData.gameName = gameName;
      orderData.buyerNote = note;
    } else if (pType === 'delivery') {
      const rName = document.getElementById('buy-recipient-name')?.value?.trim();
      const rPhone = document.getElementById('buy-recipient-phone')?.value?.trim();
      const rAddr = document.getElementById('buy-recipient-address')?.value?.trim();
      if (!rName || !rPhone || !rAddr) { alert('Vui lòng điền đầy đủ thông tin giao hàng!'); return; }
      orderData.recipientName = rName;
      orderData.recipientPhone = rPhone;
      orderData.recipientAddress = rAddr;
    } else if (pType === 'contact') {
      // Loại contact không tạo đơn, chỉ hiện link
      window.closeBuyModal();
      return;
    }

    // Trừ stock
    if (prodData.stock !== undefined && prodData.stock !== null) {
      const newStock = prodData.stock - qty;
      await updateDoc(prodRef, { stock: newStock, available: newStock > 0 });
      // Update local
      const pIdx = currentProducts.findIndex(p => p.id === pid);
      if (pIdx > -1) {
        currentProducts[pIdx].stock = newStock;
      }
    }

    // Tạo đơn hàng
    await addDoc(collection(db, "shop_orders"), orderData);

    window.closeBuyModal();
    renderProducts();

    // Hiển thị thông báo thành công
    showBuySuccess(pType);
  } catch(e) {
    alert('Lỗi khi đặt hàng: ' + e.message);
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'XÁC NHẬN MUA'; }
  }
};

function showBuySuccess(type) {
  const overlay = document.getElementById('buy-success-overlay');
  const msgEl = document.getElementById('buy-success-msg');
  if (!overlay || !msgEl) return;

  if (type === 'game') {
    msgEl.textContent = 'Đơn hàng của bạn đã được gửi! Admin sẽ xử lý và thông báo cho bạn sớm nhất.';
  } else if (type === 'delivery') {
    msgEl.textContent = 'Đơn hàng đã được đặt! Admin sẽ liên hệ và xác nhận giao hàng cho bạn.';
  }
  overlay.classList.add('active');
}

window.closeBuySuccess = function() {
  const overlay = document.getElementById('buy-success-overlay');
  if (overlay) overlay.classList.remove('active');
};

// ============================================================
// ADMIN CREATE MODAL
// ============================================================
window.openCreateModal = function() {
  const overlay = document.getElementById('create-modal-overlay');
  if (overlay) overlay.classList.add('active');
};

window.closeCreateModal = function() {
  const overlay = document.getElementById('create-modal-overlay');
  if (overlay) {
    overlay.classList.remove('active');
    document.getElementById('create-prod-form')?.reset();
    document.getElementById('create-type-fields').innerHTML = '';
    document.getElementById('create-img-preview').style.display = 'none';
  }
};

window.onCreateTypeChange = function() {
  const type = document.getElementById('create-prod-type').value;
  const fields = document.getElementById('create-type-fields');
  if (!fields) return;

  if (type === 'game' || type === 'delivery') {
    fields.innerHTML = `
      <div class="form-group">
        <label>Số lượng hàng sẵn có</label>
        <input type="number" id="create-prod-stock" min="0" value="1" required>
      </div>
      <div class="form-group">
        <label>Tối đa mua 1 lần</label>
        <input type="number" id="create-prod-maxperbuy" min="1" value="1">
      </div>
    `;
  } else if (type === 'contact') {
    fields.innerHTML = `
      <div class="form-group">
        <label>Link liên hệ (FB / Discord / Zalo)</label>
        <input type="text" id="create-prod-contact" placeholder="https://..." required>
      </div>
    `;
  } else {
    fields.innerHTML = '';
  }
};

// Admin Edit modal controls
const overlay = document.getElementById('admin-modal-overlay');
const closeBtn = document.getElementById('btn-close-modal');
const editForm = document.getElementById('admin-edit-form');
const previewImg = document.getElementById('admin-avatar-preview');
const fileInput = document.getElementById('edit-prod-image');

window.openEditModal = function(pid) {
  const prod = currentProducts.find(p => p.id === pid);
  if (!prod) return;

  document.getElementById('edit-prod-id').value = prod.id;
  document.getElementById('edit-prod-name').value = prod.name;
  document.getElementById('edit-prod-price').value = prod.price || 0;
  document.getElementById('edit-prod-note').value = prod.note || '';
  document.getElementById('edit-prod-type').value = prod.type || 'game';
  document.getElementById('edit-prod-stock').value = prod.stock !== undefined ? prod.stock : '';
  document.getElementById('edit-prod-maxperbuy').value = prod.maxPerBuy || 1;
  document.getElementById('edit-prod-contact').value = prod.contactInfo || '';

  if (prod.image) {
    previewImg.src = prod.image;
    previewImg.style.display = 'block';
  } else {
    previewImg.style.display = 'none';
  }
  if (overlay) overlay.classList.add('active');
};

if (closeBtn) {
  closeBtn.onclick = () => {
    if (overlay) overlay.classList.remove('active');
    if (editForm) editForm.reset();
    if (previewImg) { previewImg.src = ''; previewImg.style.display = 'none'; }
  };
}

if (fileInput) {
  fileInput.onchange = function(e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(evt) {
        if (previewImg) { previewImg.src = evt.target.result; previewImg.style.display = 'block'; }
      };
      reader.readAsDataURL(file);
    }
  };
}

function compressImage(file, maxSize = 400, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        const canvas = document.createElement('canvas');
        let w = img.width, h = img.height;
        if (w > h) { h = Math.round(h * maxSize / w); w = maxSize; }
        else { w = Math.round(w * maxSize / h); h = maxSize; }
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

if (editForm) {
  editForm.onsubmit = async function(e) {
    e.preventDefault();
    const fid = document.getElementById('edit-prod-id').value;
    const fname = document.getElementById('edit-prod-name').value;
    const fprice = document.getElementById('edit-prod-price').value;
    const fnote = document.getElementById('edit-prod-note').value;
    const ftype = document.getElementById('edit-prod-type')?.value || 'game';
    const fstock = document.getElementById('edit-prod-stock')?.value;
    const fmaxbuy = document.getElementById('edit-prod-maxperbuy')?.value;
    const fcontact = document.getElementById('edit-prod-contact')?.value || '';
    const file = fileInput ? fileInput.files[0] : null;

    const updateData = {
      name: fname,
      price: parseInt(fprice),
      note: fnote,
      type: ftype,
      maxPerBuy: fmaxbuy ? parseInt(fmaxbuy) : 1,
      contactInfo: fcontact
    };

    if (fstock !== '' && fstock !== undefined) {
      updateData.stock = parseInt(fstock);
      updateData.available = parseInt(fstock) > 0;
    }

    const saveBtn = document.getElementById('btn-save-prod');
    if (saveBtn) { saveBtn.textContent = 'ĐANG LƯU...'; saveBtn.disabled = true; }

    try {
      if (file) {
        updateData.image = await compressImage(file);
      }
      await updateDoc(doc(db, "products", fid), updateData);

      const pIdx = currentProducts.findIndex(p => p.id === fid);
      if (pIdx > -1) {
        Object.assign(currentProducts[pIdx], updateData);
      }

      if (closeBtn) closeBtn.click();
      renderProducts();
    } catch(err) {
      alert('Lỗi khi lưu sản phẩm: ' + err.message);
    } finally {
      if (saveBtn) { saveBtn.textContent = 'LƯU THAY ĐỔI'; saveBtn.disabled = false; }
    }
  };
}

// ============================================================
// DELETE PRODUCT
// ============================================================
window.deleteProduct = async function(pid) {
  if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này không? Hành động này không thể hoàn tác!')) return;
  
  try {
    await deleteDoc(doc(db, "products", pid));
    currentProducts = currentProducts.filter(p => p.id !== pid);
    renderProducts();
    alert('✓ Đã xóa sản phẩm thành công!');
  } catch(err) {
    alert('Lỗi khi xóa sản phẩm: ' + err.message);
  }
};

// Create form submit
window.handleCreateProduct = async function(e) {
  e.preventDefault();
  const fname = document.getElementById('create-prod-name')?.value;
  const fprice = document.getElementById('create-prod-price')?.value;
  const fnote = document.getElementById('create-prod-note')?.value || '';
  const ftype = document.getElementById('create-prod-type')?.value || 'game';
  const fileEl = document.getElementById('create-prod-image');
  const file = fileEl ? fileEl.files[0] : null;

  const newData = {
    name: fname,
    price: parseInt(fprice),
    note: fnote,
    type: ftype,
    image: '',
    createdAt: new Date().toISOString()
  };

  if (ftype === 'game' || ftype === 'delivery') {
    const stock = document.getElementById('create-prod-stock')?.value;
    const maxBuy = document.getElementById('create-prod-maxperbuy')?.value;
    newData.stock = stock ? parseInt(stock) : 0;
    newData.maxPerBuy = maxBuy ? parseInt(maxBuy) : 1;
    newData.available = newData.stock > 0;
  } else if (ftype === 'contact') {
    const contact = document.getElementById('create-prod-contact')?.value || '';
    newData.contactInfo = contact;
    newData.stock = null;
  }

  const saveBtn = document.getElementById('btn-create-prod');
  if (saveBtn) { saveBtn.textContent = 'ĐANG TẠO...'; saveBtn.disabled = true; }

  try {
    if (file) {
      newData.image = await compressImage(file, 400, 0.8);
    }

    // Tạo ID mới
    const newId = 'prod_' + Date.now();
    newData.id = newId;
    await setDoc(doc(db, "products", newId), newData);
    currentProducts.push(newData);

    closeCreateModal();
    renderProducts();
    alert('✓ Đã tạo sản phẩm mới thành công!');
  } catch(err) {
    alert('Lỗi khi tạo sản phẩm: ' + err.message);
  } finally {
    if (saveBtn) { saveBtn.textContent = 'TẠO SẢN PHẨM'; saveBtn.disabled = false; }
  }
};

// ============================================================
// INITIALIZE
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  loadProducts();
});

if (auth) {
  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (user) {
      const role = await getUserRole(user.email);
      isAdmin = (role === 'admin' || role === 'staff' || user.email === ADMIN_EMAIL);
    } else {
      isAdmin = false;
    }
    renderProducts();

    // Nút tạo sản phẩm
    const createBtn = document.getElementById('btn-create-product');
    if (createBtn) {
      createBtn.style.display = isAdmin ? 'inline-flex' : 'none';
    }
  });
}

if (sortSelect) {
  sortSelect.addEventListener('change', () => {
    renderProducts();
  });
}
