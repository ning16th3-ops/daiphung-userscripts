// ==UserScript==
// @name         AI Studio · Tô màu lời thoại
// @namespace    local.aistudio.quote-color
// @version      1.10.0
// @description  Tiện ích cho ván nhập vai trên AI Studio: tô màu lời thoại trong ngoặc kép, nhấn nửa đầu mỗi từ, ẩn sổ GM chữ Hán, đọc thành tiếng, kèm số gieo thật vào tin gửi đi, chế độ nhẹ cho chat dài, chạm tên để xem lại, giữ bản cũ khi gen lại, nút 📋 xem nhiệm vụ đang mở. Mỗi tính năng bật/tắt riêng trong menu.
// @updateURL    https://raw.githubusercontent.com/ning16th3-ops/daiphung-userscripts/main/AI-Studio-To-mau-loi-thoai.user.js
// @downloadURL  https://raw.githubusercontent.com/ning16th3-ops/daiphung-userscripts/main/AI-Studio-To-mau-loi-thoai.user.js
// @homepageURL  https://github.com/ning16th3-ops/daiphung-userscripts
// @match        https://aistudio.google.com/*
// @noframes
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @connect      huggingface.co
// @connect      hf.co
// @connect      cdn.jsdelivr.net
// @connect      raw.githubusercontent.com
// @require      https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/ort.webgpu.min.js
// ==/UserScript==

(() => {
  'use strict';

  const H_THOAI = 'dp-thoai';             // chữ trong ngoặc kép
  const H_DUOI = 'dp-duoi';               // nửa sau của từ, ngoài ngoặc kép
  const H_DUOI_THOAI = 'dp-duoi-thoai';   // nửa sau của từ, trong ngoặc kép
  const NHAN_GIEO = 'Số gieo lượt này';

  const BANG_MAU = {
    toi: { thoai: '#8fe3b0', chu: '#e3e3e3', nen: '#1e1f20' },
    sang: { thoai: '#0b6e4f', chu: '#1f1f1f', nen: '#ffffff' },
  };

  // ================= phần thuần, thử được ngoài trình duyệt =================

  // Các đoạn trong ngoặc kép của MỘT khối chữ. texts: chuỗi của các nút chữ liền nhau.
  // Trả về [nútĐầu, vịTríĐầu, nútCuối, vịTríCuối] (vị trí cuối tính cả dấu đóng).
  function timDoan(texts) {
    const kq = [];
    let mo = null;
    for (let n = 0; n < texts.length; n++) {
      const t = texts[n];
      for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (c === '"') {
          if (!mo) mo = { n, i, kieu: 't' };
          else if (mo.kieu === 't') { kq.push([mo.n, mo.i, n, i + 1]); mo = null; }
        } else if (c === '“') {
          if (!mo) mo = { n, i, kieu: 'c' };
        } else if (c === '”') {
          if (mo && mo.kieu === 'c') { kq.push([mo.n, mo.i, n, i + 1]); mo = null; }
        }
      }
    }
    return kq; // ngoặc mở mà không đóng trong khối thì bỏ qua
  }

  // Nửa sau của từng từ trong một chuỗi: [đầu, cuối] của phần cần làm nhạt.
  const TU = /[\p{L}\p{M}]+/gu;
  const DAU = /\p{M}/u;
  function timDuoi(text) {
    const kq = [];
    for (const m of text.matchAll(TU)) {
      const tu = m[0];
      if (tu.length < 2) continue;
      let cat = Math.ceil(tu.length / 2);
      while (cat < tu.length && DAU.test(tu[cat])) cat++; // không cắt rời dấu khỏi chữ
      if (cat >= tu.length) continue;
      kq.push([m.index + cat, m.index + tu.length]);
    }
    return kq;
  }

  // Trộn hai màu dạng #rrggbb; ty là phần của màu a (0..1). Màu không đúng dạng thì trả lại a.
  function tron(a, b, ty) {
    const p = h => /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : null;
    const x = p(a), y = p(b);
    if (!x || !y) return a;
    return '#' + x.map((v, i) => Math.round(v * ty + y[i] * (1 - ty)).toString(16).padStart(2, '0')).join('');
  }

  // (nút k, đoạn [a,b)) có nằm gọn trong một đoạn ngoặc kép nào không
  function trongDoan(doan, k, a, b) {
    for (const [n1, i1, n2, i2] of doan) {
      const sau = k > n1 || (k === n1 && a >= i1);
      const truoc = k < n2 || (k === n2 && b <= i2);
      if (sau && truoc) return true;
    }
    return false;
  }

  // Khối chữ này có phải ghi chú chữ Hán của GM không (nhiều chữ Hán hơn chữ Latin).
  const HAN = /[㐀-鿿]/g;
  const LATIN = /[A-Za-zÀ-ỹ]/g;
  function laChuHan(text) {
    const t = (text || '').trim();
    if (!t || t.startsWith('[☯')) return false;
    const han = (t.match(HAN) || []).length, la = (t.match(LATIN) || []).length;
    return han >= 4 && han >= la;
  }
  const laDauSo = text => /^\s*【(暗记|GM笔记)】/.test(text || '');

  // Chỉ kèm số gieo khi đang đánh nhau: lượt GM ngay trước có dòng phán định (判) trong sổ GM,
  // hoặc tin của người chơi có từ ra đòn. Bỏ tin trống, lệnh (/…), tin do extension khác soạn ([…), tin đã có số.
  const TU_RA_DON = /(?<![\p{L}\p{M}])(đánh|chém|đâm|đấm|đá|tấn công|ra tay|xuất chiêu|né|đỡ|bắn|giết)(?![\p{L}\p{M}])/iu;
  const coTuRaDon = text => TU_RA_DON.test((text || '').normalize('NFC'));
  const coPhanDinh = chuGM => /判\s*[：:]/.test(chuGM || '');
  function nenKemGieo(text, chuGMTruoc) {
    const t = (text || '').trim();
    if (!t || /^[\/\[]/.test(t) || t.includes(NHAN_GIEO)) return false;
    return coPhanDinh(chuGMTruoc) || coTuRaDon(t);
  }
  function dongGieo(rand = Math.random) {
    return '[' + NHAN_GIEO + ': ' + Array.from({ length: 4 }, () => 1 + Math.floor(rand() * 100)).join(' ') + ']';
  }

  // Chia một khối chữ thành các mẩu để đọc: tách lời trong ngoặc kép, rồi cắt mẩu dài ở dấu câu.
  function chiaDoan(text, toiDa = 220) {
    const kq = [];
    const them = (t, thoai) => {
      t = t.replace(/\s+/g, ' ').trim();
      if (!t || !/[\p{L}\p{N}]/u.test(t)) return;
      while (t.length > toiDa) {
        let cat = -1;
        for (const d of ['. ', '! ', '? ', '… ', '; ', ', ', ' ']) { const i = t.lastIndexOf(d, toiDa); if (i > 40) { cat = i + d.length; break; } }
        if (cat < 0) cat = toiDa;
        kq.push({ t: t.slice(0, cat).trim(), thoai }); t = t.slice(cat).trim();
      }
      if (t) kq.push({ t, thoai });
    };
    let vt = 0;
    for (const [, i, , j] of timDoan([text])) { them(text.slice(vt, i), false); them(text.slice(i, j), true); vt = j; }
    them(text.slice(vt), false);
    return kq;
  }

  // ---- tên riêng: cụm 2–4 từ viết hoa liền nhau (Khương Luật Trung, Hạo Khí…)
  const CUM_TEN = /\p{Lu}[\p{Ll}\p{M}]+(?: \p{Lu}[\p{Ll}\p{M}]+){1,3}/gu;
  function timTen(text) {
    const kq = [];
    for (const m of (text || '').matchAll(CUM_TEN)) {
      const truoc = text.slice(0, m.index).replace(/\s+$/, '');
      const dauCau = !truoc || /[.!?…:"“”—–\n]$/.test(truoc);
      kq.push({ ten: m[0], i: m.index, j: m.index + m[0].length, dauCau });
    }
    return kq;
  }
  // Câu chứa đoạn [i,j) trong text, cắt gọn cho vừa một dòng trích.
  function cauChua(text, i, j, toiDa = 170) {
    let a = i, b = j;
    while (a > 0 && !/[.!?…\n]/.test(text[a - 1])) a--;
    while (b < text.length && !/[.!?…\n]/.test(text[b])) b++;
    if (b < text.length) b++;
    let c = text.slice(a, b).replace(/\s+/g, ' ').trim();
    if (c.length > toiDa) {
      const giua = Math.max(0, (i - a) - Math.floor(toiDa / 2));
      c = (giua > 0 ? '…' : '') + c.slice(giua, giua + toiDa).trim() + '…';
    }
    return c;
  }
  const boTuDau = ten => ten.split(' ').slice(1).join(' ');
  function taoSoTen() { return { muc: {}, daXem: {} }; }
  // Ghi các tên trong một đoạn văn vào sổ. khoa: mã của đoạn (để không ghi hai lần); thuTu: thứ tự lượt trong chat.
  function ghiTen(so, khoa, thuTu, text) {
    if (so.daXem[khoa]) return false;
    so.daXem[khoa] = 1;
    const them = (ten, i, j) => {
      const m = so.muc[ten] || (so.muc[ten] = { n: 0, dau: null, gan: [] });
      const c = cauChua(text, i, j);
      m.n++;
      if (!m.dau || thuTu < m.dau.t) m.dau = { t: thuTu, c };
      if (!m.gan.some(g => g.c === c)) { m.gan.push({ t: thuTu, c }); m.gan.sort((x, y) => y.t - x.t); m.gan.length = Math.min(m.gan.length, 3); }
    };
    for (const { ten, i, j, dauCau } of timTen(text)) {
      them(ten, i, j);
      // cụm đứng đầu câu có thể dính một từ thường viết hoa ("Thấy Khương Luật Trung"): ghi thêm phần sau
      if (dauCau && ten.split(' ').length >= 3) them(boTuDau(ten), i + ten.indexOf(' ') + 1, j);
    }
    return true;
  }
  // Tên nên tra cho một cụm vừa chạm: cụm đầu câu mà phần sau được nhắc nhiều hơn thì lấy phần sau.
  function tenNenTra(so, ten, dauCau) {
    if (dauCau && ten.split(' ').length >= 3) {
      const sau = boTuDau(ten), a = so.muc[ten], b = so.muc[sau];
      if (b && (!a || b.n > a.n)) return sau;
    }
    return ten;
  }

  // ---- giữ bản cũ khi gen lại. o = {c: chữ hiện tại, on: đã ổn định chưa, md: bản markdown, ds: các bản cũ}
  function ghiNhanBan(o, text) {
    if (!text) return false;
    if (text === o.c) { o.on = true; return false; }
    if (o.c && text.length < o.c.length && o.c.startsWith(text)) return false;                // mới nạp được một phần
    const nd = Math.min(120, o.c.length);
    if (o.c && text.length >= o.c.length && text.slice(0, nd) === o.c.slice(0, nd)) { o.c = text; o.on = false; o.md = ''; return false; } // chữ đang chạy ra
    let luu = false;
    if (o.c && o.on && o.c.length >= 80) {
      const ban = o.md || o.c;
      if (!o.ds.includes(ban)) { o.ds.push(ban); while (o.ds.length > 3) o.ds.shift(); luu = true; }
    }
    o.c = text; o.on = false; o.md = '';
    return luu;
  }
  function bam(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  // ---- nhiệm vụ: đọc Bảng, dòng xong/hỏng/huỷ và ô 📋 của dòng trạng thái từ chữ một lượt GM
  const chuanNV = s => (s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  function docNhiemVu(text) {
    const t = (text || '').normalize('NFC');
    const giao = [], dong = [];
    const reBang = /📋\s*NHIỆM VỤ\s*▸\s*([^\n📍]+?)\s*📍\s*([^\n⏰]+?)\s*⏰️?\s*([^\n🎁]+?)\s*🎁\s*([^\n]+)/giu;
    let m;
    while ((m = reBang.exec(t))) {
      let thuong = m[4].trim();
      const c = /^(.*?Tạo Hóa Đan)/iu.exec(thuong);
      if (c) thuong = c[1];
      giao.push({ m: m[1].trim(), n: m[2].trim(), g: m[3].trim(), t: thuong.slice(0, 60) });
    }
    const reDong = /(✅|❌|⛔)️?\s*(Xong|Hỏng|Huỷ|Hủy)\s*[:：]\s*([^\n]+)/giu;
    while ((m = reDong.exec(t))) {
      const k = m[1] === '✅' ? 'xong' : m[1] === '❌' ? 'hong' : 'huy';
      dong.push({ k, m: m[3].replace(/\s*\(\s*\+?\s*\d[^)]*\).*$/u, '').trim().slice(0, 200) });
    }
    let ms = null;
    const o = t.match(/\[☯[^\]\n]*\]/gu);
    if (o) { const x = /📋\s*([^|\]]+)/u.exec(o[o.length - 1]); if (x) ms = x[1].trim(); }
    return { giao, dong, ms };
  }
  // sk: mã lượt -> {i: thứ tự trong chat, giao, dong}. Trả danh sách nhiệm vụ theo thứ tự xuất hiện, tt = mo/xong/hong/huy.
  function tinhNhiemVu(sk, bo) {
    const ds = [];
    for (const [id, o] of Object.entries(sk || {}).sort((a, b) => a[1].i - b[1].i)) {
      for (const c of o.dong || []) {
        const k = chuanNV(c.m), mo = ds.filter(x => x.tt === 'mo');
        const trung = mo.find(x => x.k === k) || mo.find(x => k && (x.k.includes(k) || k.includes(x.k))) || mo[mo.length - 1];   // mỗi lúc chỉ có một việc: không khớp chữ thì là việc mới nhất
        if (trung) trung.tt = c.k;
      }
      for (const b of o.giao || []) {
        const k = chuanNV(b.m);
        if (!k) continue;
        const cu = ds.find(x => x.k === k && x.tt === 'mo');
        if (cu) { cu.n = b.n; cu.g = b.g; cu.t = b.t; }
        else ds.push({ k, m: b.m, n: b.n, g: b.g, t: b.t, luot: id, tt: 'mo' });
      }
    }
    return ds.filter(x => !(bo && bo[x.k]));
  }
  // Chỉ giữ việc mới nhất: còn mở thì là việc hiện tại, đã khép thì không có việc nào.
  function viecHienTai(ds) { const cuoi = ds[ds.length - 1]; return cuoi && cuoi.tt === 'mo' ? cuoi : null; }
  const gapNV = ms => /giờ|phút|đang/iu.test((ms || '').normalize('NFC'));

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { timDoan, timDuoi, tron, trongDoan, laChuHan, laDauSo, nenKemGieo, coTuRaDon, coPhanDinh, dongGieo, chiaDoan, timTen, cauChua, taoSoTen, ghiTen, tenNenTra, ghiNhanBan, bam, chuanNV, docNhiemVu, tinhNhiemVu, viecHienTai, gapNV };
    return;
  }

  // ================= phần chạy trên trang =================

  const doc = (k, d) => { try { return GM_getValue(k, d); } catch (e) { return d; } };
  const ghi = (k, v) => { try { GM_setValue(k, v); } catch (e) {} };

  const cfg = {
    mau: doc('bat', true),       // tô màu lời thoại
    nhan: doc('nhan', true),     // nhấn nửa đầu mỗi từ
    an: doc('an', true),         // ẩn sổ GM chữ Hán
    gieo: doc('gieo', true),     // kèm số gieo vào tin gửi đi
    doc: doc('doc', true),       // nút đọc thành tiếng
    nhe: doc('nhe', true),       // bỏ vẽ các lượt ngoài màn hình
    anCu: doc('ancu', false),    // gỡ lượt cũ khỏi trang, giữ các lượt cuối
    giuLuot: Math.min(1000, Math.max(10, Math.round(Number(doc('giuluot', 60)) || 60))),
    ten: doc('ten', true),       // chạm tên để xem lại
    banCu: doc('bancu', true),   // giữ bản cũ khi gen lại
    nv: doc('nv', true),         // nút nhiệm vụ
    mauRieng: doc('mau', ''),
    tocDo: Number(doc('tocdo', 1.1)) || 1.1,
    giong: doc('giong', ''),
    nangGiong: doc('nanggiong', true),   // đọc lời thoại cao giọng hơn lời dẫn (giọng máy)
    giongAI: doc('giongai', doc('korva', true) === false ? 'may' : 'ducduy'),   // giọng AI chạy trên máy: ducduy, diemtrinh, hoangnam; 'may' = giọng của máy
    nhat: Math.min(0.9, Math.max(0.3, Number(doc('nhat', 0.58)) || 0.58)), // nửa sau của từ giữ bao nhiêu phần màu chữ
  };

  const coHighlight = !!(window.CSS && CSS.highlights && window.Highlight);
  if (!coHighlight) console.warn('[Tô màu lời thoại] Trình duyệt chưa hỗ trợ CSS Custom Highlight: phần tô màu và nhấn chữ không chạy.');

  // ---- CSS: ưu tiên stylesheet dựng bằng mã (không bị chính sách của trang chặn), không được thì dùng thẻ <style>
  let datCss;
  try {
    const sheet = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    datCss = css => sheet.replaceSync(css);
  } catch (e) {
    const style = document.createElement('style');
    document.head.appendChild(style);
    datCss = css => { style.textContent = css; };
  }

  function nenToi() {
    const m = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g);
    if (!m || m.length < 3) return true;
    const [r, g, b] = m.map(Number);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
  }

  function capNhatCss() {
    const b = nenToi() ? BANG_MAU.toi : BANG_MAU.sang;
    const mauThoai = cfg.mauRieng || b.thoai;
    const css = [];
    if (coHighlight && cfg.mau) css.push(`::highlight(${H_THOAI}){color:${mauThoai};}`);
    if (coHighlight && cfg.nhan) {
      css.push(`::highlight(${H_DUOI}){color:${tron(b.chu, b.nen, cfg.nhat)};}`);
      css.push(`::highlight(${H_DUOI_THOAI}){color:${cfg.mau ? tron(mauThoai, b.nen, cfg.nhat) : tron(b.chu, b.nen, cfg.nhat)};}`);
    }
    if (cfg.nhe && !kyUcBan) css.push('ms-chat-turn{content-visibility:auto;contain-intrinsic-size:auto 500px;}');
    if (cfg.an) {
      css.push('[data-dp-an="dong"]{font-size:0 !important;line-height:0 !important;cursor:pointer;}');
      css.push('[data-dp-an="dong"] *{display:none !important;}');
      css.push('[data-dp-an="dong"]::before{content:"(sổ GM đã ẩn, bấm để mở)";font-size:13px;line-height:1.6;font-style:italic;opacity:.55;}');
      css.push('[data-dp-kem="dong"]{display:none !important;}');
      css.push('[data-dp-an="mo"]{cursor:pointer;}');
      css.push('[data-dp-gieo]{display:none !important;}');
      if (coHighlight) css.push('::highlight(dp-gieo){color:transparent;}');
    }
    try { datCss(css.join('\n')); } catch (e) {}
  }

  const BO_QUA = 'pre,code,textarea,input,button,mat-icon,.mat-icon,ms-thought-chunk,[data-thought],.thoughts-container,ms-agent-activity-steps,.thought-activity-host,ms-prompt-box,[contenteditable="true"]';
  const KHOI = 'p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th,dd,dt';

  const laModel = turn => !turn.querySelector('.chat-turn-container.user,[data-turn-role="User"],[data-turn-role="user"]');
  // Lượt Thinking kiểu mới là một lượt riêng: không tô, không đọc, không ghi tên, không ghi nhiệm vụ từ nó.
  const laLuotNghi = turn => !!(turn.matches('.thought-activity-host') || turn.querySelector('ms-agent-activity-steps,.thought-activity-host'));
  let dsLuotNho = null;   // nhớ đệm, bỏ mỗi khi trang đổi, để lúc vuốt không phải rà lại cả chat
  const cacLuot = () => dsLuotNho || (dsLuotNho = Array.from(document.querySelectorAll('ms-chat-turn')).filter(t => laModel(t) && !laLuotNghi(t)));

  // Chỉ xử lý các lượt đang ở gần màn hình, để chat dài không bị nặng.
  function luotGanManHinh() {
    const cao = window.innerHeight || 800;
    return cacLuot().filter(t => { const r = t.getBoundingClientRect(); return r.height > 0 && r.bottom > -cao && r.top < 2 * cao; });
  }

  // Gom các nút chữ của một lượt theo khối (đoạn văn).
  function khoiCuaLuot(g, boQuaThem) {
    const theoKhoi = new Map();
    for (const goc of phanChu(g)) {   // chỉ đi trong phần chữ của lượt, không đụng nút bấm và nhãn của trang
      const tw = document.createTreeWalker(goc, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p || p.closest(BO_QUA)) return NodeFilter.FILTER_REJECT;
          if (boQuaThem && p.closest(boQuaThem)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      let node;
      while ((node = tw.nextNode())) {
        const khoi = node.parentElement.closest(KHOI) || node.parentElement;
        let ds = theoKhoi.get(khoi);
        if (!ds) { ds = []; theoKhoi.set(khoi, ds); }
        ds.push(node);
      }
    }
    return theoKhoi;
  }

  // ---- ẩn sổ GM: chỉ gắn thuộc tính lên các khối sẵn có, không thêm bớt phần tử
  function anSoGM(g) {
    for (const b of g.querySelectorAll(KHOI)) {
      if (b.closest(BO_QUA) || !laDauSo(b.textContent)) continue;
      if (!b.hasAttribute('data-dp-an')) b.setAttribute('data-dp-an', 'dong');
      const trangThai = b.getAttribute('data-dp-an');
      for (let k = b.nextElementSibling; k && !laDauSo(k.textContent) && laChuHan(k.textContent); k = k.nextElementSibling) k.setAttribute('data-dp-kem', trangThai);
    }
  }
  function boAnSoGM() {
    for (const e of document.querySelectorAll('[data-dp-an],[data-dp-kem],[data-dp-gieo]')) { e.removeAttribute('data-dp-an'); e.removeAttribute('data-dp-kem'); e.removeAttribute('data-dp-gieo'); }
    if (coHighlight) CSS.highlights.delete('dp-gieo');
  }
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-dp-an]');
    if (!b || !cfg.an) return;
    const moi = b.getAttribute('data-dp-an') === 'dong' ? 'mo' : 'dong';
    b.setAttribute('data-dp-an', moi);
    for (let k = b.nextElementSibling; k && k.hasAttribute('data-dp-kem'); k = k.nextElementSibling) k.setAttribute('data-dp-kem', moi);
  });

  // ---- chế độ nhẹ: chỉ để hiện các lượt cuối; lượt cũ vẫn nguyên trong chat, chỉ không hiện ra
  let kyUcBan = false;   // extension Ký ức đang mở hoặc đang chạy: tạm tắt chế độ nhẹ để nó đọc được cả chat
  // ---- gỡ lượt cũ khỏi trang: chỉ trên máy này, lịch sử chat thật vẫn nguyên; tải lại trang là thấy lại hết
  const KHOA_DAY_DU = 'dp-day-du', KHOA_MO_KU = 'dp-mo-ky-uc';
  let dayDu = false, soDaGo = 0, duongGo = location.pathname, nutLuotCu = null, daBaoKU = false;
  const daGo = new Set();   // mã các lượt đã gỡ trong lần mở trang này
  try { if (sessionStorage.getItem(KHOA_DAY_DU) === location.pathname) dayDu = true; sessionStorage.removeItem(KHOA_DAY_DU); } catch (e) {}
  function taiLaiDayDu(moKyUc) {
    try { sessionStorage.setItem(KHOA_DAY_DU, location.pathname); if (moKyUc) sessionStorage.setItem(KHOA_MO_KU, location.pathname); } catch (e) {}
    location.reload();
  }
  function capNhatLuotCu() {
    if (location.pathname !== duongGo) { duongGo = location.pathname; soDaGo = 0; daGo.clear(); dayDu = false; daBaoKU = false; }
    if (cfg.anCu && !kyUcBan && !dayDu) {
      const all = Array.from(document.querySelectorAll('ms-chat-turn'));
      const thua = all.length - cfg.giuLuot;
      for (let i = 0; i < thua; i++) { const t = all[i]; if (t.id) daGo.add(t.id); t.remove(); soDaGo++; }
      if (thua > 0) dsLuotNho = null;
    }
    veNutLuotCu();
  }
  // Dòng báo chỉ hiện khi đã vuốt tới lượt đầu tiên còn lại trên trang.
  function veNutLuotCu() {
    if (!soDaGo) { if (nutLuotCu) nutLuotCu.style.display = 'none'; return; }
    if (!nutLuotCu) {
      nutLuotCu = document.createElement('button');
      nutLuotCu.type = 'button';
      nutLuotCu.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:70px;z-index:2147482985;padding:4px 12px;border-radius:14px;border:1px solid rgba(128,128,128,.5);background:rgba(40,40,40,.8);color:#fff;font:12px/1.4 system-ui,sans-serif;cursor:pointer;opacity:.8;';
      nutLuotCu.addEventListener('click', () => taiLaiDayDu(false));
      document.body.appendChild(nutLuotCu);
    }
    const chu = 'Đã gỡ ' + soDaGo + ' lượt cũ khỏi trang · bấm để tải lại đầy đủ';
    if (nutLuotCu.textContent !== chu) nutLuotCu.textContent = chu;
    let hien = false;
    const dau = document.querySelector('ms-chat-turn');
    if (dau) { const r = dau.getBoundingClientRect(); hien = r.height > 0 && r.top > -80 && r.top < (window.innerHeight || 800) * 0.7; }
    const kieu = hien ? '' : 'none';
    if (nutLuotCu.style.display !== kieu) nutLuotCu.style.display = kieu;
  }

  // ---- ẩn dòng số gieo trong tin của người chơi (GM vẫn nhận đủ, chỉ không hiện ra)
  function anDongGieo() {
    const cao = window.innerHeight || 800, r = [];
    for (const t of document.querySelectorAll('ms-chat-turn')) {
      if (laModel(t)) continue;
      const b = t.getBoundingClientRect();
      if (b.height <= 0 || b.bottom < -cao || b.top > 2 * cao) continue;
      const tw = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = tw.nextNode())) {
        const text = n.nodeValue || '', i = text.indexOf('[' + NHAN_GIEO);
        if (i < 0) continue;
        const j = text.indexOf(']', i);
        if (j < 0) continue;
        const khoi = n.parentElement && n.parentElement.closest(KHOI);
        if (khoi && (khoi.textContent || '').trim() === text.slice(i, j + 1)) { if (!khoi.hasAttribute('data-dp-gieo')) khoi.setAttribute('data-dp-gieo', ''); continue; }
        try { const x = new Range(); x.setStart(n, i); x.setEnd(n, j + 1); r.push(x); } catch (e) {}
      }
    }
    if (coHighlight) CSS.highlights.set('dp-gieo', new Highlight(...r));
  }

  // ---- quét: ẩn sổ, tô màu, nhấn chữ
  function quet() {
    capNhatCss();
    const gan = luotGanManHinh();
    if (cfg.an) { for (const g of gan) { try { anSoGM(g); } catch (e) {} } try { anDongGieo(); } catch (e) {} }
    if (!coHighlight) return;
    for (const ten of [H_THOAI, H_DUOI, H_DUOI_THOAI]) CSS.highlights.delete(ten);
    if (!cfg.mau && !cfg.nhan) return;
    const rThoai = [], rDuoi = [], rDuoiThoai = [];
    const taoRange = (n1, i1, n2, i2) => { try { const r = new Range(); r.setStart(n1, i1); r.setEnd(n2, i2); return r; } catch (e) { return null; } };
    for (const g of gan) {
      for (const ds of khoiCuaLuot(g).values()) {
        const texts = ds.map(n => n.nodeValue || '');
        const doan = timDoan(texts);
        if (cfg.mau) for (const [a, i, b, j] of doan) { const r = taoRange(ds[a], i, ds[b], j); if (r) rThoai.push(r); }
        if (cfg.nhan) {
          for (let k = 0; k < ds.length; k++) {
            for (const [a, b] of timDuoi(texts[k])) {
              const r = taoRange(ds[k], a, ds[k], b);
              if (r) (trongDoan(doan, k, a, b) ? rDuoiThoai : rDuoi).push(r);
            }
          }
        }
      }
    }
    if (cfg.mau) CSS.highlights.set(H_THOAI, new Highlight(...rThoai));
    if (cfg.nhan) {
      const h1 = new Highlight(...rDuoi), h2 = new Highlight(...rDuoiThoai);
      h1.priority = 1; h2.priority = 2; // nửa sau của từ đè lên màu lời thoại
      CSS.highlights.set(H_DUOI, h1);
      CSS.highlights.set(H_DUOI_THOAI, h2);
    }
  }

  let hen = 0;
  const henQuet = () => { clearTimeout(hen); hen = setTimeout(() => { try { capNhatLuotCu(); } catch (e) {} try { quet(); } catch (e) {} try { capNhatBanCu(); } catch (e) {} try { capNhatTen(luotGanManHinh()); } catch (e) {} try { capNhatNutLuot(); capNhatKyUc(); } catch (e) {} try { datViTriKhung(); } catch (e) {} try { capNhatNV(); } catch (e) {} }, 300); };
  new MutationObserver(() => { dsLuotNho = null; henQuet(); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  document.addEventListener('scroll', henQuet, { capture: true, passive: true });
  window.addEventListener('resize', henQuet, { passive: true });
  henQuet();

  // ---- số gieo thật: kèm vào cuối tin ngay trước khi gửi (chỉ khi chính người chơi bấm gửi)
  const hien = el => !!(el && el.getClientRects().length);
  function oNhap() {
    const all = [...document.querySelectorAll('textarea,[contenteditable="true"][role="textbox"]')].filter(el => hien(el) && !el.disabled && !el.readOnly && !el.closest('ms-chat-turn,mat-dialog-container,[role="dialog"],ms-system-instructions'));
    const uuTien = all.filter(el => /prompt|message|type|start typing|nhập|bắt đầu/i.test([el.getAttribute('placeholder'), el.getAttribute('aria-label')].join(' ')));
    return uuTien.length === 1 ? uuTien[0] : all.length === 1 ? all[0] : null;
  }
  function kemGieo() {
    if (!cfg.gieo) return;
    try {
      const box = oNhap();
      if (!box) return;
      const laTextarea = box.tagName === 'TEXTAREA';
      const cu = laTextarea ? box.value : box.textContent;
      let chuGM = '';   // chữ của lượt GM mới nhất, kể cả sổ GM đang ẩn
      for (const t of cacLuot().reverse()) { chuGM = chuCuaLuot(t); if (chuGM) break; }
      if (!nenKemGieo(cu, chuGM)) return;
      const moi = cu.replace(/\s+$/, '') + '\n\n' + dongGieo();
      if (laTextarea) {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, moi);
        box.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        box.textContent = moi;
        box.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
      }
    } catch (e) {}
  }
  const NUT_GUI = /^(?:run|send|gửi|chạy)\b/i;
  document.addEventListener('click', e => {
    if (!e.isTrusted || !cfg.gieo) return;
    const b = e.target && e.target.closest && e.target.closest('ms-run-button button');
    if (!b) return;
    const nhan = [b.getAttribute('aria-label'), b.getAttribute('title'), b.textContent].filter(Boolean).map(t => t.replace(/\s+/g, ' ').trim());
    if (nhan.some(t => NUT_GUI.test(t))) kemGieo();
  }, true);
  document.addEventListener('keydown', e => {
    if (!e.isTrusted || !cfg.gieo || e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return;
    const box = oNhap();
    if (box && (e.target === box || box.contains(e.target))) kemGieo();
  }, true);

  // ---- đọc thành tiếng
  const tts = window.speechSynthesis;
  let hang = [], viTri = 0, dangDoc = false, choChon = false, nutDoc = null, nutDung = null, nutKyUc = null, khung = null, nutNV = null, khungNV = null;

  function giongViet() {
    const ds = (tts ? tts.getVoices() : []).filter(v => /^vi/i.test(v.lang));
    return ds.sort((a, b) => (b.localService ? 1 : 0) - (a.localService ? 1 : 0)); // giọng cài sẵn trong máy xếp trước
  }
  function chonGiong() {
    const ds = giongViet();
    return ds.find(v => v.name === cfg.giong) || ds[0] || null;
  }
  function luotDeDoc() {
    const cao = window.innerHeight || 800;
    let chon = null, max = 0;
    for (const t of cacLuot()) {
      const r = t.getBoundingClientRect();
      const thay = Math.min(r.bottom, cao) - Math.max(r.top, 0);
      if (thay > max) { max = thay; chon = t; }
    }
    return chon || cacLuot().at(-1) || null;
  }
  function capNhatNut() {
    if (!nutDoc) return;
    nutDoc.textContent = dangDoc ? '⏸' : (hang.length && viTri < hang.length ? '▶' : (choChon ? '👆' : '🔊'));
    nutDung.hidden = !(hang.length && viTri < hang.length);
  }
  function docTiep() {
    if (!dangDoc) return;
    if (viTri >= hang.length) { dangDoc = false; hang = []; viTri = 0; capNhatNut(); return; }
    const m = hang[viTri];
    const u = new SpeechSynthesisUtterance(m.t);
    const g = chonGiong();
    if (g) { u.voice = g; u.lang = g.lang; } else u.lang = 'vi-VN';
    u.rate = cfg.tocDo;
    u.pitch = m.thoai && cfg.nangGiong ? 1.2 : 1.0;
    const so = viTri;
    u.onend = () => { if (dangDoc && viTri === so) { viTri++; docTiep(); } };
    u.onerror = () => { if (dangDoc && viTri === so) { viTri++; docTiep(); } };
    tts.speak(u);
  }
  function batDauDoc(g, tuKhoi) {
    g = g || luotDeDoc();
    if (!g) return;
    hang = [];
    const tho = [];   // nguyên đoạn, cho giọng Hoàng Nam
    let tu = !tuKhoi; // có đoạn bắt đầu thì bỏ qua các đoạn đứng trước nó
    for (const [khoi, ds] of khoiCuaLuot(g, '[data-dp-an],[data-dp-kem]')) {
      if (!tu) { if (khoi === tuKhoi || tuKhoi.contains(khoi)) tu = true; else continue; }
      const text = ds.map(n => n.nodeValue || '').join('');
      if (laDauSo(text) || laChuHan(text) || text.trim().startsWith('[☯')) continue;
      const ds2 = chiaDoan(text);
      if (ds2.length) { hang.push(...ds2); tho.push(text.replace(/\s+/g, ' ').trim()); }
    }
    viTri = 0;
    if (!hang.length) return;
    if (tts) tts.cancel();
    const gAI = giongDangChon(), st = ttCua(gAI);
    if (gAI && st.trang === 'san') {
      kvPhat = { nguon: null }; dangDoc = true; capNhatNut();
      docAI(gAI, tho.join('\n\n')).then(kq => {
        if (kq === false && kvPhat && dangDoc) { kvPhat = null; viTri = 0; baoNhanh('Giọng ' + gAI.ten + ' lỗi: ' + st.loi + '. Đọc bằng giọng máy.'); if (tts) docTiep(); else dungDoc(); }
      });
      return;
    }
    if (gAI) {   // chưa sẵn sàng: tải ngầm, lượt này đọc tạm bằng giọng máy
      if (st.trang === 'chua') napAI(gAI.loai).then(() => baoNhanh('Giọng ' + gAI.ten + ' đã sẵn sàng. Lần bấm 🔊 sau sẽ đọc bằng giọng này.'), () => {});
      if (st.trang === 'hong') { if (!st.daBaoLoi) { st.daBaoLoi = true; baoNhanh('Không dùng được giọng ' + gAI.ten + ': ' + st.loi + '. Đọc bằng giọng máy.'); } }
      else baoNhanh(chuTrangAI() + ' Lượt này đọc tạm bằng giọng máy.');
    }
    if (!tts) { hang = []; return; }
    dangDoc = true; docTiep(); capNhatNut();
  }
  function bamDoc() {
    if (!tts && !kvPhat && !(giongDangChon() && ttCua(giongDangChon()).trang === 'san')) return;
    if (dangDoc) {                                                             // tạm dừng: giữ vị trí
      dangDoc = false; if (kvPhat) { try { ctxAm.suspend(); } catch (e) {} } else tts.cancel(); capNhatNut(); return;
    }
    if (hang.length && viTri < hang.length) { dangDoc = true; if (kvPhat) { try { ctxAm.resume(); } catch (e) {} } else docTiep(); capNhatNut(); return; } // đọc tiếp
    choChon = !choChon; capNhatNut();                                          // chờ người chơi chạm vào một đoạn
    if (choChon) baoNhanh('Chạm vào đoạn muốn nghe. Bấm 👆 lần nữa để thôi.');
  }
  function dungDoc() {
    phien++;
    const p = kvPhat; kvPhat = null;
    if (p && p.nguon) { try { p.nguon.stop(); } catch (e) {} }
    if (ctxAm && ctxAm.state === 'suspended') { try { ctxAm.resume(); } catch (e) {} }
    dangDoc = false; choChon = false; hang = []; viTri = 0; if (tts) tts.cancel(); capNhatNut();
  }
  // ==== KORVA (bắt đầu) ==== giọng KorvaTTS chạy trong trình duyệt, chép theo pipeline korvatts 0.1.3 (Apache-2.0)
  const Korva = (() => {
    const LANGS = ['en', 'ko', 'ja', 'ar', 'bg', 'cs', 'da', 'de', 'el', 'es', 'et', 'fi', 'fr', 'hi', 'hr', 'hu', 'id', 'it', 'lt', 'lv', 'nl', 'pl', 'pt', 'ro', 'ru', 'sk', 'sl', 'sv', 'tr', 'uk', 'vi', 'na'];
    const EMOJI = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}☀-⛿✀-➿\u{1F1E6}-\u{1F1FF}]+/gu;
    const THAY_CHU = [['–', '-'], ['‑', '-'], ['—', '-'], ['_', ' '], ['“', '"'], ['”', '"'], ['‘', "'"], ['’', "'"], ['´', "'"], ['`', "'"], ['[', ' '], [']', ' '], ['|', ' '], ['/', ' '], ['#', ' '], ['→', ' '], ['←', ' ']];
    const THAY_CUM = [['@', ' at '], ['e.g.,', 'for example, '], ['i.e.,', 'that is, ']];
    const DUOI = /[.!?;:,'"')\]}…。」』】〉》›»]$/u;
    const TACH_CAU = /(?<!Mr\.)(?<!Mrs\.)(?<!Ms\.)(?<!Dr\.)(?<!Prof\.)(?<!Sr\.)(?<!Jr\.)(?<!Ph\.D\.)(?<!etc\.)(?<!e\.g\.)(?<!i\.e\.)(?<!vs\.)(?<!Inc\.)(?<!Ltd\.)(?<!Co\.)(?<!Corp\.)(?<!St\.)(?<!Ave\.)(?<!Blvd\.)(?<!\b[A-Z]\.)(?<=[.!?])\s+/u;
    const dai = s => { let n = 0; for (const _ of s) n++; return n; };   // độ dài theo ký tự như Python

    function chuanHoa(text, lang) {
      if (!LANGS.includes(lang)) throw new Error('ngôn ngữ không hỗ trợ: ' + lang);
      text = text.normalize('NFKD').replace(EMOJI, '');
      for (const [a, b] of THAY_CHU) text = text.split(a).join(b);
      text = text.replace(/[♥☆♡©\\]/gu, '');
      for (const [a, b] of THAY_CUM) text = text.split(a).join(b);
      text = text.replace(/ ([,.!?;:'])/gu, '$1');
      for (const dup of ['""', "''", '``']) while (text.includes(dup)) text = text.split(dup).join(dup[0]);
      text = text.replace(/\s+/gu, ' ').trim();
      if (text && !DUOI.test(text)) text += '.';
      return '<' + lang + '>' + text + '</' + lang + '>';
    }
    function catCauDai(cau, toiDa) {
      if (dai(cau) <= toiDa) return [cau];
      const ds = []; let cur = '';
      for (const tu of cau.split(/\s+/u).filter(Boolean)) {
        if (cur && dai(cur) + dai(tu) + 1 > toiDa) { ds.push(cur); cur = tu; } else cur += (cur ? ' ' : '') + tu;
      }
      if (cur) ds.push(cur);
      const kq = [];
      for (const p of ds) { const a = Array.from(p); for (let i = 0; i < a.length; i += toiDa) kq.push(a.slice(i, i + toiDa).join('')); }
      return kq;
    }
    function chiaKhuc(text, toiDa = 300) {
      const doan = text.trim().split(/\n\s*\n+/u).map(p => p.trim()).filter(Boolean);
      const kq = [];
      for (const p of doan) {
        let cur = '';
        for (const cau of p.split(TACH_CAU)) for (const m of catCauDai(cau, toiDa)) {
          if (dai(cur) + dai(m) + 1 <= toiDa) cur += (cur ? ' ' : '') + m;
          else { if (cur) kq.push(cur.trim()); cur = m; }
        }
        if (cur) kq.push(cur.trim());
      }
      return kq;
    }
    function maHoa(text, lang, bangMa) {
      const ids = [];
      for (const ch of chuanHoa(text, lang)) { const c = ch.codePointAt(0); if (c < bangMa.length && bangMa[c] >= 0) ids.push(bangMa[c]); }
      return ids;
    }
    function catDuoi(wav, sr) {   // bỏ tiếng rè sau khoảng lặng cuối, rồi làm nhỏ dần 30 ms cuối
      const frame = Math.trunc(0.02 * sr), start = Math.max(0, wav.length - Math.trunc(0.6 * sr)), minGap = 0.05 * sr;
      let gapStart = null, run = 0, best = null;
      for (let i = start; i < wav.length - frame; i += frame) {
        let s = 0; for (let k = i; k < i + frame; k++) s += wav[k] * wav[k];
        if (Math.sqrt(s / frame) < 0.01) { if (run === 0) gapStart = i; run += frame; }
        else { if (run >= minGap) best = gapStart; run = 0; }
      }
      if (run >= minGap) best = gapStart;
      if (best !== null) {
        const sau = wav.subarray(best + Math.trunc(0.05 * sr));
        let peak = 0; for (let k = 0; k < sau.length; k++) { const v = Math.abs(sau[k]); if (v > peak) peak = v; }
        if (peak < 0.05 || (sau.length <= Math.trunc(0.35 * sr) && peak >= 0.4)) wav = wav.slice(0, best + Math.trunc(0.05 * sr));
      }
      const n = Math.min(wav.length, Math.trunc(0.03 * sr));
      for (let k = 0; k < n; k++) wav[wav.length - n + k] *= n > 1 ? 1 - k / (n - 1) : 0;
      return wav;
    }
    function nhieuChuan() {   // phân phối chuẩn (Box–Muller)
      let u = 0; while (u === 0) u = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
    }
    function doc3(entry) {   // style json: {data (lồng nhau hoặc phẳng), dims}
      const flat = (function phang(a, o) { if (Array.isArray(a)) for (const x of a) phang(x, o); else o.push(a); return o; })(entry.data, []);
      return new ort.Tensor('float32', Float32Array.from(flat), entry.dims.map(Number));
    }

    class May {
      // tep: { 'tts.json': string, 'unicode_indexer.json': string, 'giong.json': string, '<tên>.onnx': Uint8Array }
      static async tao(tep, opt = {}) {
        const m = new May();
        m.cfg = JSON.parse(tep['tts.json']);
        m.bangMa = JSON.parse(tep['unicode_indexer.json']);
        const g = JSON.parse(tep['giong.json']);
        m.ttl = doc3(g.style_ttl); m.dpS = doc3(g.style_dp);
        m.sr = m.cfg.ae.sample_rate;
        m.chunk = m.cfg.ae.base_chunk_size * m.cfg.ttl.chunk_compress_factor;
        m.D = m.cfg.ttl.latent_dim * m.cfg.ttl.chunk_compress_factor;
        // câu dài ngắn khác nhau nên tắt bộ nhớ đệm theo khuôn, tránh bộ nhớ phình dần làm chậm
        const so = { executionProviders: opt.ep || ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: false, enableMemPattern: false };
        m.ep = (opt.ep || ['wasm'])[0];
        for (const [k, f] of [['dp', 'duration_predictor.onnx'], ['te', 'text_encoder.onnx'], ['ve', 'vector_estimator.onnx'], ['voc', 'vocoder.onnx']]) {
          m[k] = await ort.InferenceSession.create(tep[f], so);
          if (opt.boTep) tep[f] = null;   // nhả bộ nhớ của file gốc
        }
        m.nhieu = opt.nhieu || ((D, L) => { const a = new Float32Array(D * L); for (let i = 0; i < a.length; i++) a[i] = nhieuChuan(); return a; });
        return m;
      }
      async chay(s, vao) { const r = await s.run(vao); return r[s.outputNames[0]]; }
      // Một khúc câu → tiếng (Float32Array, đã cắt đuôi)
      async doc1(text, buoc = 32, tocDo = 1.05, lang = 'vi') {
        const ids = maHoa(text, lang, this.bangMa);
        if (!ids.length) return new Float32Array(0);
        const T = ids.length;
        const textIds = new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, T]);
        const textMask = new ort.Tensor('float32', new Float32Array(T).fill(1), [1, 1, T]);
        const d0 = (await this.chay(this.dp, { text_ids: textIds, style_dp: this.dpS, text_mask: textMask })).data[0];
        const dur = Math.fround(d0 / Math.fround(tocDo));
        const emb = await this.chay(this.te, { text_ids: textIds, style_ttl: this.ttl, text_mask: textMask });
        const wavLen = Math.trunc(Math.fround(dur * this.sr));
        const L = Math.max(1, Math.floor((wavLen + this.chunk - 1) / this.chunk));
        let latent = new ort.Tensor('float32', this.nhieu(this.D, L), [1, this.D, L]);
        const latentMask = new ort.Tensor('float32', new Float32Array(L).fill(1), [1, 1, L]);
        const tong = new ort.Tensor('float32', Float32Array.of(buoc), [1]);
        for (let b = 0; b < buoc; b++) {
          if (b) await new Promise(r => setTimeout(r, 0));   // nhường một nhịp cho trang đỡ khựng
          latent = await this.chay(this.ve, { noisy_latent: latent, text_emb: emb, style_ttl: this.ttl, text_mask: textMask, latent_mask: latentMask, current_step: new ort.Tensor('float32', Float32Array.of(b), [1]), total_step: tong });
        }
        const wav = (await this.chay(this.voc, { latent })).data;
        return catDuoi(Float32Array.from(wav.subarray(0, Math.trunc(dur * this.sr))), this.sr);
      }
    }
    return { May, chuanHoa, chiaKhuc, maHoa, catDuoi };
  })();
  // ==== KORVA (hết) ====
  // ---- đổi số, giờ, phần trăm… thành chữ tiếng Việt, bỏ chữ Hán, để giọng Hoàng Nam không đọc kiểu tiếng Anh
  // ==== KOKORO FRONTEND (bắt đầu) ==== chữ → mã âm cho Kokoro-Vietnamese-Lite, dịch từ frontend/ của loanhviet/kokoro-vietnamese-distill (Apache-2.0), từ điển SEA-G2P của pnnbao97 (Apache-2.0)
  var KokoroFE = (() => {
    var __defProp = Object.defineProperty;
    var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames = Object.getOwnPropertyNames;
    var __hasOwnProp = Object.prototype.hasOwnProperty;
    var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
    var __export = (target, all) => {
      for (var name in all)
        __defProp(target, name, { get: all[name], enumerable: true });
    };
    var __copyProps = (to, from, except, desc) => {
      if (from && typeof from === "object" || typeof from === "function") {
        for (let key of __getOwnPropNames(from))
          if (!__hasOwnProp.call(to, key) && key !== except)
            __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
      }
      return to;
    };
    var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
    var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

    // entry.ts
    var entry_exports = {};
    __export(entry_exports, {
      FRONTEND_REVISION: () => FRONTEND_REVISION,
      SeaDictionary: () => SeaDictionary,
      phonemizeChunks: () => phonemizeChunks
    });

    // normalize-text.ts
    var MAX_TEXT_CHARACTERS = 1e4;
    var DIGITS = ["kh\xF4ng", "m\u1ED9t", "hai", "ba", "b\u1ED1n", "n\u0103m", "s\xE1u", "b\u1EA3y", "t\xE1m", "ch\xEDn"];
    var LATIN_LETTER_NAMES = [
      "a",
      "b\xEA",
      "x\xEA",
      "d\xEA",
      "e",
      "\xE9p",
      "gi\xEA",
      "h\xE1t",
      "i",
      "gi\xE2y",
      "ca",
      "e l\u1EDD",
      "em m\u1EDD",
      "en n\u1EDD",
      "o",
      "p\xEA",
      "quy",
      "e r\u1EDD",
      "\xE9t",
      "t\xEA",
      "u",
      "v\xEA",
      "v\xEA k\xE9p",
      "\xEDch",
      "i d\xE0i",
      "d\xE9t"
    ];
    function spellUnsupportedLatinWords(text) {
      return text.replace(/[\p{L}\p{M}]+/gu, (word) => {
        if (!/^[a-z]+$/i.test(word) || !/[fjwz]/iu.test(word)) return word;
        return Array.from(
          word.toLowerCase(),
          (letter) => LATIN_LETTER_NAMES[letter.charCodeAt(0) - 97]
        ).join(" ");
      });
    }
    function digitSequence(value) {
      return Array.from(value, (digit) => DIGITS[Number(digit)] ?? "").join(" ");
    }
    function group(value, full) {
      const hundreds = Math.floor(value / 100);
      const tens = Math.floor(value % 100 / 10);
      const ones = value % 10;
      const words = [];
      if (hundreds > 0 || full) words.push(DIGITS[hundreds] ?? "", "tr\u0103m");
      if (tens > 1) words.push(DIGITS[tens] ?? "", "m\u01B0\u01A1i");
      else if (tens === 1) words.push("m\u01B0\u1EDDi");
      else if (ones > 0 && (hundreds > 0 || full)) words.push("l\u1EBB");
      if (ones > 0) {
        words.push(
          ones === 1 && tens > 1 ? "m\u1ED1t" : ones === 5 && tens > 0 ? "l\u0103m" : DIGITS[ones] ?? ""
        );
      }
      return words.join(" ");
    }
    function integer(value) {
      if (value.length > 9)
        throw new Error(
          "Speech numbers support at most nine digits. Write longer numbers or codes in words."
        );
      if (value.length > 1 && value.startsWith("0")) return digitSequence(value);
      let remaining = Number(value);
      if (remaining === 0) return DIGITS[0];
      const words = [];
      for (const [scale, name] of [
        [1e6, "tri\u1EC7u"],
        [1e3, "ngh\xECn"],
        [1, ""]
      ]) {
        const part = Math.floor(remaining / scale);
        remaining %= scale;
        if (part === 0) continue;
        words.push(group(part, words.length > 0 && part < 100));
        if (name !== "") words.push(name);
      }
      return words.join(" ");
    }
    function date(day, month, year) {
      const d = Number(day);
      const m = Number(month);
      const y = Number(year);
      const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
      const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      if (y < 1 || m < 1 || m > 12 || d < 1 || d > (days[m - 1] ?? 0))
        throw new Error(
          "Invalid speech date. Use a valid ISO date or an explicit ng\xE0y day/month/year."
        );
      return `ng\xE0y ${integer(String(d))} th\xE1ng ${integer(String(m))} n\u0103m ${integer(String(y))}`;
    }
    function normalizeVietnameseSpeech(text) {
      if (text.length > MAX_TEXT_CHARACTERS)
        throw new Error("Use at most 10000 characters before speech normalization.");
      let spoken = text.normalize("NFC");
      if (/[\p{L}][+#]|[+#][\p{L}]/u.test(spoken))
        throw new Error("Technical names containing symbols need an explicit spoken form.");
      spoken = spoken.replace(
        /(?<![\p{L}\p{N}])(?:ngày\s+)?(\d{4})-(\d{2})-(\d{2})(?![\p{L}\p{N}])/giu,
        (_match, year, month, day) => date(day, month, year)
      );
      spoken = spoken.replace(
        /(?<![\p{L}\p{N}])ngày\s+(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\p{L}\p{N}])/giu,
        (_match, day, month, year) => date(day, month, year)
      );
      spoken = spoken.replace(
        /(?<![\p{L}\p{N}:])(\d{1,2}):(\d{2})(?::(\d{2}))?(?![\p{L}\p{N}:])/gu,
        (_match, hour, minute, second) => {
          if (Number(hour) > 23 || Number(minute) > 59 || second !== void 0 && Number(second) > 59)
            throw new Error("Speech times use a valid 24-hour HH:MM or HH:MM:SS value.");
          const result = `${integer(String(Number(hour)))} gi\u1EDD ${integer(String(Number(minute)))} ph\xFAt`;
          return second === void 0 ? result : `${result} ${integer(String(Number(second)))} gi\xE2y`;
        }
      );
      if (/\d\s*[:/]\s*\d/u.test(spoken))
        throw new Error(
          "Ambiguous date, ratio or fraction. Use an ISO date, explicit ng\xE0y day/month/year, or words."
        );
      spoken = spoken.replace(/(\d)\s+-\s+(?=\d)/gu, "$1 tr\u1EEB ");
      spoken = spoken.replace(/−(?=\d)/gu, "-");
      spoken = spoken.replace(/(\d)\+(?=\d)/gu, "$1 c\u1ED9ng ");
      spoken = spoken.replace(/(\d)\s*\*\s*(?=\d)/gu, "$1 nh\xE2n ");
      spoken = spoken.replace(
        /[+-]?\d+(?:[.,]\d+)?/gu,
        (value, offset, source) => {
          const before = source.slice(0, offset).at(-1) ?? "";
          const after = source.slice(offset + value.length, offset + value.length + 1);
          const previous = source.slice(0, offset - 1).at(-1) ?? "";
          const following = source.slice(offset + value.length + 1, offset + value.length + 2);
          if (/[\p{L}\p{N}:/-]/u.test(before) || /[\p{L}\p{N}:/-]/u.test(after) || /[.,]/u.test(before) && /[\p{L}\p{N}]/u.test(previous) || /[.,]/u.test(after) && /\d/u.test(following))
            throw new Error(
              "Ambiguous speech number or code. Write codes, ranges, fractions and grouping in words."
            );
          const sign = value.startsWith("-") ? "\xE2m " : value.startsWith("+") ? "d\u01B0\u01A1ng " : "";
          const unsigned = value.replace(/^[+-]/u, "");
          const [whole = "", fraction] = unsigned.split(/[.,]/u);
          if (fraction === void 0) return sign + integer(whole);
          if (fraction.length === 3)
            throw new Error("Ambiguous decimal or thousands separator. Write this number in words.");
          if (fraction.length > 6)
            throw new Error(
              "Speech decimals support at most six fractional digits. Write this number in words."
            );
          return `${sign}${integer(whole)} ph\u1EA9y ${digitSequence(fraction)}`;
        }
      );
      spoken = spoken.replace(/%/gu, " ph\u1EA7n tr\u0103m ").replace(/&/gu, " v\xE0 ").replace(/\+/gu, " c\u1ED9ng ").replace(/=/gu, " b\u1EB1ng ").replace(/×/gu, " nh\xE2n ").replace(/÷/gu, " chia ").replace(/℃|°\s*C(?![\p{L}\p{N}])/giu, " \u0111\u1ED9 x\xEA ").replace(/℉|°\s*F(?![\p{L}\p{N}])/giu, " \u0111\u1ED9 \xE9p ").replace(/°/gu, " \u0111\u1ED9 ");
      spoken = spellUnsupportedLatinWords(spoken).replace(/\s+/gu, " ").trim();
      if (spoken.length > MAX_TEXT_CHARACTERS)
        throw new Error(
          "Expanded speech exceeds 10000 characters. Split the source caption before dubbing."
        );
      return spoken;
    }

    // frontend.ts
    var FRONTEND_REVISION = "sea-seap-v2-independent-kokoro-adapter-v6";
    var SeaDictionary = class {
      constructor(bytes) {
        this.bytes = bytes;
        __publicField(this, "view");
        __publicField(this, "decoder", new TextDecoder("utf-8", { fatal: true }));
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        if (bytes.length < 48 || new TextDecoder().decode(bytes.subarray(0, 4)) !== "SEAP" || this.u32(4) !== 2)
          throw new Error("A pinned SEAP v2 dictionary is required.");
        for (const [countAt, offsetAt, stride] of [
          [8, 20, 4],
          [12, 24, 8],
          [16, 28, 12]
        ]) {
          if (countAt === void 0 || offsetAt === void 0 || stride === void 0 || this.u32(offsetAt) + this.u32(countAt) * stride > bytes.length)
            throw new Error("Invalid SEAP index bounds.");
        }
      }
      u32(at) {
        return this.view.getUint32(at, true);
      }
      string(id) {
        if (id >= this.u32(8)) throw new Error("Invalid dictionary string ID.");
        const start = 48 + this.u32(this.u32(20) + id * 4);
        const end = this.bytes.indexOf(0, start);
        if (start < 48 || end < start || end - start > 4096)
          throw new Error("Invalid dictionary string.");
        return this.decoder.decode(this.bytes.subarray(start, end));
      }
      search(word, common) {
        const stride = common ? 12 : 8;
        const position = this.u32(common ? 28 : 24);
        let low = 0, high = this.u32(common ? 16 : 12) - 1;
        while (low <= high) {
          const mid = Math.floor((low + high) / 2), at = position + mid * stride;
          const key = this.string(this.u32(at));
          if (key === word)
            return common ? [this.string(this.u32(at + 4)), this.string(this.u32(at + 8))] : [this.string(this.u32(at + 4))];
          if (key < word) low = mid + 1;
          else high = mid - 1;
        }
        return null;
      }
      lookup(word, preferEnglish = false) {
        const key = word.toLowerCase().normalize("NFC");
        const common = this.search(key, true);
        return common ? common[preferEnglish ? 1 : 0] ?? null : this.search(key, false)?.[0] ?? null;
      }
    };
    var LETTERS = {
      a: "e\u026A",
      b: "bi\u02D0",
      c: "si\u02D0",
      d: "di\u02D0",
      e: "i\u02D0",
      f: "\u025Bf",
      g: "\u02A4i\u02D0",
      h: "e\u026A\u02A7",
      i: "a\u026A",
      j: "\u02A4e\u026A",
      k: "ke\u026A",
      l: "\u025Bl",
      m: "\u025Bm",
      n: "\u025Bn",
      o: "o\u028A",
      p: "pi\u02D0",
      q: "kju\u02D0",
      r: "\u0251\u02D0\u0279",
      s: "\u025Bs",
      t: "ti\u02D0",
      u: "ju\u02D0",
      v: "vi\u02D0",
      w: "d\u028Cb\u0259lju\u02D0",
      x: "\u025Bks",
      y: "wa\u026A",
      z: "zi\u02D0"
    };
    var TONES = {
      "1": "\u2192",
      "7": "\u2192",
      "2": "\u2198",
      "3": "\u2197",
      \u025C: "\u2197",
      "4": "\u2193",
      "5": "\u0294\u2197",
      "6": "\u0294\u2193"
    };
    var PRONUNCIATIONS = Object.assign(
      /* @__PURE__ */ Object.create(null),
      {
        qwen: "<en>kw\u02C8\u025Bn",
        ollama: "<en>o\u028Al\u02C8\u0251\u02D0m\u0259",
        nemotron: "<en>n\u02C8\u025Bm\u0259t\u0279\u0251\u02D0n",
        supabase: "<en>s\u02C8u\u02D0p\u0259be\u026As",
        groq: "<en>\u0261\u0279\u02C8\u0251\u02D0k",
        langgraph: "<en>l\u02C8\xE6\u014B\u0261\u0279\xE6f",
        langfuse: "<en>l\u02C8\xE6\u014Bfju\u02D0z",
        runpod: "<en>\u0279\u02C8\u028Cnp\u0251\u02D0d",
        "dall-e": "<en>d\u02C8\u0251\u02D0li",
        chatgpt: "<en>\u02A7\u02C8\xE6t \u02A4\u02CCi\u02D0p\u02CCi\u02D0t\u02C8i\u02D0",
        // All-caps words said as words, not letters.
        ram: "<en>\u0279\u02C8\xE6m",
        sim: "<en>s\u02C8\u026Am",
        tech: "<en>t\u02C8\u025Bk"
      }
    );
    var SPELLED = /* @__PURE__ */ new Set(["aws", "ide", "otp", "adk", "adlc"]);
    var ACRONYM = /^[A-Z]{2,}$/u;
    var spell = (word) => {
      const letters = Array.from(word.toLowerCase(), (char) => LETTERS[char]);
      return letters.every(Boolean) ? letters.join(" ") : null;
    };
    function compoundReading(word, dictionary) {
      const english = (part) => {
        const reading = PRONUNCIATIONS[part.toLowerCase()] ?? dictionary.lookup(part, true);
        return reading?.startsWith("<en>") ? adapt(reading, part) : null;
      };
      const parts = word.split(/-|(?<=\p{Ll})(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/u).filter(Boolean);
      const untagged = (part) => {
        const reading = /^[a-z]+$/iu.test(part) ? dictionary.lookup(part, true) : null;
        return reading ? adapt(reading.startsWith("<en>") ? reading : `<en>${reading}`, part) : null;
      };
      if (parts.length > 1) {
        const readings = parts.map(
          (part) => ACRONYM.test(part) ? spell(part) : english(part) ?? joined(part) ?? untagged(part)
        );
        return readings.every((reading) => reading !== null) ? readings.join(" ") : null;
      }
      return joined(word);
      function joined(part) {
        const text = part.toLowerCase();
        if (!/^[a-z]{6,24}$/u.test(text)) return null;
        const best = [[]];
        for (let end = 3; end <= text.length; end++) {
          best[end] = null;
          for (let start = 0; start <= end - 3; start++) {
            const before = best[start];
            if (before === null || before === void 0) continue;
            if (best[end] !== null && best[end].length <= before.length + 1) continue;
            const reading = english(text.slice(start, end));
            if (reading !== null) best[end] = [...before, reading];
          }
        }
        const found = best[text.length];
        return found && found.length > 1 ? found.join(" ") : null;
      }
    }
    var DIGIT_WORDS = ["kh\xF4ng", "m\u1ED9t", "hai", "ba", "b\u1ED1n", "n\u0103m", "s\xE1u", "b\u1EA3y", "t\xE1m", "ch\xEDn"];
    var SOUND_TAG = /\[[^\]\d]{1,30}\]/gu;
    var VERSION = /(?<=(?:(?<![\p{L}\p{M}\d])[A-Za-z0-9+#]*[A-Z][A-Za-z0-9+#]*|phiên bản|version|bản|(?<![\p{L}\p{M}])v)[\s-]?)(\d+)\.(\d{1,3})(?!\d|[.,]\d)/gu;
    function loosen(text) {
      return text.replace(/(\p{L})\+\+/gu, "$1 plus plus").replace(/(\p{L})#/gu, "$1 sharp").replace(/\d+(?:\.\d+){2,}/gu, (version) => version.split(".").join(" ch\u1EA5m ")).replace(/(\d),(?=\d{3}(?!\d))/gu, "$1").replace(/(\d)\s*\/\s*(?=\d)/gu, "$1 tr\xEAn ").replace(/(\d)\s*[-–]\s*(?=\d)/gu, "$1 \u0111\u1EBFn ").replace(/(\p{L})(?=\d)|(\d)(?=\p{L})/gu, "$1$2 ").replace(/(?<!\d):|:(?!\d)/gu, " ").replace(/[-_/\\@#~`*<>[\]{}|^$=+]/gu, " ");
    }
    function protectedReading(text) {
      const protectedWords = [];
      const protectedText = text.replace(/\b[a-z]*[fjwz][a-z]*\b/giu, (word) => {
        protectedWords.push(word);
        return String.fromCharCode(57344 + protectedWords.length - 1);
      });
      const normalized = normalizeVietnameseSpeech(protectedText);
      return normalized.replace(
        /[\ue000-\uefff]/gu,
        (marker) => protectedWords[marker.charCodeAt(0) - 57344] ?? marker
      );
    }
    function normalizeKokoroText(text) {
      if (!text.trim() || text.length > 2e3)
        throw new Error("Use 1\u20132000 characters for Kokoro speech.");
      text = text.replace(SOUND_TAG, " ").trim() || ".";
      text = text.replace(VERSION, "$1 ch\u1EA5m $2");
      try {
        return protectedReading(text);
      } catch {
      }
      const loose = loosen(text);
      try {
        return protectedReading(loose);
      } catch {
        return loose.replace(/\d/gu, (digit) => ` ${DIGIT_WORDS[Number(digit)]} `).replace(/[^\p{L}\p{M}\s.,!?;]/gu, " ").replace(/\s+/gu, " ").trim();
      }
    }
    function adapt(raw, source) {
      const english = raw.startsWith("<en>");
      let phones = raw.replace(/<\/?en>/gu, "").replace(/tʃ/gu, "\u02A7").replace(/dʒ/gu, "\u02A4").replace(/t̪/gu, "t").replace(/ɗ/gu, "d").replace(/ʐ/gu, "\u0292").replace(/e-/gu, "\xE6").replace(/[\u032a\u0329]/gu, "");
      if (!english) {
        phones = phones.replace(/[1-7ɜ]/gu, (tone) => TONES[tone] ?? tone);
        const word = source.toLowerCase();
        if (word.startsWith("th")) phones = phones.replace("t", "\u03B8");
        else if (word.startsWith("tr")) phones = phones.replace("\u02A7", "\u0288\u0282");
        else if (word.startsWith("gi")) phones = phones.replace("z", "\u029D");
        else if (/^s(?![chklmnptw])/u.test(word)) phones = phones.replace("s", "\u0282");
      }
      return phones;
    }
    function phonemizeChunks(text, dictionary, vocab) {
      const normalized = normalizeKokoroText(text), warnings = [], chunks = [];
      let words = [], raws = [];
      const length = (items) => Array.from(items.join(" ")).length;
      const flush = (count = words.length) => {
        const phonemes = raws.slice(0, count).join(" ").trim();
        const text2 = words.slice(0, count).join(" ");
        words = words.slice(count);
        raws = raws.slice(count);
        if (!phonemes) return;
        chunks.push({
          text: text2,
          phonemes,
          tokens: [
            0,
            ...Array.from(phonemes, (char) => {
              const id = vocab[char];
              if (id === void 0)
                throw new Error(`Unsupported phoneme ${JSON.stringify(char)}. No text was discarded.`);
              return id;
            }),
            0
          ]
        });
      };
      const split = () => {
        for (const boundary of [/[.!?]$/u, /[,;:]$/u])
          for (let index = words.length - 1; index > 0; index--)
            if (boundary.test(words[index - 1] ?? "")) return index;
        return words.length;
      };
      for (const token of normalized.match(/[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*|[^\s\p{L}\p{M}]/gu) ?? []) {
        let raw;
        if (/^\p{L}/u.test(token)) {
          const acronym = ACRONYM.test(token) && token.length <= 5;
          const known = PRONUNCIATIONS[token.toLowerCase()] ?? dictionary.lookup(token, acronym);
          const compound = known || acronym ? null : compoundReading(token, dictionary);
          if (acronym && !known?.startsWith("<en>") || SPELLED.has(token.toLowerCase()))
            raw = Array.from(token.toLowerCase(), (char) => LETTERS[char] ?? "").join(" ");
          else if (known) raw = adapt(known, token);
          else if (compound !== null) raw = compound;
          else {
            warnings.push(`Spelled out-of-dictionary token: ${token}`);
            raw = Array.from(token.toLowerCase(), (char) => LETTERS[char] ?? "").filter(Boolean).join(" ");
            if (!raw) {
              warnings.push(`Unpronounceable token left out: ${token}`);
              continue;
            }
          }
        } else if (/^[.,!?;:—…"()“”]$/u.test(token)) raw = token;
        else {
          warnings.push(`Symbol left out: ${token}`);
          continue;
        }
        if (Array.from(raw).length > 480) throw new Error("One token exceeds the model context.");
        while (words.length > 0 && length([...raws, raw]) > 480) flush(split());
        words.push(token);
        raws.push(raw);
      }
      flush();
      if (!chunks.length) {
        words.push(".");
        raws.push(".");
        flush();
      }
      return { normalized, chunks, warnings };
    }
    return __toCommonJS(entry_exports);
  })();
  // ==== KOKORO FRONTEND (hết) ====
  const VietHoa = (() => {
    const CS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    function ba(n, day) {   // 0–999; day = có nhóm đứng trước (đọc đủ "không trăm", "linh")
      const t = Math.floor(n / 100), c = Math.floor(n / 10) % 10, d = n % 10, o = [];
      if (t || day) o.push(CS[t], 'trăm');
      if (c === 0) { if (d && (t || day)) o.push('linh'); }
      else if (c === 1) o.push('mười');
      else o.push(CS[c], 'mươi');
      if (d) o.push(d === 1 && c >= 2 ? 'mốt' : d === 5 && c >= 1 ? 'lăm' : d === 4 && c >= 2 ? 'tư' : CS[d]);
      return o.join(' ');
    }
    function so(s) {   // chuỗi chữ số → chữ
      s = String(s).replace(/^0+(?=\d)/, '');
      if (s.length > 15) return s.split('').map(x => CS[+x]).join(' ');
      let n = Number(s);
      if (n === 0) return 'không';
      const DV = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ'], nhom = [];
      while (n > 0) { nhom.push(n % 1000); n = Math.floor(n / 1000); }
      const o = [];
      for (let i = nhom.length - 1; i >= 0; i--) {
        if (!nhom[i]) continue;
        o.push(ba(nhom[i], i < nhom.length - 1));
        if (DV[i]) o.push(DV[i]);
      }
      return o.join(' ');
    }
    const thapPhan = (a, b) => so(a) + ' phẩy ' + (b.length <= 2 ? so(b) : b.split('').map(x => CS[+x]).join(' '));
    const DON_VI = { cm: 'xăng ti mét', mm: 'mi li mét', km: 'ki lô mét', m: 'mét', kg: 'ki lô gam', mg: 'mi li gam', g: 'gam', ml: 'mi li lít', l: 'lít' };
    // Bỏ chữ Hán, đổi đơn vị đo sau con số thành chữ (cm, kg… không thì bị đánh vần kiểu Anh)
    const lamNhe = text => text
      .replace(/[\p{Script=Han}\u3000-\u303F\u3400-\u4DBF\uFF01-\uFF60]+/gu, ' ')
      .replace(/[(\uFF08]\s*[)\uFF09]/g, ' ')
      .replace(/(\d)\s*(cm|mm|km|kg|mg|ml|m|g|l)(?![\p{L}\p{N}])/gu, (x, d, u) => d + ' ' + DON_VI[u])
      .replace(/[ \t]+/g, ' ').trim();
    function lam(text) {
      return lamNhe(text)
        .replace(/[\p{Script=Han}　-〿㐀-䶿！-｠]+/gu, ' ')   // chữ Hán và dấu câu Trung
        .replace(/[(（]\s*[)）]/g, ' ')
        .replace(/\b(\d{1,2}):(\d{2})\b/g, (m, h, p) => so(h) + ' giờ' + (+p ? ' ' + so(p) : ''))
        .replace(/(ngày\s+)?\bD(\d+)\b/g, (m, g, n) => 'ngày ' + so(n))
        .replace(/(\d{1,3}(?:\.\d{3})+)(?![.,]?\d)/g, m => m.replace(/\./g, ''))    // 1.000.000
        .replace(/(\d+)[.,](\d+)\s*%/g, (m, a, b) => thapPhan(a, b) + ' phần trăm')
        .replace(/(\d+)\s*%/g, (m, a) => so(a) + ' phần trăm')
        .replace(/(\d+)\s*\/\s*(\d+)/g, (m, a, b) => so(a) + ' trên ' + so(b))
        .replace(/(\d+),(\d+)/g, (m, a, b) => thapPhan(a, b))
        .replace(/(\d+)\.(\d+)/g, (m, a, b) => thapPhan(a, b))
        .replace(/[×x](?=\d)/g, ' ')
        .replace(/(\d+)\s*-\s*(\d+)/g, (m, a, b) => so(a) + ' đến ' + so(b))
        .replace(/\d+/g, m => ' ' + so(m) + ' ')
        .replace(/&/g, ' và ').replace(/\+/g, ' cộng ').replace(/~/g, ' khoảng ')
        .replace(/[ \t]+/g, ' ').replace(/ ([,.!?;:])/g, '$1').trim();
    }
    return { so, lam, lamNhe };
  })();

  // ---- giọng AI chạy ngay trên máy: tải model một lần về trình duyệt, sau đó đọc không cần mạng
  //   Đức Duy / Diễm Trinh: Kokoro-Vietnamese-Lite (đọc qua phiên âm tiếng Việt, nhẹ, nhanh)
  //   Hoàng Nam: KorvaTTS (nặng, chậm hơn, đôi khi đọc từ không dấu như tiếng Anh)
  const GIONG_AI = { ducduy: { ten: 'Đức Duy', loai: 'kokoro', voice: 1 }, diemtrinh: { ten: 'Diễm Trinh', loai: 'kokoro', voice: 0 }, hoangnam: { ten: 'Hoàng Nam', loai: 'korva' } };
  const ORT_WASM = ['https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/ort-wasm-simd.jsep.wasm'];
  const KV_HF = 'https://huggingface.co/dogenthq/KorvaTTS/resolve/main/';
  const KK_HF = 'https://huggingface.co/loanhviet/Kokoro-Vietnamese-Lite/resolve/main/';
  const MAY_AI = {
    korva: { ten: 'Hoàng Nam', ban: 'hoang_nam-1/', tep: [
      ['chung/wasm-jsep', ORT_WASM, 'bin'],
      ['tts.json', [KV_HF + 'onnx/tts.json'], 'text'],
      ['unicode_indexer.json', [KV_HF + 'onnx/unicode_indexer.json'], 'text'],
      ['giong.json', [KV_HF + 'voice_styles/hoang_nam.json'], 'text'],
      ['duration_predictor.onnx', [KV_HF + 'onnx/duration_predictor.onnx'], 'bin'],
      ['text_encoder.onnx', [KV_HF + 'onnx/text_encoder.onnx'], 'bin'],
      ['vector_estimator.onnx', [KV_HF + 'onnx/vector_estimator.onnx'], 'bin'],
      ['vocoder.onnx', [KV_HF + 'onnx/vocoder.onnx'], 'bin'],
    ], dungLuong: 'vài trăm MB' },
    kokoro: { ten: 'Kokoro', ban: 'kokoro-lite-1/', tep: [
      ['chung/wasm-jsep', ORT_WASM, 'bin'],
      ['model.onnx', [KK_HF + 'kokoro_vi_lite.onnx', KK_HF + 'onnx/kokoro_vi_lite.onnx', KK_HF + 'paradee_int8.onnx', KK_HF + 'model.onnx'], 'bin'],
      ['config.json', [KK_HF + 'config.json', 'https://huggingface.co/contextboxai/Kokoro-Vietnamese/resolve/main/config.json'], 'text'],
      ['sea_g2p.bin', ['https://raw.githubusercontent.com/pnnbao97/sea-g2p/e825173f235d08ea19315b2b279fb11153b44cea/python/sea_g2p/sea_g2p.bin'], 'bin'],
    ], dungLuong: 'khoảng 90 MB' },
  };
  const trangMoi = () => ({ trang: 'chua', may: null, hua: null, loi: '', tienDo: null, daBaoLoi: false, buoc: 8, rtf: 0, daBaoCham: false });
  const ttAI = { korva: trangMoi(), kokoro: trangMoi() };
  const KV_KHUC = 150;   // khúc ngắn thì máy yếu tạo kịp hơn
  let kvPhat = null, phien = 0, ctxAm = null, ortHua = null;
  const giongDangChon = () => GIONG_AI[cfg.giongAI] || null;
  const ttCua = g => g ? ttAI[g.loai] : null;
  // ScriptCat đưa cho script một hàm fetch gọi trần sẽ lỗi "Illegal invocation": luôn gọi qua đúng cửa sổ.
  const cuaSo = (document && document.defaultView) || window;
  const fetchGoc = (url, opt) => cuaSo.fetch(url, opt);
  const KV_WASM_URL = 'https://dp-korva.invalid/ort-wasm-simd.wasm';   // địa chỉ giả: file wasm đưa thẳng từ bộ nhớ, không qua mạng
  function moKho() {
    return new Promise((ok, loi) => {
      const r = indexedDB.open('dp-korva', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('tep');
      r.onsuccess = () => ok(r.result); r.onerror = () => loi(r.error || new Error('không mở được bộ nhớ'));
    });
  }
  const khoaTep = (m, ten) => ten.startsWith('chung/') ? ten : m.ban + ten;
  const layTep = (db, k) => new Promise((ok, loi) => { const q = db.transaction('tep').objectStore('tep').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => loi(q.error); });
  const xoaTep = (db, k) => new Promise(ok => { try { const t = db.transaction('tep', 'readwrite'); t.objectStore('tep').delete(k); t.oncomplete = () => ok(); t.onerror = () => ok(); } catch (e) { ok(); } });
  const catTep = (db, k, v) => new Promise((ok, loi) => { const t = db.transaction('tep', 'readwrite'); t.objectStore('tep').put(v, k); t.oncomplete = () => ok(); t.onerror = () => loi(t.error || new Error('hết chỗ lưu')); t.onabort = () => loi(t.error || new Error('hết chỗ lưu')); });
  async function taiMot(url, kieu, tienDo) {
    try {   // Hugging Face, GitHub và jsDelivr cho tải thẳng từ trang
      const r = await fetchGoc(url, { credentials: 'omit' });
      if (r.status === 404) { const e = new Error('HTTP 404'); e.khongCo = true; throw e; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      if (kieu === 'text') return await r.text();
      const tong = Number(r.headers.get('content-length')) || 0;
      if (!r.body || !r.body.getReader) return await r.arrayBuffer();
      const doc = r.body.getReader(), manh = []; let co = 0;
      for (;;) { const { done, value } = await doc.read(); if (done) break; manh.push(value); co += value.length; tienDo(co, tong); }
      return await new Blob(manh).arrayBuffer();
    } catch (e) {   // trang chặn thì nhờ trình quản lý script tải hộ
      if (e.khongCo || typeof GM_xmlhttpRequest !== 'function') throw e;
      return await new Promise((ok, loi) => {
        try {
          GM_xmlhttpRequest({ method: 'GET', url, responseType: kieu === 'text' ? 'text' : 'arraybuffer',
            onprogress: p => tienDo(p.loaded || 0, p.total || 0),
            onload: r => { if (r.status === 404) { const e2 = new Error('HTTP 404'); e2.khongCo = true; return loi(e2); } (r.status === 200 && (kieu === 'text' ? typeof r.responseText === 'string' : r.response)) ? ok(kieu === 'text' ? r.responseText : r.response) : loi(new Error('HTTP ' + r.status)); },
            onerror: () => loi(new Error('lỗi mạng')), ontimeout: () => loi(new Error('quá giờ')) });
        } catch (e2) { loi(e2); }
      });
    }
  }
  async function taiVe(urls, kieu, tienDo) {   // thử lần lượt các địa chỉ, chỗ nào không có file thì sang chỗ sau
    let loiCuoi = null;
    for (const u of urls) { try { return await taiMot(u, kieu, tienDo); } catch (e) { loiCuoi = e; if (!e.khongCo) throw e; } }
    throw loiCuoi || new Error('không tải được');
  }
  async function daTaiDu(m) {
    try { const db = await moKho(); for (const [ten] of m.tep) if ((await layTep(db, khoaTep(m, ten))) == null) { db.close(); return false; } db.close(); return true; } catch (e) { return false; }
  }
  // Khởi động thư viện ONNX một lần: nó tự gọi fetch lấy file wasm, nên thay tạm fetch để trả file từ bộ nhớ.
  function khoiDongOrt(wasmBuf, taoThu) {
    if (ortHua) return ortHua.then(() => taoThu());
    ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true; ort.env.wasm.proxy = false;
    ort.env.wasm.wasmPaths = { 'ort-wasm-simd.jsep.wasm': KV_WASM_URL, 'ort-wasm-simd.wasm': KV_WASM_URL, 'ort-wasm.wasm': KV_WASM_URL };
    const thay = (url, opt) => String(url) === KV_WASM_URL ? Promise.resolve(new Response(wasmBuf, { headers: { 'Content-Type': 'application/wasm' } })) : fetchGoc(url, opt);
    const noiThay = [window, typeof globalThis !== 'undefined' ? globalThis : null, typeof self !== 'undefined' ? self : null].filter((x, i, a) => x && a.indexOf(x) === i);
    const cu = noiThay.map(o => { const d = Object.getOwnPropertyDescriptor(o, 'fetch'); try { o.fetch = thay; } catch (e) {} return d; });
    const p = (async () => { try { return await taoThu(); } finally { noiThay.forEach((o, i) => { try { if (cu[i]) Object.defineProperty(o, 'fetch', cu[i]); else delete o.fetch; } catch (e) {} }); } })();
    ortHua = p.then(() => true, () => { ortHua = null; });
    return p;
  }
  async function taoKorva(tep, st) {
    let may = null;
    // Có card đồ hoạ (WebGPU) thì thử trước, nhanh hơn CPU nhiều; hỏng thì về CPU và nhớ để lần sau khỏi thử.
    if (typeof navigator !== 'undefined' && navigator.gpu && !doc('korvakhonggpu', false)) {
      try { may = await Korva.May.tao(tep, { ep: ['webgpu'] }); await may.doc1('Xin chào.', 2, 1.05); }
      catch (e) { may = null; ghi('korvakhonggpu', true); }
    }
    if (!may) { may = await Korva.May.tao(tep, { ep: ['wasm'] }); await may.doc1('Xin chào.', 2, 1.05); }
    const daHoc = Number(doc('korvabuoc', 0));
    if (daHoc >= 2 && daHoc <= 16) st.buoc = daHoc;   // dùng luôn số bước đã tự chỉnh lúc đọc thật, khỏi đo lại cho nạp nhanh
    else {   // lần đầu: đo bằng một câu dài cỡ thật để chọn số bước (nhiều bước thì hay hơn nhưng chậm hơn)
      const t0 = performance.now(), w = await may.doc1('Trời đã về chiều, gió thổi qua sân, hắn đặt chén trà xuống bàn rồi khẽ cười với người bên cạnh.', 4, 1.05);
      const rtf4 = (performance.now() - t0) / 1000 / Math.max(0.5, w.length / may.sr);
      st.buoc = Math.max(2, Math.min(16, Math.floor(0.5 * 4 / Math.max(rtf4, 1e-3))));
      st.rtf = rtf4 * st.buoc / 4;
    }
    return may;
  }
  async function taoKokoro(tep) {
    const sess = await ort.InferenceSession.create(tep['model.onnx'], { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: false, enableMemPattern: false });
    let vocab = null; try { vocab = JSON.parse(tep['config.json']).vocab; } catch (e) {}
    if (!vocab) throw new Error('file config.json không có bảng âm');
    const dict = new KokoroFE.SeaDictionary(tep['sea_g2p.bin']);
    const may = { sess, vocab, dict, sr: 24000, ep: 'wasm' };
    await docKokoro(may, 'Xin chào.', 1, 1);   // chạy nháp
    return may;
  }
  function napAI(loai) {
    const st = ttAI[loai], m = MAY_AI[loai];
    if (st.hua) return st.hua;
    st.trang = 'dangtai'; st.loi = '';
    st.hua = (async () => {
      if (typeof ort === 'undefined') throw new Error('chưa nạp được thư viện ONNX');
      if (!window.indexedDB) throw new Error('trình duyệt không cho lưu file');
      const db = await moKho(), tep = {};
      for (let i = 0; i < m.tep.length; i++) {
        const [ten, urls, kieu] = m.tep[i], k = khoaTep(m, ten);
        let v = await layTep(db, k);
        if (v == null) {
          st.tienDo = { i: i + 1, n: m.tep.length, pt: 0 };
          v = await taiVe(urls, kieu, (a, b) => { st.tienDo = { i: i + 1, n: m.tep.length, pt: b ? Math.min(99, Math.round(a * 100 / b)) : 0, mb: Math.round(a / 1048576) }; });
          await catTep(db, k, v);
        }
        tep[ten] = kieu === 'bin' ? new Uint8Array(v) : v;
      }
      await xoaTep(db, 'hoang_nam-1/wasm'); await xoaTep(db, 'hoang_nam-1/wasm-jsep');   // file wasm cũ của bản 1.9.x
      db.close();
      st.tienDo = { khoi: true };
      const wasmBuf = tep['chung/wasm-jsep']; tep['chung/wasm-jsep'] = null;
      const may = await khoiDongOrt(wasmBuf, () => loai === 'korva' ? taoKorva(tep, st) : taoKokoro(tep));
      for (const k of Object.keys(tep)) tep[k] = null;   // nhả bộ nhớ của file gốc
      st.may = may; st.trang = 'san'; st.tienDo = null;
    })().catch(e => { st.trang = 'hong'; st.loi = String((e && e.message) || e).slice(0, 160); st.tienDo = null; throw e; });
    st.hua.catch(() => {});
    return st.hua;
  }
  function chuTrangAI() {
    const g = giongDangChon();
    if (!g) return 'Đang đọc bằng giọng của máy.';
    const st = ttCua(g), m = MAY_AI[g.loai];
    if (st.trang === 'san') return g.ten + ': sẵn sàng' + (g.loai === 'korva' ? ' (' + (st.may && st.may.ep === 'webgpu' ? 'card đồ hoạ' : 'CPU') + ', ' + st.buoc + ' bước' : ' (CPU') + (st.rtf ? ', tạo ' + st.rtf.toFixed(1).replace('.', ',') + ' giây cho 1 giây tiếng' : '') + ').';
    if (st.trang === 'hong') return g.ten + ': lỗi: ' + st.loi + '. Tải lại trang để thử lại.';
    if (st.trang === 'dangtai') { const t = st.tienDo; return g.ten + ': ' + (!t ? 'đang chuẩn bị…' : t.khoi ? 'đang khởi động model…' : 'đang tải file ' + t.i + '/' + t.n + (t.pt ? ': ' + t.pt + '%' : t.mb ? ': ' + t.mb + ' MB' : '') + ' (chỉ tải lần đầu).'); }
    return g.ten + ': chưa tải. Bấm 🔊 lần đầu sẽ tự tải (' + m.dungLuong + ', nên dùng wifi).';
  }
  function catLang(w, sr, dau) {   // Kokoro thêm khoảng 0,2 giây lặng ở hai đầu: cắt bớt, chừa 0,05 giây
    const bo = Math.round((dau - 0.05) * sr);
    return w.length > 2 * bo + sr * 0.1 ? w.subarray(bo, w.length - bo) : w;
  }
  async function docKokoro(may, text, voice, toc) {
    const r = KokoroFE.phonemizeChunks(text, may.dict, may.vocab), phan = [];
    for (const c of r.chunks) {
      const ids = BigInt64Array.from([0, ...c.tokens, 0], BigInt), vao = {};
      const co = { input_ids: new ort.Tensor('int64', ids, [1, ids.length]), speed: new ort.Tensor('float32', Float32Array.of(toc), [1]), voice: new ort.Tensor('int64', BigInt64Array.of(BigInt(voice)), [1]) };
      for (const n of may.sess.inputNames) if (co[n]) vao[n] = co[n];
      const ra = await may.sess.run(vao);
      phan.push(catLang((ra.waveform || ra[may.sess.outputNames[0]]).data, may.sr, 0.2));
    }
    const n = phan.reduce((a, p) => a + p.length, 0), w = new Float32Array(n); let o = 0;
    for (const p of phan) { w.set(p, o); o += p.length; }
    return w;
  }
  function phatMau(mau, sr, imLang) {
    return new Promise(ok => {
      const buf = ctxAm.createBuffer(1, Math.max(1, mau.length + Math.round(imLang * sr)), sr);
      buf.getChannelData(0).set(mau);
      const s = ctxAm.createBufferSource(); s.buffer = buf; s.connect(ctxAm.destination);
      if (kvPhat) kvPhat.nguon = s;
      s.onended = () => ok(); s.start();
    });
  }
  // Hoàng Nam: tạo tiếng chậm hơn đọc thì giảm số bước, dư sức thì tăng lại; nhớ cho lần sau.
  function chinhBuoc(st, tg, dai) {
    if (dai < 0.8) return;
    const rtf = tg / dai; st.rtf = rtf;
    if (rtf > 1.1 && st.buoc <= 2 && !st.daBaoCham) { st.daBaoCham = true; baoNhanh('Máy tạo giọng Hoàng Nam không kịp tốc độ đọc nên sẽ có quãng ngừng. Có thể đổi giọng khác trong ⚙.'); }
    if (rtf <= 0.75 && rtf >= 0.3) return;
    const moi = Math.max(2, Math.min(16, Math.round(st.buoc * 0.5 / rtf)));
    if (moi !== st.buoc) { st.buoc = moi; ghi('korvabuoc', moi); }
  }
  // Trả 'xong' khi đọc hết, 'dung' khi người chơi dừng, false khi lỗi.
  async function docAI(g, text) {
    const so = ++phien, st = ttCua(g), may = st.may;
    try {
      ctxAm = ctxAm || new (window.AudioContext || window.webkitAudioContext)();
      if (ctxAm.state === 'suspended') ctxAm.resume();   // gọi ngay lúc bấm thì trình duyệt mới cho phát tiếng
    } catch (e) { st.loi = 'không phát được âm thanh'; return false; }
    const toc = Math.min(2, Math.max(0.5, cfg.tocDo)), khuc = [];
    const sach = g.loai === 'korva' ? VietHoa.lam(text) : VietHoa.lamNhe(text);
    Korva.chiaKhuc(sach, KV_KHUC).forEach((k, i) => {
      if (i === 0 && k.length > 110) { const nho = Korva.chiaKhuc(k, 90); nho.forEach((x, j) => khuc.push({ t: x, nghi: j < nho.length - 1 ? 0.08 : 0.3 })); }   // khúc đầu ngắn để bắt đầu đọc sớm
      else khuc.push({ t: k, nghi: 0.3 });
    });
    if (!khuc.length) return 'xong';
    khuc[khuc.length - 1].nghi = 0;
    const tao = async k => {
      const t0 = performance.now();
      const w = g.loai === 'korva' ? await may.doc1(k.t, st.buoc, toc) : await docKokoro(may, k.t, g.voice, toc);
      const tg = (performance.now() - t0) / 1000, dai = w.length / may.sr;
      if (g.loai === 'korva') chinhBuoc(st, tg, dai); else if (dai > 0.8) st.rtf = tg / dai;
      return w;
    };
    try {
      let sau = tao(khuc[0]);
      for (let i = 0; i < khuc.length; i++) {
        const mau = await sau;
        if (so !== phien) return 'dung';
        const dangPhat = phatMau(mau, may.sr, khuc[i].nghi);
        if (i + 1 < khuc.length) { await new Promise(r => setTimeout(r, 30)); sau = tao(khuc[i + 1]); sau.catch(() => {}); }   // tạo khúc sau trong lúc đọc khúc này
        await dangPhat;
        if (so !== phien) return 'dung';
      }
      kvPhat = null; dangDoc = false; hang = []; viTri = 0; capNhatNut();
      return 'xong';
    } catch (e) {
      if (so !== phien) return 'dung';
      st.loi = String((e && e.message) || e).slice(0, 160);
      return false;
    }
  }
  // Model của giọng đang chọn đã nằm sẵn trong máy thì khởi động ngầm ngay khi mở trang, để lần bấm 🔊 đầu tiên đọc luôn.
  function napNgamNeuCo() { const g = giongDangChon(); if (!g || !cfg.doc) return; const st = ttCua(g); if (st.trang === 'chua') daTaiDu(MAY_AI[g.loai]).then(du => { if (du && st.trang === 'chua') napAI(g.loai); }); }
  setTimeout(napNgamNeuCo, 1500);

  let oBao = null, henBao = 0;
  function baoNhanh(chu) {
    if (!oBao) {
      oBao = document.createElement('div');
      oBao.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:190px;z-index:2147482990;max-width:80vw;padding:8px 14px;border-radius:16px;background:rgba(28,28,30,.95);color:#fff;font:13px/1.4 system-ui,sans-serif;pointer-events:none;';
      document.body.appendChild(oBao);
    }
    oBao.textContent = chu; oBao.style.display = '';
    clearTimeout(henBao); henBao = setTimeout(() => { if (oBao) oBao.style.display = 'none'; }, 3500);
  }
  // Đang chờ chọn đoạn: chạm vào đoạn nào trong lượt của GM thì đọc từ đoạn đó tới hết lượt.
  document.addEventListener('click', e => {
    if (!choChon || !cfg.doc) return;
    const t = e.target;
    if (!t || !t.closest || (khung && khung.contains(t)) || (lopNut && lopNut.contains(t)) || (bang && bang.contains(t))) return;
    const luot = t.closest('ms-chat-turn');
    if (!luot || !laModel(luot) || t.closest(BO_QUA)) return;
    e.preventDefault(); e.stopPropagation();
    choChon = false;
    batDauDoc(luot, t.closest(KHOI) || t);
    capNhatNut();
  }, true);

  // Mỗi lượt của GM một nút 🔊 riêng, đặt ở lớp nổi phía trên chứ không nhét vào tin nhắn.
  let lopNut = null;
  const nutCuaLuot = new Map();
  const nutBanCuaLuot = new Map();
  function capNhatNutLuot() {
    const coDoc = !!tts && cfg.doc;
    if (!coDoc && !cfg.banCu) { if (lopNut) lopNut.style.display = 'none'; return; }
    if (!lopNut) {
      lopNut = document.createElement('div');
      lopNut.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147482980;';
      document.body.appendChild(lopNut);
    }
    lopNut.style.display = '';
    const cao = window.innerHeight || 800, thay = new Set();
    // nút của từng lượt nằm cùng lề trái với cột nút, không chui lên đè cột nút
    let cotTrai = 4, sanTren = 64;
    try { const kr = khung && khung.getBoundingClientRect(); if (kr && kr.width > 0) { cotTrai = Math.round(kr.left); sanTren = Math.round(kr.bottom) + 6; } } catch (e) {}
    for (const t of cacLuot()) {
      const r = t.getBoundingClientRect();
      if (r.height <= 0 || r.bottom < sanTren + 30 || r.top > cao - 40) continue;
      let b = nutCuaLuot.get(t);
      if (!b) {
        b = document.createElement('button');
        b.type = 'button'; b.textContent = '🔊'; b.title = 'Đọc lượt này';
        b.style.cssText = 'position:fixed;width:24px;height:24px;border-radius:50%;border:1px solid rgba(128,128,128,.5);background:rgba(40,40,40,.7);color:#fff;font-size:11px;line-height:1;cursor:pointer;opacity:.65;padding:0;';
        b.addEventListener('click', () => { dungDoc(); batDauDoc(t); });
        nutCuaLuot.set(t, b); lopNut.appendChild(b);
      }
      const tren = Math.min(Math.max(r.top + 4, sanTren), r.bottom - 28);   // lượt dài thì nút bám ngay dưới cột nút
      b.style.top = tren + 'px';
      b.style.left = (cotTrai + 2) + 'px';
      b.style.display = coDoc ? '' : 'none';
      thay.add(t);
      // nút xem bản cũ, chỉ hiện khi lượt này có bản cũ
      const soBan = cfg.banCu ? banCuCuaLuot(t).length : 0;
      let c = nutBanCuaLuot.get(t);
      if (soBan && !c) {
        c = document.createElement('button');
        c.type = 'button'; c.title = 'Xem các bản đã gen trước của lượt này';
        c.style.cssText = 'position:fixed;height:22px;min-width:28px;border-radius:11px;border:1px solid rgba(128,128,128,.5);background:rgba(40,40,40,.7);color:#fff;font-size:11px;line-height:1;cursor:pointer;opacity:.75;padding:0 4px;';
        c.addEventListener('click', () => moKhungBan(t));
        nutBanCuaLuot.set(t, c); lopNut.appendChild(c);
      }
      if (c) {
        if (c.textContent !== '↶' + soBan) c.textContent = '↶' + soBan;   // chỉ ghi khi đổi, để không tự gây quét lại
        c.style.top = (tren + 27) + 'px'; c.style.left = cotTrai + 'px';
        c.style.display = soBan ? '' : 'none';
      }
    }
    for (const [t, c] of nutBanCuaLuot) { if (!thay.has(t)) { if (!t.isConnected) { c.remove(); nutBanCuaLuot.delete(t); } else c.style.display = 'none'; } }
    for (const [t, b] of nutCuaLuot) {
      if (thay.has(t)) continue;
      if (!t.isConnected) { b.remove(); nutCuaLuot.delete(t); } else b.style.display = 'none';
    }
  }
  let choVe = false;
  const capNhatNhanh = () => { if (choVe) return; choVe = true; requestAnimationFrame(() => { choVe = false; try { capNhatNutLuot(); } catch (e) {} try { veNutLuotCu(); } catch (e) {} }); };
  document.addEventListener('scroll', capNhatNhanh, { capture: true, passive: true });
  window.addEventListener('resize', capNhatNhanh, { passive: true });

  // Nút gọi extension Ký ức (nếu có cài): bấm hộ nút gốc của nó, và ẩn nút gốc cho gọn.
  const nutKyUcGoc = () => { try { const h = document.getElementById('dp-memory-panel'); return h && h.shadowRoot ? h.shadowRoot.getElementById('toggle') : null; } catch (e) { return null; } };
  function kyUcDangMo() {
    try {
      const h = document.getElementById('dp-memory-panel'), goc = nutKyUcGoc();
      if (!h || !goc) return false;
      const panel = h.shadowRoot.getElementById('panel');
      return /đang/i.test(goc.textContent || '') || !!(panel && !panel.hidden);
    } catch (e) { return false; }
  }
  function datKyUcBan(ban) {
    if (ban === kyUcBan) return;
    kyUcBan = ban;
    try { capNhatLuotCu(); capNhatCss(); } catch (e) {}
  }
  function capNhatKyUc() {
    datKyUcBan(kyUcDangMo());
    if (kyUcBan && soDaGo && !daBaoKU) { daBaoKU = true; baoNhanh('Trang đang gỡ ' + soDaGo + ' lượt cũ nên Ký ức không đọc được chúng. Đóng Ký ức, bấm 🧠 trên cột nút để tải lại đầy đủ rồi mở.'); }
    if (!nutKyUc) return;
    const goc = nutKyUcGoc();
    if (!goc) { nutKyUc.style.display = 'none'; return; }
    const chu = (goc.textContent || '').trim();
    nutKyUc.style.display = '';
    const hinh = /đang/i.test(chu) ? '⏳' : /cần xem/i.test(chu) ? '❗' : '🧠';
    if (nutKyUc.textContent !== hinh) nutKyUc.textContent = hinh;   // chỉ ghi khi đổi, để không tự gây quét lại liên tục
    nutKyUc.title = chu || 'Ký ức chuyển chat';
    if (goc.style.display !== 'none') goc.style.display = 'none';
  }

  // ---- nút nổi: ⚙ cài đặt, 🔊 đọc, ⏹ dừng; và bảng cài đặt để tự đổi màu
  let bang = null;
  const KIEU_NUT = 'width:28px;height:28px;padding:0;border-radius:50%;border:1px solid rgba(128,128,128,.5);background:rgba(40,40,40,.75);color:#fff;font-size:13px;line-height:1;cursor:pointer;opacity:.8;';
  function taoNut(chu, tieuDe, ham) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = chu; b.title = tieuDe;
    b.style.cssText = KIEU_NUT;
    b.addEventListener('click', ham);
    khung.appendChild(b);
    return b;
  }
  function dongBang() { if (bang) { bang.remove(); bang = null; } }
  function moBang() {
    if (bang) { dongBang(); return; }
    dongKhungNV();
    bang = document.createElement('div');
    bang.style.cssText = 'position:fixed;' + viTriDuoiThanh() + 'z-index:2147483000;width:230px;max-height:calc(100vh - 130px);overflow:auto;padding:10px 12px;border-radius:10px;background:rgba(28,28,30,.97);color:#fff;font:13px/1.5 system-ui,sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.5);';
    const dongCaiDat = (chu) => { const d = document.createElement('label'); d.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:5px 0;'; const sp = document.createElement('span'); sp.textContent = chu; d.appendChild(sp); bang.appendChild(d); return d; };
    const mauHienTai = () => cfg.mauRieng && /^#[0-9a-f]{6}$/i.test(cfg.mauRieng) ? cfg.mauRieng : (nenToi() ? BANG_MAU.toi : BANG_MAU.sang).thoai;

    const h1 = dongCaiDat('Màu lời thoại');
    const oMau = document.createElement('input'); oMau.type = 'color'; oMau.value = mauHienTai();
    oMau.style.cssText = 'width:44px;height:26px;padding:0;border:none;background:none;';
    oMau.addEventListener('input', () => { cfg.mauRieng = oMau.value; ghi('mau', cfg.mauRieng); henQuet(); });
    h1.appendChild(oMau);
    const macDinh = document.createElement('button'); macDinh.type = 'button'; macDinh.textContent = 'Về màu mặc định';
    macDinh.style.cssText = 'margin:0 0 6px;padding:2px 8px;border-radius:6px;border:1px solid rgba(128,128,128,.6);background:none;color:#fff;font-size:12px;cursor:pointer;';
    macDinh.addEventListener('click', () => { cfg.mauRieng = ''; ghi('mau', ''); oMau.value = mauHienTai(); henQuet(); });
    bang.appendChild(macDinh);

    const oSo = (chu, min, max, step, giaTri, khiDoi) => { const h = dongCaiDat(chu); const so = document.createElement('input'); so.type = 'number'; so.min = min; so.max = max; so.step = step; so.value = giaTri; so.inputMode = 'decimal';
      so.style.cssText = 'width:70px;padding:2px 4px;border-radius:4px;border:1px solid rgba(128,128,128,.6);background:#222;color:#fff;font-size:13px;';
      so.addEventListener('change', () => { const n = Number(String(so.value).replace(',', '.')); const v = Number.isFinite(n) && so.value !== '' ? Math.round(Math.min(max, Math.max(min, n)) * 100) / 100 : giaTri; so.value = v; giaTri = v; khiDoi(v); });
      h.appendChild(so); };
    oSo('Nửa sau từ: nhạt (0.3) – rõ (0.9)', 0.3, 0.9, 0.02, cfg.nhat, v => { cfg.nhat = v; ghi('nhat', v); henQuet(); });
    oSo('Tốc độ đọc (0.5 – 2)', 0.5, 2, 0.05, cfg.tocDo, v => { cfg.tocDo = v; ghi('tocdo', v); });

    const o = (chu, khoa, luu, sau) => { const h = dongCaiDat(chu); const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!cfg[khoa]; c.addEventListener('change', () => { cfg[khoa] = c.checked; ghi(luu, cfg[khoa]); if (sau) sau(); henQuet(); }); h.appendChild(c); };
    o('Tô màu lời thoại', 'mau', 'bat');
    o('Nhấn nửa đầu mỗi từ', 'nhan', 'nhan');
    o('Ẩn sổ GM và dòng số gieo', 'an', 'an', () => { if (!cfg.an) boAnSoGM(); });
    o('Kèm số gieo khi đánh nhau', 'gieo', 'gieo');
    o('Nút đọc thành tiếng', 'doc', 'doc', apDungNutDoc);
    o('Chạm tên để xem lại', 'ten', 'ten', dongKhungTen);
    o('Giữ bản cũ khi gen lại', 'banCu', 'bancu');
    o('Nút nhiệm vụ 📋', 'nv', 'nv', () => { if (nutNV) nutNV.style.display = cfg.nv ? '' : 'none'; if (!cfg.nv) dongKhungNV(); });
    o('Nhẹ máy: bỏ vẽ lượt ngoài màn hình', 'nhe', 'nhe');
    o('Gỡ lượt cũ khỏi trang', 'anCu', 'ancu', () => { if (!cfg.anCu && soDaGo) baoNhanh('Tải lại trang để thấy lại các lượt đã gỡ.'); });
    { const h = dongCaiDat('Số lượt giữ lại'); const so = document.createElement('input'); so.type = 'number'; so.min = 10; so.max = 1000; so.step = 1; so.value = cfg.giuLuot; so.inputMode = 'numeric';
      so.style.cssText = 'width:70px;padding:2px 4px;border-radius:4px;border:1px solid rgba(128,128,128,.6);background:#222;color:#fff;font-size:13px;';
      so.addEventListener('change', () => { const v = Math.min(1000, Math.max(10, Math.round(Number(so.value)) || cfg.giuLuot)); so.value = v; cfg.giuLuot = v; ghi('giuluot', v); henQuet(); });   // chỉ áp khi gõ xong (Enter hoặc chạm ra ngoài), để lúc đang gõ dở không gỡ nhầm
      h.appendChild(so); }
    o('Nâng giọng lời thoại (giọng máy)', 'nangGiong', 'nanggiong');
    const tinhAI = document.createElement('div'); tinhAI.style.cssText = 'font-size:11px;opacity:.75;margin:-2px 0 4px;';
    { const h = dongCaiDat('Giọng đọc'); const c = document.createElement('select');
      c.style.cssText = 'padding:2px 4px;border-radius:4px;border:1px solid rgba(128,128,128,.6);background:#222;color:#fff;font-size:13px;';
      for (const [v, t] of [['ducduy', 'Đức Duy (nam)'], ['diemtrinh', 'Diễm Trinh (nữ)'], ['hoangnam', 'Hoàng Nam (nam, nặng)'], ['may', 'Giọng của máy']]) { const op = document.createElement('option'); op.value = v; op.textContent = t; c.appendChild(op); }
      c.value = GIONG_AI[cfg.giongAI] ? cfg.giongAI : 'may';
      c.addEventListener('change', () => { dungDoc(); cfg.giongAI = c.value; ghi('giongai', c.value); tinhAI.textContent = chuTrangAI(); napNgamNeuCo(); });
      h.appendChild(c); }
    tinhAI.textContent = chuTrangAI(); bang.appendChild(tinhAI);
    document.body.appendChild(bang);
  }
  function dungKhung() {
    if (khung) return;
    khung = document.createElement('div');
    khung.style.cssText = 'position:fixed;left:4px;top:62px;z-index:2147482990;display:flex;flex-direction:column;gap:4px;';
    nutNV = taoNut('📋', 'Nhiệm vụ đang mở', moKhungNV);
    nutNV.style.display = cfg.nv ? '' : 'none';
    nutKyUc = taoNut('🧠', 'Ký ức chuyển chat', () => {
      if (soDaGo && !kyUcDangMo()) { taiLaiDayDu(true); return; }   // Ký ức cần đọc cả chat: tải lại đầy đủ rồi tự mở
      const goc = nutKyUcGoc(); if (goc) { datKyUcBan(true); goc.click(); }
    });
    nutKyUc.style.display = 'none';
    taoNut('⚙', 'Cài đặt hiển thị: màu chữ, độ nhạt, bật/tắt từng phần', moBang);
    if (tts) {
      nutDoc = taoNut('🔊', 'Đọc lượt đang xem / tạm dừng / đọc tiếp', bamDoc);
      nutDung = taoNut('⏹', 'Dừng đọc', dungDoc);
      nutDung.hidden = true;
    }
    document.body.appendChild(khung);
  }
  function apDungNutDoc() {
    dungKhung();
    if (nutDoc) nutDoc.style.display = cfg.doc ? '' : 'none';
    if (!cfg.doc) dungDoc();
    if (nutDung && !cfg.doc) nutDung.hidden = true;
    capNhatNhanh();
  }
  apDungNutDoc();
  setInterval(() => { try { capNhatKyUc(); } catch (e) {} }, 2000);
  try {
    if (sessionStorage.getItem(KHOA_MO_KU) === location.pathname) {
      sessionStorage.removeItem(KHOA_MO_KU);
      let truoc = -1, lan = 0;
      const cho = setInterval(() => {
        const n = document.querySelectorAll('ms-chat-turn').length, goc = nutKyUcGoc();
        if ((goc && n > 0 && n === truoc) || ++lan > 40) { clearInterval(cho); if (goc && !kyUcDangMo()) { datKyUcBan(true); goc.click(); } }
        truoc = n;
      }, 1500);
    }
  } catch (e) {} // trạng thái Ký ức nằm trong vùng riêng của nó, phải hỏi định kỳ
  if (tts && tts.addEventListener) tts.addEventListener('voiceschanged', () => {});
  window.addEventListener('beforeunload', () => { try { tts && tts.cancel(); } catch (e) {} });

  // ---- đổi phần chữ của một lượt thành markdown, để dán lại vào khung sửa của AI Studio
  const BO_MD = 'button,mat-icon,.mat-icon,svg,script,style,ms-thought-chunk,[data-thought],.thoughts-container';
  function sangMarkdown(goc) {
    const di = (n, trongPre) => {
      if (n.nodeType === 3) return trongPre ? n.nodeValue : n.nodeValue.replace(/\s+/g, ' ');
      if (n.nodeType !== 1 || n.matches(BO_MD)) return '';
      const the = n.tagName, con = () => Array.from(n.childNodes).map(c => di(c, trongPre)).join('');
      if (the === 'BR') return '\n';
      if (the === 'HR') return '\n\n---\n\n';
      if (the === 'PRE') return '\n\n```\n' + (n.querySelector('code') || n).textContent.replace(/\n+$/, '') + '\n```\n\n';
      if (the === 'MS-CODE-BLOCK') return Array.from(n.querySelectorAll('pre')).map(p => di(p, true)).join('');
      if (the === 'CODE') return '`' + n.textContent + '`';
      if (the === 'STRONG' || the === 'B') { const t = con().trim(); return t ? '**' + t + '**' : ''; }
      if (the === 'EM' || the === 'I') { const t = con().trim(); return t ? '*' + t + '*' : ''; }
      if (/^H[1-6]$/.test(the)) return '\n\n' + '#'.repeat(Number(the[1])) + ' ' + con().trim() + '\n\n';
      if (the === 'LI') { const cha = n.parentElement, so = cha && cha.tagName === 'OL' ? (Array.from(cha.children).indexOf(n) + 1) + '. ' : '- '; return so + con().trim() + '\n'; }
      if (the === 'UL' || the === 'OL') return '\n\n' + con() + '\n';
      if (the === 'BLOCKQUOTE') return '\n\n' + con().trim().split('\n').map(l => '> ' + l).join('\n') + '\n\n';
      if (the === 'P') return '\n\n' + con().trim() + '\n\n';
      return con();
    };
    return di(goc, false).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  const VUNG_NGHI = 'ms-thought-chunk,[data-thought],.thoughts-container,ms-agent-activity-steps,.thought-activity-host';
  function phanChu(turn) {
    const ds = Array.from(turn.querySelectorAll('ms-prompt-chunk,.text-chunk,ms-text-chunk')).filter(el => !el.closest(VUNG_NGHI) && !el.querySelector(VUNG_NGHI) && !(el.parentElement && el.parentElement.closest('ms-prompt-chunk,.text-chunk,ms-text-chunk')));
    return ds.length ? ds : [turn.querySelector('.chat-turn-container') || turn];
  }
  const chuCuaLuot = turn => phanChu(turn).map(el => (el.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n\n');
  const mdCuaLuot = turn => phanChu(turn).map(sangMarkdown).filter(Boolean).join('\n\n');

  // ---- giữ bản cũ khi gen lại
  const KHO_BAN = 'ban:' + location.pathname;
  let khoBan = {};      // khoá lượt -> {c, on, md, ds, t}
  try { const luu = JSON.parse(doc(KHO_BAN, '{}')); for (const k in luu) khoBan[k] = { c: '', on: false, md: '', ds: luu[k], t: 0 }; } catch (e) {}
  let henLuuBan = 0;
  function luuKhoBan() {
    clearTimeout(henLuuBan);
    henLuuBan = setTimeout(() => {
      const co = Object.entries(khoBan).filter(([, o]) => o.ds.length).sort((a, b) => b[1].t - a[1].t).slice(0, 20);
      ghi(KHO_BAN, JSON.stringify(Object.fromEntries(co.map(([k, o]) => [k, o.ds]))));
    }, 1500);
  }
  const khoaCuaLuot = new WeakMap();
  function khoaLuot(turn, tatCa) {
    let k = khoaCuaLuot.get(turn);
    if (k) return k;
    const i = tatCa.indexOf(turn);
    const truoc = i > 0 ? chuCuaLuot(tatCa[i - 1]) : '';
    if (!truoc) return null;                      // tin của người chơi ngay trước chưa nạp chữ: chưa định danh được
    k = bam(truoc.slice(0, 300)) + '#' + (i + soDaGo);
    khoaCuaLuot.set(turn, k);
    return k;
  }
  function capNhatBanCu() {
    if (!cfg.banCu) return;
    const tatCa = Array.from(document.querySelectorAll('ms-chat-turn'));
    for (const t of luotGanManHinh()) {
      const k = khoaLuot(t, tatCa);
      if (!k) continue;
      const o = khoBan[k] || (khoBan[k] = { c: '', on: false, md: '', ds: [], t: 0 });
      const chu = chuCuaLuot(t);
      const daOn = o.on;
      if (ghiNhanBan(o, chu)) { o.t = Date.now(); luuKhoBan(); }
      if (chu && o.on && (!o.md || !daOn)) { try { o.md = mdCuaLuot(t); } catch (e) {} }
      t.__dpKhoa = k;
    }
  }
  const banCuCuaLuot = t => { const o = t.__dpKhoa && khoBan[t.__dpKhoa]; return o ? o.ds : []; };

  const cho = ms => new Promise(r => setTimeout(r, ms));
  async function chep(chu) {
    try { await navigator.clipboard.writeText(chu); return true; } catch (e) {}
    try { GM_setClipboard(chu, 'text'); return true; } catch (e) {}
    return false;
  }
  // Tự thay chữ của một lượt bằng nút sửa của AI Studio. Không làm được thì trả về false.
  async function thayChuLuot(turn, md) {
    try {
      const nhan = b => [b.getAttribute('aria-label'), b.getAttribute('mattooltip'), b.getAttribute('title'), b.textContent].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
      const tim = re => Array.from(turn.querySelectorAll('button')).find(b => re.test(nhan(b)));
      const sua = tim(/^(edit|chỉnh sửa|sửa)\b/i) || turn.querySelector('button.toggle-edit-button');
      if (!sua) return false;
      sua.click();
      let o = null;
      for (let i = 0; i < 25 && !o; i++) { await cho(100); o = turn.querySelector('textarea'); }
      if (!o) return false;
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(o, md);
      o.dispatchEvent(new Event('input', { bubbles: true }));
      await cho(200);
      const xong = tim(/(stop editing|save|done|lưu|xong|dừng chỉnh sửa)/i) || turn.querySelector('button.toggle-edit-button');
      if (!xong) return false;
      xong.click();
      return true;
    } catch (e) { return false; }
  }

  let khungBan = null;
  function dongKhungBan() { if (khungBan) { khungBan.remove(); khungBan = null; } }
  function moKhungBan(turn) {
    dongKhungBan();
    const ds = banCuCuaLuot(turn);
    if (!ds.length) return;
    let vt = ds.length - 1;
    khungBan = document.createElement('div');
    khungBan.style.cssText = 'position:fixed;left:8px;right:8px;top:70px;bottom:90px;z-index:2147482995;display:flex;flex-direction:column;border-radius:12px;background:rgba(24,24,26,.98);color:#eee;font:14px/1.6 system-ui,sans-serif;box-shadow:0 4px 24px rgba(0,0,0,.6);';
    const dau = document.createElement('div'); dau.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(128,128,128,.3);';
    const than = document.createElement('div'); than.style.cssText = 'flex:1;overflow:auto;padding:10px 14px;white-space:pre-wrap;word-break:break-word;';
    const chan = document.createElement('div'); chan.style.cssText = 'display:flex;gap:8px;padding:8px 12px;border-top:1px solid rgba(128,128,128,.3);flex-wrap:wrap;';
    const nut = (chu, ham, cha) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = chu; b.style.cssText = 'padding:6px 12px;border-radius:8px;border:1px solid rgba(128,128,128,.6);background:rgba(60,60,64,.9);color:#fff;font-size:13px;cursor:pointer;'; b.addEventListener('click', ham); cha.appendChild(b); return b; };
    const tieuDe = document.createElement('span'); tieuDe.style.cssText = 'flex:1;';
    const ve = () => { tieuDe.textContent = 'Bản cũ ' + (vt + 1) + '/' + ds.length; than.textContent = ds[vt]; than.scrollTop = 0; };
    nut('‹', () => { vt = (vt - 1 + ds.length) % ds.length; ve(); }, dau);
    dau.appendChild(tieuDe);
    nut('›', () => { vt = (vt + 1) % ds.length; ve(); }, dau);
    nut('Chép', async () => { baoNhanh(await chep(ds[vt]) ? 'Đã chép bản này. Bấm nút sửa của lượt rồi dán vào.' : 'Không chép được, m bôi chữ trong khung này để chép.'); }, chan);
    nut('Dùng bản này', async () => {
      const ban = ds[vt];
      dongKhungBan();
      if (await thayChuLuot(turn, ban)) baoNhanh('Đã thay lượt này bằng bản cũ.');
      else baoNhanh(await chep(ban) ? 'Không tự thay được. Đã chép bản cũ: bấm nút sửa của lượt rồi dán vào.' : 'Không tự thay được, cũng không chép được.');
    }, chan);
    nut('Đóng', dongKhungBan, chan);
    khungBan.append(dau, than, chan);
    document.body.appendChild(khungBan);
    ve();
  }

  // ---- chạm tên để xem lại: sổ tên dựng từ chính chữ đã hiện trong chat
  const KHO_TEN = 'ten:' + location.pathname;
  let soTen = taoSoTen();
  try { const luu = JSON.parse(doc(KHO_TEN, 'null')); if (luu && luu.muc && luu.daXem) soTen = luu; } catch (e) {}
  let henLuuTen = 0;
  function luuSoTen() {
    clearTimeout(henLuuTen);
    henLuuTen = setTimeout(() => {
      const muc = Object.entries(soTen.muc).sort((a, b) => b[1].n - a[1].n).slice(0, 500);
      const xem = Object.keys(soTen.daXem); // quá nhiều thì bỏ bớt mã cũ, chấp nhận đếm lặp chút ít
      ghi(KHO_TEN, JSON.stringify({ muc: Object.fromEntries(muc), daXem: Object.fromEntries(xem.slice(-6000).map(k => [k, 1])) }));
    }, 4000);
  }
  function capNhatTen(gan) {
    if (!cfg.ten) return;
    const tatCa = Array.from(document.querySelectorAll('ms-chat-turn'));
    let moi = false;
    for (const g of gan) {
      const thuTu = tatCa.indexOf(g) + soDaGo;
      for (const ds of khoiCuaLuot(g, '[data-dp-an],[data-dp-kem]').values()) {
        const text = ds.map(n => n.nodeValue || '').join('');
        if (text.trim().length < 2 || laChuHan(text) || text.trim().startsWith('[☯')) continue;
        if (ghiTen(soTen, bam(text), thuTu, text)) moi = true;
      }
    }
    if (moi) luuSoTen();
  }
  let khungTen = null;
  function dongKhungTen() { if (khungTen) { khungTen.remove(); khungTen = null; } }
  function moKhungTen(ten) {
    dongKhungTen();
    const m = soTen.muc[ten];
    if (!m) return;
    khungTen = document.createElement('div');
    khungTen.style.cssText = 'position:fixed;left:8px;right:8px;bottom:12px;max-height:46vh;overflow:auto;z-index:2147482995;padding:10px 14px;border-radius:12px;background:rgba(24,24,26,.98);color:#eee;font:13px/1.55 system-ui,sans-serif;box-shadow:0 4px 24px rgba(0,0,0,.6);';
    const dong = (chu, kieu) => { const d = document.createElement('div'); d.textContent = chu; if (kieu) d.style.cssText = kieu; khungTen.appendChild(d); return d; };
    dong(ten, 'font-size:15px;font-weight:600;margin-bottom:2px;');
    dong('Nhắc ' + m.n + ' lần trong các lượt đã nạp. Chạm ra ngoài để đóng.', 'opacity:.6;margin-bottom:8px;');
    if (m.dau) { dong('Lần đầu:', 'opacity:.7;'); dong(m.dau.c, 'margin:0 0 8px 8px;'); }
    const gan = m.gan.filter(g => !m.dau || g.c !== m.dau.c);
    if (gan.length) { dong('Gần đây:', 'opacity:.7;'); for (const g of gan) dong('• ' + g.c, 'margin:0 0 4px 8px;'); }
    document.body.appendChild(khungTen);
  }
  function diemCham(x, y) {
    try {
      if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); return p ? { node: p.offsetNode, vt: p.offset } : null; }
      if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r ? { node: r.startContainer, vt: r.startOffset } : null; }
    } catch (e) {}
    return null;
  }
  document.addEventListener('click', e => {
    const t = e.target;
    if (khungTen && !(t && khungTen.contains(t))) { dongKhungTen(); }
    if (khungNV && !(t && (khungNV.contains(t) || (khung && khung.contains(t))))) dongKhungNV();
    if (!cfg.ten || !t || !t.closest) return;
    if ((khung && khung.contains(t)) || (bang && bang.contains(t)) || (khungBan && khungBan.contains(t)) || (lopNut && lopNut.contains(t)) || (khungNV && khungNV.contains(t))) return;
    const luot = t.closest('ms-chat-turn');
    if (!luot || !laModel(luot) || t.closest(BO_QUA) || t.closest('button,a,[data-dp-an]')) return;
    const chon = window.getSelection && String(window.getSelection());
    if (chon) return;                               // đang bôi chữ thì không mở
    const d = diemCham(e.clientX, e.clientY);
    if (!d || !d.node || d.node.nodeType !== 3) return;
    const trung = timTen(d.node.nodeValue || '').find(x => d.vt >= x.i && d.vt <= x.j);
    if (!trung) return;
    const ten = tenNenTra(soTen, trung.ten, trung.dauCau);
    if (soTen.muc[ten]) moKhungTen(ten);
  });

  // ---- cột nút nằm góc trên bên trái của vùng chat (dưới thanh tiêu đề của trang)
  function datViTriKhung() {
    if (!khung) return;
    let left = 4, top = 62;
    try {
      const v = document.querySelector('.chat-view-container');
      const r = v && v.getBoundingClientRect();
      if (r && r.width > 0) { left = Math.max(2, Math.round(r.left) + 4); top = Math.max(8, Math.round(r.top) + 6); }
    } catch (e) {}
    if (khung.style.left !== left + 'px') khung.style.left = left + 'px';
    if (khung.style.top !== top + 'px') khung.style.top = top + 'px';
  }
  function viTriDuoiThanh() {   // bảng và ô mở ngay bên phải cột nút
    let left = 38, top = 62;
    try { const r = khung.getBoundingClientRect(); if (r.width > 0) { left = Math.round(r.right) + 6; top = Math.max(8, Math.round(r.top)); } } catch (e) {}
    return 'left:' + left + 'px;top:' + top + 'px;';
  }

  // ---- nhiệm vụ: ghi lại Bảng GM đã in ở từng lượt, hiện ở nút 📋. Chỉ đọc chữ trên trang.
  let khoNV = null, khoaNV = '', henLuuNV = 0, doiNV = 0, lucNapNV = 0;
  const daDocNV = new WeakMap();
  function luuNgayNV() { clearTimeout(henLuuNV); henLuuNV = 0; if (!khoNV) return; const hang = Object.entries(khoNV.sk).sort((a, b) => b[1].i - a[1].i).slice(0, 200); ghi(khoaNV, JSON.stringify({ sk: Object.fromEntries(hang), ms: khoNV.ms, bo: khoNV.bo })); }
  function luuKhoNV() { clearTimeout(henLuuNV); henLuuNV = setTimeout(luuNgayNV, 1500); }
  function napKhoNV() {
    const k = 'nv:' + location.pathname;          // mỗi chat một sổ; trang đổi chat không tải lại nên phải xem lại mỗi lần
    if (k === khoaNV && khoNV) return;
    if (henLuuNV) luuNgayNV();
    khoaNV = k; khoNV = { sk: {}, ms: null, bo: {} }; doiNV++; lucNapNV = Date.now();
    try { const luu = JSON.parse(doc(k, 'null')); if (luu && luu.sk) khoNV = { sk: luu.sk, ms: luu.ms || null, bo: luu.bo || {} }; } catch (e) {}
  }
  // Chữ của một lượt, giữ xuống dòng và đọc cả code block (Bảng nằm trong code block).
  function chuCoDong(turn) {
    let ra = '', khoiTruoc = null;
    for (const goc of phanChu(turn)) {
      const tw = document.createTreeWalker(goc, NodeFilter.SHOW_TEXT, { acceptNode(n) { const p = n.parentElement; return (!p || p.closest('button,mat-icon,.mat-icon,' + VUNG_NGHI)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
      let n;
      while ((n = tw.nextNode())) {
        const khoi = n.parentElement.closest(KHOI + ',pre') || n.parentElement;
        if (khoi !== khoiTruoc) { ra += '\n'; khoiTruoc = khoi; }
        ra += n.nodeValue || '';
      }
    }
    return ra;
  }
  function lamMoiThuTuNV(tatCa) {
    for (const k in khoNV.sk) { const el = document.getElementById(k); const i = el ? tatCa.indexOf(el) : -1; if (i >= 0) khoNV.sk[k].i = i + soDaGo; }
  }
  function capNhatNV() {
    if (!cfg.nv) return;
    napKhoNV();
    const tatCa = Array.from(document.querySelectorAll('ms-chat-turn'));
    const model = tatCa.filter(laModel), cuoi = model[model.length - 1];
    let doi = false;
    for (const t of luotGanManHinh()) {
      const id = t.id;
      if (!id) continue;
      const chu = chuCoDong(t), h = bam(chu), cu = daDocNV.get(t);
      if (cu && cu.h === h && cu.d === doiNV) continue;
      daDocNV.set(t, { h, d: doiNV });
      const i = tatCa.indexOf(t) + soDaGo, kq = docNhiemVu(chu);
      if (kq.giao.length || kq.dong.length) {
        // lượt gen lại: mã cũ ở cùng chỗ đã biến mất thì bỏ ghi chép của nó
        for (const k of Object.keys(khoNV.sk)) if (k !== id && khoNV.sk[k].i === i && !document.getElementById(k)) delete khoNV.sk[k];
        khoNV.sk[id] = { i, giao: kq.giao, dong: kq.dong }; doi = true;
      } else if (khoNV.sk[id]) { delete khoNV.sk[id]; doi = true; }
      if (t === cuoi && kq.ms && khoNV.ms !== kq.ms) { khoNV.ms = kq.ms; doi = true; }
    }
    // ghi chép của lượt đã biến khỏi chat (lượt Thinking đã dọn, lượt đã xoá) thì bỏ; chờ trang nạp xong chat mới đã
    const ids = Object.keys(khoNV.sk), con = ids.filter(k => document.getElementById(k));
    if (tatCa.length && (con.length || Date.now() - lucNapNV > 8000)) for (const k of ids) if (!con.includes(k) && !daGo.has(k)) { delete khoNV.sk[k]; doi = true; }
    if (doi) { lamMoiThuTuNV(tatCa); luuKhoNV(); if (khungNV) { dongKhungNV(); moKhungNV(); } }
    veNutNV();
  }
  function veNutNV() {
    if (!nutNV || !khoNV) return;
    const v = viecHienTai(tinhNhiemVu(khoNV.sk, khoNV.bo)), mo = v ? [v] : [];
    const gap = mo.length > 0 && gapNV(khoNV.ms);
    nutNV.style.opacity = mo.length ? '.9' : '.4';
    nutNV.style.borderColor = gap ? '#ffb74d' : 'rgba(128,128,128,.5)';
    nutNV.style.boxShadow = gap ? '0 0 0 2px rgba(255,183,77,.65)' : 'none';
    nutNV.title = mo.length ? 'Nhiệm vụ: ' + mo[0].m : 'Chưa có nhiệm vụ đang mở';
  }
  function dongKhungNV() { if (khungNV) { khungNV.remove(); khungNV = null; } }
  function veLuotNV(id) {
    const el = id && document.getElementById(id);
    if (!el) { baoNhanh(daGo.has(id) ? 'Lượt này đã được gỡ khỏi trang. Vuốt lên đầu chat, bấm dòng "Đã gỡ…" để tải lại đầy đủ.' : 'Lượt giao nhiệm vụ này không còn trong chat.'); return; }
    dongKhungNV();
    try { el.scrollIntoView({ block: 'start' }); } catch (e) {}
  }
  function moKhungNV() {
    if (khungNV) { dongKhungNV(); return; }
    dongBang();
    napKhoNV();
    lamMoiThuTuNV(Array.from(document.querySelectorAll('ms-chat-turn')));
    const ds = tinhNhiemVu(khoNV.sk, khoNV.bo);
    const v = viecHienTai(ds), mo = v ? [v] : [], khep = ds.filter(x => x.tt !== 'mo').slice(-1);
    khungNV = document.createElement('div');
    khungNV.style.cssText = 'position:fixed;' + viTriDuoiThanh() + 'z-index:2147483000;width:min(340px,calc(100vw - 48px));max-height:60vh;overflow:auto;box-sizing:border-box;padding:10px 12px;border-radius:10px;background:rgba(28,28,30,.97);color:#fff;font:13px/1.5 system-ui,sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.5);';
    const dong = (chu, kieu, cha) => { const d = document.createElement('div'); d.textContent = chu; if (kieu) d.style.cssText = kieu; (cha || khungNV).appendChild(d); return d; };
    dong('📋 Nhiệm vụ', 'font-weight:600;margin-bottom:6px;');
    if (!mo.length) dong('Chưa có nhiệm vụ đang mở. Nếu GM đã giao từ trước, gõ /nv để GM in lại Bảng.', 'opacity:.75;');
    for (const x of mo) {
      const o = document.createElement('div');
      o.style.cssText = 'position:relative;margin:0 0 8px;padding:8px 30px 8px 10px;border-radius:8px;background:rgba(255,255,255,.07);cursor:pointer;';
      o.title = 'Chạm để về lượt GM giao nhiệm vụ này';
      dong('▸ ' + x.m, 'font-weight:600;', o); dong('📍 ' + x.n, '', o); dong('⏰ ' + x.g, '', o); dong('🎁 ' + x.t, '', o);
      o.addEventListener('click', () => veLuotNV(x.luot));
      const bo = document.createElement('button');
      bo.type = 'button'; bo.textContent = '✕'; bo.title = 'Bỏ nhiệm vụ này khỏi danh sách';
      bo.style.cssText = 'position:absolute;right:4px;top:4px;width:24px;height:24px;padding:0;border:none;border-radius:50%;background:none;color:#bbb;font-size:13px;cursor:pointer;';
      bo.addEventListener('click', e => { e.stopPropagation(); khoNV.bo[x.k] = 1; luuKhoNV(); dongKhungNV(); moKhungNV(); veNutNV(); });
      o.appendChild(bo);
      khungNV.appendChild(o);
    }
    if (khoNV.ms) dong('Dòng trạng thái mới nhất: 📋 ' + khoNV.ms, 'opacity:.8;margin-top:2px;');
    if (khep.length) { dong('Việc trước:', 'opacity:.6;margin-top:8px;'); for (const x of khep) dong(({ xong: '✅', hong: '❌', huy: '⛔' })[x.tt] + ' ' + x.m, 'opacity:.7;'); }
    document.body.appendChild(khungNV);
  }

  // ---- menu
  const lenh = (ten, ham) => { try { GM_registerMenuCommand(ten, ham); } catch (e) {} };
  const doi = (khoa, luu, sau) => () => { cfg[khoa] = !cfg[khoa]; ghi(luu, cfg[khoa]); if (sau) sau(); dongBang(); henQuet(); };
  lenh('Bật/tắt tô màu lời thoại', doi('mau', 'bat'));
  lenh('Bật/tắt nhấn nửa đầu mỗi từ', doi('nhan', 'nhan'));
  lenh('Bật/tắt ẩn sổ GM', doi('an', 'an', () => { if (!cfg.an) boAnSoGM(); }));
  lenh('Bật/tắt kèm số gieo khi đánh nhau', doi('gieo', 'gieo'));
  lenh('Bật/tắt nút đọc thành tiếng', doi('doc', 'doc', apDungNutDoc));
  lenh('Đổi màu lời thoại', () => {
    const v = prompt('Nhập mã màu dạng #rrggbb (ví dụ #8fe3b0). Để trống để dùng màu mặc định theo nền sáng/tối.', cfg.mauRieng || '');
    if (v === null) return;
    cfg.mauRieng = v.trim(); ghi('mau', cfg.mauRieng); dongBang(); henQuet();
  });
  lenh('Tốc độ đọc', () => {
    const v = prompt('Tốc độ đọc, từ 0.5 đến 2 (1 là bình thường).', String(cfg.tocDo));
    const n = Number(v);
    if (v === null || !(n >= 0.5 && n <= 2)) return;
    cfg.tocDo = n; ghi('tocdo', n);
  });
  lenh('Chọn giọng đọc', () => {
    const ds = giongViet();
    if (!ds.length) { alert('Máy này chưa có giọng đọc tiếng Việt.'); return; }
    const v = prompt('Gõ số của giọng muốn dùng:\n' + ds.map((g, i) => (i + 1) + '. ' + g.name + (g.localService ? ' (trong máy)' : ' (online)')).join('\n'), '1');
    const g = ds[Number(v) - 1];
    if (!g) return;
    cfg.giong = g.name; ghi('giong', g.name);
  });
})();
