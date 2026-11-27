/* =========================================================
   高岡屋海苔 — 商品詳情頁（讀取 ?id= 動態渲染）i18n 版
   ========================================================= */
window.GK = window.GK || {};

GK.renderProductPage = function () {
  var root = document.getElementById("pdRoot");
  if (!root) return;
  var t = GK.t;
  var id = new URLSearchParams(location.search).get("id");
  var p = GK.getProduct(id);

  if (!p) {
    root.innerHTML = '<div class="empty-state">' +
      '<h3>' + t("pd.notfoundTitle") + '</h3><p>' + t("pd.notfoundText") + '</p>' +
      '<a class="btn btn-primary" href="products.html" style="margin-top:18px">' + t("pd.backAll") + '</a></div>';
    return;
  }

  var name = GK.pf(p, "name"), desc = GK.pf(p, "desc");
  document.title = name + "｜" + GK.t("meta.home.title").split("｜")[0];
  var md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute("content", desc);

  var ld = document.getElementById("pdLd");
  if (ld) ld.remove();
  ld = document.createElement("script");
  ld.type = "application/ld+json"; ld.id = "pdLd";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org/", "@type": "Product",
    "name": name, "image": [location.origin + "/" + p.img], "description": desc,
    "brand": { "@type": "Brand", "name": "高岡屋 TAKAOKAYA" }, "category": t("cat." + p.cat),
    "offers": { "@type": "Offer", "priceCurrency": "TWD", "price": p.price, "availability": "https://schema.org/InStock" }
  });
  document.head.appendChild(ld);

  var badges = p.badges.map(function (b) {
    return '<span class="pd-tag' + (b === "vegan" ? " green" : "") + '">' + t("badge." + b) + '</span>';
  }).join("");

  var crumb = document.getElementById("pdCrumb");
  if (crumb) crumb.innerHTML =
    '<a href="index.html">' + t("pd.crumbHome") + '</a><span>›</span>' +
    '<a href="products.html?cat=' + p.cat + '">' + t("cat." + p.cat) + '</a><span>›</span>' + name;

  root.innerHTML =
  '<div class="pd-media"><span class="vtag">' + t("tag.nori") + '</span><img src="' + p.img + '" alt="' + name + '"></div>' +
  '<div class="pd-info">' +
    '<span class="card-cat">' + t("cat." + p.cat) + '</span>' +
    '<h1>' + name + '</h1>' +
    '<div class="pd-tags">' + badges + '</div>' +
    '<div class="pd-price">' + GK.formatPrice(p.price) + '</div>' +
    '<p class="pd-desc">' + desc + '</p>' +
    '<div class="pd-meta">' +
      '<div class="m"><span>' + t("pd.capacity") + '</span><b>' + GK.pf(p, "spec") + '</b></div>' +
      '<div class="m"><span>' + t("pd.shelf") + '</span><b>' + GK.pf(p, "shelf") + '</b></div>' +
      '<div class="m"><span>' + t("pd.box") + '</span><b>' + GK.pf(p, "box") + '</b></div>' +
      '<div class="m"><span>' + t("pd.usage") + '</span><b>' + GK.pf(p, "usage") + '</b></div>' +
    '</div>' +
    '<div class="pd-buy">' +
      '<div class="qty"><button data-q="-1" aria-label="-">−</button>' +
        '<input id="pdQty" type="text" value="1" inputmode="numeric" aria-label="qty">' +
        '<button data-q="1" aria-label="+">＋</button></div>' +
      '<button class="btn btn-primary" id="pdAdd">' + (GK.cartIconSvg || "") + t("btn.add") + '</button>' +
    '</div>' +
    '<div class="pd-note">' + t("pd.note") + '</div>' +
  '</div>';

  var qtyEl = document.getElementById("pdQty");
  root.querySelectorAll("[data-q]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = parseInt(qtyEl.value, 10) || 1;
      v = Math.max(1, v + parseInt(b.getAttribute("data-q"), 10));
      qtyEl.value = v;
    });
  });
  qtyEl.addEventListener("input", function () { qtyEl.value = qtyEl.value.replace(/[^0-9]/g, ""); });
  document.getElementById("pdAdd").addEventListener("click", function () {
    var v = Math.max(1, parseInt(qtyEl.value, 10) || 1);
    GK.cart.add(p.id, v);
    GK.toast(t("toast.added") + name + " ×" + v);
  });

  var rel = GK.PRODUCTS.filter(function (x) { return x.cat === p.cat && x.id !== p.id; }).slice(0, 4);
  if (rel.length < 4) { GK.PRODUCTS.forEach(function (x) { if (rel.length < 4 && x.id !== p.id && rel.indexOf(x) === -1) rel.push(x); }); }
  var relWrap = document.getElementById("relatedGrid");
  if (relWrap) { relWrap.innerHTML = rel.map(GK.cardHTML).join(""); GK.bindAddButtons(relWrap); }
};

document.addEventListener("DOMContentLoaded", GK.renderProductPage);
