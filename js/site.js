/* =========================================================
   高岡屋海苔 — 共用網站邏輯
   頁首/頁尾注入、導覽、購物車核心、提示訊息、捲動動畫、i18n 串接
   ========================================================= */
window.GK = window.GK || {};

/* ---- 網站設定（聯絡資訊、社群在此集中管理）---- */
GK.SITE = {
  name: "高岡屋海苔", en: "TAKAOKAYA",
  phone: "0800-071-9739", phoneHref: "tel:0800071973",
  email: "service@gaogangwu.com", addr: "台北市",
  shopee: "https://shopee.tw/list/高岡屋/海苔",
  facebook: "https://www.facebook.com/gaogangwu/",
  instagram: "#", line: "#",
  shippingFee: 80, freeShipOver: 599
};

GK.NAV = [
  { href: "index.html",     key: "nav.home" },
  { href: "products.html",  key: "nav.products" },
  { href: "story.html",     key: "nav.story" },
  { href: "wholesale.html", key: "nav.wholesale" },
  { href: "contact.html",   key: "nav.contact" }
];

/* ===================== 購物車核心 ===================== */
GK.cart = {
  KEY: "gk_cart_v1",
  get: function () { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; } },
  save: function (items) { try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) {} document.dispatchEvent(new CustomEvent("gk:cart")); },
  add: function (id, qty) { qty = qty || 1; var items = this.get(); var f = items.find(function (i) { return i.id === id; }); if (f) { f.qty += qty; } else { items.push({ id: id, qty: qty }); } this.save(items); },
  setQty: function (id, qty) { var items = this.get(); var it = items.find(function (i) { return i.id === id; }); if (!it) return; it.qty = Math.max(1, qty); this.save(items); },
  remove: function (id) { this.save(this.get().filter(function (i) { return i.id !== id; })); },
  clear: function () { this.save([]); },
  count: function () { return this.get().reduce(function (s, i) { return s + i.qty; }, 0); },
  subtotal: function () { return this.get().reduce(function (s, i) { var p = GK.getProduct(i.id); return s + (p ? p.price * i.qty : 0); }, 0); }
};

/* ===================== 提示訊息 ===================== */
GK.toast = function (msg) {
  var t = document.getElementById("gk-toast");
  if (!t) { t = document.createElement("div"); t.id = "gk-toast"; t.className = "toast"; document.body.appendChild(t); }
  t.innerHTML = '<span class="ok">✓</span>' + msg;
  requestAnimationFrame(function () { t.classList.add("show"); });
  clearTimeout(GK._toastT);
  GK._toastT = setTimeout(function () { t.classList.remove("show"); }, 2200);
};

/* ===================== 頁首 / 頁尾注入 ===================== */
GK.renderChrome = function () {
  var S = GK.SITE, t = GK.t;
  var path = location.pathname.split("/").pop() || "index.html";

  var navLinks = GK.NAV.map(function (n) {
    var active = (n.href === path) ? " active" : "";
    return '<a class="' + active.trim() + '" href="' + n.href + '">' + t(n.key) + '</a>';
  }).join("");

  var header =
  '<div class="topbar"><div class="container">' +
    '<div class="tb-left">' + t("top.tagline") + '</div>' +
    '<div class="tb-right">' +
      '<a class="hide-sm" href="' + S.phoneHref + '">☎ ' + S.phone + '</a>' +
      '<a href="' + S.shopee + '" target="_blank" rel="noopener">' + t("top.shopee") + '</a>' +
    '</div>' +
  '</div></div>' +
  '<header class="site-header"><div class="container"><nav class="nav">' +
    '<a class="brand" href="index.html" aria-label="高岡屋海苔">' +
      '<img src="assets/img/logo.png" alt="高岡屋海苔 logo">' +
      '<span class="bt"><b>高岡屋</b><span>TAKAOKAYA ・ 海苔</span></span>' +
    '</a>' +
    '<div class="nav-menu" id="navMenu">' + navLinks + '</div>' +
    '<div class="nav-actions">' +
      '<div class="lang-switch" id="langSwitch"></div>' +
      '<a class="member-btn" id="memberBtn" href="account.html"></a>' +
      '<a class="cart-btn" href="cart.html" aria-label="' + t("cart.btn") + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.5 3h2l2.6 12.4a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 2-1.6L23 7H6"/></svg>' +
        '<span class="lbl">' + t("cart.btn") + '</span>' +
        '<span class="cart-count" id="cartCount">0</span></a>' +
      '<button class="hamburger" id="hamburger" aria-label="選單"><span></span></button>' +
    '</div>' +
  '</nav></div></header>';

  var cols =
  '<div class="footer-col"><h4>' + t("footer.colProducts") + '</h4>' +
    '<a href="products.html?cat=mifu">' + t("cat.mifu") + '</a>' +
    '<a href="products.html?cat=yanshao">' + t("cat.yanshao") + '</a>' +
    '<a href="products.html?cat=snack">' + t("cat.snack") + '</a>' +
    '<a href="products.html?cat=gift">' + t("cat.gift") + '</a>' +
  '</div>' +
  '<div class="footer-col"><h4>' + t("footer.colAbout") + '</h4>' +
    '<a href="story.html">' + t("nav.story") + '</a>' +
    '<a href="story.html#process">' + t("footer.processLink") + '</a>' +
    '<a href="wholesale.html">' + t("nav.wholesale") + '</a>' +
    '<a href="contact.html">' + t("nav.contact") + '</a>' +
  '</div>' +
  '<div class="footer-col"><h4>' + t("footer.colContact") + '</h4>' +
    '<p>' + t("footer.phoneLabel") + '<br><a href="' + S.phoneHref + '">' + S.phone + '</a></p>' +
    '<p>' + t("footer.emailLabel") + '<br><a href="mailto:' + S.email + '">' + S.email + '</a></p>' +
    '<div class="foot-social">' +
      '<a href="' + S.facebook + '" target="_blank" rel="noopener">Facebook</a>' +
      '<a href="' + S.line + '">LINE</a>' +
      '<a href="' + S.shopee + '" target="_blank" rel="noopener">' + t("top.shopee") + '</a>' +
    '</div>' +
  '</div>';

  var footer =
  '<footer class="site-footer"><div class="container">' +
    '<div class="footer-grid">' +
      '<div class="footer-brand">' +
        '<img src="assets/img/logo.png" alt="高岡屋海苔">' +
        '<p>' + t("footer.desc") + '</p>' +
      '</div>' + cols +
    '</div>' +
    '<div class="footer-bottom">' +
      '<span>© ' + new Date().getFullYear() + ' 高岡屋海苔 TAKAOKAYA. ' + t("footer.rights") + '</span>' +
      '<span>' + t("footer.slogan") + '</span>' +
    '</div>' +
  '</div></footer>';

  var h = document.getElementById("site-header"); if (h) h.innerHTML = header;
  var f = document.getElementById("site-footer"); if (f) f.innerHTML = footer;

  var ham = document.getElementById("hamburger"), menu = document.getElementById("navMenu");
  if (ham && menu) {
    ham.addEventListener("click", function () { ham.classList.toggle("open"); menu.classList.toggle("open"); });
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { ham.classList.remove("open"); menu.classList.remove("open"); }); });
  }
  GK.buildLangSwitch && GK.buildLangSwitch();
  GK.updateMemberBtn();
  GK.updateCartBadge();
};

GK.updateMemberBtn = function () {
  var el = document.getElementById("memberBtn"); if (!el) return;
  var icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  var u = (GK.auth && GK.auth.current) ? GK.auth.current() : null;
  if (u) { el.innerHTML = icon + '<span class="lbl">' + (u.name || GK.t("nav.account")) + '</span>'; el.classList.add("on"); }
  else { el.innerHTML = icon + '<span class="lbl">' + GK.t("auth.login") + '</span>'; el.classList.remove("on"); }
};

GK.updateCartBadge = function () {
  var el = document.getElementById("cartCount"); if (!el) return;
  var n = GK.cart.count(); el.textContent = n; el.classList.toggle("show", n > 0);
};

/* ===================== 捲動進場動畫 ===================== */
GK.initReveal = function () {
  var els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || !els.length) { els.forEach(function (e) { e.classList.add("in"); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  els.forEach(function (e) { io.observe(e); });
};

/* ===================== 初始化 ===================== */
document.addEventListener("DOMContentLoaded", function () {
  GK.LANG = GK.getLang ? GK.getLang() : "zh-Hant";
  GK.renderChrome();
  GK.injectHreflang && GK.injectHreflang();
  GK.applyI18n && GK.applyI18n(document);
  GK.initReveal();
});
document.addEventListener("gk:cart", GK.updateCartBadge);
document.addEventListener("gk:auth", function () { GK.updateMemberBtn && GK.updateMemberBtn(); });
