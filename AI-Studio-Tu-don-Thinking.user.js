// ==UserScript==
// @name         AI Studio · Tự dọn Thinking
// @namespace    local.aistudio.thinking-cleaner
// @version      1.2.1
// @description  Xoá mục Thinking riêng bằng lệnh Delete gốc sau khi câu trả lời hoàn tất. Có bản sao cục bộ. 1.1.0: nhận diện khung Thought mới của AI Studio (12/2026). 1.2.0: đổi model hoặc mở chat thì tự chọn mức thinking (1.2.1: High; model không có High thì mức cao nhất).
// @updateURL    https://raw.githubusercontent.com/ning16th3-ops/daiphung-userscripts/main/AI-Studio-Tu-don-Thinking.user.js
// @downloadURL  https://raw.githubusercontent.com/ning16th3-ops/daiphung-userscripts/main/AI-Studio-Tu-don-Thinking.user.js
// @homepageURL  https://github.com/ning16th3-ops/daiphung-userscripts
// @match        https://aistudio.google.com/*
// @noframes
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(() => {
  'use strict';
  const ROOT = 'aistudio-thinking-cleaner', KEY = 'thinking-cleaner-v1';
  if (document.getElementById(ROOT)) return;
  let state;
  try { state = { enabled: true, backups: [], ...JSON.parse(GM_getValue(KEY, '{}')) }; }
  catch { state = { enabled: true, backups: [] }; }
  const button = document.createElement('button');
  button.id = ROOT; button.type = 'button';
  button.style.cssText = 'position:fixed;left:10px;bottom:88px;z-index:2147482999;border:1px solid #64748b;border-radius:8px;padding:8px 10px;background:#253441;color:#fff;font:12px/1.4 system-ui;max-width:190px;min-height:34px';
  button.title = 'Bấm để bật/tắt. Chỉ dọn mục Thinking riêng sau khi AI đã trả lời xong.';
  document.body.append(button);
  let running = false, manual = false, path = location.pathname, signature = '', stable = 0, lastHuman = 0, deleted = 0;
  const failed = new Set();
  const save = () => GM_setValue(KEY, JSON.stringify(state));
  const label = message => { button.textContent = message || ('Dọn Thinking: ' + (state.enabled ? 'bật' : 'tắt')); };
  label();
  function visible(el) { const r = el?.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  const normalize = text => String(text || '').replace(/\s+/g, ' ').trim();
  const isUser = turn => !!turn.querySelector('.chat-turn-container.user,[data-turn-role="User"],[data-turn-role="user"]') || /^(user|human)$/i.test(turn.getAttribute('data-turn-role') || '');
  const isModel = turn => !!turn.querySelector('.chat-turn-container.model,[data-turn-role="Model"],[data-turn-role="model"]') || /^(model|assistant)$/i.test(turn.getAttribute('data-turn-role') || '');
  // Khung Thinking: bản cũ là ms-thought-chunk; từ 12/2026 AI Studio đổi sang ms-agent-activity-steps (tiêu đề "Thought").
  const THOUGHT = 'ms-thought-chunk,ms-agent-activity-steps';
  // Chỉ tính thẻ ms-text-chunk thật: lớp .text-chunk nay gắn cả vào ms-prompt-chunk bọc khung Thought.
  const textChunks = turn => [...turn.querySelectorAll('ms-text-chunk')].filter(el => !el.closest(THOUGHT) && !el.querySelector(THOUGHT));
  const thoughtHost = turn => turn.classList.contains('thought-activity-host') || !!turn.querySelector(THOUGHT);
  // Mọi bước trong khung mới phải là bước suy nghĩ (biểu tượng psychology hoặc có phần thought-detail-text); có bước công cụ (tìm kiếm, chạy mã…) thì không đụng.
  const onlyThoughtSteps = turn => [...turn.querySelectorAll('ms-agent-activity-steps .step-item')].every(step => !!step.querySelector('.thought-detail-text') || normalize(step.querySelector('.step-icon')?.textContent) === 'psychology');
  // Trong mỗi ms-prompt-chunk, ngoài khung Thinking không được còn chữ nào (chặn trường hợp câu trả lời nằm chung lượt, kể cả ở thẻ lạ).
  const noOtherText = turn => [...turn.querySelectorAll('ms-prompt-chunk')].every(chunk => {
    const inside = [...chunk.querySelectorAll(THOUGHT)].filter(el => !el.parentElement.closest(THOUGHT)).reduce((sum, el) => sum + normalize(el.textContent).length, 0);
    return normalize(chunk.textContent).length - inside <= 2;
  });
  const pureThought = turn => isModel(turn) && !!turn.querySelector(THOUGHT) && onlyThoughtSteps(turn) && !textChunks(turn).some(el => normalize(el.textContent)) && ![...turn.querySelectorAll('ms-prompt-chunk')].some(el => !el.closest(THOUGHT) && !el.querySelector(THOUGHT)) && noOtherText(turn) && !turn.querySelector('ms-image-chunk,ms-video-chunk,ms-audio-chunk,ms-file-chunk,ms-code-block,ms-function-call-chunk,ms-function-response-chunk');
  // AI Studio bỏ nội dung các lượt dài khi chúng ra khỏi màn hình; lượt model không phải Thinking, chưa render nhưng có chiều cao thật vẫn là câu trả lời.
  const unrendered = turn => !turn.querySelector('ms-prompt-chunk,ms-text-chunk,' + THOUGHT) && turn.getBoundingClientRect().height > 60;
  // Lượt Thought chưa render (chỉ còn lớp thought-activity-host) không được tính là câu trả lời.
  const hasAnswer = turn => isModel(turn) && (textChunks(turn).some(el => normalize(el.textContent)) || (unrendered(turn) && !thoughtHost(turn)));
  function idle() {
    const controls = [...document.querySelectorAll('ms-run-button button')].filter(visible);
    return controls.length === 1 && [controls[0].querySelector('.run-button-label')?.textContent, controls[0].textContent, controls[0].getAttribute('aria-label')].some(t => /^(run|send|gửi|chạy)$/i.test(normalize(t)));
  }
  function hasDraft() {
    return [...document.querySelectorAll('textarea[aria-label="Enter a prompt"],ms-prompt-box textarea,[contenteditable="true"][role="textbox"]')].filter(visible).some(el => normalize(el.value ?? el.textContent));
  }
  function uiOccupied() { return [...document.querySelectorAll('[role="menu"],mat-dialog-container,[role="dialog"]')].some(visible); }
  function candidates(all = false) {
    const turns = [...document.querySelectorAll('ms-chat-turn')];
    const lastUser = turns.reduce((index, turn, i) => isUser(turn) ? i : index, -1);
    return turns.filter((turn, i) => {
      if ((!all && i < lastUser) || failed.has(turn.id) || !pureThought(turn)) return false;
      for (let j = i + 1; j < turns.length && !isUser(turns[j]); j++) if (hasAnswer(turns[j])) return true;
      return false;
    });
  }
  function allowed(expectedPath) { return location.pathname === expectedPath && !document.hidden && idle() && !hasDraft() && Date.now() - lastHuman > 1200; }
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  function actionText(el) {
    const clone = el.cloneNode(true);
    clone.querySelectorAll('mat-icon,.material-symbols-outlined,.start-icon').forEach(icon => icon.remove());
    return normalize(clone.textContent);
  }
  function closeOwnMenu(trigger) {
    if (trigger.getAttribute('aria-expanded') === 'true') document.querySelector('.cdk-overlay-backdrop')?.click();
  }
  function scrollerOf(el) {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      const overflow = getComputedStyle(node).overflowY;
      if (/(auto|scroll|overlay)/.test(overflow) && node.scrollHeight > node.clientHeight) return node;
    }
    return document.scrollingElement || document.documentElement;
  }
  // Giữ màn hình đứng yên: neo vào lượt chat đang thấy, bù lại mọi cú cuộn do menu lấy focus hoặc do xoá lượt phía trên.
  function lockScroll(turn) {
    const scroller = scrollerOf(turn);
    const top = scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top;
    const anchor = [...document.querySelectorAll('ms-chat-turn')].find(t => t !== turn && !turn.contains(t) && t.getBoundingClientRect().bottom > top + 1);
    const anchorTop = anchor?.getBoundingClientRect().top, scrollTop = scroller.scrollTop;
    const overflowAnchor = scroller.style.overflowAnchor;
    scroller.style.overflowAnchor = 'none';
    let active = true, frame = 0;
    const fix = () => {
      if (!active) return;
      if (anchor?.isConnected) { const drift = anchor.getBoundingClientRect().top - anchorTop; if (Math.abs(drift) > 0.5) scroller.scrollTop += drift; }
      else if (scroller.scrollTop !== scrollTop) scroller.scrollTop = scrollTop;
    };
    const loop = () => { fix(); frame = requestAnimationFrame(loop); };
    const stop = () => { if (!active) return; active = false; cancelAnimationFrame(frame); scroller.removeEventListener('scroll', fix, true); removeEventListener('touchstart', stop, true); removeEventListener('wheel', stop, true); scroller.style.overflowAnchor = overflowAnchor; };
    scroller.addEventListener('scroll', fix, true);
    addEventListener('touchstart', stop, true); addEventListener('wheel', stop, true);
    loop();
    return () => { fix(); setTimeout(stop, 500); };
  }
  async function removeThought(turn, expectedPath) {
    if (!turn.id || !allowed(expectedPath) || !pureThought(turn) || uiOccupied()) return false;
    const release = lockScroll(turn);
    try { return await removeThoughtLocked(turn, expectedPath); }
    finally { release(); }
  }
  async function removeThoughtLocked(turn, expectedPath) {
    if (!turn.id || !allowed(expectedPath) || !pureThought(turn) || uiOccupied()) return false;
    const trigger = turn.querySelector('button[aria-label="Open options"]');
    if (!trigger || trigger.disabled || trigger.getAttribute('aria-disabled') === 'true') return false;
    const protectedTurns = [...document.querySelectorAll('ms-chat-turn')].filter(t => !pureThought(t)).map(t => ({ id: t.id, element: t }));
    const backup = { at: new Date().toISOString(), path: expectedPath, id: turn.id, text: [...turn.querySelectorAll(THOUGHT)].map(el => el.textContent).join('\n\n') };
    try { state.backups.push(backup); state.backups = state.backups.slice(-10); save(); }
    catch { state.enabled = false; label('Dọn Thinking: chưa sao lưu được'); return false; }
    const focusBefore = HTMLElement.prototype.focus;
    // Menu của AI Studio tự focus mục đầu tiên -> trình duyệt cuộn tới đó. Ép focus không cuộn trong lúc thao tác.
    HTMLElement.prototype.focus = function (options) { return focusBefore.call(this, { ...(options || {}), preventScroll: true }); };
    trigger.click();
    try {
      for (let i = 0; i < 15; i++) {
        await sleep(100);
        if (!allowed(expectedPath) || !turn.isConnected || !pureThought(turn)) return false;
        const panelId = trigger.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : [...document.querySelectorAll('[role="menu"]')].filter(visible).at(-1);
        if (!panel || trigger.getAttribute('aria-expanded') !== 'true') continue;
        const choices = [...panel.querySelectorAll('[role="menuitem"]')].filter(el => visible(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true' && /^(delete|xoá|xóa)$/i.test(actionText(el)));
        if (choices.length !== 1) continue;
        if (!allowed(expectedPath) || !pureThought(turn)) return false;
        choices[0].click();
        for (let n = 0; n < 15 && turn.isConnected && location.pathname === expectedPath; n++) await sleep(100);
        if (location.pathname !== expectedPath) return false;
        if (turn.isConnected) { failed.add(turn.id); label('Dọn Thinking: cần kiểm tra'); return false; }
        if (protectedTurns.some(t => t.id ? !document.getElementById(t.id) : !t.element.isConnected)) {
          state.enabled = false; save(); label('Dọn Thinking: đã dừng để kiểm tra'); return false;
        }
        deleted++; label('Thinking: đã dọn ' + deleted); return true;
      }
      failed.add(turn.id); label('Dọn Thinking: chưa thấy nút xoá'); return false;
    } finally { closeOwnMenu(trigger); setTimeout(() => { HTMLElement.prototype.focus = focusBefore; }, 300); }
  }
  async function tick() {
    if (location.pathname !== path) { path = location.pathname; signature = ''; stable = 0; manual = false; failed.clear(); }
    if (running || (!state.enabled && !manual) || document.hidden || !idle() || hasDraft() || uiOccupied()) { stable = 0; return; }
    const turns = [...document.querySelectorAll('ms-chat-turn')], last = turns.at(-1);
    const key = path + ':' + last?.id + ':' + (last ? textChunks(last).map(el => el.textContent.length).join(',') : '');
    stable = key === signature ? stable + 1 : 0; signature = key;
    if (stable < 3 || Date.now() - lastHuman <= 1200) return;
    // Dọn mọi Thinking đã có câu trả lời, không chỉ lượt mới nhất: người dùng gửi tin tiếp quá nhanh thì lượt trước vẫn được dọn sau.
    const turn = candidates(true)[0];
    if (!turn) { manual = false; return; }
    running = true;
    try { await removeThought(turn, path); }
    catch { failed.add(turn.id); label('Dọn Thinking: cần kiểm tra'); }
    finally { running = false; }
  }

  // ---- Chẩn đoán (1.0.5): xuất KHUNG giao diện, không kèm nội dung truyện ----
  const LABEL_HOST = 'button,[role="button"],[role="menuitem"],mat-icon,mat-panel-title,mat-expansion-panel-header,.material-symbols-outlined';
  const KEEP_ATTR = ['role', 'aria-label', 'aria-expanded', 'aria-controls', 'aria-disabled', 'data-turn-role', 'data-test-id', 'data-testid', 'mattooltip', 'disabled', 'hidden', 'type'];
  function describe(el) {
    let out = el.tagName.toLowerCase();
    if (el.id) out += '#' + el.id.slice(0, 40);
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 8) : [];
    if (cls.length) out += '.' + cls.join('.');
    for (const name of KEEP_ATTR) if (el.hasAttribute && el.hasAttribute(name)) out += ' [' + name + '=' + String(el.getAttribute(name)).slice(0, 40) + ']';
    const len = (el.textContent || '').length;
    if (len) out += ' t=' + len;
    const text = normalize(el.textContent);
    // Chỉ in chữ của nhãn giao diện ngắn (nút, biểu tượng, tiêu đề khung); không bao giờ in lời truyện.
    if (text && text.length <= 30 && (el.matches(LABEL_HOST) || el.closest(LABEL_HOST) || /(label|title|header|author|role)/i.test(typeof el.className === 'string' ? el.className : '')) && !el.closest('ms-cmark-node,ms-text-chunk') && (!el.closest('ms-thought-chunk') || el.closest('mat-expansion-panel-header,button,[role="button"],mat-icon'))) out += ' "' + text + '"';
    return out;
  }
  function skeleton(el, depth, lines, limit) {
    if (lines.length >= limit) return;
    lines.push('  '.repeat(depth) + describe(el));
    if (depth >= 16) return;
    // Trong phần nội dung (đoạn văn đã dựng) chỉ đếm thẻ, không đi sâu.
    if (el.matches('ms-cmark-node,p,ul,ol,pre,code,table,blockquote')) {
      const count = {};
      el.querySelectorAll('*').forEach(node => { const tag = node.tagName.toLowerCase(); count[tag] = (count[tag] || 0) + 1; });
      const summary = Object.entries(count).map(([tag, n]) => tag + '×' + n).join(' ');
      if (summary) lines.push('  '.repeat(depth + 1) + '(nội dung: ' + summary.slice(0, 160) + ')');
      return;
    }
    let previous = '', repeat = 0;
    for (const child of el.children) {
      const sign = child.tagName + '.' + (typeof child.className === 'string' ? child.className : '');
      if (sign === previous && !child.children.length) { repeat++; continue; }
      if (repeat) { lines.push('  '.repeat(depth + 1) + '(… lặp thêm ' + repeat + ' thẻ giống trên)'); repeat = 0; }
      previous = sign;
      skeleton(child, depth + 1, lines, limit);
    }
    if (repeat) lines.push('  '.repeat(depth + 1) + '(… lặp thêm ' + repeat + ' thẻ giống trên)');
  }
  async function menuProbe(turn) {
    const triggers = [...turn.querySelectorAll('button')].filter(b => /option|more|tuỳ chọn|tùy chọn/i.test(b.getAttribute('aria-label') || '') || /more_vert|more_horiz/.test(b.textContent || ''));
    if (!triggers.length) return 'không thấy nút mở menu trong lượt này';
    const trigger = triggers.at(-1);
    trigger.click();
    await sleep(700);
    const items = [...document.querySelectorAll('[role="menu"] [role="menuitem"],.mat-mdc-menu-panel button,.cdk-overlay-pane [role="menuitem"]')].filter(visible).map(el => actionText(el) + (el.disabled || el.getAttribute('aria-disabled') === 'true' ? ' (khoá)' : ''));
    const info = 'nút: ' + describe(trigger) + ' → mục menu: ' + (items.length ? [...new Set(items)].join(' | ') : 'không thấy');
    document.querySelector('.cdk-overlay-backdrop')?.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(300);
    return info;
  }
  function showDump(text) {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:8px;z-index:2147483000;background:#111827;color:#e5e7eb;border:1px solid #64748b;border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:6px;font:12px/1.4 system-ui';
    const area = document.createElement('textarea');
    area.value = text; area.readOnly = true; area.style.cssText = 'flex:1;width:100%;background:#0b1220;color:#e5e7eb;font:11px/1.3 monospace;border:0';
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:6px';
    const make = (name, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.style.cssText = 'flex:1;padding:10px;border-radius:6px;border:1px solid #64748b;background:#253441;color:#fff'; b.onclick = fn; bar.append(b); };
    make('Sao chép', async () => { try { await navigator.clipboard.writeText(text); } catch { area.select(); document.execCommand('copy'); } });
    make('Tải file', () => { const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'aistudio-khung-' + Date.now() + '.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 10000); });
    make('Đóng', () => box.remove());
    box.append(area, bar); document.body.append(box);
  }
  async function dump() {
    if (running) { showDump('Đang dọn dở, thử lại sau vài giây.'); return; }
    running = true;
    try { await dumpInner(); } finally { running = false; }
  }
  async function dumpInner() {
    const out = ['AI Studio · Tự dọn Thinking 1.1.1 · khung giao diện (không có lời truyện)', new Date().toISOString(), navigator.userAgent, 'khung nhìn ' + innerWidth + '×' + innerHeight + ' · đường dẫn ' + location.pathname.replace(/[^/]{12,}/g, '<mã>')];
    const tags = {};
    document.querySelectorAll('*').forEach(el => { const tag = el.tagName.toLowerCase(); if (tag.startsWith('ms-')) tags[tag] = (tags[tag] || 0) + 1; });
    out.push('thẻ ms-*: ' + Object.entries(tags).map(([tag, n]) => tag + '×' + n).join(' '));
    out.push('nút chạy: ' + [...document.querySelectorAll('ms-run-button button,button[type="submit"]')].map(b => describe(b) + (visible(b) ? '' : ' (ẩn)')).join(' || '));
    out.push('idle=' + idle() + ' hasDraft=' + hasDraft() + ' uiOccupied=' + uiOccupied() + ' enabled=' + state.enabled + ' failed=' + failed.size);
    const turns = [...document.querySelectorAll('ms-chat-turn')];
    out.push('số ms-chat-turn: ' + turns.length + ' · ứng viên xoá theo luật hiện tại: ' + candidates(true).length);
    if (!turns.length) {
      out.push('KHÔNG có ms-chat-turn. Khung vùng chat:');
      const root = document.querySelector('ms-chat-session,ms-prompt-renderer,main') || document.body;
      const lines = []; skeleton(root, 0, lines, 500); out.push(...lines);
    }
    const recent = turns.slice(-6);
    for (const turn of recent) {
      out.push('', '=== lượt ' + (turns.indexOf(turn) + 1) + '/' + turns.length + ' · isUser=' + isUser(turn) + ' isModel=' + isModel(turn) + ' pureThought=' + pureThought(turn) + ' hasAnswer=' + hasAnswer(turn) + ' thought=' + turn.querySelectorAll(THOUGHT).length + ' thoughtHost=' + thoughtHost(turn) + ' text=' + textChunks(turn).length + ' cao=' + Math.round(turn.getBoundingClientRect().height));
      const lines = []; skeleton(turn, 0, lines, 260); out.push(...lines);
    }
    const probes = turns.filter(turn => !isUser(turn)).slice(-2);
    for (const turn of probes) {
      try { out.push('', 'menu của lượt ' + (turns.indexOf(turn) + 1) + ': ' + await menuProbe(turn)); }
      catch (error) { out.push('menu của lượt ' + (turns.indexOf(turn) + 1) + ': lỗi ' + error); }
    }
    showDump(out.join('\n'));
  }
  function toggle() { state.enabled = !state.enabled; manual = false; failed.clear(); save(); label(); }
  button.onclick = toggle;
  document.addEventListener('pointerdown', event => { if (event.isTrusted) lastHuman = Date.now(); }, true);
  document.addEventListener('keydown', event => { if (event.isTrusted) lastHuman = Date.now(); }, true);
  document.addEventListener('scroll', () => { if (!running) lastHuman = Date.now(); }, true);
  if (typeof GM_registerMenuCommand === 'function') {
    button.hidden = true; button.style.display = 'none';
    GM_registerMenuCommand('Bật tự dọn Thinking', () => { state.enabled = true; manual = false; failed.clear(); save(); label(); });
    GM_registerMenuCommand('Tắt tự dọn Thinking', () => { state.enabled = false; manual = false; failed.clear(); save(); label(); });
    GM_registerMenuCommand('Dọn các mục Thinking cũ đã có câu trả lời', () => { manual = true; failed.clear(); label('Thinking: chờ dọn mục cũ'); });
    GM_registerMenuCommand('Xuất khung giao diện để sửa lỗi', () => { dump().catch(error => showDump('Lỗi khi xuất: ' + error)); });
    GM_registerMenuCommand('Tải bản sao Thinking đã dọn (10 mục gần nhất)', () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(state.backups, null, 2)], { type: 'application/json;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'Thinking-ban-sao-' + Date.now() + '.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    });
  }
  setInterval(tick, 1000);

  // ---- 1.2.0: đổi model hoặc mở chat thì tự chọn Thinking level. 1.2.1: chọn High; model không có mức High thì chọn mục cuối (cao nhất) ----
  // Màn hẹp (điện thoại) bảng Run settings bị giấu: tự mở bảng, chỉnh, rồi đóng lại. Chỉ chỉnh lúc đổi model/mở chat, người chơi tự hạ mức sau đó thì để yên.
  if (state.maxThink === undefined) state.maxThink = true;
  const RS = 'ms-run-settings';
  let thinkBusy = false, thinkKey = '', thinkModel = '', thinkSeen = 0, toast = null, toastTimer = 0;
  const toggleRS = () => document.querySelector('button[aria-label="Toggle run settings panel"]');
  const rsOpen = () => { const rs = document.querySelector(RS); return rs && visible(rs) ? rs : null; };
  const modelOf = rs => normalize(rs?.querySelector('ms-model-selector [data-test-id="model-name"]')?.textContent);
  const chatKey = () => location.pathname + location.search;
  function notify(text) {
    if (!toast) {
      toast = document.createElement('div');
      toast.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:64px;z-index:2147483000;padding:6px 12px;border-radius:14px;background:rgba(28,28,30,.92);color:#fff;font:12px/1.4 system-ui,sans-serif;pointer-events:none;';
      document.body.append(toast);
    }
    toast.textContent = text; toast.style.display = '';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 2500);
  }
  const closeOverlay = () => { document.querySelector('.cdk-overlay-backdrop')?.click(); };
  async function setMaxThinking() {
    if (thinkBusy) return;
    thinkBusy = true;
    let opened = false;
    try {
      let rs = rsOpen();
      if (!rs) {
        const t = toggleRS(); if (!t) return;
        t.click(); opened = true;
        for (let i = 0; i < 25 && !(rs = rsOpen()); i++) await sleep(100);
        if (!rs) return;
        await sleep(300);
      }
      thinkKey = chatKey(); thinkModel = modelOf(rs);
      const select = rs.querySelector('mat-select[aria-label="Thinking Level"]');
      if (!select || select.getAttribute('aria-disabled') === 'true') return;   // model không có mức thinking
      select.click();
      let options = [];
      for (let i = 0; i < 20 && !(options = [...document.querySelectorAll('mat-option')]).length; i++) await sleep(100);
      const usable = options.filter(o => o.getAttribute('aria-disabled') !== 'true');
      const top = usable.find(o => /^high$/i.test(normalize(o.textContent))) || usable.at(-1);
      if (!top || top.getAttribute('aria-selected') === 'true') { closeOverlay(); return; }
      const name = normalize(top.textContent);
      top.click(); await sleep(300);
      if (document.querySelector('mat-option')) closeOverlay();
      notify('Thinking: ' + name);
    } catch (e) {}
    finally {
      if (opened) { await sleep(250); const t = toggleRS(); if (t && rsOpen()) t.click(); }
      thinkBusy = false;
    }
  }
  function watchThinking() {
    if (!state.maxThink || thinkBusy || running || document.hidden) return;
    const rs = rsOpen();
    if (rs) {   // bảng đang mở (màn rộng): đổi model hay đổi chat thì chỉnh ngay
      const id = modelOf(rs);
      if (id && (id !== thinkModel || chatKey() !== thinkKey)) setMaxThinking();
      return;
    }
    const key = chatKey();
    if (key === thinkKey) return;
    // Chat mới vừa gửi lượt đầu thì AI Studio đổi địa chỉ sang chat đã lưu: cùng model, không cần mở bảng lại.
    if (/\/prompts\/new_chat/.test(thinkKey) && !/new_chat/.test(key) && thinkModel) { thinkKey = key; return; }
    if (!toggleRS() || !idle() || hasDraft() || uiOccupied() || Date.now() - lastHuman < 1500) { thinkSeen = 0; return; }
    if (++thinkSeen < 2) return;   // chờ trang ổn định
    thinkSeen = 0; setMaxThinking();
  }
  // Chọn model trong bảng chọn model: màn hẹp thì bảng Run settings tự đóng, phải mở lại để chỉnh.
  document.addEventListener('click', e => {
    if (e.isTrusted && e.target?.closest?.('ms-sliding-right-panel[title="Model selection"]')) setTimeout(() => { thinkKey = ''; thinkModel = ''; }, 800);
  }, true);
  setInterval(watchThinking, 1000);
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Bật tự chọn thinking High', () => { state.maxThink = true; thinkKey = ''; thinkModel = ''; save(); notify('Tự chọn thinking High: bật'); });
    GM_registerMenuCommand('Tắt tự chọn thinking High', () => { state.maxThink = false; save(); notify('Tự chọn thinking High: tắt'); });
  }
})();
