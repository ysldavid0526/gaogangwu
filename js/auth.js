/* =========================================================
   高岡屋海苔 — 會員系統（前端雛形）
   ⚠ 展示用：帳號與訂單存於瀏覽器 localStorage。
   正式環境請改接後端：真實身分驗證、密碼加密、訂單入庫、金流。
   ========================================================= */
window.GK = window.GK || {};

GK.auth = {
  KU: "gk_users_v1",
  KS: "gk_session_v1",
  KO: "gk_orders_v1",

  /* 僅為避免明碼儲存的簡易雜湊（非安全加密，正式環境請用後端 bcrypt 等）*/
  _hash: function (s) {
    var h = 5381, i = s.length;
    while (i) { h = (h * 33) ^ s.charCodeAt(--i); }
    return (h >>> 0).toString(36);
  },
  _read: function (k) { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } },
  _write: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },

  users: function () { return this._read(this.KU) || {}; },

  register: function (name, email, pw) {
    email = (email || "").trim().toLowerCase();
    if (!name || !email || !pw) return { ok: false, err: "empty" };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, err: "email" };
    if (pw.length < 6) return { ok: false, err: "pwshort" };
    var u = this.users();
    if (u[email]) return { ok: false, err: "exists" };
    u[email] = { name: name.trim(), email: email, pw: this._hash(pw), created: Date.now() };
    this._write(this.KU, u);
    this._write(this.KS, email);
    document.dispatchEvent(new CustomEvent("gk:auth"));
    return { ok: true };
  },

  login: function (email, pw) {
    email = (email || "").trim().toLowerCase();
    var u = this.users()[email];
    if (!u) return { ok: false, err: "nouser" };
    if (u.pw !== this._hash(pw)) return { ok: false, err: "badpw" };
    this._write(this.KS, email);
    document.dispatchEvent(new CustomEvent("gk:auth"));
    return { ok: true };
  },

  logout: function () {
    try { localStorage.removeItem(this.KS); } catch (e) {}
    document.dispatchEvent(new CustomEvent("gk:auth"));
  },

  current: function () {
    var email = this._read(this.KS);
    if (!email) return null;
    return this.users()[email] || null;
  },

  updateProfile: function (fields) {
    var cur = this.current(); if (!cur) return { ok: false };
    var u = this.users();
    u[cur.email] = Object.assign({}, u[cur.email], fields);
    this._write(this.KU, u);
    document.dispatchEvent(new CustomEvent("gk:auth"));
    return { ok: true };
  },

  /* 訂單 */
  ordersOf: function (email) {
    var all = this._read(this.KO) || {};
    return all[email] || [];
  },
  addOrder: function (email, order) {
    var all = this._read(this.KO) || {};
    (all[email] = all[email] || []).unshift(order);
    this._write(this.KO, all);
  },
  newOrderId: function () {
    var d = new Date();
    var p = function (n) { return ("0" + n).slice(-2); };
    return "GK" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" +
           Math.random().toString(36).slice(2, 6).toUpperCase();
  }
};
