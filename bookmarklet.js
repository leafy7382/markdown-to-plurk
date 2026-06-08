(function() {
  // 1. Check if already loaded to prevent duplicate modals
  if (document.getElementById('plurk-converter-modal-container')) {
    return;
  }

  // 2. Load CryptoJS for OAuth signature calculation
  if (typeof CryptoJS === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js';
    script.onload = initialize;
    document.head.appendChild(script);
  } else {
    initialize();
  }

  function initialize() {
    // 3. Create host element and Shadow DOM to prevent style conflicts
    const container = document.createElement('div');
    container.id = 'plurk-converter-modal-container';
    document.body.appendChild(container);
    const shadow = container.attachShadow({ mode: 'open' });

    // 4. Style rules with glassmorphic look
    const style = document.createElement('style');
    style.textContent = `
      :host {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(8px);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        color: #f3f4f6;
      }
      .modal {
        background: rgba(31, 41, 55, 0.85);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 16px;
        width: 600px;
        max-width: 90%;
        padding: 24px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        padding-bottom: 12px;
      }
      .title {
        font-size: 1.25rem;
        font-weight: 600;
        color: #ff5722;
      }
      .close-btn {
        background: none;
        border: none;
        color: #9ca3af;
        font-size: 1.5rem;
        cursor: pointer;
        transition: color 0.2s;
      }
      .close-btn:hover {
        color: #f3f4f6;
      }
      .section {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      label {
        font-size: 0.875rem;
        font-weight: 500;
        color: #d1d5db;
      }
      textarea {
        background: rgba(17, 24, 39, 0.7);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        padding: 10px;
        color: #f3f4f6;
        font-size: 0.9rem;
        resize: vertical;
        height: 120px;
        outline: none;
      }
      textarea:focus {
        border-color: #ff5722;
      }
      .row {
        display: flex;
        gap: 16px;
        align-items: center;
      }
      .radio-group {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
      }
      input[type="text"], input[type="password"] {
        background: rgba(17, 24, 39, 0.7);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        padding: 8px 12px;
        color: #f3f4f6;
        font-size: 0.9rem;
        outline: none;
      }
      input[type="text"]:focus, input[type="password"]:focus {
        border-color: #ff5722;
      }
      .btn {
        background: #ff5722;
        border: none;
        border-radius: 8px;
        padding: 10px 20px;
        color: white;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.2s;
      }
      .btn:hover {
        background: #e64a19;
      }
      .btn:disabled {
        background: #4b5563;
        cursor: not-allowed;
      }
      .toggle-settings {
        background: none;
        border: none;
        color: #9ca3af;
        cursor: pointer;
        font-size: 0.85rem;
        text-decoration: underline;
        align-self: flex-start;
      }
      .settings-panel {
        display: none;
        flex-direction: column;
        gap: 8px;
        background: rgba(17, 24, 39, 0.4);
        padding: 12px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.05);
      }
      .settings-panel.open {
        display: flex;
      }
      .console {
        background: #0f172a;
        border-radius: 8px;
        padding: 10px;
        font-family: monospace;
        font-size: 0.8rem;
        max-height: 100px;
        overflow-y: auto;
        color: #38bdf8;
      }
      .console-err {
        color: #ef4444;
      }
    `;
    shadow.appendChild(style);

    // 5. HTML Elements setup
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="header">
        <span class="title">Markdown to Plurk Tool</span>
        <button class="close-btn">&times;</button>
      </div>

      <div class="section">
        <label>Paste Markdown Text:</label>
        <textarea id="md-input" placeholder="Enter your markdown itinerary or notes here..."></textarea>
      </div>

      <div class="row">
        <label class="radio-group">
          <input type="radio" name="post-mode" value="new" checked> New Plurk
        </label>
        <label class="radio-group">
          <input type="radio" name="post-mode" value="reply"> Reply to Plurk
        </label>
      </div>

      <div class="section" id="reply-to-section" style="display: none;">
        <label>Plurk URL or ID:</label>
        <input type="text" id="plurk-url-input" placeholder="e.g. https://www.plurk.com/p/g7o6rg or 357634061095078">
      </div>

      <button class="toggle-settings">API Key Settings</button>
      <div class="settings-panel" id="settings-panel">
        <div class="section">
          <label>App Key:</label>
          <input type="text" id="app-key-input" value="Vf1ZRCLEylT4">
        </div>
        <div class="section">
          <label>App Secret:</label>
          <input type="password" id="app-secret-input" placeholder="Enter App Secret">
        </div>
        <div class="section">
          <label>Access Token:</label>
          <input type="text" id="access-token-input" placeholder="Enter Access Token">
        </div>
        <div class="section">
          <label>Access Token Secret:</label>
          <input type="password" id="access-token-secret-input" placeholder="Enter Token Secret">
        </div>
      </div>

      <button class="btn" id="post-btn">Convert & Post</button>
      <div class="console" id="log-console">Console log ready...</div>
    `;
    shadow.appendChild(modal);

    // 6. Logic handlers
    const mdInput = shadow.getElementById('md-input');
    const postModeRadios = shadow.querySelectorAll('input[name="post-mode"]');
    const replyToSection = shadow.getElementById('reply-to-section');
    const plurkUrlInput = shadow.getElementById('plurk-url-input');
    const toggleSettingsBtn = shadow.querySelector('.toggle-settings');
    const settingsPanel = shadow.getElementById('settings-panel');
    const postBtn = shadow.getElementById('post-btn');
    const logConsole = shadow.getElementById('log-console');
    const closeBtn = shadow.querySelector('.close-btn');

    // UI Toggle events
    closeBtn.onclick = () => container.remove();
    toggleSettingsBtn.onclick = () => settingsPanel.classList.toggle('open');
    postModeRadios.forEach(radio => {
      radio.onchange = (e) => {
        replyToSection.style.display = e.target.value === 'reply' ? 'flex' : 'none';
      };
    });

    // Populate credentials from localStorage
    const creds = ['app-key', 'app-secret', 'access-token', 'access-token-secret'];
    creds.forEach(c => {
      const val = localStorage.getItem(`plurk-${c}`);
      if (val) {
        shadow.getElementById(`${c}-input`).value = val;
      }
    });

    function log(msg, isErr = false) {
      const time = new Date().toLocaleTimeString();
      const line = document.createElement('div');
      if (isErr) line.className = 'console-err';
      line.textContent = `[${time}] ${msg}`;
      logConsole.appendChild(line);
      logConsole.scrollTop = logConsole.scrollHeight;
    }

    // Core markdownToPlurk converter logic in JS
    function extractAndMoveYoutubeLink(text) {
      const lines = text.replace(/\r\n/g, '\n').split('\n');
      let ytLineIdx = -1;
      let ytLine = "";
      for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i];
        if (/(https?:\/\/(?:www\.)?(?:youtube\.com\/[^\s]+|youtu\.be\/[^\s]+))/.test(line)) {
          ytLineIdx = i;
          ytLine = line;
          break;
        }
      }
      if (ytLineIdx !== -1 && lines.length - ytLineIdx <= 5) {
        lines.splice(ytLineIdx, 1);
        return ytLine + '\n' + lines.join('\n');
      }
      return text;
    }

    function linkYoutubeTimestamps(text) {
      const ytMatch = text.match(/(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+))/);
      if (!ytMatch) return text;
      const baseUrl = ytMatch[1];
      return text.replace(/\[(\d{1,2}(?::\d{2}){1,2})\]/g, (match, timeStr) => {
        const parts = timeStr.split(':').map(Number);
        let timeParam = "";
        if (parts.length === 3) {
          const [h, m, s] = parts;
          if (h > 0) timeParam += `${h}h`;
          if (m > 0 || h > 0) timeParam += `${m}m`;
          timeParam += `${s}s`;
        } else if (parts.length === 2) {
          const [m, s] = parts;
          if (m > 0) timeParam += `${m}m`;
          timeParam += `${s}s`;
        } else {
          return match;
        }
        const separator = baseUrl.includes('?') ? '&' : '?';
        return `${baseUrl}${separator}t=${timeParam} ([${timeStr}])`;
      });
    }

    function formatInlineBullets(text) {
      return text.split('\n').map(line => {
        if (/^([ \t]*)([*+-•]|\d+\.)/.test(line)) {
          return line.replace(/(\S.*?)\s*(•)\s+/g, '$1\n$2 ');
        }
        return line;
      }).join('\n');
    }

    function formatPlurkLists(text) {
      return text.split('\n').map(line => {
        const match = line.match(/^([ \t]*)([*+-•]|\d+\.)\s+(.*)$/);
        if (match) {
          const [_, indent, bullet, content] = match;
          const tabs = (indent.match(/\t/g) || []).length;
          const spaces = (indent.match(/ /g) || []).length;
          const level = tabs + Math.floor(spaces / 2);

          if (level === 0) {
            return (bullet === '*' || bullet === '-' || bullet === '+' || bullet === '•') 
              ? `　• ${content}` 
              : `${bullet} ${content}`;
          } else {
            const fullWidthSpaces = '　'.repeat(level + 1);
            return (bullet === '*' || bullet === '-' || bullet === '+' || bullet === '•')
              ? `${fullWidthSpaces}↳ ${content}`
              : `${fullWidthSpaces}↳ ${bullet} ${content}`;
          }
        }
        return line;
      }).join('\n');
    }

    function splitPlurkPosts(text, limit = 360) {
      const rawBlocks = text.split(/\n\s*\n/);
      const blocks = [];
      for (let i = 0; i < rawBlocks.length; i++) {
        const b = rawBlocks[i].trim();
        if (b) blocks.push(b);
      }

      const posts = [];
      let currentPost = "";

      function splitLargeBlock(blockText, limit) {
        const blockPosts = [];
        let currentBp = "";
        const lines = blockText.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const lineToAdd = line + (i < lines.length - 1 ? '\n' : '');
          if (currentBp.length + lineToAdd.length <= limit) {
            currentBp += lineToAdd;
          } else {
            if (currentBp) {
              blockPosts.push(currentBp.replace(/\n$/, ''));
              currentBp = "";
            }

            if (line.length > limit) {
              const sentences = line.split(/([。！？；])/);
              const reconstructed = [];
              let temp = "";
              for (let k = 0; k < sentences.length; k++) {
                const part = sentences[k];
                if (part === '。' || part === '！' || part === '？' || part === '；') {
                  reconstructed.push(temp + part);
                  temp = "";
                } else {
                  if (temp) reconstructed.push(temp);
                  temp = part;
                }
              }
              if (temp) reconstructed.push(temp);

              for (let k = 0; k < reconstructed.length; k++) {
                const s = reconstructed[k];
                if (currentBp.length + s.length <= limit) {
                  currentBp += s;
                } else {
                  if (currentBp) {
                    blockPosts.push(currentBp.replace(/\n$/, ''));
                    currentBp = "";
                  }

                  if (s.length > limit) {
                    for (let j = 0; j < s.length; j += limit) {
                      const chunk = s.substring(j, j + limit);
                      if (currentBp.length + chunk.length <= limit) {
                        currentBp += chunk;
                      } else {
                        if (currentBp) blockPosts.push(currentBp.replace(/\n$/, ''));
                        currentBp = chunk;
                      }
                    }
                  } else {
                    currentBp = s;
                  }
                }
              }
              if (i < lines.length - 1) currentBp += '\n';
            } else {
              currentBp = lineToAdd;
            }
          }
        }
        if (currentBp) {
          blockPosts.push(currentBp.replace(/\n$/, ''));
        }
        return blockPosts;
      }

      for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];
        if (!currentPost) {
          if (block.length <= limit) {
            currentPost = block;
          } else {
            const subPosts = splitLargeBlock(block, limit);
            if (subPosts.length > 0) {
              for (let k = 0; k < subPosts.length - 1; k++) {
                posts.push(subPosts[k]);
              }
              currentPost = subPosts[subPosts.length - 1];
            }
          }
        } else {
          if (currentPost.length + 2 + block.length <= limit) {
            currentPost += "\n\n" + block;
          } else {
            posts.push(currentPost);
            if (block.length <= limit) {
              currentPost = block;
            } else {
              const subPosts = splitLargeBlock(block, limit);
              if (subPosts.length > 0) {
                for (let k = 0; k < subPosts.length - 1; k++) {
                  posts.push(subPosts[k]);
                }
                currentPost = subPosts[subPosts.length - 1];
              }
            }
          }
        }
      }

      if (currentPost) {
        posts.push(currentPost);
      }

      return posts;
    }

    function markdownToPlurk(md, splitLimit = null) {
      let result = md;
      result = extractAndMoveYoutubeLink(result);
      result = linkYoutubeTimestamps(result);

      // Hide codeblocks
      const placeholders = [];
      result = result.replace(/```[\s\S]*?```/g, (match) => {
        placeholders.push(match);
        return `\x00CODEBLOCK${placeholders.length - 1}\x00`;
      });
      result = result.replace(/`[^`\n]+`/g, (match) => {
        placeholders.push(match);
        return `\x00CODEBLOCK${placeholders.length - 1}\x00`;
      });

      result = formatInlineBullets(result);
      result = formatPlurkLists(result);

      // Insert blank line before any numbered section starting with "1. ", "2. ", etc.
      const lines = result.split('\n');
      const formattedLines = [];
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/^\d+\.\s/.test(line)) {
          if (i > 0 && formattedLines.length > 0 && formattedLines[formattedLines.length - 1].trim() !== "") {
            formattedLines.push("");
          }
        }
        formattedLines.push(line);
      }
      result = formattedLines.join('\n');

      // Conversions
      result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$2 ($1)');
      result = result.replace(/(\s|^)\*\s+([^：:\n]+)(?=：|:)/g, '$1**$2**');
      result = result.replace(/__(.*?)__/g, '**$1**');
      result = result.replace(/<u>(.*?)<\/u>/gi, '__$1__');
      result = result.replace(/(?<!_)_([^_]+)_(?!_)/g, '*$1*');
      result = result.replace(/~~(.*?)~~/g, '--$1--');

      // Restore codeblocks
      for (let i = 0; i < placeholders.length; i++) {
        result = result.replace(`\x00CODEBLOCK${i}\x00`, placeholders[i]);
      }

      if (splitLimit !== null) return splitPlurkPosts(result, splitLimit);
      return result;
    }

    // Helper to decode Plurk base36 URL/ID
    function plurkUrlToId(url) {
      const match = url.match(/\/p\/([0-9a-z]+)/i);
      if (match) {
        return parseInt(match[1], 36);
      }
      const idMatch = url.match(/^\d+$/);
      if (idMatch) {
        return parseInt(url, 10);
      }
      return null;
    }

    // Helper to sign OAuth 1.0a request in JS
    function percentEncode(str) {
      return encodeURIComponent(str)
        .replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
    }

    function generateOAuthHeader(method, url, params, appKey, appSecret, token, tokenSecret) {
      const oauthParams = {
        oauth_consumer_key: appKey,
        oauth_token: token,
        oauth_signature_method: "HMAC-SHA1",
        oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
        oauth_nonce: Math.random().toString(36).substring(2),
        oauth_version: "1.0"
      };

      const allParams = { ...params, ...oauthParams };
      const encodedParams = [];
      for (const [k, v] of Object.entries(allParams)) {
        encodedParams.push([percentEncode(k), percentEncode(v)]);
      }
      encodedParams.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));

      const paramStr = encodedParams.map(([k, v]) => `${k}=${v}`).join('&');
      const baseStr = [
        method.toUpperCase(),
        percentEncode(url),
        percentEncode(paramStr)
      ].join('&');

      const signingKey = `${percentEncode(appSecret)}&${percentEncode(tokenSecret)}`;
      const signature = CryptoJS.enc.Base64.stringify(CryptoJS.HmacSHA1(baseStr, signingKey));
      
      oauthParams.oauth_signature = signature;
      
      return 'OAuth ' + Object.entries(oauthParams)
        .map(([k, v]) => `${percentEncode(k)}="${percentEncode(v)}"`).join(', ');
    }

    // Call API using fetch with auth headers
    async function callPlurkAPI(endpoint, bodyParams, appKey, appSecret, token, tokenSecret) {
      const url = `https://www.plurk.com${endpoint}`;
      const authHeader = generateOAuthHeader("POST", url, bodyParams, appKey, appSecret, token, tokenSecret);

      const bodyData = new URLSearchParams(bodyParams);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Authorization": authHeader
        },
        body: bodyData.toString()
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || response.statusText);
      }

      return response.json();
    }

    // Post logic
    postBtn.onclick = async () => {
      // Save credentials
      creds.forEach(c => {
        localStorage.setItem(`plurk-${c}`, shadow.getElementById(`${c}-input`).value);
      });

      const appKey = shadow.getElementById('app-key-input').value.strip();
      const appSecret = shadow.getElementById('app-secret-input').value.strip();
      const token = shadow.getElementById('access-token-input').value.strip();
      const tokenSecret = shadow.getElementById('access-token-secret-input').value.strip();

      if (!appKey || !appSecret || !token || !tokenSecret) {
        log("❌ Error: All API credentials must be filled.", true);
        return;
      }

      const mdText = mdInput.value.trim();
      if (!mdText) {
        log("❌ Error: Markdown text cannot be empty.", true);
        return;
      }

      postBtn.disabled = true;
      logConsole.innerHTML = "";
      log("Converting markdown...");

      try {
        const chunks = markdownToPlurk(mdText, 360);
        log(`Divided into ${chunks.length} Plurk entries.`);

        const mode = shadow.querySelector('input[name="post-mode"]:checked').value;
        let plurkId = null;
        let startIdx = 0;

        if (mode === 'reply') {
          const rawUrl = plurkUrlToId(plurkUrlInput.value.trim());
          if (!rawUrl) {
            log("❌ Error: Invalid Plurk URL or ID.", true);
            postBtn.disabled = false;
            return;
          }
          plurkId = rawUrl;
          log(`Replying directly to existing Plurk ID: ${plurkId}`);
        } else {
          log("Posting Main Plurk (size: " + chunks[0].length + " chars)...");
          const res = await callPlurkAPI("/APP/Timeline/plurkAdd", {
            content: chunks[0],
            qualifier: "says"
          }, appKey, appSecret, token, tokenSecret);
          plurkId = res.plurk_id;
          log(`✅ Main Plurk posted! Plurk ID: ${plurkId}`);
          startIdx = 1;
        }

        for (let i = startIdx; i < chunks.length; i++) {
          const replyNum = mode === 'reply' ? i + 1 : i;
          log(`Posting Reply #${replyNum} (size: ` + chunks[i].length + " chars)...");
          await callPlurkAPI("/APP/Responses/responseAdd", {
            plurk_id: plurkId.toString(),
            content: chunks[i],
            qualifier: ":"
          }, appKey, appSecret, token, tokenSecret);
          log(`✅ Reply #${replyNum} posted!`);
        }

        log("🎉 All entries posted successfully!");
      } catch (err) {
        log(`❌ Error: ${err.message}`, true);
      } finally {
        postBtn.disabled = false;
      }
    };
  }
})();
// Helper extensions
String.prototype.strip = function() {
  return this.trim();
};
