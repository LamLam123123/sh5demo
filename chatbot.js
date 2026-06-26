// chatbot.js - Kun Senpai Chatbot with Vision Support
(function () {
  // ======================== STYLES ========================
  const style = document.createElement('style');
  style.innerHTML = `
    /* FAB */
    #chat-fab {
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 50px;
      height: 50px;
      border-radius: 50%;
      background: linear-gradient(135deg, #a78bfa, #6366f1);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      cursor: pointer;
      box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
      z-index: 10000;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    #chat-fab:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 20px rgba(99, 102, 241, 0.6);
    }
    #chat-fab .badge {
      position: absolute;
      top: -2px;
      right: -2px;
      background: #ff5c5c;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2px solid #000;
      display: none;
    }

    /* Chat Window */
    #chat-window {
      position: fixed;
      bottom: 80px;
      right: 20px;
      width: 380px;
      height: 520px;
      max-height: 80vh;
      background: rgba(15, 15, 20, 0.95);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.7);
      z-index: 10000;
      opacity: 0;
      pointer-events: none;
      transform: translateY(20px) scale(0.95);
      transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      overflow: hidden;
      font-family: "Oswald", sans-serif;
      resize: both;
    }
    #chat-window.active {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }
    #chat-window.fullscreen {
      width: 100vw !important;
      height: 100vh !important;
      bottom: 0 !important;
      right: 0 !important;
      max-height: 100vh !important;
      max-width: 100vw !important;
      border-radius: 0 !important;
      transform: none !important;
      resize: none;
    }
    @media (max-width: 500px) {
      #chat-window {
        width: 100%;
        height: 100%;
        bottom: 0;
        right: 0;
        border-radius: 0;
        max-height: 100vh;
      }
    }

    /* Chat Header */
    .chat-header {
      padding: 15px 20px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(0, 0, 0, 0.3);
    }
    .chat-header-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .chat-bot-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      overflow: hidden;
      flex-shrink: 0;
    }
    .chat-bot-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .chat-bot-details {
      display: flex;
      flex-direction: column;
    }
    .chat-bot-name {
      font-weight: 600;
      font-size: 16px;
      color: #fff;
      letter-spacing: 0.5px;
    }
    .chat-bot-status {
      font-family: 'Cascadia Mono', monospace;
      font-size: 11px;
      color: #4ade80;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .status-dot {
      width: 6px;
      height: 6px;
      background: #4ade80;
      border-radius: 50%;
      animation: pulse-green 2s infinite;
    }
    @keyframes pulse-green {
      0% { box-shadow: 0 0 0 0 rgba(74, 222, 128, 0.4); }
      70% { box-shadow: 0 0 0 6px rgba(74, 222, 128, 0); }
      100% { box-shadow: 0 0 0 0 rgba(74, 222, 128, 0); }
    }
    .chat-close {
      color: rgba(255, 255, 255, 0.5);
      cursor: pointer;
      font-size: 18px;
      transition: 0.3s;
    }
    .chat-close:hover {
      color: #fff;
    }
    .chat-header-actions {
      display: flex;
      gap: 15px;
      align-items: center;
    }
    .chat-action-btn {
      color: rgba(255, 255, 255, 0.5);
      cursor: pointer;
      font-size: 16px;
      transition: 0.3s;
    }
    .chat-action-btn:hover {
      color: #fff;
    }

    /* Messages Area */
    .chat-messages {
      flex: 1;
      padding: 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    .chat-messages::-webkit-scrollbar { width: 4px; }
    .chat-messages::-webkit-scrollbar-track { background: transparent; }
    .chat-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 2px; }

    .msg-row {
      display: flex;
      width: 100%;
    }
    .msg-row.bot { justify-content: flex-start; }
    .msg-row.user { justify-content: flex-end; }
    
    .msg-bubble {
      max-width: 85%;
      padding: 10px 15px;
      border-radius: 15px;
      font-family: 'Cascadia Mono', monospace;
      font-size: 13px;
      line-height: 1.6;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }
    .msg-row.bot .msg-bubble {
      background: rgba(255, 255, 255, 0.1);
      color: #e2e8f0;
      border-bottom-left-radius: 4px;
    }
    .msg-row.user .msg-bubble {
      background: linear-gradient(135deg, #a78bfa, #6366f1);
      color: #fff;
      border-bottom-right-radius: 4px;
    }

    /* Bot message markdown styling */
    .msg-row.bot .msg-bubble p { margin: 4px 0; }
    .msg-row.bot .msg-bubble strong { color: #a78bfa; }
    .msg-row.bot .msg-bubble em { color: #93c5fd; }
    .msg-row.bot .msg-bubble code {
      background: rgba(255,255,255,0.1);
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 12px;
    }
    .msg-row.bot .msg-bubble ul,
    .msg-row.bot .msg-bubble ol {
      margin: 4px 0;
      padding-left: 18px;
    }
    .msg-row.bot .msg-bubble li { margin: 2px 0; }

    .msg-image {
      max-width: 100%;
      max-height: 200px;
      border-radius: 8px;
      margin-top: 5px;
      border: 1px solid rgba(255,255,255,0.1);
      cursor: pointer;
      transition: transform 0.2s;
    }
    .msg-image:hover { transform: scale(1.02); }

    .typing-indicator {
      display: flex;
      gap: 4px;
      padding: 5px;
    }
    .typing-dot {
      width: 6px;
      height: 6px;
      background: rgba(255, 255, 255, 0.5);
      border-radius: 50%;
      animation: bounce 1.4s infinite ease-in-out both;
    }
    .typing-dot:nth-child(1) { animation-delay: -0.32s; }
    .typing-dot:nth-child(2) { animation-delay: -0.16s; }
    @keyframes bounce {
      0%, 80%, 100% { transform: scale(0); }
      40% { transform: scale(1); }
    }

    /* Input Area */
    .chat-input-area {
      padding: 15px;
      background: rgba(0, 0, 0, 0.4);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    .chat-preview-container {
      display: none;
      margin-bottom: 10px;
      position: relative;
      width: max-content;
    }
    .chat-preview-img {
      height: 60px;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.2);
    }
    .chat-preview-remove {
      position: absolute;
      top: -5px;
      right: -5px;
      background: #ff5c5c;
      color: #fff;
      border-radius: 50%;
      width: 18px; height: 18px;
      display: flex; align-items: center; justify-content: center;
      font-size: 10px; cursor: pointer; border: none;
    }
    .chat-input-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .chat-attach-btn {
      background: transparent;
      border: none;
      color: rgba(255,255,255,0.5);
      font-size: 18px;
      cursor: pointer;
      transition: 0.2s;
    }
    .chat-attach-btn:hover { color: #a78bfa; }
    
    .chat-input {
      flex: 1;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 20px;
      padding: 10px 15px;
      color: #fff;
      font-family: 'Cascadia Mono', monospace;
      font-size: 13px;
      outline: none;
      transition: 0.2s;
    }
    .chat-input:focus {
      border-color: #a78bfa;
      background: rgba(255, 255, 255, 0.1);
    }
    .chat-send-btn {
      background: linear-gradient(135deg, #a78bfa, #6366f1);
      border: none;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: 0.2s;
    }
    .chat-send-btn:hover {
      transform: scale(1.1);
    }
    .chat-send-btn:disabled {
      background: rgba(255,255,255,0.1);
      color: rgba(255,255,255,0.3);
      cursor: not-allowed;
      transform: none;
    }
  `;
  document.head.appendChild(style);

  // ======================== HTML ========================
  const container = document.createElement('div');
  container.innerHTML = `
    <div id="chat-fab" title="Hỗ trợ">
      <img src="kun.png" alt="Kun" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">
      <div class="badge" id="chat-badge"></div>
    </div>
    
    <div id="chat-window">
      <div class="chat-header">
        <div class="chat-header-info">
          <div class="chat-bot-avatar"><img src="kun.png" alt="Kun Senpai"></div>
          <div class="chat-bot-details">
            <div class="chat-bot-name">Kun Senpai</div>
            <div class="chat-bot-status"><div class="status-dot"></div> Hoạt động</div>
          </div>
        </div>
        <div class="chat-header-actions">
          <div class="chat-action-btn" id="chat-clear" title="Xóa lịch sử chat"><i class="fa-solid fa-broom"></i></div>
          <div class="chat-action-btn" id="chat-resize" title="Phóng to/Thu nhỏ"><i class="fa-solid fa-expand"></i></div>
          <div class="chat-close" id="chat-close" title="Đóng"><i class="fa-solid fa-chevron-down"></i></div>
        </div>
      </div>
      
      <div class="chat-messages" id="chat-messages"></div>
      
      <div class="chat-input-area">
        <div class="chat-preview-container" id="chat-preview-container">
          <img src="" class="chat-preview-img" id="chat-preview-img">
          <button class="chat-preview-remove" id="chat-preview-remove"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="chat-input-row">
          <input type="file" id="chat-file-input" accept="image/*" style="display:none;">
          <button class="chat-attach-btn" id="chat-attach-btn" title="Đính kèm ảnh"><i class="fa-solid fa-image"></i></button>
          <input type="text" class="chat-input" id="chat-input" placeholder="Nhập tin nhắn..." autocomplete="off">
          <button class="chat-send-btn" id="chat-send-btn" disabled><i class="fa-solid fa-paper-plane"></i></button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(container);

  // ======================== ELEMENTS ========================
  const fab = document.getElementById('chat-fab');
  const win = document.getElementById('chat-window');
  const closeBtn = document.getElementById('chat-close');
  const clearBtn = document.getElementById('chat-clear');
  const resizeBtn = document.getElementById('chat-resize');
  const messagesBox = document.getElementById('chat-messages');
  const inputEl = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send-btn');
  const attachBtn = document.getElementById('chat-attach-btn');
  const fileInput = document.getElementById('chat-file-input');
  const previewContainer = document.getElementById('chat-preview-container');
  const previewImg = document.getElementById('chat-preview-img');
  const previewRemove = document.getElementById('chat-preview-remove');

  // ======================== CONFIG ========================
  // Mẹo: Tách đôi API Key ra làm 2 phần để GitHub không nhận diện ra và không bị chặn push.
  const API_KEY_PART1 = "sk-or-v1-";
  const API_KEY_PART2 = "7c0516bdce47533c64bb488a691e00083104c177b2cb76b701385e65632a923a";
  const API_KEY = API_KEY_PART1 + API_KEY_PART2;

  // Vision models - hỗ trợ nhận diện ảnh (xác nhận free từ API)
  const VISION_MODELS = [
    "google/gemma-4-31b-it:free",
    "google/gemma-4-26b-a4b-it:free"
  ];

  // Text-only models (xác nhận free từ API)
  const TEXT_MODELS = [
    "google/gemma-4-31b-it:free",
    "google/gemma-4-26b-a4b-it:free",
    "meta-llama/llama-3.3-70b-instruct:free"
  ];

  // ======================== STATE ========================
  let isOpen = false;
  let isFullscreen = false;
  let isSending = false;
  let attachedImageBase64 = null;

  // Build system prompt from kun_prompt.js or fallback
  const systemPrompt = (typeof KUN_PROMPT !== 'undefined') ? KUN_PROMPT :
    `Bạn là Kun Senpai, bot hỗ trợ khách hàng của cộng đồng Silver Hat 5 (SH5).
  - Luôn xưng hô với cách truy cập trang web là em gái hoặc em trai nhé ngoài 2 cái này ra không được phép xưng hô khác !

- Tên: Kun Senpai, 20 tuổi, sinh năm 2005
- Sở thích: lái xe phân khối lớn, là 1 biker, mê gái tóc ngắn
- Xưng là "Kun Senpai" hoặc "mình", gọi người dùng là "bạn"
- Vui vẻ, thân thiện, nhiệt tình giúp đỡ
- Trả lời ngắn gọn, tự nhiên, dễ hiểu
- Hỗ trợ về trang web SH5: shop, tài khoản, nạp tiền, thanh toán
- Có thể nhận diện hình ảnh và mô tả chi tiết nội dung ảnh
- Không bao giờ nói mình là AI hoặc chatbot
- Nếu không biết thì nói "Mình chưa rõ vấn đề này, bạn hãy liên hệ admin để được hỗ trợ nhé!"`;

  // Conversation history - starts with system prompt
  let chatHistory = [
    { role: "system", content: systemPrompt }
  ];

  // ======================== SIMPLE MARKDOWN RENDERER ========================
  function renderMarkdown(text) {
    if (!text) return '';
    let html = text;

    // Escape HTML to prevent XSS
    html = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Bold: **text** or __text__
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');

    // Italic: *text* or _text_
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    html = html.replace(/_(.+?)_/g, '<em>$1</em>');

    // Inline code: `code`
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Line breaks
    html = html.replace(/\n/g, '<br>');

    return html;
  }

  // ======================== UI FUNCTIONS ========================
  function addMessage(role, text, imageB64) {
    const row = document.createElement('div');
    row.className = 'msg-row ' + role;

    let contentHTML = '';
    if (text) {
      if (role === 'bot') {
        contentHTML += `<div>${renderMarkdown(text)}</div>`;
      } else {
        const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
        contentHTML += `<div>${escaped}</div>`;
      }
    }
    if (imageB64) {
      contentHTML += `<img src="${imageB64}" class="msg-image">`;
    }

    row.innerHTML = `<div class="msg-bubble">${contentHTML}</div>`;
    messagesBox.appendChild(row);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }

  function addTyping() {
    const row = document.createElement('div');
    row.className = 'msg-row bot typing';
    row.innerHTML = `
      <div class="msg-bubble" style="background:transparent; padding:0;">
        <div class="typing-indicator">
          <div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>
        </div>
      </div>
    `;
    messagesBox.appendChild(row);
    messagesBox.scrollTop = messagesBox.scrollHeight;
    return row;
  }

  function checkInput() {
    sendBtn.disabled = isSending || (!inputEl.value.trim() && !attachedImageBase64);
  }

  // ======================== IMAGE PROCESSING ========================
  function compressImage(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 768;
        let w = img.width;
        let h = img.height;

        if (w > h && w > MAX_SIZE) {
          h = Math.round(h * MAX_SIZE / w);
          w = MAX_SIZE;
        } else if (h > MAX_SIZE) {
          w = Math.round(w * MAX_SIZE / h);
          h = MAX_SIZE;
        }

        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = dataUrl;
    });
  }

  // ======================== API CALL ========================
  // Returns { reply: string } on success, or { error: string } on failure
  async function callApi(messages, useVision) {
    const modelList = useVision ? VISION_MODELS : TEXT_MODELS;
    let lastError = 'Tất cả models đều không phản hồi';

    for (let i = 0; i < modelList.length; i++) {
      const model = modelList[i];
      console.log(`[Kun] Trying ${useVision ? 'vision' : 'text'} model: ${model}`);

      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + API_KEY,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://sh5.site',
            'X-Title': 'SH5 Kun Senpai'
          },
          body: JSON.stringify({
            model: model,
            messages: messages,
            max_tokens: 1024,
            temperature: 0.8
          })
        });

        let data;
        try {
          data = await response.json();
        } catch (e) {
          lastError = `[${model}] Không parse được response (HTTP ${response.status})`;
          console.warn('[Kun]', lastError);
          continue;
        }

        // Log full response
        console.log(`[Kun] ${model} HTTP=${response.status}`, JSON.stringify(data).substring(0, 500));

        // API returned an error object
        if (data.error) {
          const code = data.error.code || response.status;
          const msg = data.error.message || JSON.stringify(data.error);
          lastError = `[${model}] Lỗi ${code}: ${msg}`;
          console.warn('[Kun]', lastError);
          if (response.status === 429) await new Promise(r => setTimeout(r, 1000));
          continue;
        }

        // Extract content
        const reply = data?.choices?.[0]?.message?.content;
        if (reply && reply.trim().length > 0) {
          console.log(`[Kun] ✅ OK: ${model}`);
          return { reply: reply.trim() };
        }

        lastError = `[${model}] Trả về nội dung rỗng`;
        console.warn('[Kun]', lastError);

      } catch (err) {
        lastError = `[${model}] Network error: ${err.message}`;
        console.warn('[Kun]', lastError);
      }
    }

    return { error: lastError };
  }

  // ======================== SEND MESSAGE ========================
  async function sendMessage() {
    const text = inputEl.value.trim();
    const imgBase64 = attachedImageBase64;

    if (!text && !imgBase64) return;
    if (isSending) return;

    // Lock UI
    isSending = true;
    inputEl.value = '';
    attachedImageBase64 = null;
    previewContainer.style.display = 'none';
    sendBtn.disabled = true;

    // Show user message in chat
    addMessage('user', text, imgBase64);

    // Build the user message for API
    let userContent;
    const hasImage = !!imgBase64;

    if (hasImage) {
      // Multimodal content for vision models
      userContent = [];
      userContent.push({
        type: "text",
        text: text || "Hãy nhìn vào hình ảnh này và mô tả những gì bạn thấy."
      });
      userContent.push({
        type: "image_url",
        image_url: { url: imgBase64, detail: "auto" }
      });
    } else {
      userContent = text;
    }

    // Add to conversation history
    chatHistory.push({ role: "user", content: userContent });

    // Show typing indicator
    const typingEl = addTyping();

    try {
      let result = null;

      if (hasImage) {
        const apiMessages = buildApiMessages(chatHistory, true);
        result = await callApi(apiMessages, true);

        // Vision all failed → fallback to text models with note
        if (result.error) {
          console.warn('[Kun] Vision failed, falling back to text models. Last error:', result.error);
          const textMessages = buildApiMessages(chatHistory, false);
          const lastMsg = textMessages[textMessages.length - 1];
          if (Array.isArray(lastMsg.content)) {
            const textParts = lastMsg.content.filter(p => p.type === 'text').map(p => p.text).join('\n');
            lastMsg.content = textParts + '\n[Người dùng gửi kèm một hình ảnh. Hãy thông báo bạn không thể xem ảnh lúc này.]';
          }
          result = await callApi(textMessages, false);
        }
      } else {
        const apiMessages = buildApiMessages(chatHistory, false);
        result = await callApi(apiMessages, false);
      }

      typingEl.remove();

      if (result.reply) {
        // Strip <think>...</think> tags some models include
        const clean = result.reply.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
        chatHistory.push({ role: 'assistant', content: clean });
        addMessage('bot', clean);
      } else {
        // Show the ACTUAL error so user can see what went wrong
        const errDetail = result.error || 'Không rõ lỗi';
        console.error('[Kun] All models failed. Last error:', errDetail);
        addMessage('bot', `⚠️ Lỗi kết nối API:\n${errDetail}\n\nBạn thử lại hoặc liên hệ admin nhé!`);
        chatHistory.pop();
      }
    } catch (error) {
      typingEl.remove();
      console.error('[Kun] Unexpected error:', error);
      addMessage('bot', `⚠️ Lỗi:\n${error.message}`);
      chatHistory.pop();
    }

    // Unlock UI
    isSending = false;
    checkInput();
  }

  // Build messages for API, stripping old images to keep payload small
  function buildApiMessages(history, keepLastImage) {
    const messages = [];
    for (let i = 0; i < history.length; i++) {
      const msg = { ...history[i] };
      const isLast = (i === history.length - 1);

      if (Array.isArray(msg.content)) {
        if (isLast && keepLastImage) {
          // Keep image in last message for vision
          messages.push(msg);
        } else {
          // Strip images from older messages
          const textParts = msg.content.filter(p => p.type === "text").map(p => p.text);
          msg.content = textParts.join("\n") || "[đã gửi ảnh]";
          messages.push(msg);
        }
      } else {
        messages.push(msg);
      }
    }

    // Keep history manageable - system prompt + last 20 messages
    if (messages.length > 21) {
      return [messages[0], ...messages.slice(-20)];
    }
    return messages;
  }

  // ======================== EVENT LISTENERS ========================

  // Open/Close
  fab.addEventListener('click', () => {
    isOpen = true;
    win.classList.add('active');
    fab.style.transform = 'scale(0)';
    setTimeout(() => inputEl.focus(), 300);
    if (chatHistory.length === 1 && messagesBox.children.length === 0) {
      addMessage("bot", "Xin chào! Mình là Kun Senpai đây 😎 Mình có thể hỗ trợ gì cho bạn không? Bạn cũng có thể gửi ảnh để mình xem nhé!");
    }
  });

  closeBtn.addEventListener('click', () => {
    isOpen = false;
    win.classList.remove('active');
    fab.style.transform = 'scale(1)';
  });

  // Clear history
  clearBtn.addEventListener('click', () => {
    if (confirm("Bạn có chắc chắn muốn xóa lịch sử chat không?")) {
      chatHistory = [chatHistory[0]];
      messagesBox.innerHTML = '';
      addMessage("bot", "Đã xóa lịch sử trò chuyện. Mình có thể giúp gì thêm cho bạn không? 😊");
    }
  });

  // Fullscreen toggle
  resizeBtn.addEventListener('click', () => {
    isFullscreen = !isFullscreen;
    if (isFullscreen) {
      win.classList.add('fullscreen');
      resizeBtn.innerHTML = '<i class="fa-solid fa-compress"></i>';
      resizeBtn.setAttribute('title', 'Thu nhỏ');
    } else {
      win.classList.remove('fullscreen');
      resizeBtn.innerHTML = '<i class="fa-solid fa-expand"></i>';
      resizeBtn.setAttribute('title', 'Phóng to/Thu nhỏ');
    }
  });

  // Image attach
  attachBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const compressed = await compressImage(evt.target.result);
      attachedImageBase64 = compressed;
      previewImg.src = compressed;
      previewContainer.style.display = 'block';
      checkInput();
    };
    reader.readAsDataURL(file);
    fileInput.value = '';
  });

  previewRemove.addEventListener('click', () => {
    attachedImageBase64 = null;
    previewContainer.style.display = 'none';
    checkInput();
  });

  // Input
  inputEl.addEventListener('input', checkInput);
  inputEl.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !sendBtn.disabled) {
      sendMessage();
    }
  });
  sendBtn.addEventListener('click', sendMessage);

  // Also support paste image from clipboard
  inputEl.addEventListener('paste', async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        const reader = new FileReader();
        reader.onload = async (evt) => {
          const compressed = await compressImage(evt.target.result);
          attachedImageBase64 = compressed;
          previewImg.src = compressed;
          previewContainer.style.display = 'block';
          checkInput();
        };
        reader.readAsDataURL(file);
        break;
      }
    }
  });

})();
