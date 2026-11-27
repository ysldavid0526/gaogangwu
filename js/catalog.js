/* =========================================================
   高岡屋海苔 — 商品列表渲染（首頁精選 + 全部商品頁）i18n 版
   ========================================================= */
window.GK = window.GK || {};

GK.cartIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.5 3h2l2.6 12.4a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 2-1.6L23 7H6"/></svg>';

GK.cardHTML = function (p) {
  var t = GK.t;
  var tagClass = (p.cat === "gift") ? "tag gift" : "tag";
  var tagText = (p.cat === "gift") ? t("badge.gift") : t("badge." + (p.badges[0] || "vegan"));
  return '' +
  '<article class="card">' +
    '<a class="thumb" href="product.html?id=' + p.id + '" aria-label="' + GK.pf(p, "name") + '">' +
      '<span class="' + tagClass + '">' + tagText + '</span>' +
      '<img src="' + p.img + '" alt="' + GK.pf(p, "name") + '" loading="lazy">' +
    '</a>' +
    '<div class="card-body">' +
      '<span class="card-cat">' + t("cat." + p.cat) + '</span>' +
      '<h3 class="card-name"><a href="product.html?id=' + p.id + '">' + GK.pf(p, "name") + '</a></h3>' +
      '<p class="card-spec">' + GK.pf(p, "spec") + ' ・ ' + t("card.shelf") + ' ' + GK.pf(p, "shelf") + '</p>' +
      '<div class="card-foot">' +
        '<span class="price"><small>NT$</small>' + p.price.toLocaleString("en-US") + '</span>' +
        '<button class="add-btn" data-add="' + p.id + '" aria-label="' + t("btn.add") + '">' + GK.cartIconSvg + t("btn.addShort") + '</button>' +
      '</div>' +
    '</div>' +
  '</article>';
};

GK.bindAddButtons = function (root) {
  (root || document).querySelectorAll("[data-add]").forEach(function (btn) {
    if (btn._bound) return; btn._bound = true;
    btn.addEventListener("click", function () {
      var p = GK.getProduct(btn.getAttribute("data-add"));
      GK.cart.add(p.id, 1);
      GK.toast(GK.t("toast.added") + GK.pf(p, "name"));
    });
  });
};

/* 首頁精選（記住參數以便語言切換時重繪）*/
GK._featured = null;
GK.renderFeatured = function (sel, ids) {
  GK._featured = { sel: sel, ids: ids };
  var wrap = document.querySelector(sel);
  if (!wrap) return;
  var list = ids ? ids.map(function (id) { return GK.getProduct(id); }).filter(Boolean) : GK.PRODUCTS.slice(0, 4);
  wrap.innerHTML = list.map(GK.cardHTML).join("");
  GK.bindAddButtons(wrap);
};
GK.renderFeaturedAuto = function () { if (GK._featured) GK.renderFeatured(GK._featured.sel, GK._featured.ids); };

/* 全部商品頁 */
GK.renderCatalog = function () {
  var grid = document.getElementById("catalogGrid");
  if (!grid) return;
  var chipsWrap = document.getElementById("catChips");
  var countEl = document.getElementById("catCount");
  var t = GK.t;

  var params = new URLSearchParams(location.search);
  var current = GK._catCur || params.get("cat") || "all";
  GK._catCur = current;

  chipsWrap.innerHTML = GK.CATEGORIES.map(function (c) {
    return '<button class="chip' + (c.key === current ? " active" : "") + '" data-cat="' + c.key + '">' + t("cat." + c.key) + '</button>';
  }).join("");

  function draw(cat) {
    GK._catCur = cat;
    var list = (cat === "all") ? GK.PRODUCTS : GK.PRODUCTS.filter(function (p) { return p.cat === cat; });
    grid.innerHTML = list.map(GK.cardHTML).join("");
    if (countEl) countEl.textContent = t("products.count", { n: list.length });
    GK.bindAddButtons(grid);
  }

  chipsWrap.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      chipsWrap.querySelectorAll(".chip").forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      var cat = chip.getAttribute("data-cat");
      draw(cat);
      var lang = new URLSearchParams(location.search).get("lang");
      var url = (cat === "all" ? "products.html" : "products.html?cat=" + cat) + (lang ? (cat === "all" ? "?" : "&") + "lang=" + lang : "");
      history.replaceState(null, "", url);
    });
  });

  draw(current);
};

document.addEventListener("DOMContentLoaded", function () { GK.renderCatalog(); });
