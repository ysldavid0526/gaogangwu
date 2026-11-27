/* =========================================================
   高岡屋海苔 — 表單處理
   目前以 mailto 方式送出（第二階段可改接後端 / 表單服務）
   ========================================================= */
window.GK = window.GK || {};

GK.handleForm = function (formId, subjectPrefix) {
  var form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    var lines = [];
    data.forEach(function (v, k) {
      if (String(v).trim()) lines.push(k + "：" + v);
    });
    var name = data.get("name") || data.get("company") || "訪客";
    var subject = encodeURIComponent(subjectPrefix + "（來自官網）- " + name);
    var body = encodeURIComponent(lines.join("\n") + "\n\n— 由 gaogangwu.com 官方網站送出");
    var mail = "mailto:" + GK.SITE.email + "?subject=" + subject + "&body=" + body;

    GK.toast("感謝您的來信，正在開啟信件…");
    setTimeout(function () { window.location.href = mail; }, 400);
    form.reset();
  });
};

document.addEventListener("DOMContentLoaded", function () {
  GK.handleForm("contactForm", "聯絡洽詢");
  GK.handleForm("wholesaleForm", "合作洽詢");
});
