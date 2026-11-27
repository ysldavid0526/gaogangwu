/* =========================================================
   高岡屋海苔 — 會員中心頁渲染
   ========================================================= */
window.GK = window.GK || {};

GK.renderAccount = function () {
  var root = document.getElementById("accountRoot");
  if (!root) return;
  var t = GK.t;
  var user = GK.auth.current();

  if (!user) { GK._renderAuthForms(root); return; }

  /* ---- 已登入：會員中心 ---- */
  var orders = GK.auth.ordersOf(user.email);
  var ordersHtml = orders.length
    ? orders.map(function (o) {
        var items = o.items.map(function (i) { return GK.pf(GK.getProduct(i.id) || {id:i.id}, "name") + " ×" + i.qty; }).join("、");
        return '<div class="order-card">' +
          '<div class="order-top"><b>' + o.id + '</b><span class="order-status">' + t("account.statusPending") + '</span></div>' +
          '<div class="order-meta">' + new Date(o.date).toLocaleDateString() + ' ・ ' + t("account.itemsCount", { n: o.items.reduce(function(s,i){return s+i.qty;},0) }) + '</div>' +
          '<div class="order-items">' + items + '</div>' +
          '<div class="order-total">' + t("account.orderTotal") + '：<b>' + GK.formatPrice(o.total) + '</b></div>' +
        '</div>';
      }).join("")
    : '<div class="empty-state" style="padding:40px 10px"><p>' + t("account.noOrders") + '</p>' +
      '<a class="btn btn-primary" href="products.html" style="margin-top:16px">' + t("account.goShop") + '</a></div>';

  root.innerHTML =
    '<div class="account-grid">' +
      '<aside class="account-side">' +
        '<div class="account-avatar">' + (user.name || "U").slice(0, 1).toUpperCase() + '</div>' +
        '<div class="account-hello"><span>' + t("account.welcome") + '</span><b>' + user.name + '</b></div>' +
        '<p class="account-email">' + user.email + '</p>' +
        '<button class="btn btn-outline btn-block btn-sm" id="logoutBtn" style="margin-top:18px">' + t("account.logout") + '</button>' +
      '</aside>' +
      '<div class="account-main">' +
        '<section class="panel" style="margin-bottom:22px">' +
          '<div class="acc-head"><h3>' + t("account.profile") + '</h3></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>' + t("f.name") + '</label><input id="pfName" type="text" value="' + (user.name || "") + '"></div>' +
            '<div class="field"><label>' + t("f.email") + '</label><input type="email" value="' + user.email + '" disabled></div>' +
          '</div>' +
          '<button class="btn btn-dark btn-sm" id="saveProfile" style="margin-top:16px">' + t("account.save") + '</button>' +
        '</section>' +
        '<section>' +
          '<div class="acc-head"><h3>' + t("account.ordersTitle") + '</h3></div>' +
          '<div class="orders-list">' + ordersHtml + '</div>' +
        '</section>' +
        '<p class="demo-note">' + t("account.demoNote") + '</p>' +
      '</div>' +
    '</div>';

  document.getElementById("logoutBtn").addEventListener("click", function () {
    GK.auth.logout(); GK.toast(t("account.loggedOut")); GK.renderAccount();
  });
  document.getElementById("saveProfile").addEventListener("click", function () {
    var n = document.getElementById("pfName").value.trim();
    if (n) { GK.auth.updateProfile({ name: n }); GK.toast(t("account.saved")); GK.renderAccount(); }
  });
};

GK._renderAuthForms = function (root) {
  var t = GK.t;
  root.innerHTML =
    '<div class="auth-wrap">' +
      '<div class="auth-tabs"><button class="auth-tab on" data-tab="login">' + t("account.loginTab") + '</button>' +
        '<button class="auth-tab" data-tab="register">' + t("account.registerTab") + '</button></div>' +

      '<form class="panel auth-form" id="loginForm">' +
        '<div class="field"><label>' + t("f.email") + '</label><input type="email" name="email" required placeholder="you@example.com"></div>' +
        '<div class="field"><label>' + t("auth.pw") + '</label><input type="password" name="pw" required placeholder="••••••"></div>' +
        '<button class="btn btn-primary btn-block" type="submit" style="margin-top:8px">' + t("account.loginBtn") + '</button>' +
        '<p class="auth-switch" data-go="register">' + t("account.toRegister") + '</p>' +
        '<p class="auth-err" id="loginErr"></p>' +
      '</form>' +

      '<form class="panel auth-form" id="registerForm" style="display:none">' +
        '<div class="field"><label>' + t("f.name") + '</label><input type="text" name="name" required placeholder="' + t("f.phYou") + '"></div>' +
        '<div class="field"><label>' + t("f.email") + '</label><input type="email" name="email" required placeholder="you@example.com"></div>' +
        '<div class="field"><label>' + t("auth.pw") + '</label><input type="password" name="pw" required placeholder="' + t("auth.pwHint") + '"></div>' +
        '<div class="field"><label>' + t("auth.pwConfirm") + '</label><input type="password" name="pw2" required placeholder="••••••"></div>' +
        '<button class="btn btn-primary btn-block" type="submit" style="margin-top:8px">' + t("account.registerBtn") + '</button>' +
        '<p class="auth-switch" data-go="login">' + t("account.toLogin") + '</p>' +
        '<p class="auth-err" id="registerErr"></p>' +
      '</form>' +
      '<p class="demo-note" style="text-align:center">' + t("account.demoNote") + '</p>' +
    '</div>';

  var wrap = root.querySelector(".auth-wrap");
  function show(tab) {
    wrap.querySelectorAll(".auth-tab").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === tab); });
    document.getElementById("loginForm").style.display = tab === "login" ? "" : "none";
    document.getElementById("registerForm").style.display = tab === "register" ? "" : "none";
  }
  wrap.querySelectorAll(".auth-tab").forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-tab")); }); });
  wrap.querySelectorAll(".auth-switch").forEach(function (p) { p.addEventListener("click", function () { show(p.getAttribute("data-go")); }); });

  var errMsg = function (code) { return t("account.err." + code, null) !== ("account.err." + code) ? t("account.err." + code) : code; };

  document.getElementById("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, r = GK.auth.login(f.email.value, f.pw.value);
    if (r.ok) { GK.toast(t("account.loginOk")); GK._afterAuth(); }
    else { document.getElementById("loginErr").textContent = errMsg(r.err); }
  });
  document.getElementById("registerForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    if (f.pw.value !== f.pw2.value) { document.getElementById("registerErr").textContent = errMsg("pwmismatch"); return; }
    var r = GK.auth.register(f.name.value, f.email.value, f.pw.value);
    if (r.ok) { GK.toast(t("account.registerOk")); GK._afterAuth(); }
    else { document.getElementById("registerErr").textContent = errMsg(r.err); }
  });
};

/* 登入/註冊成功後：若從結帳導來則回結帳，否則顯示會員中心 */
GK._afterAuth = function () {
  var next = new URLSearchParams(location.search).get("next");
  if (next === "checkout") { location.href = "cart.html"; return; }
  GK.renderAccount();
};

document.addEventListener("DOMContentLoaded", GK.renderAccount);
document.addEventListener("gk:lang", function () { if (document.getElementById("accountRoot")) GK.renderAccount(); });
