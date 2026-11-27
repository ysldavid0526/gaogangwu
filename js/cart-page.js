/* =========================================================
   高岡屋海苔 — 購物車頁面 i18n 版
   （金流 / 會員 / 物流為第二階段串接）
   ========================================================= */
window.GK = window.GK || {};

GK.renderCartPage = function () {
  var root = document.getElementById("cartRoot");
  if (!root) return;
  var t = GK.t;
  var items = GK.cart.get();

  if (!items.length) {
    root.innerHTML =
      '<div class="empty-state">' +
      '<h3>' + t("cart.emptyTitle") + '</h3>' +
      '<p>' + t("cart.emptyText") + '</p>' +
      '<a class="btn btn-primary" href="products.html" style="margin-top:20px">' + t("cart.startShop") + '</a></div>';
    return;
  }

  var rows = items.map(function (it) {
    var p = GK.getProduct(it.id); if (!p) return "";
    return '' +
    '<div class="cart-item" data-id="' + p.id + '">' +
      '<img src="' + p.img + '" alt="' + GK.pf(p, "name") + '">' +
      '<div class="ci-main">' +
        '<div class="ci-name">' + GK.pf(p, "name") + '</div>' +
        '<div class="ci-spec">' + t("cat." + p.cat) + ' ・ ' + GK.pf(p, "spec") + '</div>' +
        '<div class="ci-price">' + GK.formatPrice(p.price) + '</div>' +
      '</div>' +
      '<div class="ci-right">' +
        '<div class="qty sm"><button data-step="-1" aria-label="-">−</button>' +
          '<input type="text" value="' + it.qty + '" inputmode="numeric" aria-label="qty">' +
          '<button data-step="1" aria-label="+">＋</button></div>' +
        '<span class="ci-remove" data-remove="' + p.id + '">' + t("cart.remove") + '</span>' +
      '</div>' +
    '</div>';
  }).join("");

  var sub = GK.cart.subtotal();
  var ship = sub >= GK.SITE.freeShipOver ? 0 : GK.SITE.shippingFee;
  var freeHint = sub >= GK.SITE.freeShipOver
    ? '<div class="badge-vegan" style="margin-top:12px">' + t("cart.freeReached") + '</div>'
    : '<p style="font-size:13px;color:var(--ink-3);margin-top:12px">' + t("cart.freeHint", { x: GK.formatPrice(GK.SITE.freeShipOver - sub) }) + '</p>';

  root.innerHTML =
  '<div class="cart-wrap">' +
    '<div class="cart-list panel" style="padding:10px 28px">' + rows + '</div>' +
    '<aside class="summary">' +
      '<h3>' + t("cart.summary") + '</h3>' +
      '<div class="row"><span>' + t("cart.subtotal") + '</span><span>' + GK.formatPrice(sub) + '</span></div>' +
      '<div class="row"><span>' + t("cart.shipping") + '</span><span>' + (ship === 0 ? t("cart.free") : GK.formatPrice(ship)) + '</span></div>' +
      '<div class="row total"><span>' + t("cart.total") + '</span><b>' + GK.formatPrice(sub + ship) + '</b></div>' +
      freeHint +
      '<button class="btn btn-primary btn-block" id="checkoutBtn" style="margin-top:18px">' + t("btn.checkout") + '</button>' +
      '<a class="btn btn-outline btn-block" href="products.html" style="margin-top:10px">' + t("btn.continue") + '</a>' +
      '<a class="btn btn-sm btn-block" href="' + GK.SITE.shopee + '" target="_blank" rel="noopener" style="margin-top:10px;color:var(--ink-3)">' + t("cart.shopeeAlt") + ' ↗</a>' +
    '</aside>' +
  '</div>';

  root.querySelectorAll(".cart-item").forEach(function (row) {
    var id = row.getAttribute("data-id"), input = row.querySelector("input");
    row.querySelectorAll("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = (parseInt(input.value, 10) || 1) + parseInt(b.getAttribute("data-step"), 10);
        GK.cart.setQty(id, Math.max(1, v)); GK.renderCartPage();
      });
    });
    input.addEventListener("change", function () { GK.cart.setQty(id, Math.max(1, parseInt(input.value, 10) || 1)); GK.renderCartPage(); });
  });
  root.querySelectorAll("[data-remove]").forEach(function (b) {
    b.addEventListener("click", function () { GK.cart.remove(b.getAttribute("data-remove")); GK.renderCartPage(); GK.toast(GK.t("toast.removed")); });
  });
  function placeOrder(email) {
    var its = GK.cart.get().map(function (i) {
      var p = GK.getProduct(i.id) || {};
      return { id: i.id, qty: i.qty, price: p.price || 0 };
    });
    var sub2 = GK.cart.subtotal();
    var ship2 = sub2 >= GK.SITE.freeShipOver ? 0 : GK.SITE.shippingFee;
    var order = { id: GK.auth.newOrderId(), date: Date.now(), items: its, total: sub2 + ship2 };
    if (email) GK.auth.addOrder(email, order);
    GK.cart.clear();
    return order;
  }

  document.getElementById("checkoutBtn").addEventListener("click", function () {
    var user = GK.auth && GK.auth.current ? GK.auth.current() : null;
    if (user) {
      placeOrder(user.email);
      GK.toast(GK.t("account.placed"));
      setTimeout(function () { location.href = "account.html"; }, 800);
    } else if (confirm(GK.t("cart.loginPrompt"))) {
      location.href = "account.html?next=checkout";
    } else {
      placeOrder(null);
      GK.toast(GK.t("account.placed"));
      setTimeout(function () { location.href = "products.html"; }, 800);
    }
  });
};

document.addEventListener("DOMContentLoaded", GK.renderCartPage);
