// ==UserScript==
// @name         AI Studio · Tô màu lời thoại
// @namespace    local.aistudio.quote-color
// @version      1.11.5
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
    caoThoai: Math.round(Math.min(2, Math.max(0.5, Number(doc('caothoai', doc('nanggiong', true) === false ? 1 : 1.2)) || 1.2)) * 10) / 10,   // độ cao giọng lời thoại so với lời dẫn; 1 = bằng nhau (khi đó đọc gộp, chỉ nghỉ theo dấu câu)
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
    if (coHighlight) css.push('::highlight(dp-doc){background-color:rgba(255,200,40,.28);}');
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

  // mat-expansion-panel-header: thanh tiêu đề khung code (từ 12/2026 biểu tượng "code" và nhãn "text" là chữ thường, không còn mat-icon)
  const BO_QUA = 'pre,code,textarea,input,button,mat-icon,.mat-icon,mat-expansion-panel-header,ms-thought-chunk,[data-thought],.thoughts-container,ms-agent-activity-steps,.thought-activity-host,ms-prompt-box,[contenteditable="true"]';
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
  // Bảng nhiệm vụ GM in trong khung code: chỉ phần đọc thành tiếng mới lấy (docNV), tô màu và chạm chữ vẫn bỏ qua khung code.
  const laBangNV = p => { const pre = p.closest('pre'); return !!pre && !p.closest('mat-expansion-panel-header,button') && /NHIỆM VỤ/.test(pre.textContent || ''); };
  function khoiCuaLuot(g, boQuaThem, docNV) {
    const theoKhoi = new Map();
    for (const goc of phanChu(g)) {   // chỉ đi trong phần chữ của lượt, không đụng nút bấm và nhãn của trang
      const tw = document.createTreeWalker(goc, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p || (p.closest(BO_QUA) && !(docNV && laBangNV(p)))) return NodeFilter.FILTER_REJECT;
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
  let hang = [], viTri = 0, dangDoc = false, nutDoc = null, nutDung = null, nutKyUc = null, khung = null, nutNV = null, khungNV = null;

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
    nutDoc.textContent = dangDoc ? '⏸' : (hang.length && viTri < hang.length ? '▶' : '🔊');
    nutDung.hidden = !(hang.length && viTri < hang.length);
  }
  // Chia chữ một khối thành các câu để đọc; a, b là vị trí trong chữ của khối (để tô câu đang đọc và chọn chỗ đọc).
  // Chỉ cắt ở cuối câu. Lời thoại tách riêng khi đọc cao giọng hơn lời dẫn; độ cao bằng 1 thì gộp chung.
  function chiaCau(text, gop) {
    const manh = [];
    if (gop) manh.push([0, text.length, false]);
    else {
      let vt = 0;
      for (const [, i, , j] of timDoan([text])) { if (i > vt) manh.push([vt, i, false]); manh.push([i, j, true]); vt = j; }
      if (vt < text.length) manh.push([vt, text.length, false]);
    }
    const kq = [];
    const them = (a, b, thoai) => {
      while (a < b && /\s/.test(text[a])) a++;
      while (b > a && /\s/.test(text[b - 1])) b--;
      if (b <= a || !/[\p{L}\p{N}]/u.test(text.slice(a, b))) return;
      while (b - a > 600) {   // câu dài bất thường mới cắt thêm ở chấm phẩy hoặc phẩy
        const doan = text.slice(a, a + 600); let c = -1;
        for (const d of ['; ', ', ']) { const k = doan.lastIndexOf(d); if (k > 200) { c = a + k + d.length; break; } }
        if (c < 0) break;
        kq.push({ a, b: c - 1, thoai }); a = c;
      }
      kq.push({ a, b, thoai });
    };
    for (const [a0, b0, thoai] of manh) {
      // cuối câu: dấu chấm, chấm than, hỏi, ba chấm (kèm ngoặc đóng) mà sau đó là chữ hoa, số, ngoặc mở hoặc hết đoạn;
      // sau đó là chữ thường thì câu còn tiếp ("Im lặng!" rồi bỏ đi), không cắt
      const doan = text.slice(a0, b0), re = /[.!?…]+["”’»)\]]*(?=\s+[\p{Lu}\p{N}"“'‘(\[«—–-]|\s*$)/gu;
      let a = a0, m;
      while ((m = re.exec(doan))) { const c = a0 + m.index + m[0].length; them(a, c, thoai); a = c; }
      them(a, b0, thoai);
    }
    return kq;
  }
  const boBieuTuong = t => String(t).replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D\u20E3]/gu, ' ');   // giọng máy hay đọc tên biểu tượng (📋 → "clipboard")
  function dungHang(g) {
    const kq = [], gop = cfg.caoThoai === 1;
    for (const [khoi, ds] of khoiCuaLuot(g, '[data-dp-an],[data-dp-kem]', true)) {
      const text = ds.map(n => n.nodeValue || '').join('');
      if (khoi.closest && khoi.closest('pre')) {   // bảng nhiệm vụ: mỗi dòng một câu
        const re = /[^\n]+/g; let m;
        while ((m = re.exec(text))) { const t = boBieuTuong(m[0]).replace(/\s+/g, ' ').trim(); if (/[\p{L}\p{N}]/u.test(t)) kq.push({ t, thoai: false, khoi, ds, a: m.index, b: m.index + m[0].length }); }
        continue;
      }
      if (laDauSo(text) || laChuHan(text) || text.trim().startsWith('[☯')) continue;
      for (const c of chiaCau(text, gop)) { const t = boBieuTuong(text.slice(c.a, c.b)).replace(/\s+/g, ' ').trim(); if (t) kq.push({ t, thoai: c.thoai, khoi, ds, a: c.a, b: c.b }); }
    }
    return kq;
  }
  function khoangCua(m) {   // vị trí a..b trong chữ của khối → Range trên các nút chữ
    const r = document.createRange(); let vt = 0, coDau = false;
    for (const n of m.ds) {
      const dai = (n.nodeValue || '').length;
      if (!coDau && m.a <= vt + dai) { r.setStart(n, m.a - vt); coDau = true; }
      if (coDau && m.b <= vt + dai) { r.setEnd(n, m.b - vt); return r; }
      vt += dai;
    }
    return null;
  }
  function toCauDoc(m) {
    if (!coHighlight) return;
    try { const r = m && m.ds[0] && m.ds[0].isConnected ? khoangCua(m) : null; if (r) CSS.highlights.set('dp-doc', new Highlight(r)); else CSS.highlights.delete('dp-doc'); } catch (e) {}
  }
  function boToCau() { if (coHighlight) try { CSS.highlights.delete('dp-doc'); } catch (e) {} }
  function ketThucDoc() { dangDoc = false; hang = []; viTri = 0; hetGac(); boToCau(); capNhatNut(); }
  // Android hay làm giọng máy kẹt (nhất là sau khi chuyển app rồi quay lại): mỗi lần chỉ xếp sẵn vài câu,
  // huỷ xong chờ một chút mới đọc, và có người gác: quá lâu không thấy câu nào bắt đầu hay xong thì tự đọc lại câu đó.
  const CUA_SO = 3;
  let lotDoc = 0, daXep = 0, henGac = 0, henBatDau = 0, lanGo = 0;
  function hetGac() { clearTimeout(henGac); clearTimeout(henBatDau); henGac = henBatDau = 0; }
  function gacCua(lot) {
    clearTimeout(henGac);
    const m = hang[viTri];
    if (!m) return;
    henGac = setTimeout(() => {
      if (lot !== lotDoc || !dangDoc) return;
      if (++lanGo > 2) { lanGo = 0; dangDoc = false; lotDoc++; hetGac(); try { tts.cancel(); } catch (e) {} capNhatNut(); baoNhanh('Giọng đọc bị treo. Bấm ▶ để đọc tiếp.'); return; }
      docTiep();
    }, 8000 + m.t.length * 120 / (cfg.tocDo || 1));
  }
  function xepThem(lot) {
    const g = chonGiong(), cuoi = hang.length - 1;
    while (daXep <= cuoi && daXep < viTri + CUA_SO) {
      const i = daXep++, m = hang[i], u = new SpeechSynthesisUtterance(m.t);
      if (g) { u.voice = g; u.lang = g.lang; } else u.lang = 'vi-VN';
      u.rate = cfg.tocDo;
      u.pitch = m.thoai ? cfg.caoThoai : 1;
      const xong = () => { if (i === cuoi) { ketThucDoc(); return; } if (viTri <= i) viTri = i + 1; lanGo = 0; xepThem(lot); gacCua(lot); };
      u.onstart = () => { if (lot === lotDoc && dangDoc) { viTri = i; lanGo = 0; toCauDoc(m); gacCua(lot); } };
      u.onend = () => { if (lot === lotDoc && dangDoc) xong(); };
      u.onerror = e => { if (lot !== lotDoc || !dangDoc || (e && (e.error === 'interrupted' || e.error === 'canceled'))) return; xong(); };
      tts.speak(u);
    }
  }
  // Đọc từ câu viTri: câu sau nối ngay câu trước, khoảng nghỉ ngắn và đều.
  function docTiep() {
    if (!dangDoc) return;
    const lot = ++lotDoc;
    hetGac();
    if (viTri >= hang.length) { ketThucDoc(); return; }
    let ban = false;
    try { ban = !!(tts.speaking || tts.pending || tts.paused); } catch (e) {}
    if (ban) tts.cancel();
    daXep = viTri;
    const bat = () => {
      if (lot !== lotDoc || !dangDoc) return;
      try { if (tts.paused) tts.resume(); } catch (e) {}
      xepThem(lot); gacCua(lot);
    };
    if (ban) henBatDau = setTimeout(bat, 120); else bat();
  }
  // Câu đầu tiên còn thấy trên màn hình (bỏ phần bị thanh trên che); không đo được thì câu đầu lượt.
  function cauDauManHinh() {
    const tren = 56, cao = window.innerHeight || 800;
    for (let i = 0; i < hang.length; i++) {
      const m = hang[i];
      let r = null;
      try { const k = khoangCua(m); if (k && k.getBoundingClientRect) r = k.getBoundingClientRect(); } catch (e) {}
      if (!r || (!r.width && !r.height)) { try { r = m.khoi.getBoundingClientRect(); } catch (e) { r = null; } }
      if (!r) continue;
      if (r.top >= cao) return i;          // chưa tới chỗ đang xem: lượt nằm dưới màn hình
      if (r.bottom > tren) return i;
    }
    return 0;
  }
  // diem = { khoi, vt }: bắt đầu từ câu chứa chỗ chạm; diem = 'manhinh': từ câu đầu đang thấy; không có thì từ đầu lượt.
  function batDauDoc(g, diem) {
    g = g || luotDeDoc();
    if (!g) return;
    hang = dungHang(g); viTri = 0;
    if (!hang.length) return;
    if (diem === 'manhinh') viTri = cauDauManHinh();
    else if (diem && diem.khoi) {
      let i = hang.findIndex(m => m.khoi === diem.khoi && (diem.vt == null || diem.vt < m.b));
      if (i < 0) i = hang.findIndex(m => m.khoi !== diem.khoi && (diem.khoi.compareDocumentPosition(m.khoi) & Node.DOCUMENT_POSITION_FOLLOWING));
      if (i < 0) return;
      viTri = i;
    }
    dangDoc = true; lanGo = 0; docTiep(); capNhatNut();
  }
  function bamDoc() {
    if (!tts) return;
    if (dangDoc) { dangDoc = false; lotDoc++; hetGac(); tts.cancel(); capNhatNut(); return; }      // tạm dừng: giữ câu đang đọc
    if (hang.length && viTri < hang.length) { dangDoc = true; lanGo = 0; docTiep(); capNhatNut(); return; } // đọc tiếp từ câu đó
    batDauDoc(null, 'manhinh');                                                // đọc ngay từ câu đầu đang thấy
  }
  function dungDoc() { dangDoc = false; lotDoc++; hang = []; viTri = 0; hetGac(); if (tts) tts.cancel(); boToCau(); capNhatNut(); }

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
  // Chọn chỗ đọc: lúc đang đọc / đang tạm dừng, chạm vào câu nào trong lượt của GM thì đọc từ câu đó.
  function diemTuCham(d, t) {
    if (d && d.node && d.node.nodeType === 3 && d.node.parentElement) {
      const khoi = d.node.parentElement.closest(KHOI) || d.node.parentElement;
      const m = dungHang(khoi.closest('ms-chat-turn')).find(x => x.khoi === khoi);
      if (m) { let vt = 0; for (const n of m.ds) { if (n === d.node) return { khoi, vt: vt + d.vt }; vt += (n.nodeValue || '').length; } }
      return { khoi, vt: null };
    }
    return { khoi: t.closest(KHOI) || t, vt: null };
  }
  function chamTrungTen(d) {
    if (!cfg.ten || !d || !d.node || d.node.nodeType !== 3) return false;
    try { const x = timTen(d.node.nodeValue || '').find(y => d.vt >= y.i && d.vt <= y.j); return !!(x && soTen.muc[tenNenTra(soTen, x.ten, x.dauCau)]); } catch (e) { return false; }
  }
  document.addEventListener('click', e => {
    if (!cfg.doc || !tts) return;
    if (!(dangDoc || (hang.length && viTri < hang.length))) return;
    const t = e.target;
    if (!t || !t.closest || (khung && khung.contains(t)) || (lopNut && lopNut.contains(t)) || (bang && bang.contains(t))) return;
    if ((typeof khungTen !== 'undefined' && khungTen && khungTen.contains(t)) || (khungNV && khungNV.contains(t)) || (typeof khungBan !== 'undefined' && khungBan && khungBan.contains(t))) return;
    const luot = t.closest('ms-chat-turn');
    if (!luot || !laModel(luot) || t.closest(BO_QUA) || t.closest('button,a,[data-dp-an]')) return;
    if (window.getSelection && String(window.getSelection())) return;   // đang bôi chữ
    const d = diemCham(e.clientX, e.clientY);
    if (chamTrungTen(d)) return;   // chạm vào tên riêng thì vẫn mở bảng xem lại tên
    e.preventDefault(); e.stopPropagation();
    const diem = diemTuCham(d, t);
    dungDoc();
    batDauDoc(luot, diem);
  }, true);

  // Lớp nổi chứa nút ↶ xem bản cũ của từng lượt (không nhét vào tin nhắn). Từ 1.11.2 bỏ nút 🔊 riêng từng lượt: đọc bằng nút 🔊 ở cột nút.
  let lopNut = null;
  const nutBanCuaLuot = new Map();
  function capNhatNutLuot() {
    if (!cfg.banCu) { if (lopNut) lopNut.style.display = 'none'; return; }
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
      const tren = Math.min(Math.max(r.top + 4, sanTren), r.bottom - 28);   // lượt dài thì nút bám ngay dưới cột nút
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
        c.style.top = tren + 'px'; c.style.left = cotTrai + 'px';
        c.style.display = soBan ? '' : 'none';
      }
    }
    for (const [t, c] of nutBanCuaLuot) { if (!thay.has(t)) { if (!t.isConnected) { c.remove(); nutBanCuaLuot.delete(t); } else c.style.display = 'none'; } }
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
    { // chọn giọng đọc ngay trong bảng (danh sách giọng có thể tải chậm: nạp lại khi trình duyệt báo có giọng)
      const h = document.createElement('div'); h.style.cssText = 'margin:5px 0;';
      const nhan = document.createElement('div'); nhan.textContent = 'Giọng đọc';
      const chon = document.createElement('select');
      chon.style.cssText = 'width:100%;margin-top:3px;padding:3px 4px;border-radius:4px;border:1px solid rgba(128,128,128,.6);background:#222;color:#fff;font-size:13px;';
      const tenGon = n => String(n).replace(/^Microsoft\s+/i, '').replace(/\s*-\s*Vietnamese\s*\(Vietnam\)\s*$/i, '').replace(/\s*\((Natural)\)/i, '');
      const nap = () => {
        const ds = giongViet(), dang = chonGiong();
        chon.textContent = '';
        if (!ds.length) { const op = document.createElement('option'); op.textContent = tts ? 'Chưa có giọng tiếng Việt' : 'Trình duyệt không đọc được'; chon.appendChild(op); chon.disabled = true; return; }
        chon.disabled = false;
        for (const g of ds) { const op = document.createElement('option'); op.value = g.name; op.textContent = tenGon(g.name) + (g.localService ? ' · trong máy' : ' · cần mạng'); if (dang && g.name === dang.name) op.selected = true; chon.appendChild(op); }
      };
      chon.addEventListener('change', () => { if (chon.value) { cfg.giong = chon.value; ghi('giong', chon.value); } });
      nap();
      if (tts && tts.addEventListener) { const khiCo = () => { if (chon.isConnected) nap(); else tts.removeEventListener('voiceschanged', khiCo); }; tts.addEventListener('voiceschanged', khiCo); }
      h.append(nhan, chon); bang.appendChild(h);
    }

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
    { const h = dongCaiDat('Độ cao lời thoại (1 = bằng lời dẫn)');
      const kieu = 'width:26px;height:26px;border-radius:4px;border:1px solid rgba(128,128,128,.6);background:#333;color:#fff;font-size:15px;line-height:1;padding:0;cursor:pointer;';
      const tru = document.createElement('button'), so = document.createElement('input'), cong = document.createElement('button');
      tru.type = cong.type = 'button'; tru.textContent = '−'; cong.textContent = '+'; tru.style.cssText = cong.style.cssText = kieu;
      so.type = 'number'; so.min = 0.5; so.max = 2; so.step = 0.1; so.inputMode = 'decimal'; so.value = cfg.caoThoai;
      so.style.cssText = 'width:52px;margin:0 4px;padding:2px 4px;border-radius:4px;border:1px solid rgba(128,128,128,.6);background:#222;color:#fff;font-size:13px;text-align:center;';
      const dat = v => { v = Math.round(Math.min(2, Math.max(0.5, v)) * 10) / 10; so.value = v; cfg.caoThoai = v; ghi('caothoai', v); };
      tru.addEventListener('click', () => dat(cfg.caoThoai - 0.1));
      cong.addEventListener('click', () => dat(cfg.caoThoai + 0.1));
      so.addEventListener('change', () => { const n = Number(String(so.value).replace(',', '.')); dat(Number.isFinite(n) && so.value !== '' ? n : cfg.caoThoai); });
      const cum = document.createElement('span'); cum.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;'; cum.append(tru, so, cong); h.appendChild(cum); }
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
  // Quay lại app giữa lúc đang đọc: giọng máy đã im thì đọc lại từ câu đang dở; còn kẹt kiểu khác thì người gác lo.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !dangDoc || !tts) return;
    setTimeout(() => {
      if (!dangDoc) return;
      let im = false;
      try { im = !tts.speaking && !tts.pending; if (tts.paused) tts.resume(); } catch (e) {}
      if (im) docTiep(); else gacCua(lotDoc);
    }, 500);
  });
  // Bản 1.9–1.10 có giọng AI tải model về máy (vài trăm MB): đã bỏ, xoá một lần cho nhẹ máy.
  if (!doc('daxoagiongai', false)) { try { if (window.indexedDB) indexedDB.deleteDatabase('dp-korva'); } catch (e) {} ghi('daxoagiongai', true); }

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
