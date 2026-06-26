import { app, auth, db } from "./auth.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { collection, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";



const ADMIN_EMAIL = "tunglam792k7@gmail.com";

// ============================================================
// SHELL-ONLY: Audio Player + Canvas Visualizer + Floating UI
// ============================================================

let audio = document.getElementById('sh5-audio');
const canvas = document.getElementById('music-visualizer');
const ctx = canvas.getContext('2d');
const musicFab = document.getElementById('music-fab');
const musicPopup = document.getElementById('music-popup');
const btnClosePopup = document.getElementById('btn-close-popup');
const btnTogglePlay = document.getElementById('btn-toggle-play');
const popupDisc = document.getElementById('popup-disc');
const contentFrame = document.getElementById('content-frame');

const btnPrevSong = document.getElementById('btn-prev-song');
const btnNextSong = document.getElementById('btn-next-song');
const musicTitle = document.getElementById('music-title');
const musicDiscImg = document.getElementById('music-disc-img');
const fabDiscImg = document.querySelector('#music-fab img');

const adminPanel = document.getElementById('admin-music-panel');
const adminName = document.getElementById('admin-music-name');
const adminMp3 = document.getElementById('admin-music-mp3');
const adminImg = document.getElementById('admin-music-img');
const adminVideo = document.getElementById('admin-music-video');
const btnUpload = document.getElementById('btn-upload-music');
const adminList = document.getElementById('admin-song-list');

// --- Load correct page from URL parameter ---
const params = new URLSearchParams(location.search);
const initialPage = params.get('page') || 'index.html';
contentFrame.src = initialPage;

// --- Fading variables for visualizer ---
let globalAlphaTarget = 1;
let currentGlobalAlpha = 1;

contentFrame.addEventListener('load', () => {
  globalAlphaTarget = 1; // Restore visibility when new page loads

  try {
    const iframeWin = contentFrame.contentWindow;
    const iframeDoc = contentFrame.contentDocument;

    const iframePage = iframeWin.location.pathname.split('/').pop();
    const iframeQuery = iframeWin.location.search;
    const iframeHash = iframeWin.location.hash;
    const fullPath = iframePage + iframeQuery + iframeHash;
    history.replaceState(null, '', 'shell.html?page=' + encodeURIComponent(fullPath));
    document.title = iframeDoc.title || 'GUNSFAKE';

    // Hide before navigation
    iframeWin.addEventListener('beforeunload', () => {
      globalAlphaTarget = 0;
    });

    // Hover dimming logic
    iframeDoc.body.addEventListener('mouseover', (e) => {
      if (!e.target || e.target.nodeType !== 1) return;
      const target = e.target.closest('a, button, [onclick], .btn, .btn-primary, .action-btn');
      if (target || window.getComputedStyle(e.target).cursor === 'pointer') {
        globalAlphaTarget = 0.15;
      }
    });
    iframeDoc.body.addEventListener('mouseout', (e) => {
      globalAlphaTarget = 1;
    });

  } catch (e) { /* cross-origin safety */ }
});

// --- AUDIO LOGIC ---
let audioCtx, analyser, dataArray;
let isInitialized = false;
let isPlaying = false;
let isPopupOpen = false;

// --- DYNAMIC PLAYLIST ---
let playlist = [];
let currentIndex = 0;

async function fetchPlaylist() {
  try {
    const querySnapshot = await getDocs(collection(db, "music"));
    playlist = [];
    querySnapshot.forEach((docSnap) => {
      playlist.push({ id: docSnap.id, ...docSnap.data() });
    });

    playlist.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    renderAdminList();

    if (playlist.length > 0 && !isPlaying) {
      if (!audio.src || audio.src.includes('nhac.mp3') || audio.src === window.location.href) {
        loadTrack(0, false);
      }
    } else if (playlist.length === 0) {
      musicTitle.textContent = "Chưa có nhạc";
    }
  } catch (e) {
    console.error("Fetch music error:", e);
  }
}

function loadTrack(index, playImmediate = true) {
  if (playlist.length === 0) return;
  if (index >= playlist.length) index = 0;
  if (index < 0) index = playlist.length - 1;
  currentIndex = index;

  const track = playlist[index];

  // Set crossOrigin explicitly to read bass data
  audio.crossOrigin = 'anonymous';

  // Handle Catbox URLs lacking CORS by routing them through a fast CORS proxy
  let finalUrl = track.mp3_url;
  if (finalUrl.includes('catbox.moe') || finalUrl.includes('files.catbox.moe')) {
    finalUrl = 'https://corsproxy.io/?' + encodeURIComponent(finalUrl);
  }

  audio.src = finalUrl;
  musicTitle.textContent = track.name;

  const imgUrl = track.img_url || 'sh5.jpg';
  musicDiscImg.src = imgUrl;
  fabDiscImg.src = imgUrl;

  const bgVideo = document.getElementById('bg-video');
  if (bgVideo) {
    if (track.video_url) {
      bgVideo.src = track.video_url;
      bgVideo.load();
    } else {
      bgVideo.removeAttribute('src');
      bgVideo.load();
    }
  }

  if (playImmediate) {
    if (!isInitialized) initAudio();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    audio.play().then(() => {
      isPlaying = true;
      updateUI();
    }).catch(e => {
      console.log('Autoplay blocked with proxy, recovering audio element...', e);
      // Catbox blocks CORS. Web Audio mutes tainted sources. 
      // We MUST replace the audio element to untangle it from Web Audio to play aloud.
      replaceAudioElement();
      audio.removeAttribute('crossorigin');
      audio.src = track.mp3_url;
      audio.play().then(() => {
        isPlaying = true;
        updateUI();
      }).catch(e2 => console.log('Autoplay blocked completely', e2));
    });
  }
}

function replaceAudioElement() {
  const parent = audio.parentNode;
  const newAudio = document.createElement('audio');
  newAudio.id = 'sh5-audio';
  parent.replaceChild(newAudio, audio);
  audio = newAudio;

  isInitialized = false;
  audio.addEventListener('ended', () => {
    loadTrack(currentIndex + 1, true);
  });
}

audio.addEventListener('ended', () => {
  loadTrack(currentIndex + 1, true);
});

btnNextSong.addEventListener('click', () => {
  if (playlist.length === 0) return;
  loadTrack(currentIndex + 1, isPlaying);
});

btnPrevSong.addEventListener('click', () => {
  if (playlist.length === 0) return;
  loadTrack(currentIndex - 1, isPlaying);
});

fetchPlaylist();

// --- ADMIN LOGIC ---
onAuthStateChanged(auth, (user) => {
  if (user && user.email === ADMIN_EMAIL) {
    adminPanel.style.display = 'flex';
  } else {
    adminPanel.style.display = 'none';
  }
});

btnUpload.addEventListener('click', async () => {
  const name = adminName.value.trim();
  const mp3Url = adminMp3.value.trim();
  const imgUrl = adminImg.value.trim();
  const videoUrl = adminVideo ? adminVideo.value.trim() : '';

  if (!name || !mp3Url) {
    alert("Vui lòng nhập tên bài hát và dán link MP3!");
    return;
  }

  btnUpload.disabled = true;
  btnUpload.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ĐANG LƯU...';

  try {
    await addDoc(collection(db, "music"), {
      name: name,
      mp3_url: mp3Url,
      img_url: imgUrl,
      video_url: videoUrl,
      createdAt: serverTimestamp()
    });

    adminName.value = '';
    adminMp3.value = '';
    adminImg.value = '';
    if (adminVideo) adminVideo.value = '';
    alert("Thêm bài hát thành công! 🎵");
    fetchPlaylist();

  } catch (e) {
    console.error("Save error:", e);
    alert("Lỗi lưu bài hát: " + e.message);
  }

  btnUpload.disabled = false;
  btnUpload.innerHTML = '<i class="fa-solid fa-plus"></i> THÊM BÀI HÁT';
});

window.deleteMusic = async function (id) {
  if (!confirm("Bạn có chắc chắn muốn xóa bài hát này?")) return;
  try {
    await deleteDoc(doc(db, "music", id));
    alert("Đã xóa bài hát!");
    fetchPlaylist();
  } catch (e) {
    console.error(e);
    alert("Lỗi xóa bài hát: " + e.message);
  }
};

function renderAdminList() {
  adminList.innerHTML = '';
  playlist.forEach(song => {
    const item = document.createElement('div');
    item.className = 'admin-song-item';
    item.innerHTML = `
      <span class="admin-song-name">${song.name}</span>
      <button class="admin-btn-del" onclick="deleteMusic('${song.id}')">XÓA</button>
    `;
    adminList.appendChild(item);
  });
}

// --- BASIC PLAYER LOGIC ---
function initAudio() {
  if (isInitialized) return;
  isInitialized = true;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    dataArray = new Uint8Array(analyser.frequencyBinCount);
  } catch (e) {
    console.warn("AudioContext Error:", e);
  }
}

function updateUI() {
  const bgVideo = document.getElementById('bg-video');
  if (isPlaying) {
    btnTogglePlay.innerHTML = '<i class="fa-solid fa-pause" style="margin-right:8px;"></i> TẠM DỪNG';
    btnTogglePlay.style.background = "rgba(255,255,255,0.18)";
    popupDisc.classList.remove('paused');
    musicFab.classList.remove('paused');
    if (bgVideo && bgVideo.src && bgVideo.src !== window.location.href) {
      bgVideo.style.opacity = '0.3';
      bgVideo.play().catch(e => console.log('Video autoplay blocked:', e));
    }
  } else {
    btnTogglePlay.innerHTML = '<i class="fa-solid fa-play" style="margin-right:8px;"></i> BẬT NHẠC';
    btnTogglePlay.style.background = "rgba(255,255,255,0.08)";
    popupDisc.classList.add('paused');
    musicFab.classList.add('paused');
    if (bgVideo) {
      bgVideo.style.opacity = '0';
      bgVideo.pause();
    }
  }
}

function togglePlay() {
  if (playlist.length === 0) return;
  if (!audio.src || audio.src.includes('nhac.mp3') || audio.src === window.location.href) {
    loadTrack(0, false);
  }

  if (audio.paused) {
    if (!isInitialized) initAudio();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

    audio.play().then(() => {
      isPlaying = true;
      updateUI();
    }).catch(e => {
      console.log('Playback error:', e);
      // Recover element to play aloud
      replaceAudioElement();
      audio.removeAttribute('crossorigin');
      if (playlist[currentIndex]) audio.src = playlist[currentIndex].mp3_url;
      audio.play().then(() => {
        isPlaying = true;
        updateUI();
      }).catch(e2 => alert('Không thể phát bài hát này. Lỗi: ' + e2.message));
    });
  } else {
    audio.pause();
    isPlaying = false;
    updateUI();
  }
}

btnTogglePlay.addEventListener('click', togglePlay);

musicFab.addEventListener('click', () => {
  if (isPopupOpen) closePopup(); else openPopup();
});

function openPopup() {
  isPopupOpen = true;
  musicPopup.style.display = 'flex';
  musicPopup.style.opacity = '0';
  musicPopup.style.transform = 'scale(0.9) translateY(20px)';
  requestAnimationFrame(() => {
    musicPopup.style.opacity = '1';
    musicPopup.style.transform = 'scale(1) translateY(0)';
  });
}

function closePopup() {
  isPopupOpen = false;
  musicPopup.style.opacity = '0';
  musicPopup.style.transform = 'scale(0.9) translateY(20px)';
  setTimeout(() => musicPopup.style.display = 'none', 300);
}

btnClosePopup.addEventListener('click', closePopup);

// --- CANVAS VISUALIZER ---
let w, h;
function resize() {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const particles = [];

class Particle {
  constructor(isBeat, bassIntensity = 0) {
    this.x = -10;
    this.y = Math.random() * h;
    this.sizeW = 8 + Math.floor(Math.random() * 12);
    this.sizeH = 3 + Math.floor(Math.random() * 4);

    let speedBase = isBeat ? 1.5 + Math.random() * 1.5 : 0.8 + Math.random() * 1.0;
    this.vx = speedBase + (bassIntensity * 0.3);
    this.vy = (Math.random() - 0.5) * 0.4;

    this.seed = Math.random() * Math.PI * 2;
    this.waveSpeed = 4 + Math.random() * 6;
    this.waveAmpChaotic = 0.4 + Math.random() * 0.8;

    this.life = 1.0;
    // Phân rã cực chậm để sống đủ lâu bay tới cuối góc đối diện
    this.decay = 0.0006 + Math.random() * 0.0008;

    this.baseOpacity = isBeat ? 0.6 + Math.random() * 0.3 : 0.2 + Math.random() * 0.3;
  }

  update(smoothBass) {
    // Tốc độ thay đổi mượt mà theo smoothed bass, loại bỏ việc khựng/giật
    let speedBoost = 1 + smoothBass * 2.5;
    this.x += this.vx * speedBoost;
    this.y += this.vy * speedBoost + Math.sin(this.life * this.waveSpeed + this.seed) * this.waveAmpChaotic;
    this.life -= this.decay;
  }

  draw(ctx, extAlpha, currentBass) {
    let finalOpacity = Math.max(0, this.life) * extAlpha * this.baseOpacity;

    // Sáng rực rỡ hơn hẳn khi có bass/cao trào
    finalOpacity += (currentBass * 0.6 * this.life * extAlpha);

    // Mờ lụi dần khi bay gần đến phía cuối màn hình (từ 70% mép phải trở đi)
    if (w && w > 0) {
      let screenRatio = this.x / w;
      if (screenRatio > 0.7) {
        let fadeFactor = 1.0 - ((screenRatio - 0.7) / 0.3); // Giảm từ 1 về 0
        finalOpacity *= Math.max(0, fadeFactor);
      }
    }

    if (finalOpacity > 1) finalOpacity = 1;

    let colorValue = Math.floor(200 + currentBass * 55);
    if (colorValue > 255) colorValue = 255;

    ctx.fillStyle = `rgba(${colorValue}, ${colorValue}, ${colorValue}, ${finalOpacity})`;

    ctx.save();
    ctx.translate(Math.floor(this.x), Math.floor(this.y));
    ctx.rotate(Math.sin(this.life * this.waveSpeed + this.seed) * 0.1);
    ctx.fillRect(0, 0, this.sizeW, this.sizeH);
    ctx.restore();
  }
}

let beatTimer = 0;
let currentBass = 0;
let smoothBass = 0;

// Khôi phục bộ tạo giả lập nhịp điệu siêu mạnh (Giống y hệt Web Audio thật) cho Catbox
let fallbackPhase = 0;
function getFallbackBass() {
  if (audio.paused) return 0;
  fallbackPhase += 0.05; // Tốc độ nhịp

  // Tạo nhịp Bass đánh sâu, giật cục giống nhạc EDM/Trap (chu kỳ thấp nhưng đánh mạnh)
  let basePulse = Math.pow(Math.abs(Math.sin(fallbackPhase * 1.5)), 12);
  let subBeat = Math.pow(Math.abs(Math.sin(fallbackPhase * 0.75)), 8) * 0.8;

  // Random hits cho ca từ/đỉnh điểm
  let randomHit = Math.random() < 0.15 ? Math.random() * 0.7 : 0;

  let combined = (basePulse * 0.7) + (subBeat * 0.5) + randomHit;
  if (combined > 1) combined = 1;
  return combined;
}

function render() {
  requestAnimationFrame(render);
  ctx.clearRect(0, 0, w, h);

  if (isPlaying && !audio.paused) {
    if (isInitialized && analyser) {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      // Lọc bỏ giọng nói (Mid-high freq). Chỉ lấy 3 dải tần siêu trầm (Bass, Kick EDM)
      for (let i = 0; i < 3; i++) sum += dataArray[i];
      let realBass = sum / 3 / 255;

      // Loại bỏ nhiễu nhẹ, khuếch đại bass đập EDM cực mạnh
      realBass = Math.pow(realBass, 1.8);

      if (realBass > 0.05) {
        currentBass = realBass;
      } else {
        // CORS tainted (link Catbox bị thay thế audio) -> Sử dụng giả lập cực mạnh
        currentBass = getFallbackBass();
      }
    } else {
      currentBass = getFallbackBass();
    }
  } else {
    currentBass *= 0.9;
  }

  // Tương quan mượt (Linear Interpolation) để tốc độ thay đổi êm ái
  smoothBass += (currentBass - smoothBass) * 0.1;

  currentGlobalAlpha += (globalAlphaTarget - currentGlobalAlpha) * 0.15;

  let glowWidth = (isPlaying && !audio.paused) ? 120 : 10;
  let glowAlpha = (isPlaying && !audio.paused) ? 0.2 * currentGlobalAlpha : 0;

  if (glowAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = glowAlpha;
    let grad = ctx.createLinearGradient(0, 0, glowWidth, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, glowWidth, h);
    ctx.restore();
  }

  if (isPlaying && !audio.paused) {
    let isHighIntensity = currentBass > 0.75;

    // Giảm số lượng đẻ ra vì hạt giờ sống rất lâu
    let spawnCount = isHighIntensity ? Math.floor(1 + Math.random() * 2) : 1;

    if (currentBass > 0.8 && beatTimer <= 0) {
      for (let i = 0; i < spawnCount; i++) {
        particles.push(new Particle(true, currentBass));
      }
      beatTimer = Math.max(12, 30 - Math.floor(currentBass * 10));
    } else {
      let randomSpawnChance = isHighIntensity ? 0.04 + currentBass * 0.06 : 0.005 + currentBass * 0.01;
      if (Math.random() < randomSpawnChance) {
        particles.push(new Particle(false, currentBass));
      }
    }
    if (beatTimer > 0) beatTimer--;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update(smoothBass);
    particles[i].draw(ctx, currentGlobalAlpha, currentBass);
    if (particles[i].life <= 0 || particles[i].x > w + 50) particles.splice(i, 1);
  }
}

render();
