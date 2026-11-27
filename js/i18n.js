/* =========================================================
   高岡屋海苔 — 多國語言 i18n 引擎
   語言：中(繁) / English / 日本語 / 한국어 / Bahasa Indonesia /
         Tiếng Việt / Français / Deutsch / Español
   以 ?lang= 切換，localStorage 記憶，自動輸出 <html lang> 與 hreflang
   ========================================================= */
window.GK = window.GK || {};

GK.LANGS = [
  { code: "zh-Hant", label: "中文",    short: "中" },
  { code: "en",      label: "English", short: "EN" },
  { code: "ja",      label: "日本語",  short: "日" },
  { code: "ko",      label: "한국어",  short: "한" },
  { code: "id",      label: "Indonesia", short: "ID" },
  { code: "vi",      label: "Tiếng Việt", short: "VI" },
  { code: "fr",      label: "Français", short: "FR" },
  { code: "de",      label: "Deutsch", short: "DE" },
  { code: "es",      label: "Español", short: "ES" }
];
GK.DEFAULT_LANG = "zh-Hant";
GK.I18N = {};   // 由各語言檔填入（本檔含 zh-Hant 與 en）

/* ---- 目前語言 ---- */
GK.getLang = function () {
  var q = new URLSearchParams(location.search).get("lang");
  if (q && GK.LANGS.some(function (l) { return l.code === q; })) return q;
  var s;
  try { s = localStorage.getItem("gk_lang"); } catch (e) {}
  if (s && GK.LANGS.some(function (l) { return l.code === s; })) return s;
  return GK.DEFAULT_LANG;
};

/* ---- 翻譯查詢：t(key, {vars}) ---- */
GK.t = function (key, vars) {
  var lang = GK.LANG || GK.getLang();
  var dict = GK.I18N[lang] || {};
  var def = GK.I18N[GK.DEFAULT_LANG] || {};
  var s = (dict[key] != null) ? dict[key] : (def[key] != null ? def[key] : key);
  if (vars) {
    Object.keys(vars).forEach(function (k) {
      s = s.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
    });
  }
  return s;
};
/* 產品欄位翻譯：name/short/desc/usage/spec/shelf/box */
GK.pf = function (p, field) {
  return GK.t("prod." + p.id + "." + field, null) !== ("prod." + p.id + "." + field)
    ? GK.t("prod." + p.id + "." + field)
    : (p[field] != null ? p[field] : "");
};

/* ---- 套用到靜態 DOM ----
   data-i18n          → textContent
   data-i18n-html     → innerHTML
   data-i18n-ph       → placeholder
   data-i18n-aria     → aria-label
   data-i18n-content  → (meta) content
*/
GK.applyI18n = function (root) {
  root = root || document;
  root.querySelectorAll("[data-i18n]").forEach(function (el) {
    el.textContent = GK.t(el.getAttribute("data-i18n"));
  });
  root.querySelectorAll("[data-i18n-html]").forEach(function (el) {
    el.innerHTML = GK.t(el.getAttribute("data-i18n-html"));
  });
  root.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
    el.setAttribute("placeholder", GK.t(el.getAttribute("data-i18n-ph")));
  });
  root.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
    el.setAttribute("aria-label", GK.t(el.getAttribute("data-i18n-aria")));
  });
  // <title> 與 meta description（每頁以 body data-page 指定）
  var page = document.body.getAttribute("data-page");
  if (page) {
    var ti = GK.t("meta." + page + ".title", null);
    if (ti && ti.indexOf("meta.") !== 0) document.title = ti;
    var de = GK.t("meta." + page + ".desc", null);
    var md = document.querySelector('meta[name="description"]');
    if (md && de && de.indexOf("meta.") !== 0) md.setAttribute("content", de);
  }
  var htmlLang = (GK.LANG === "zh-Hant") ? "zh-Hant" : GK.LANG;
  document.documentElement.setAttribute("lang", htmlLang);
};

/* ---- hreflang 替代連結 ---- */
GK.injectHreflang = function () {
  document.querySelectorAll("link[data-hreflang]").forEach(function (l) { l.remove(); });
  var base = location.origin + location.pathname;
  GK.LANGS.forEach(function (l) {
    var link = document.createElement("link");
    link.rel = "alternate";
    link.hreflang = (l.code === "zh-Hant") ? "zh-Hant" : l.code;
    link.href = base + "?lang=" + l.code;
    link.setAttribute("data-hreflang", "1");
    document.head.appendChild(link);
  });
  var x = document.createElement("link");
  x.rel = "alternate"; x.hreflang = "x-default"; x.href = base;
  x.setAttribute("data-hreflang", "1");
  document.head.appendChild(x);
};

/* ---- 切換語言 ---- */
GK.setLang = function (code) {
  GK.LANG = code;
  try { localStorage.setItem("gk_lang", code); } catch (e) {}
  var url = new URL(location.href);
  url.searchParams.set("lang", code);
  history.replaceState(null, "", url);
  GK.renderChrome && GK.renderChrome();
  GK.applyI18n(document);
  // 重新渲染各頁動態內容
  GK.renderFeaturedAuto && GK.renderFeaturedAuto();
  GK.renderCatalog && GK.renderCatalog();
  GK.renderProductPage && GK.renderProductPage();
  GK.renderCartPage && GK.renderCartPage();
  document.dispatchEvent(new CustomEvent("gk:lang", { detail: code }));
};

/* ---- 語言切換器 UI（下拉）---- */
GK.buildLangSwitch = function () {
  var box = document.getElementById("langSwitch");
  if (!box) return;
  // 只顯示已載入字典的語言
  var langs = GK.LANGS.filter(function (l) { return GK.I18N[l.code]; });
  if (langs.length < 2) { box.innerHTML = ""; return; }
  var cur = langs.filter(function (l) { return l.code === GK.LANG; })[0] || langs[0];
  var opts = langs.map(function (l) {
    return '<button role="option" data-lang="' + l.code + '"' +
      (l.code === GK.LANG ? ' class="on"' : '') + '>' + l.label + '</button>';
  }).join("");
  box.innerHTML =
    '<button class="lang-toggle" aria-haspopup="listbox" aria-label="Language">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 4 5.8 4 9s-1.5 6.4-4 9c-2.5-2.6-4-5.8-4-9s1.5-6.4 4-9z"/></svg>' +
      '<span>' + cur.short + '</span>' +
    '</button>' +
    '<div class="lang-menu" role="listbox">' + opts + '</div>';
  var toggle = box.querySelector(".lang-toggle");
  var menu = box.querySelector(".lang-menu");
  toggle.addEventListener("click", function (e) {
    e.stopPropagation(); box.classList.toggle("open");
  });
  menu.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () {
      box.classList.remove("open");
      GK.setLang(b.getAttribute("data-lang"));
    });
  });
  document.addEventListener("click", function () { box.classList.remove("open"); });
};

/* ================= 中文（繁體）================= */
GK.I18N["zh-Hant"] = {
  "nav.home":"首頁","nav.products":"全部商品","nav.story":"品牌故事","nav.wholesale":"大量採購・代工","nav.contact":"聯絡我們",
  "top.tagline":"好久不見，送你高岡屋 ・ 三十餘年海苔製作工藝","top.shopee":"蝦皮商城",
  "cart.btn":"購物車",
  "nav.account":"會員中心","auth.login":"登入","auth.pw":"密碼","auth.pwConfirm":"確認密碼","auth.pwHint":"至少 6 碼",
  "account.headKicker":"會員中心","account.headTitle":"我的高岡屋","account.headText":"登入會員，查看訂單紀錄、管理個人資料。",
  "account.loginTab":"登入","account.registerTab":"註冊","account.loginBtn":"登入","account.registerBtn":"建立帳號",
  "account.toRegister":"還沒有帳號？立即註冊","account.toLogin":"已有帳號？前往登入",
  "account.welcome":"歡迎回來","account.profile":"會員資料","account.logout":"登出","account.save":"儲存","account.saved":"已儲存","account.loggedOut":"已登出",
  "account.ordersTitle":"我的訂單","account.noOrders":"還沒有訂單，快去逛逛吧","account.goShop":"開始選購",
  "account.orderTotal":"金額","account.statusPending":"處理中","account.itemsCount":"{n} 項商品",
  "account.demoNote":"※ 此為會員系統前端雛形，帳號與訂單僅暫存於您的瀏覽器。正式上線將串接後端：安全帳號驗證、密碼加密、訂單入庫與線上金流。",
  "account.loginOk":"登入成功","account.registerOk":"註冊成功，已自動登入","account.placed":"訂單已成立",
  "account.err.empty":"請填寫所有欄位","account.err.email":"電子信箱格式不正確","account.err.pwshort":"密碼至少需 6 碼","account.err.exists":"此信箱已註冊過","account.err.nouser":"查無此帳號","account.err.badpw":"密碼錯誤","account.err.pwmismatch":"兩次密碼不一致",
  "cart.loginPrompt":"登入會員可保存訂單紀錄。要先登入／註冊嗎？\n（按「取消」以訪客身分結帳）",
  "btn.buy":"立即選購","btn.add":"加入購物車","btn.addShort":"加入","btn.viewAll":"查看全部商品",
  "btn.continue":"繼續選購","btn.checkout":"前往結帳","btn.knowMore":"認識高岡屋","btn.contactUs":"聯絡我們","btn.inquire":"洽詢合作方案",
  "card.shelf":"效期",
  "cat.all":"全部商品","cat.mifu":"味付海苔","cat.yanshao":"岩燒海苔","cat.snack":"醬料・點心","cat.gift":"禮盒系列",
  "badge.vegan":"全素","badge.gift":"禮盒","badge.calcium":"加鈣配方","badge.yanshao":"岩燒工法","badge.nonfried":"非油炸","badge.shiitake":"椎茸入料","badge.share":"分享包","badge.family":"家庭號",
  "pd.capacity":"容量","pd.shelf":"保存效期","pd.box":"箱入數","pd.usage":"適合情境",
  "pd.note":"本產品為全素，嚴選天然食材、以烘烤工法製作。價格與規格以實際出貨為準。",
  "pd.related":"相關商品","pd.relatedK":"你可能也喜歡","pd.crumbHome":"首頁",
  "pd.notfoundTitle":"找不到這項商品","pd.notfoundText":"商品可能已下架或網址有誤。","pd.backAll":"回到全部商品",
  "cart.title":"購物車","cart.headText":"確認您挑選的商品與數量，準備把熟悉的海苔香氣帶回家。","cart.summary":"訂單摘要","cart.subtotal":"商品小計","cart.shipping":"運費","cart.free":"免運","cart.total":"總計",
  "cart.emptyTitle":"購物車是空的","cart.emptyText":"還沒挑選商品，先去逛逛熟悉的海苔香氣吧。","cart.startShop":"開始選購",
  "cart.freeHint":"再買 {x} 即可免運","cart.freeReached":"已達免運門檻","cart.shopeeAlt":"也可到蝦皮商城下單",
  "cart.remove":"移除","cart.checkoutToast":"結帳・金流・物流功能即將開放",
  "cart.checkoutAlert":"🚧 結帳功能開發中\n\n會員登入、線上金流與物流宅配將於第二階段開放。\n目前可先將訂單內容以電話或電子信箱與我們聯繫，或前往蝦皮商城下單。",
  "toast.added":"已加入購物車：","toast.removed":"已移除商品",
  "footer.desc":"高岡屋海苔，陪伴日常的熟悉滋味。三十餘年專業製造技術，嚴選天然食材，以細熬慢煮與烘烤工法，呈現海苔的鮮香與爽脆。",
  "footer.colProducts":"商品系列","footer.colAbout":"關於高岡屋","footer.colContact":"聯絡我們",
  "footer.phoneLabel":"客服專線","footer.emailLabel":"電子信箱","footer.processLink":"製作工法","footer.rights":"版權所有。","footer.slogan":"好久不見，送你高岡屋",
  "unit.months":"{n} 個月",
  /* 首頁 */
  "home.heroKicker":"自 1980 年代 ・ 三十餘年職人海苔","home.brandLabel":"TAKAOKAYA 高岡屋海苔",
  "home.h1a":"好久不見，","home.h1b":"送你高岡屋",
  "home.heroSub":"嚴選天然食材，以細熬慢煮與烘烤工法，呈現海苔的鮮香與爽脆——從一碗熱白飯的佐餐，到家人共享的休閒零嘴，讓熟悉的香氣走進每一天。",
  "home.f1n":"30+","home.f1l":"年製作工藝","home.f2n":"全素","home.f2l":"天然食材可食","home.f3n":"10–12月","home.f3l":"盛產期一收海菜",
  "home.fb1t":"全素可食","home.fb1d":"天然食材・素食安心","home.fb2t":"二次烘烤","home.fb2d":"調味後再烘，鮮香酥脆","home.fb3t":"盛產一收","home.fb3d":"嚴選 10–12 月海菜","home.fb4t":"送禮體面","home.fb4d":"節慶伴手・提袋禮盒",
  "home.featKicker":"精選商品","home.featTitle":"日常佐餐・休閒分享",
  "home.storyKicker":"品牌故事","home.storyTitle":"陪伴日常的熟悉滋味",
  "home.storyLead":"高岡屋海苔以經典廣告詞「好久不見，送你高岡屋」深植許多台灣消費者記憶。三十餘年來，我們堅持嚴選天然食材，用烘烤與慢煮的工法，守住那片熟悉的海苔香。",
  "home.sf1t":"嚴選原料","home.sf1d":"採用 10–12 月盛產期的一收海菜，鮮度與風味更佳。","home.sf2t":"職人工法","home.sf2d":"壓模乾燥、一次烘烤、調味後二次烘烤，層次更豐富。","home.sf3t":"全素可食","home.sf3d":"天然食材製作，素食者也能安心享用。",
  "home.storyLink":"看完整故事與工法",
  "home.procKicker":"原料與製作工法","home.procTitle":"從一片紫菜，到熟悉的香氣",
  "home.b2bKicker":"禮盒・企業採購","home.b2bTitle":"節慶送禮，也能很有誠意",
  "home.b2bLead":"味付海苔禮盒、松露岩燒、韓式岩燒提袋禮盒，送禮大方體面。企業大量採購、通路鋪貨、品牌聯名與代工 OEM／ODM，我們都能配合。",
  "home.bf1t":"節慶禮盒","home.bf1d":"提袋式包裝，拜訪親友、商務送禮皆宜。","home.bf2t":"大量採購","home.bf2d":"量販、團購、企業福委採購，歡迎洽詢優惠。","home.bf3t":"代工・聯名","home.bf3d":"OEM／ODM 代工與品牌聯名、異業合作。",
  "home.b2bLink":"了解合作方案",
  "home.ctaTitle":"好久不見，送你高岡屋","home.ctaText":"熟悉的海苔香氣，現在就能線上選購，送到家、也送進心裡。",
  "tag.nori":"海苔","tag.craft":"職人工藝","tag.b2b":"企業合作","tag.years":"三十餘年","tag.quality":"穩定品質",
  /* 製作工法六步（共用）*/
  "proc.1t":"原料紫菜","proc.1d":"嚴選盛產期一收海菜","proc.2t":"清洗脫水","proc.2d":"採收、清洗與脫水","proc.3t":"壓模乾燥","proc.3d":"製成生海苔","proc.4t":"一次烘烤","proc.4d":"烘烤後進行調味","proc.5t":"二次烘烤","proc.5d":"鮮香酥脆更有層次","proc.6t":"包裝出貨","proc.6d":"嚴謹把關每一包",
  /* 商品頁 */
  "products.headKicker":"商品中心","products.headTitle":"全部商品","products.headText":"日常佐餐、休閒零食與節慶送禮——高岡屋海苔全系列，全素可食。","products.count":"共 {n} 項商品",
  "products.ctaTitle":"需要大量採購或代工？","products.ctaText":"企業送禮、通路鋪貨、團購優惠與 OEM／ODM 代工，歡迎與我們洽談。",
  /* 品牌故事 */
  "story.headKicker":"好久不見，送你高岡屋","story.headTitle":"那片熟悉的香氣，我們守了三十餘年","story.headText":"從一碗熱白飯的佐餐，到家人共享的休閒零嘴，讓熟悉的海苔香氣走進每一天。",
  "story.introKicker":"關於高岡屋","story.introTitle":"陪伴日常的熟悉滋味",
  "story.introLead":"高岡屋海苔是台灣具代表性的老字號海苔品牌之一。自 1980 年代起深耕台灣海苔市場，透過日本技術與在地產品開發，逐步建立鮮明的海苔專業品牌形象。",
  "story.introP2":"一句經典的「好久不見，送你高岡屋」，陪伴了幾個世代的餐桌記憶。三十餘年來，我們始終堅持嚴選天然食材、以細熬慢煮與烘烤工法，呈現海苔最鮮香爽脆的樣貌——這份熟悉，就是高岡屋想一直守住的味道。",
  "story.tlKicker":"品牌軌跡","story.tlTitle":"一路走來的高岡屋",
  "story.tl1y":"1980 年代","story.tl1h":"深耕台灣海苔市場","story.tl1p":"引進日本技術、結合在地產品開發，奠定海苔專業品牌形象。",
  "story.tl2y":"經典廣告時代","story.tl2h":"「好久不見，送你高岡屋」","story.tl2p":"一句廣告詞風行全台，成為許多人記憶中的送禮代名詞。",
  "story.tl3y":"堅持純粹","story.tl3h":"推廣天然・全素海苔","story.tl3p":"嚴選天然食材、全素可食，讓更多人安心享用。",
  "story.tl4y":"三十餘年工藝","story.tl4h":"職人烘烤工法成熟","story.tl4p":"壓模乾燥、二次烘烤，鮮香與酥脆達到穩定品質。",
  "story.tl5y":"今日","story.tl5h":"多元產品線與合作","story.tl5p":"味付、岩燒、海苔醬、脆片與禮盒並行，並提供大量採購與代工聯名。",
  "story.procKicker":"原料與製作工法","story.procTitle":"從一片紫菜，到熟悉的香氣","story.procLead":"嚴選 10–12 月盛產期的一收海菜，經過六道工序，成就入口的鮮香爽脆。",
  "story.procNoteT":"嚴選原料","story.procNoteD":"我們特別挑選 10–12 月盛產期的「一收海菜」——這是一年中海苔最鮮嫩的時節，風味與口感都更為出色，是高岡屋香氣的起點。",
  "story.valKicker":"品牌堅持","story.valTitle":"三件事，三十年不變",
  "story.v1n":"其一","story.v1t":"嚴選天然食材","story.v1d":"以天然食材為本，全素可食，吃得安心、吃得熟悉。",
  "story.v2n":"其二","story.v2t":"職人烘烤工法","story.v2d":"壓模乾燥、調味後二次烘烤，鎖住海苔的鮮香與酥脆。",
  "story.v3n":"其三","story.v3t":"融入日常餐桌","story.v3d":"佐餐、零嘴、送禮，陪伴每一天的生活場景。",
  "story.faqKicker":"常見問題","story.faqTitle":"關於高岡屋海苔",
  "story.q1":"高岡屋海苔是全素的嗎？","story.a1":"是的，高岡屋海苔系列產品採用天然食材製作，為全素可食，素食者也能安心享用。",
  "story.q2":"要如何保存？","story.a2":"建議置於陰涼乾燥處，避免陽光直射與高溫潮濕；開封後請盡早食用以保持酥脆。各品項保存效期約 10 至 18 個月，請依包裝標示為準。",
  "story.q3":"可以大量採購或代工嗎？","story.a3":"可以。我們提供企業大量採購、通路鋪貨、團購優惠，以及 OEM／ODM 代工與品牌聯名、異業合作，歡迎洽詢。",
  "story.q4":"哪裡買得到？","story.a4":"可於本官方網站線上選購，亦可至高岡屋蝦皮商城下單；大量採購與禮盒團購請直接與我們聯繫。",
  "story.ctaTitle":"把熟悉的味道帶回家","story.ctaText":"味付、岩燒、海苔醬與節慶禮盒，全素可食，現在就能線上選購。",
  /* 大量採購 */
  "wh.headKicker":"企業合作・B2B","wh.headTitle":"大量採購・代工・品牌聯名","wh.headText":"三十餘年海苔製造經驗，從採購、鋪貨到代工與聯名，為您的需求量身配合。",
  "wh.svcKicker":"合作項目","wh.svcTitle":"我們能為您做什麼","wh.svcLead":"無論是通路、團購、送禮或自有品牌，高岡屋都能提供穩定品質與彈性配合。",
  "wh.s1t":"大量採購","wh.s1d":"量販、企業福委、團購與活動用量，提供批量優惠與穩定供貨。","wh.s2t":"通路鋪貨","wh.s2d":"實體通路、電商平台上架合作，完整品項與包裝規格支援。","wh.s3t":"節慶禮盒・團購","wh.s3d":"味付、松露岩燒、韓式岩燒提袋禮盒，適合企業送禮與節慶團購。","wh.s4t":"OEM／ODM 代工","wh.s4d":"海苔相關產品代工製造，可依需求規劃配方、規格與包裝。","wh.s5t":"品牌聯名","wh.s5d":"結合雙方品牌與通路資源，共同開發聯名商品與話題。","wh.s6t":"異業合作","wh.s6d":"餐飲、電商、禮贈品與行銷活動等跨界合作，一起創造新價值。",
  "wh.whyKicker":"為什麼選擇高岡屋","wh.whyTitle":"老品牌的信任，穩定的品質",
  "wh.w1t":"三十餘年製造經驗","wh.w1d":"成熟的烘烤與調味工法，品質穩定可靠。","wh.w2t":"全素可食配方","wh.w2d":"天然食材製作，符合素食與多元市場需求。","wh.w3t":"彈性規格配合","wh.w3d":"從小包裝到桶裝、禮盒到代工，多元品項任選。","wh.w4t":"品牌記憶度高","wh.w4d":"「好久不見，送你高岡屋」深植消費者心中。",
  "wh.formKicker":"業務洽詢","wh.formTitle":"填寫合作需求","wh.formLead":"留下您的需求，我們將儘快與您聯繫，提供報價與合作方案。","wh.formNote":"送出後將以您的信箱開啟信件寄至 service@gaogangwu.com；亦可直接撥打客服專線 0800-071-9739。","wh.submit":"送出洽詢",
  /* 聯絡 */
  "ct.headKicker":"聯絡我們","ct.headTitle":"隨時為您服務","ct.headText":"商品洽詢、大量採購、代工與合作，歡迎留言或來電，我們將儘快回覆。",
  "ct.infoKicker":"聯絡資訊","ct.infoTitle":"多種方式與我們聯繫",
  "ct.phoneLabel":"客服專線","ct.emailLabel":"電子信箱","ct.shopeeLabel":"蝦皮商城","ct.shopeeLink":"高岡屋海苔 蝦皮賣場 ↗","ct.locLabel":"所在地","ct.locVal":"台北市",
  "ct.bizTitle":"企業合作","ct.bizText":"需要大量採購、代工或品牌聯名？","ct.bizLink":"前往企業合作頁",
  "ct.formTitle":"留言給我們","ct.formNote":"送出後將以您的信箱開啟信件寄至 service@gaogangwu.com。","ct.submit":"送出訊息",
  /* 表單欄位 */
  "f.company":"公司／單位名稱","f.contact":"聯絡人","f.name":"姓名","f.phone":"聯絡電話","f.email":"電子信箱","f.type":"合作類型","f.topic":"詢問主題","f.need":"需求說明","f.msg":"詢問內容","f.req":"必填","f.select":"請選擇…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"您的姓名","f.phYou":"您的稱呼","f.phCompany":"例：○○企業有限公司","f.phNeed":"請描述您的需求、數量、預計時程或預算…","f.phMsg":"請留下您想詢問的內容…",
  "f.t1":"大量採購","f.t2":"通路鋪貨","f.t3":"節慶禮盒・團購","f.t4":"OEM／ODM 代工","f.t5":"品牌聯名","f.t6":"異業合作","f.t7":"其他",
  "f.o1":"商品諮詢","f.o2":"訂單與物流","f.o3":"大量採購","f.o4":"代工・聯名合作","f.o5":"其他",
  /* meta */
  "meta.home.title":"高岡屋海苔｜好久不見，送你高岡屋・三十餘年職人海苔","meta.home.desc":"高岡屋海苔，陪伴日常的熟悉滋味。三十餘年專業製造技術，嚴選天然食材，味付海苔、岩燒海苔、海苔醬與節慶禮盒，全素可食，線上選購。",
  "meta.products.title":"全部商品｜高岡屋海苔","meta.products.desc":"高岡屋海苔全系列：味付海苔、岩燒海苔、海苔醬、杏仁脆片與節慶禮盒，全素可食，線上選購。",
  "meta.story.title":"品牌故事｜高岡屋海苔","meta.story.desc":"高岡屋海苔品牌故事：三十餘年職人工藝，嚴選盛產期海菜，全素可食。",
  "meta.wholesale.title":"大量採購・代工・品牌聯名｜高岡屋海苔","meta.wholesale.desc":"高岡屋海苔企業合作：大量採購、通路鋪貨、OEM／ODM 代工與品牌聯名。",
  "meta.contact.title":"聯絡我們｜高岡屋海苔","meta.contact.desc":"聯絡高岡屋海苔：客服專線 0800-071-9739、service@gaogangwu.com。",
  "meta.cart.title":"購物車｜高岡屋海苔","meta.cart.desc":"高岡屋海苔購物車。",
  /* 產品（10 項）*/
  "prod.jiagai.name":"極品半切加鈣味付海苔","prod.jiagai.short":"經典味付海苔，額外添加鈣質配方。","prod.jiagai.desc":"經典味付海苔搭配加鈣配方，保留海苔的鮮香與爽脆口感，適合佐餐，也可直接享用。","prod.jiagai.usage":"搭配白飯、飯糰，或作為隨手零嘴。","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12 個月","prod.jiagai.box":"20 包/箱",
  "prod.mifu3.name":"味付6束海苔（三入組）","prod.mifu3.short":"熟悉的味付風味，小束分裝便於分享。","prod.mifu3.desc":"熟悉的味付海苔風味，小束分裝便於分享，可搭配白飯、飯糰或作為隨手零嘴。","prod.mifu3.usage":"小束獨立包裝，攜帶、分享都方便。","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12 個月","prod.mifu3.box":"8 包/箱",
  "prod.jingji42.name":"特選經濟包 42 束入","prod.jingji42.short":"經典味付海苔的家庭分享包裝。","prod.jingji42.desc":"經典味付海苔的家庭分享包裝，42 束入，方便依食用份量取用，適合日常餐桌與多人分享。","prod.jingji42.usage":"家庭常備、多人分享的實惠選擇。","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12 個月","prod.jingji42.box":"12 包/箱",
  "prod.banqie.name":"半切味付海苔","prod.banqie.short":"半切規格，方便佐餐與包飯。","prod.banqie.desc":"半切規格，方便佐餐與包飯。海苔的鮮香搭配味付調味，豐富日常白飯與輕食的口感。","prod.banqie.usage":"包飯、捲壽司、佐白飯皆宜。","prod.banqie.spec":"20g","prod.banqie.shelf":"12 個月","prod.banqie.box":"20 包/箱",
  "prod.sanqie.name":"極品三切岩燒海苔","prod.sanqie.short":"酥脆爽口，鹽香襯托麻油香氣。","prod.sanqie.desc":"酥脆爽口，鹽香襯托麻油香氣與海苔原味。適合直接吃、配飯或包飯糰。","prod.sanqie.usage":"直接享用、配飯或包飯糰。","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10 個月","prod.sanqie.box":"20 包/箱",
  "prod.xingren.name":"杏仁海苔脆片","prod.xingren.short":"酥脆海苔結合杏仁脆粒與白芝麻。","prod.xingren.desc":"酥脆海苔結合杏仁脆粒與白芝麻，呈現多層次口感。非油炸製作，適合下午茶或休閒分享。","prod.xingren.usage":"下午茶、追劇、休閒分享的人氣零嘴。","prod.xingren.spec":"40g","prod.xingren.shelf":"12 個月","prod.xingren.box":"30 包/箱",
  "prod.jiang.name":"海苔醬（椎茸佃煮）","prod.jiang.short":"椎茸入料的海苔佃煮，口感醇厚。","prod.jiang.desc":"椎茸入料的海苔佃煮，口感醇厚。以海苔、椎茸醬油與白糖慢煮，可配粥、拌飯，也可搭配麵包或饅頭。","prod.jiang.usage":"配粥、拌飯、抹麵包或饅頭。","prod.jiang.spec":"150g","prod.jiang.shelf":"18 個月","prod.jiang.box":"48 罐/箱",
  "prod.mifu-gift72.name":"味付海苔禮盒（72 束）","prod.mifu-gift72.short":"經典味付海苔，節慶贈禮首選。","prod.mifu-gift72.desc":"經典味付海苔禮盒，適合節慶贈禮與親友分享。桶裝設計、份量充足，是記憶中「好久不見，送你高岡屋」的經典款。","prod.mifu-gift72.usage":"過年送禮、探親拜訪的大方之選。","prod.mifu-gift72.spec":"67.2g（72 束）","prod.mifu-gift72.shelf":"12 個月","prod.mifu-gift72.box":"6 桶/箱",
  "prod.songlu-gift.name":"松露岩燒海苔 12 入禮盒","prod.songlu-gift.short":"松露風味結合海苔鹹香，濃郁菌菇香氣。","prod.songlu-gift.desc":"松露風味結合海苔鹹香，帶有濃郁菌菇香氣。輕薄酥脆，可直接享用、包飯或佐餐。提袋式禮盒，送禮體面大方。","prod.songlu-gift.usage":"質感送禮、商務伴手的進階之選。","prod.songlu-gift.spec":"54g（4.5g×12 入）","prod.songlu-gift.shelf":"10 個月","prod.songlu-gift.box":"6 盒/箱",
  "prod.hanshi-gift.name":"韓式岩燒海苔 12 入禮盒","prod.hanshi-gift.short":"鹽香襯托麻油香氣，酥脆順口。","prod.hanshi-gift.desc":"鹽香襯托麻油香氣與海苔原味，酥脆口感適合日常佐餐與分享。提袋式禮盒，方便親友拜訪與節慶贈禮。","prod.hanshi-gift.usage":"節慶送禮、親友拜訪的提袋禮盒。","prod.hanshi-gift.spec":"54g（4.5g×12 入）","prod.hanshi-gift.shelf":"10 個月","prod.hanshi-gift.box":"6 盒/箱"
};

/* ================= English ================= */
GK.I18N["en"] = {
  "nav.home":"Home","nav.products":"Products","nav.story":"Our Story","nav.wholesale":"Wholesale & OEM","nav.contact":"Contact",
  "top.tagline":"Long time no see — a gift of Takaokaya ・ 30+ years of nori craft","top.shopee":"Shopee Store",
  "cart.btn":"Cart",
  "nav.account":"Account","auth.login":"Log in","auth.pw":"Password","auth.pwConfirm":"Confirm password","auth.pwHint":"At least 6 characters",
  "account.headKicker":"Account","account.headTitle":"My Takaokaya","account.headText":"Log in to view your orders and manage your profile.",
  "account.loginTab":"Log in","account.registerTab":"Sign up","account.loginBtn":"Log in","account.registerBtn":"Create account",
  "account.toRegister":"No account yet? Sign up","account.toLogin":"Already have an account? Log in",
  "account.welcome":"Welcome back","account.profile":"Profile","account.logout":"Log out","account.save":"Save","account.saved":"Saved","account.loggedOut":"Logged out",
  "account.ordersTitle":"My Orders","account.noOrders":"No orders yet — go explore.","account.goShop":"Start shopping",
  "account.orderTotal":"Total","account.statusPending":"Processing","account.itemsCount":"{n} items",
  "account.demoNote":"Note: this is a front-end prototype of the member system; accounts and orders are stored only in your browser. The production site will connect to a backend for secure authentication, password encryption, order storage and online payment.",
  "account.loginOk":"Logged in","account.registerOk":"Registered and logged in","account.placed":"Order placed",
  "account.err.empty":"Please fill in all fields","account.err.email":"Invalid email format","account.err.pwshort":"Password must be at least 6 characters","account.err.exists":"This email is already registered","account.err.nouser":"Account not found","account.err.badpw":"Incorrect password","account.err.pwmismatch":"Passwords do not match",
  "cart.loginPrompt":"Log in to save your order history. Log in / sign up first?\n(Press Cancel to check out as a guest)",
  "btn.buy":"Shop Now","btn.add":"Add to Cart","btn.addShort":"Add","btn.viewAll":"View All Products",
  "btn.continue":"Continue Shopping","btn.checkout":"Checkout","btn.knowMore":"About Takaokaya","btn.contactUs":"Contact Us","btn.inquire":"Inquire About Partnership",
  "card.shelf":"Shelf life",
  "cat.all":"All Products","cat.mifu":"Seasoned Nori","cat.yanshao":"Roasted Nori","cat.snack":"Sauce & Snacks","cat.gift":"Gift Sets",
  "badge.vegan":"Vegan","badge.gift":"Gift Set","badge.calcium":"Calcium-added","badge.yanshao":"Rock-roasted","badge.nonfried":"Non-fried","badge.shiitake":"With shiitake","badge.share":"Share pack","badge.family":"Family size",
  "pd.capacity":"Net weight","pd.shelf":"Shelf life","pd.box":"Per case","pd.usage":"Best for",
  "pd.note":"This product is vegan, made from carefully selected natural ingredients using a roasting process. Price and specifications are subject to the actual product shipped.",
  "pd.related":"Related Products","pd.relatedK":"You may also like","pd.crumbHome":"Home",
  "pd.notfoundTitle":"Product not found","pd.notfoundText":"This item may have been removed or the link is incorrect.","pd.backAll":"Back to all products",
  "cart.title":"Shopping Cart","cart.headText":"Review your selected items and quantities — ready to bring that familiar nori aroma home.","cart.summary":"Order Summary","cart.subtotal":"Subtotal","cart.shipping":"Shipping","cart.free":"Free","cart.total":"Total",
  "cart.emptyTitle":"Your cart is empty","cart.emptyText":"Nothing here yet — go explore that familiar nori aroma.","cart.startShop":"Start Shopping",
  "cart.freeHint":"Add {x} more to get free shipping","cart.freeReached":"Free shipping unlocked","cart.shopeeAlt":"Or order on our Shopee store",
  "cart.remove":"Remove","cart.checkoutToast":"Checkout, payment & shipping coming soon",
  "cart.checkoutAlert":"🚧 Checkout under development\n\nMember login, online payment and delivery will open in phase two.\nFor now, please contact us by phone or email, or order via our Shopee store.",
  "toast.added":"Added to cart: ","toast.removed":"Item removed",
  "footer.desc":"Takaokaya Nori — the familiar taste that accompanies everyday life. Over 30 years of expertise, carefully selected natural ingredients, slow-simmered and roasted to bring out the fragrance and crispness of nori.",
  "footer.colProducts":"Products","footer.colAbout":"About Takaokaya","footer.colContact":"Contact",
  "footer.phoneLabel":"Customer line","footer.emailLabel":"Email","footer.processLink":"How it's made","footer.rights":"All rights reserved.","footer.slogan":"Long time no see — a gift of Takaokaya",
  "unit.months":"{n} months",
  "home.heroKicker":"Since the 1980s ・ 30+ years of nori craft","home.brandLabel":"TAKAOKAYA Nori",
  "home.h1a":"Long time no see,","home.h1b":"a gift of Takaokaya",
  "home.heroSub":"Carefully selected natural ingredients, slow-simmered and roasted to bring out the fragrance and crispness of nori — from a bowl of hot rice to a snack shared with family, letting that familiar aroma into every day.",
  "home.f1n":"30+","home.f1l":"years of craft","home.f2n":"Vegan","home.f2l":"natural ingredients","home.f3n":"Oct–Dec","home.f3l":"peak-season first harvest",
  "home.fb1t":"Vegan","home.fb1d":"Natural ingredients, meat-free","home.fb2t":"Twice roasted","home.fb2d":"Seasoned then roasted again, crisp & fragrant","home.fb3t":"First harvest","home.fb3d":"Select Oct–Dec seaweed","home.fb4t":"Gift-ready","home.fb4d":"Festive & handbag gift sets",
  "home.featKicker":"Featured","home.featTitle":"Everyday meals & casual snacking",
  "home.storyKicker":"Our Story","home.storyTitle":"The familiar taste of everyday life",
  "home.storyLead":"Takaokaya Nori is etched into Taiwan's memory through its classic slogan, \"Long time no see — a gift of Takaokaya.\" For over 30 years we have insisted on natural ingredients, roasting and slow-simmering to preserve that familiar nori fragrance.",
  "home.sf1t":"Select ingredients","home.sf1d":"First-harvest seaweed from the Oct–Dec peak season, for better freshness and flavour.","home.sf2t":"Artisan process","home.sf2d":"Mould-dried, first roast, seasoned, then roasted again for richer layers.","home.sf3t":"Vegan","home.sf3d":"Made from natural ingredients, suitable for vegetarians.",
  "home.storyLink":"Read the full story & process",
  "home.procKicker":"Ingredients & Process","home.procTitle":"From a sheet of laver to a familiar aroma",
  "home.b2bKicker":"Gifts & Corporate","home.b2bTitle":"Festive gifting, done with heart",
  "home.b2bLead":"Seasoned nori gift sets, truffle and Korean rock-roasted handbag gift sets make generous gifts. We also support bulk purchasing, retail distribution, brand collaborations and OEM/ODM.",
  "home.bf1t":"Festive gift sets","home.bf1d":"Handbag-style packaging, ideal for visits and corporate gifts.","home.bf2t":"Bulk purchasing","home.bf2d":"Wholesale, group buys and corporate welfare orders — ask about pricing.","home.bf3t":"OEM & collaboration","home.bf3d":"OEM/ODM manufacturing, brand co-branding and cross-industry partnerships.",
  "home.b2bLink":"Explore partnership options",
  "home.ctaTitle":"Long time no see — a gift of Takaokaya","home.ctaText":"That familiar nori aroma is now just a click away — delivered to your door, and to the heart.",
  "tag.nori":"NORI","tag.craft":"Craft","tag.b2b":"Partnership","tag.years":"30+ years","tag.quality":"Consistent quality",
  "proc.1t":"Laver","proc.1d":"Select peak-season first-harvest seaweed","proc.2t":"Wash & dry","proc.2d":"Harvest, wash and dehydrate","proc.3t":"Mould & dry","proc.3d":"Form into raw nori sheets","proc.4t":"First roast","proc.4d":"Roast, then season","proc.5t":"Second roast","proc.5d":"Crisp, fragrant and layered","proc.6t":"Pack & ship","proc.6d":"Carefully checked, pack by pack",
  "products.headKicker":"Shop","products.headTitle":"All Products","products.headText":"Everyday meals, casual snacks and festive gifts — the full Takaokaya range, all vegan.","products.count":"{n} products",
  "products.ctaTitle":"Need bulk purchasing or OEM?","products.ctaText":"Corporate gifts, retail distribution, group-buy pricing and OEM/ODM — let's talk.",
  "story.headKicker":"Long time no see — a gift of Takaokaya","story.headTitle":"That familiar aroma, protected for over 30 years","story.headText":"From a bowl of hot rice to a snack shared with family, letting that familiar nori aroma into every day.",
  "story.introKicker":"About Takaokaya","story.introTitle":"The familiar taste of everyday life",
  "story.introLead":"Takaokaya Nori is one of Taiwan's representative heritage nori brands. Since the 1980s it has cultivated the Taiwanese nori market, combining Japanese techniques with local product development to build a distinct, specialist nori brand.",
  "story.introP2":"The classic line \"Long time no see — a gift of Takaokaya\" has accompanied generations at the dinner table. For over 30 years we have insisted on natural ingredients and a slow-simmer, roasting craft to present nori at its most fragrant and crisp — that familiarity is the taste Takaokaya wants to protect.",
  "story.tlKicker":"Milestones","story.tlTitle":"The Takaokaya journey",
  "story.tl1y":"1980s","story.tl1h":"Cultivating Taiwan's nori market","story.tl1p":"Introducing Japanese techniques and local product development to establish a specialist nori brand.",
  "story.tl2y":"The classic-ad era","story.tl2h":"\"Long time no see — a gift of Takaokaya\"","story.tl2p":"A single slogan swept across Taiwan and became a byword for gifting.",
  "story.tl3y":"Staying pure","story.tl3h":"Promoting natural, vegan nori","story.tl3p":"Natural ingredients and vegan recipes, so more people can enjoy it with peace of mind.",
  "story.tl4y":"30+ years of craft","story.tl4h":"A mature artisan roasting process","story.tl4p":"Mould-drying and twice-roasting achieve consistent fragrance and crispness.",
  "story.tl5y":"Today","story.tl5h":"A diverse range and partnerships","story.tl5p":"Seasoned, rock-roasted, nori sauce, crisps and gift sets, plus bulk purchasing and OEM collaborations.",
  "story.procKicker":"Ingredients & Process","story.procTitle":"From a sheet of laver to a familiar aroma","story.procLead":"Select first-harvest seaweed from the Oct–Dec peak season, through six steps to a fragrant, crisp bite.",
  "story.procNoteT":"Select ingredients","story.procNoteD":"We specially choose \"first-harvest\" seaweed from the Oct–Dec peak season — the most tender time of the year, with superior flavour and texture. It is where Takaokaya's aroma begins.",
  "story.valKicker":"Our Commitment","story.valTitle":"Three things, unchanged for 30 years",
  "story.v1n":"One","story.v1t":"Select natural ingredients","story.v1d":"Rooted in natural ingredients and fully vegan — reassuring and familiar.",
  "story.v2n":"Two","story.v2t":"Artisan roasting","story.v2d":"Mould-dried, seasoned and twice-roasted to lock in fragrance and crispness.",
  "story.v3n":"Three","story.v3t":"Part of everyday meals","story.v3d":"At meals, as a snack, or as a gift — present in every day.",
  "story.faqKicker":"FAQ","story.faqTitle":"About Takaokaya Nori",
  "story.q1":"Is Takaokaya Nori vegan?","story.a1":"Yes. Takaokaya Nori products are made from natural ingredients and are fully vegan, suitable for vegetarians.",
  "story.q2":"How should it be stored?","story.a2":"Store in a cool, dry place away from direct sunlight, heat and humidity; once opened, consume soon to keep it crisp. Shelf life is roughly 10–18 months depending on the item — please follow the packaging.",
  "story.q3":"Can I order in bulk or via OEM?","story.a3":"Yes. We offer bulk purchasing, retail distribution, group-buy pricing, and OEM/ODM manufacturing plus brand and cross-industry collaborations. Please get in touch.",
  "story.q4":"Where can I buy it?","story.a4":"Shop on this official website or order via the Takaokaya Shopee store; for bulk purchasing and gift-set group buys, please contact us directly.",
  "story.ctaTitle":"Bring the familiar taste home","story.ctaText":"Seasoned, roasted, nori sauce and festive gift sets — all vegan, now available online.",
  "wh.headKicker":"Corporate & B2B","wh.headTitle":"Wholesale ・ OEM ・ Brand Collaboration","wh.headText":"Over 30 years of nori manufacturing — from purchasing and distribution to OEM and collaboration, tailored to your needs.",
  "wh.svcKicker":"What we offer","wh.svcTitle":"How we can help","wh.svcLead":"Whether retail, group buys, gifting or your own brand, Takaokaya offers consistent quality and flexible cooperation.",
  "wh.s1t":"Bulk purchasing","wh.s1d":"Wholesale, corporate welfare, group buys and event volumes, with batch pricing and reliable supply.","wh.s2t":"Retail distribution","wh.s2d":"Listing on physical retail and e-commerce platforms, with full product and packaging support.","wh.s3t":"Gift sets & group buys","wh.s3d":"Seasoned, truffle and Korean rock-roasted handbag gift sets for corporate gifting and festive group buys.","wh.s4t":"OEM / ODM","wh.s4d":"Contract manufacturing of nori products, with recipes, specs and packaging to your requirements.","wh.s5t":"Brand collaboration","wh.s5d":"Combine both brands' resources and channels to co-develop products and campaigns.","wh.s6t":"Cross-industry","wh.s6d":"Partnerships across catering, e-commerce, gifting and marketing to create new value together.",
  "wh.whyKicker":"Why Takaokaya","wh.whyTitle":"The trust of a heritage brand, consistent quality",
  "wh.w1t":"30+ years of manufacturing","wh.w1d":"A mature roasting and seasoning process for reliable, consistent quality.","wh.w2t":"Vegan recipe","wh.w2d":"Made from natural ingredients, meeting vegetarian and diverse market needs.","wh.w3t":"Flexible specifications","wh.w3d":"From small packs to barrels, gift sets to OEM — a wide choice of items.","wh.w4t":"High brand recall","wh.w4d":"\"Long time no see — a gift of Takaokaya\" lives in consumers' minds.",
  "wh.formKicker":"Business inquiry","wh.formTitle":"Tell us your needs","wh.formLead":"Leave your requirements and we'll get back to you soon with pricing and partnership options.","wh.formNote":"On submit, an email to service@gaogangwu.com opens in your mail app; or call our customer line 0800-071-9739.","wh.submit":"Send inquiry",
  "ct.headKicker":"Contact","ct.headTitle":"Here to help","ct.headText":"Product questions, bulk purchasing, OEM and partnerships — leave a message or call, and we'll reply soon.",
  "ct.infoKicker":"Contact info","ct.infoTitle":"Ways to reach us",
  "ct.phoneLabel":"Customer line","ct.emailLabel":"Email","ct.shopeeLabel":"Shopee store","ct.shopeeLink":"Takaokaya on Shopee ↗","ct.locLabel":"Location","ct.locVal":"Taipei, Taiwan",
  "ct.bizTitle":"Corporate partnership","ct.bizText":"Need bulk purchasing, OEM or brand collaboration?","ct.bizLink":"Go to the partnership page",
  "ct.formTitle":"Send us a message","ct.formNote":"On submit, an email to service@gaogangwu.com opens in your mail app.","ct.submit":"Send message",
  "f.company":"Company / organisation","f.contact":"Contact person","f.name":"Name","f.phone":"Phone","f.email":"Email","f.type":"Type of cooperation","f.topic":"Subject","f.need":"Requirements","f.msg":"Your message","f.req":"required","f.select":"Please select…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"Your name","f.phYou":"How we should address you","f.phCompany":"e.g. ABC Co., Ltd.","f.phNeed":"Describe your needs, quantity, timeline or budget…","f.phMsg":"Let us know what you'd like to ask…",
  "f.t1":"Bulk purchasing","f.t2":"Retail distribution","f.t3":"Gift sets & group buys","f.t4":"OEM / ODM","f.t5":"Brand collaboration","f.t6":"Cross-industry","f.t7":"Other",
  "f.o1":"Product enquiry","f.o2":"Order & shipping","f.o3":"Bulk purchasing","f.o4":"OEM / collaboration","f.o5":"Other",
  "meta.home.title":"Takaokaya Nori｜Long time no see — a gift of Takaokaya","meta.home.desc":"Takaokaya Nori — the familiar everyday taste. 30+ years of craft, natural ingredients; seasoned nori, roasted nori, nori sauce and gift sets, all vegan. Shop online.",
  "meta.products.title":"All Products｜Takaokaya Nori","meta.products.desc":"The full Takaokaya range: seasoned nori, roasted nori, nori sauce, almond crisps and festive gift sets — all vegan. Shop online.",
  "meta.story.title":"Our Story｜Takaokaya Nori","meta.story.desc":"The Takaokaya Nori story: 30+ years of artisan craft, peak-season seaweed, fully vegan.",
  "meta.wholesale.title":"Wholesale・OEM・Brand Collaboration｜Takaokaya Nori","meta.wholesale.desc":"Takaokaya corporate partnerships: bulk purchasing, retail distribution, OEM/ODM and brand collaboration.",
  "meta.contact.title":"Contact｜Takaokaya Nori","meta.contact.desc":"Contact Takaokaya Nori: customer line 0800-071-9739, service@gaogangwu.com.",
  "meta.cart.title":"Cart｜Takaokaya Nori","meta.cart.desc":"Takaokaya Nori shopping cart.",
  "prod.jiagai.name":"Premium Half-cut Calcium Seasoned Nori","prod.jiagai.short":"Classic seasoned nori with added calcium.","prod.jiagai.desc":"Classic seasoned nori with a calcium-enriched recipe, keeping nori's fragrance and crisp texture. Great with meals or on its own.","prod.jiagai.usage":"With rice, rice balls, or as a handy snack.","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12 months","prod.jiagai.box":"20 packs/case",
  "prod.mifu3.name":"Seasoned Nori 6-bundle (3-pack)","prod.mifu3.short":"That familiar seasoned flavour in share-friendly packs.","prod.mifu3.desc":"That familiar seasoned nori flavour in small bundles that are easy to share — with rice, rice balls, or as a handy snack.","prod.mifu3.usage":"Individually portioned, easy to carry and share.","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12 months","prod.mifu3.box":"8 packs/case",
  "prod.jingji42.name":"Value Pack, 42 bundles","prod.jingji42.short":"The family-size share pack of classic seasoned nori.","prod.jingji42.desc":"The family-size share pack of classic seasoned nori — 42 bundles, easy to portion, ideal for everyday meals and sharing.","prod.jingji42.usage":"A value choice for family stock-ups and sharing.","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12 months","prod.jingji42.box":"12 packs/case",
  "prod.banqie.name":"Half-cut Seasoned Nori","prod.banqie.short":"Half-cut size, handy for meals and rolls.","prod.banqie.desc":"Half-cut size, handy for meals and wrapping rice. Nori's fragrance with seasoned flavour enriches everyday rice and light bites.","prod.banqie.usage":"Great for wraps, sushi rolls and with rice.","prod.banqie.spec":"20g","prod.banqie.shelf":"12 months","prod.banqie.box":"20 packs/case",
  "prod.sanqie.name":"Premium Three-cut Rock-roasted Nori","prod.sanqie.short":"Crisp and savoury, salt lifting sesame-oil aroma.","prod.sanqie.desc":"Crisp and savoury, with salt lifting the sesame-oil aroma and nori's natural taste. Great on its own, with rice or wrapped around rice balls.","prod.sanqie.usage":"Enjoy on its own, with rice or as rice-ball wraps.","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10 months","prod.sanqie.box":"20 packs/case",
  "prod.xingren.name":"Almond Nori Crisps","prod.xingren.short":"Crisp nori with almond bits and white sesame.","prod.xingren.desc":"Crisp nori combined with crunchy almond bits and white sesame for a layered texture. Non-fried, perfect for afternoon tea or casual sharing.","prod.xingren.usage":"A popular snack for tea time, binge-watching and sharing.","prod.xingren.spec":"40g","prod.xingren.shelf":"12 months","prod.xingren.box":"30 packs/case",
  "prod.jiang.name":"Nori Sauce (Shiitake Tsukudani)","prod.jiang.short":"Rich nori tsukudani with shiitake.","prod.jiang.desc":"A rich nori tsukudani with shiitake, slow-simmered with nori, shiitake soy sauce and sugar. Great with congee, mixed into rice, or on bread and steamed buns.","prod.jiang.usage":"With congee, mixed rice, bread or steamed buns.","prod.jiang.spec":"150g","prod.jiang.shelf":"18 months","prod.jiang.box":"48 jars/case",
  "prod.mifu-gift72.name":"Seasoned Nori Gift Set (72 bundles)","prod.mifu-gift72.short":"Classic seasoned nori, a top festive gift.","prod.mifu-gift72.desc":"A classic seasoned nori gift set for festive gifting and sharing. Generous barrel packaging — the classic of \"Long time no see — a gift of Takaokaya.\"","prod.mifu-gift72.usage":"A generous choice for New Year gifts and family visits.","prod.mifu-gift72.spec":"67.2g (72 bundles)","prod.mifu-gift72.shelf":"12 months","prod.mifu-gift72.box":"6 barrels/case",
  "prod.songlu-gift.name":"Truffle Rock-roasted Nori Gift Set, 12 pcs","prod.songlu-gift.short":"Truffle meets savoury nori, rich mushroom aroma.","prod.songlu-gift.desc":"Truffle flavour meets savoury nori with a rich mushroom aroma. Light and crisp — enjoy on its own, with rice or at meals. Handbag-style gift set, elegant for gifting.","prod.songlu-gift.usage":"A refined choice for quality gifts and corporate presents.","prod.songlu-gift.spec":"54g (4.5g×12)","prod.songlu-gift.shelf":"10 months","prod.songlu-gift.box":"6 boxes/case",
  "prod.hanshi-gift.name":"Korean Rock-roasted Nori Gift Set, 12 pcs","prod.hanshi-gift.short":"Salt lifting sesame-oil aroma, crisp and moreish.","prod.hanshi-gift.desc":"Salt lifts the sesame-oil aroma and nori's natural taste; its crisp texture suits everyday meals and sharing. Handbag-style gift set for visits and festive gifting.","prod.hanshi-gift.usage":"A handbag gift set for festive gifting and visits.","prod.hanshi-gift.spec":"54g (4.5g×12)","prod.hanshi-gift.shelf":"10 months","prod.hanshi-gift.box":"6 boxes/case"
};

/* ===== ja ===== */
window.GK=window.GK||{};GK.I18N=GK.I18N||{};
GK.I18N["ja"]={
  "nav.home":"ホーム","nav.products":"商品一覧","nav.story":"ブランドストーリー","nav.wholesale":"大量仕入れ・OEM","nav.contact":"お問い合わせ",
  "top.tagline":"お久しぶりです、高岡屋をあなたへ ・ 三十余年の海苔づくり","top.shopee":"Shopee ストア",
  "cart.btn":"カート",
  "btn.buy":"今すぐ購入","btn.add":"カートに入れる","btn.addShort":"追加","btn.viewAll":"商品一覧を見る",
  "btn.continue":"買い物を続ける","btn.checkout":"レジへ進む","btn.knowMore":"高岡屋について","btn.contactUs":"お問い合わせ","btn.inquire":"ご相談・お見積り",
  "card.shelf":"賞味期限",
  "cat.all":"すべての商品","cat.mifu":"味付け海苔","cat.yanshao":"岩焼き海苔","cat.snack":"ソース・お菓子","cat.gift":"ギフトセット",
  "badge.vegan":"ヴィーガン","badge.gift":"ギフト","badge.calcium":"カルシウム配合","badge.yanshao":"岩焼き製法","badge.nonfried":"ノンフライ","badge.shiitake":"椎茸入り","badge.share":"シェアパック","badge.family":"ファミリーサイズ",
  "pd.capacity":"内容量","pd.shelf":"賞味期限","pd.box":"ケース入数","pd.usage":"おすすめシーン",
  "pd.note":"本製品はヴィーガン対応で、厳選した天然素材を焙焼製法で仕上げています。価格・仕様は実際の出荷品を基準といたします。",
  "pd.related":"関連商品","pd.relatedK":"こちらもおすすめ","pd.crumbHome":"ホーム",
  "pd.notfoundTitle":"商品が見つかりません","pd.notfoundText":"この商品は販売を終了したか、URLに誤りがある可能性があります。","pd.backAll":"商品一覧に戻る",
  "cart.title":"カート","cart.headText":"お選びいただいた商品と数量をご確認ください。おなじみの海苔の香りをご自宅へ。","cart.summary":"ご注文内容","cart.subtotal":"小計","cart.shipping":"送料","cart.free":"無料","cart.total":"合計",
  "cart.emptyTitle":"カートは空です","cart.emptyText":"まだ商品がありません。おなじみの海苔の香りを探しに行きましょう。","cart.startShop":"買い物を始める",
  "cart.freeHint":"あと {x} のお買い上げで送料無料","cart.freeReached":"送料無料の条件を達成しました","cart.shopeeAlt":"Shopee ストアからもご注文いただけます",
  "cart.remove":"削除","cart.checkoutToast":"決済・お支払い・配送機能は近日公開予定です",
  "cart.checkoutAlert":"🚧 決済機能は開発中です\n\n会員ログイン、オンライン決済、宅配は第二段階で公開予定です。\n現在は、ご注文内容をお電話またはメールにてお問い合わせいただくか、Shopee ストアからご注文ください。",
  "toast.added":"カートに追加しました：","toast.removed":"商品を削除しました",
  "footer.desc":"高岡屋海苔は、日々に寄り添うおなじみの味わい。三十余年の専門的な製造技術で天然素材を厳選し、じっくりと炊き上げ、焙焼する製法で、海苔の旨みと香り、そしてサクッとした食感をお届けします。",
  "footer.colProducts":"商品シリーズ","footer.colAbout":"高岡屋について","footer.colContact":"お問い合わせ",
  "footer.phoneLabel":"お客様相談ダイヤル","footer.emailLabel":"メール","footer.processLink":"製造工程","footer.rights":"All rights reserved.","footer.slogan":"お久しぶりです、高岡屋をあなたへ",
  "unit.months":"{n}か月",
  /* ホーム */
  "home.heroKicker":"1980年代より ・ 三十余年の職人海苔","home.brandLabel":"TAKAOKAYA 高岡屋海苔",
  "home.h1a":"お久しぶりです、","home.h1b":"高岡屋をあなたへ",
  "home.heroSub":"厳選した天然素材を、じっくり炊き上げ焙焼する製法で、海苔の旨みと香り、サクッとした食感に仕上げました——炊きたてのご飯のお供から、家族で楽しむおやつまで、おなじみの香りを毎日の暮らしへ。",
  "home.f1n":"30+","home.f1l":"年の製造技術","home.f2n":"ヴィーガン","home.f2l":"天然素材で安心","home.f3n":"10〜12月","home.f3l":"旬の一番摘み海藻","home.fb1t":"ヴィーガン対応","home.fb1d":"天然素材・ベジタリアンも安心","home.fb2t":"二度焼き","home.fb2d":"味付け後に再び焙焼、香ばしくサクッと","home.fb3t":"一番摘み","home.fb3d":"10〜12月の旬の海藻を厳選","home.fb4t":"贈り物にも","home.fb4d":"季節のご挨拶・手提げギフトセット",
  "home.featKicker":"おすすめ商品","home.featTitle":"毎日のお供・みんなでシェア",
  "home.storyKicker":"ブランドストーリー","home.storyTitle":"日々に寄り添うおなじみの味わい",
  "home.storyLead":"高岡屋海苔は、名フレーズ「お久しぶりです、高岡屋をあなたへ」で、多くの台湾の消費者の記憶に深く刻まれています。三十余年にわたり、私たちは天然素材を厳選し、焙焼とじっくり炊き上げる製法で、あのおなじみの海苔の香りを守り続けてきました。",
  "home.sf1t":"厳選素材","home.sf1d":"10〜12月の旬に収穫する一番摘みの海藻を使用し、鮮度と風味がより豊かです。","home.sf2t":"職人の製法","home.sf2d":"型抜き乾燥、一度目の焙焼、味付け、二度目の焙焼で、より豊かな味わいに。","home.sf3t":"ヴィーガン対応","home.sf3d":"天然素材で仕上げ、ベジタリアンの方も安心してお楽しみいただけます。",
  "home.storyLink":"ストーリーと製法をすべて見る",
  "home.procKicker":"素材と製造工程","home.procTitle":"一枚の海苔から、おなじみの香りへ",
  "home.b2bKicker":"ギフト・法人向け","home.b2bTitle":"季節の贈り物も、真心こめて",
  "home.b2bLead":"味付け海苔ギフト、トリュフ岩焼き、韓国風岩焼きの手提げギフトセットで、堂々とした贈り物に。法人の大量仕入れ、流通への卸し、ブランドコラボ、OEM／ODMまで、幅広く対応いたします。",
  "home.bf1t":"季節のギフトセット","home.bf1d":"手提げ式のパッケージで、ご訪問やビジネスギフトにも最適。","home.bf2t":"大量仕入れ","home.bf2d":"量販、共同購入、法人福利厚生のご購入まで、お得な条件をご相談ください。","home.bf3t":"OEM・コラボ","home.bf3d":"OEM／ODM製造、ブランドコラボ、異業種連携。",
  "home.b2bLink":"ビジネスプランを見る",
  "home.ctaTitle":"お久しぶりです、高岡屋をあなたへ","home.ctaText":"おなじみの海苔の香りを、今すぐオンラインで。ご自宅へ、そして心へお届けします。",
  "tag.nori":"海苔","tag.craft":"職人の技","tag.b2b":"法人連携","tag.years":"三十余年","tag.quality":"安定した品質",
  /* 製造工程 6ステップ */
  "proc.1t":"原料の海藻","proc.1d":"旬の一番摘み海藻を厳選","proc.2t":"洗浄・脱水","proc.2d":"収穫、洗浄、脱水","proc.3t":"型抜き乾燥","proc.3d":"生海苔に成形","proc.4t":"一度目の焙焼","proc.4d":"焙焼後に味付け","proc.5t":"二度目の焙焼","proc.5d":"香ばしくサクッと、より豊かに","proc.6t":"包装・出荷","proc.6d":"一袋ずつ丁寧に検品",
  /* 商品ページ */
  "products.headKicker":"商品センター","products.headTitle":"すべての商品","products.headText":"毎日のお供、気軽なおやつ、季節の贈り物まで——高岡屋海苔の全シリーズ、すべてヴィーガン対応。","products.count":"全 {n} 商品",
  "products.ctaTitle":"大量仕入れやOEMをお考えですか？","products.ctaText":"法人ギフト、流通への卸し、共同購入の優待、OEM／ODMまで、ぜひご相談ください。",
  /* ブランドストーリー */
  "story.headKicker":"お久しぶりです、高岡屋をあなたへ","story.headTitle":"あのおなじみの香りを、三十余年守り続けて","story.headText":"炊きたてのご飯のお供から、家族で楽しむおやつまで、おなじみの海苔の香りを毎日の暮らしへ。",
  "story.introKicker":"高岡屋について","story.introTitle":"日々に寄り添うおなじみの味わい",
  "story.introLead":"高岡屋海苔は、台湾を代表する老舗海苔ブランドのひとつです。1980年代から台湾の海苔市場を深耕し、日本の技術と現地での製品開発を通じて、確かな海苔専門ブランドとしての地位を築いてきました。",
  "story.introP2":"名フレーズ「お久しぶりです、高岡屋をあなたへ」は、幾世代もの食卓の記憶に寄り添ってきました。三十余年にわたり、私たちは天然素材を厳選し、じっくり炊き上げ焙焼する製法で、海苔のもっとも香ばしくサクッとした姿を引き出してきました——このおなじみの味こそ、高岡屋が守り続けたい味わいです。",
  "story.tlKicker":"ブランドの歩み","story.tlTitle":"これまでの高岡屋",
  "story.tl1y":"1980年代","story.tl1h":"台湾の海苔市場を深耕","story.tl1p":"日本の技術を導入し、現地での製品開発と融合させ、海苔専門ブランドの地位を確立。",
  "story.tl2y":"名CMの時代","story.tl2h":"「お久しぶりです、高岡屋をあなたへ」","story.tl2p":"一つのフレーズが台湾中で広まり、多くの人の記憶に残る贈り物の代名詞に。",
  "story.tl3y":"純粋さへのこだわり","story.tl3h":"天然・ヴィーガン海苔の普及","story.tl3p":"天然素材を厳選しヴィーガン対応に。より多くの方に安心してお楽しみいただけるように。",
  "story.tl4y":"三十余年の技","story.tl4h":"職人の焙焼製法が成熟","story.tl4p":"型抜き乾燥、二度焼きにより、香ばしさとサクッとした食感が安定した品質に。",
  "story.tl5y":"今日","story.tl5h":"多彩な製品ラインと協業","story.tl5p":"味付け、岩焼き、海苔ソース、クリスプ、ギフトセットを展開し、大量仕入れやOEMコラボにも対応。",
  "story.procKicker":"素材と製造工程","story.procTitle":"一枚の海苔から、おなじみの香りへ","story.procLead":"10〜12月の旬に摘む一番摘みの海藻を厳選し、六つの工程を経て、口いっぱいに広がる香ばしくサクッとした味わいに。",
  "story.procNoteT":"厳選素材","story.procNoteD":"私たちは特に10〜12月の旬に摘む「一番摘み」の海藻を選びます——一年でもっとも海苔が瑞々しい時季で、風味も食感も格別。高岡屋の香りの原点です。",
  "story.valKicker":"ブランドのこだわり","story.valTitle":"三つのこと、三十年変わらず",
  "story.v1n":"その一","story.v1t":"天然素材を厳選","story.v1d":"天然素材を基本に、ヴィーガン対応。安心して、おなじみの味を。",
  "story.v2n":"その二","story.v2t":"職人の焙焼製法","story.v2d":"型抜き乾燥、味付け後の二度焼きで、海苔の香ばしさとサクッとした食感を閉じ込めます。",
  "story.v3n":"その三","story.v3t":"毎日の食卓に","story.v3d":"お供に、おやつに、贈り物に。日々の暮らしのあらゆる場面に寄り添います。",
  "story.faqKicker":"よくあるご質問","story.faqTitle":"高岡屋海苔について",
  "story.q1":"高岡屋海苔はヴィーガン対応ですか？","story.a1":"はい。高岡屋海苔シリーズは天然素材で製造したヴィーガン対応商品で、ベジタリアンの方も安心してお楽しみいただけます。",
  "story.q2":"保存方法は？","story.a2":"直射日光・高温多湿を避け、冷暗所で保存してください。開封後はサクッとした食感を保つため、お早めにお召し上がりください。賞味期限は品目により約10〜18か月です。パッケージの表示に従ってください。",
  "story.q3":"大量仕入れやOEMは可能ですか？","story.a3":"可能です。法人の大量仕入れ、流通への卸し、共同購入の優待、OEM／ODM製造、ブランドコラボや異業種連携まで対応しております。お気軽にご相談ください。",
  "story.q4":"どこで買えますか？","story.a4":"当公式サイトのオンラインショップのほか、高岡屋 Shopee ストアでもご購入いただけます。大量仕入れやギフトセットの共同購入は、直接お問い合わせください。",
  "story.ctaTitle":"おなじみの味をご自宅へ","story.ctaText":"味付け、岩焼き、海苔ソース、季節のギフトセット。すべてヴィーガン対応で、今すぐオンラインで。",
  /* 大量仕入れ */
  "wh.headKicker":"法人連携・B2B","wh.headTitle":"大量仕入れ・OEM・ブランドコラボ","wh.headText":"三十余年の海苔製造の経験で、仕入れ、卸しからOEM、コラボまで、お客様のニーズに合わせて対応いたします。",
  "wh.svcKicker":"ご提供メニュー","wh.svcTitle":"私たちにできること","wh.svcLead":"流通、共同購入、ギフト、自社ブランドまで、高岡屋は安定した品質と柔軟な対応をご提供します。",
  "wh.s1t":"大量仕入れ","wh.s1d":"量販、法人福利厚生、共同購入、イベント用の数量まで、まとめ買いの優待と安定供給をご提供。","wh.s2t":"流通への卸し","wh.s2d":"実店舗やECプラットフォームへの出品に対応。豊富な品目と包装仕様をサポート。","wh.s3t":"季節ギフト・共同購入","wh.s3d":"味付け、トリュフ岩焼き、韓国風岩焼きの手提げギフトセット。法人ギフトや季節の共同購入に最適。","wh.s4t":"OEM／ODM","wh.s4d":"海苔関連製品の受託製造。ニーズに応じて配合、仕様、包装をご提案します。","wh.s5t":"ブランドコラボ","wh.s5d":"両社のブランドと流通リソースを組み合わせ、コラボ商品や話題を共同開発。","wh.s6t":"異業種連携","wh.s6d":"飲食、EC、ギフト、マーケティング施策など、業界を越えた連携で新たな価値を創造。",
  "wh.whyKicker":"高岡屋を選ぶ理由","wh.whyTitle":"老舗の信頼、安定した品質",
  "wh.w1t":"三十余年の製造経験","wh.w1d":"成熟した焙焼・味付け製法で、安定した信頼の品質。","wh.w2t":"ヴィーガン対応の配合","wh.w2d":"天然素材で製造し、ベジタリアンや多様な市場のニーズに対応。","wh.w3t":"柔軟な仕様対応","wh.w3d":"小袋から樽入り、ギフトセットからOEMまで、豊富な品目からお選びいただけます。","wh.w4t":"高いブランド認知","wh.w4d":"「お久しぶりです、高岡屋をあなたへ」が消費者の心に深く根付いています。",
  "wh.formKicker":"ビジネスのご相談","wh.formTitle":"ご要望をご記入ください","wh.formLead":"ご要望をお知らせください。できるだけ早くご連絡し、お見積りと協業プランをご提案いたします。","wh.formNote":"送信後、お客様のメールソフトで service@gaogangwu.com 宛のメールが開きます。お客様相談ダイヤル 0800-071-9739 へ直接お電話いただくことも可能です。","wh.submit":"相談を送信",
  /* お問い合わせ */
  "ct.headKicker":"お問い合わせ","ct.headTitle":"いつでもお手伝いします","ct.headText":"商品のお問い合わせ、大量仕入れ、OEMや協業まで、メッセージやお電話をお寄せください。できるだけ早くご返信いたします。",
  "ct.infoKicker":"連絡先情報","ct.infoTitle":"さまざまな方法でご連絡いただけます",
  "ct.phoneLabel":"お客様相談ダイヤル","ct.emailLabel":"メール","ct.shopeeLabel":"Shopee ストア","ct.shopeeLink":"高岡屋海苔 Shopee ストア ↗","ct.locLabel":"所在地","ct.locVal":"台北市",
  "ct.bizTitle":"法人連携","ct.bizText":"大量仕入れ、OEM、ブランドコラボをお考えですか？","ct.bizLink":"法人連携ページへ",
  "ct.formTitle":"メッセージを送る","ct.formNote":"送信後、お客様のメールソフトで service@gaogangwu.com 宛のメールが開きます。","ct.submit":"メッセージを送信",
  /* フォーム項目 */
  "f.company":"会社／団体名","f.contact":"ご担当者","f.name":"お名前","f.phone":"お電話番号","f.email":"メールアドレス","f.type":"ご希望の協業タイプ","f.topic":"お問い合わせの件名","f.need":"ご要望の内容","f.msg":"お問い合わせ内容","f.req":"必須","f.select":"選択してください…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"お名前","f.phYou":"お呼びする際のお名前","f.phCompany":"例：○○株式会社","f.phNeed":"ご要望、数量、ご希望の時期やご予算などをご記入ください…","f.phMsg":"お問い合わせになりたい内容をご記入ください…",
  "f.t1":"大量仕入れ","f.t2":"流通への卸し","f.t3":"季節ギフト・共同購入","f.t4":"OEM／ODM","f.t5":"ブランドコラボ","f.t6":"異業種連携","f.t7":"その他",
  "f.o1":"商品のお問い合わせ","f.o2":"ご注文・配送","f.o3":"大量仕入れ","f.o4":"OEM・コラボ","f.o5":"その他",
  /* meta */
  "meta.home.title":"高岡屋海苔｜お久しぶりです、高岡屋をあなたへ・三十余年の職人海苔","meta.home.desc":"高岡屋海苔、日々に寄り添うおなじみの味わい。三十余年の専門的な製造技術で天然素材を厳選。味付け海苔、岩焼き海苔、海苔ソース、季節のギフトセット、すべてヴィーガン対応。オンラインでご購入いただけます。",
  "meta.products.title":"すべての商品｜高岡屋海苔","meta.products.desc":"高岡屋海苔の全シリーズ：味付け海苔、岩焼き海苔、海苔ソース、アーモンドクリスプ、季節のギフトセット。すべてヴィーガン対応。オンラインでご購入いただけます。",
  "meta.story.title":"ブランドストーリー｜高岡屋海苔","meta.story.desc":"高岡屋海苔のブランドストーリー：三十余年の職人の技、旬の海藻を厳選、すべてヴィーガン対応。",
  "meta.wholesale.title":"大量仕入れ・OEM・ブランドコラボ｜高岡屋海苔","meta.wholesale.desc":"高岡屋海苔の法人連携：大量仕入れ、流通への卸し、OEM／ODM、ブランドコラボ。",
  "meta.contact.title":"お問い合わせ｜高岡屋海苔","meta.contact.desc":"高岡屋海苔へのお問い合わせ：お客様相談ダイヤル 0800-071-9739、service@gaogangwu.com。",
  "meta.cart.title":"カート｜高岡屋海苔","meta.cart.desc":"高岡屋海苔のショッピングカート。",
  /* 商品（10品目） */
  "prod.jiagai.name":"極上 半切りカルシウム味付け海苔","prod.jiagai.short":"定番の味付け海苔に、カルシウムを配合。","prod.jiagai.desc":"定番の味付け海苔にカルシウム配合をプラス。海苔の旨みと香り、サクッとした食感はそのままに。ご飯のお供にも、そのままでも。","prod.jiagai.usage":"ご飯やおにぎりに添えて、または手軽なおやつに。","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12か月","prod.jiagai.box":"20袋/箱",
  "prod.mifu3.name":"味付け6束海苔（3個セット）","prod.mifu3.short":"おなじみの味付け風味、小分けでシェアに便利。","prod.mifu3.desc":"おなじみの味付け海苔の風味を小分けパックに。シェアにも便利で、ご飯やおにぎり、手軽なおやつにもぴったり。","prod.mifu3.usage":"小束の個包装で、持ち運びもシェアも便利。","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12か月","prod.mifu3.box":"8袋/箱",
  "prod.jingji42.name":"特選お徳用パック 42束入り","prod.jingji42.short":"定番の味付け海苔のファミリーシェアパック。","prod.jingji42.desc":"定番の味付け海苔のファミリーシェアパック。42束入りで食べる分だけ取り出しやすく、毎日の食卓や大人数でのシェアに最適。","prod.jingji42.usage":"ご家庭の常備や大人数でのシェアにお得な選択。","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12か月","prod.jingji42.box":"12袋/箱",
  "prod.banqie.name":"半切り味付け海苔","prod.banqie.short":"半切りサイズで、ご飯のお供や巻きものに便利。","prod.banqie.desc":"半切りサイズで、ご飯のお供やご飯を巻くのに便利。海苔の旨みと味付けの風味が、毎日の白ごはんや軽食をより豊かに。","prod.banqie.usage":"手巻き、巻き寿司、ご飯のお供にぴったり。","prod.banqie.spec":"20g","prod.banqie.shelf":"12か月","prod.banqie.box":"20袋/箱",
  "prod.sanqie.name":"極上 三切り岩焼き海苔","prod.sanqie.short":"サクッと香ばしく、塩がごま油の香りを引き立てます。","prod.sanqie.desc":"サクッと香ばしく、塩がごま油の香りと海苔本来の味わいを引き立てます。そのまま、ご飯と一緒に、おにぎりを巻いても。","prod.sanqie.usage":"そのまま、ご飯と一緒に、おにぎりを巻いて。","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10か月","prod.sanqie.box":"20袋/箱",
  "prod.xingren.name":"アーモンド海苔クリスプ","prod.xingren.short":"サクサク海苔にアーモンド粒と白ごまをプラス。","prod.xingren.desc":"サクサクの海苔に、カリッとしたアーモンド粒と白ごまを合わせ、多層的な食感に。ノンフライ製法で、午後のおやつや気軽なシェアにぴったり。","prod.xingren.usage":"ティータイム、ドラマのお供、シェアに人気のおやつ。","prod.xingren.spec":"40g","prod.xingren.shelf":"12か月","prod.xingren.box":"30袋/箱",
  "prod.jiang.name":"海苔ソース（椎茸佃煮）","prod.jiang.short":"椎茸入りの海苔佃煮、コク深い味わい。","prod.jiang.desc":"椎茸入りの海苔佃煮、コク深い味わい。海苔、椎茸醤油、砂糖でじっくり煮込み、お粥や混ぜご飯に、パンや蒸しパンにも。","prod.jiang.usage":"お粥、混ぜご飯、パンや蒸しパンに。","prod.jiang.spec":"150g","prod.jiang.shelf":"18か月","prod.jiang.box":"48瓶/箱",
  "prod.mifu-gift72.name":"味付け海苔ギフトセット（72束）","prod.mifu-gift72.short":"定番の味付け海苔、季節の贈り物の定番。","prod.mifu-gift72.desc":"定番の味付け海苔ギフトセット。季節の贈り物やご親族・ご友人とのシェアに最適。樽入りデザインでたっぷりの容量、記憶に残る「お久しぶりです、高岡屋をあなたへ」の定番品です。","prod.mifu-gift72.usage":"お正月の贈り物やご親族訪問の堂々とした一品。","prod.mifu-gift72.spec":"67.2g（72束）","prod.mifu-gift72.shelf":"12か月","prod.mifu-gift72.box":"6樽/箱",
  "prod.songlu-gift.name":"トリュフ岩焼き海苔 12枚入りギフトセット","prod.songlu-gift.short":"トリュフの風味と海苔の塩気、豊かなきのこの香り。","prod.songlu-gift.desc":"トリュフの風味と海苔の塩気が合わさり、豊かなきのこの香りが広がります。軽やかでサクッとした食感で、そのまま、ご飯を巻いて、お供にも。手提げ式ギフトセットで、堂々とした贈り物に。","prod.songlu-gift.usage":"上質な贈り物やビジネスの手土産に、ワンランク上の選択。","prod.songlu-gift.spec":"54g（4.5g×12入）","prod.songlu-gift.shelf":"10か月","prod.songlu-gift.box":"6箱/箱",
  "prod.hanshi-gift.name":"韓国風岩焼き海苔 12枚入りギフトセット","prod.hanshi-gift.short":"塩がごま油の香りを引き立て、サクッと食べやすい。","prod.hanshi-gift.desc":"塩がごま油の香りと海苔本来の味わいを引き立て、サクッとした食感が毎日のお供やシェアにぴったり。手提げ式ギフトセットで、ご親族・ご友人の訪問や季節の贈り物に便利。","prod.hanshi-gift.usage":"季節の贈り物やご訪問に便利な手提げギフトセット。","prod.hanshi-gift.spec":"54g（4.5g×12入）","prod.hanshi-gift.shelf":"10か月","prod.hanshi-gift.box":"6箱/箱"
};

/* ===== ko ===== */
window.GK=window.GK||{};GK.I18N=GK.I18N||{};
GK.I18N["ko"]={
  "nav.home":"홈","nav.products":"전체 상품","nav.story":"브랜드 스토리","nav.wholesale":"대량 구매・OEM","nav.contact":"문의하기",
  "top.tagline":"오랜만이에요, 다카오카야를 선물합니다 ・ 30여 년의 김 제조 기술","top.shopee":"쇼피 스토어",
  "cart.btn":"장바구니",
  "btn.buy":"바로 구매","btn.add":"장바구니 담기","btn.addShort":"담기","btn.viewAll":"전체 상품 보기",
  "btn.continue":"쇼핑 계속하기","btn.checkout":"결제하기","btn.knowMore":"다카오카야 소개","btn.contactUs":"문의하기","btn.inquire":"협업 상담 문의",
  "card.shelf":"유통기한",
  "cat.all":"전체 상품","cat.mifu":"조미김","cat.yanshao":"암염구이 김","cat.snack":"소스・간식","cat.gift":"선물 세트",
  "badge.vegan":"비건","badge.gift":"선물 세트","badge.calcium":"칼슘 첨가","badge.yanshao":"암염구이 공법","badge.nonfried":"비유탕","badge.shiitake":"표고버섯 함유","badge.share":"나눔 팩","badge.family":"패밀리 사이즈",
  "pd.capacity":"내용량","pd.shelf":"유통기한","pd.box":"박스당 수량","pd.usage":"추천 상황",
  "pd.note":"본 제품은 비건으로, 엄선한 천연 재료를 구이 공법으로 제조합니다. 가격과 규격은 실제 출고 제품을 기준으로 합니다.",
  "pd.related":"관련 상품","pd.relatedK":"이런 상품도 좋아하실 거예요","pd.crumbHome":"홈",
  "pd.notfoundTitle":"상품을 찾을 수 없습니다","pd.notfoundText":"해당 상품이 판매 종료되었거나 주소가 잘못되었을 수 있습니다.","pd.backAll":"전체 상품으로 돌아가기",
  "cart.title":"장바구니","cart.headText":"선택하신 상품과 수량을 확인하고, 익숙한 김의 향을 집으로 가져가 보세요.","cart.summary":"주문 요약","cart.subtotal":"상품 소계","cart.shipping":"배송비","cart.free":"무료","cart.total":"합계",
  "cart.emptyTitle":"장바구니가 비어 있습니다","cart.emptyText":"아직 담은 상품이 없어요. 익숙한 김의 향을 둘러보러 가볼까요.","cart.startShop":"쇼핑 시작하기",
  "cart.freeHint":"{x} 더 담으면 무료 배송","cart.freeReached":"무료 배송 기준을 달성했습니다","cart.shopeeAlt":"쇼피 스토어에서도 주문하실 수 있습니다",
  "cart.remove":"삭제","cart.checkoutToast":"결제・대금・배송 기능이 곧 오픈됩니다",
  "cart.checkoutAlert":"🚧 결제 기능 개발 중\n\n회원 로그인, 온라인 결제, 택배 배송은 2단계에서 오픈될 예정입니다.\n현재는 주문 내용을 전화나 이메일로 문의해 주시거나, 쇼피 스토어에서 주문해 주세요.",
  "toast.added":"장바구니에 담았습니다: ","toast.removed":"상품을 삭제했습니다",
  "footer.desc":"다카오카야 김, 일상에 함께하는 익숙한 맛. 30여 년의 전문 제조 기술로 천연 재료를 엄선하고, 은근하게 졸이고 굽는 공법으로 김의 풍미와 향, 바삭함을 선사합니다.",
  "footer.colProducts":"상품 시리즈","footer.colAbout":"다카오카야 소개","footer.colContact":"문의하기",
  "footer.phoneLabel":"고객 상담 전화","footer.emailLabel":"이메일","footer.processLink":"제조 공법","footer.rights":"All rights reserved.","footer.slogan":"오랜만이에요, 다카오카야를 선물합니다",
  "unit.months":"{n}개월",
  /* 홈 */
  "home.heroKicker":"1980년대부터 ・ 30여 년의 장인 김","home.brandLabel":"TAKAOKAYA 다카오카야 김",
  "home.h1a":"오랜만이에요,","home.h1b":"다카오카야를 선물합니다",
  "home.heroSub":"엄선한 천연 재료를 은근하게 졸이고 굽는 공법으로, 김의 풍미와 향, 바삭함을 살렸습니다——따뜻한 흰쌀밥의 반찬에서 가족이 함께 나누는 간식까지, 익숙한 향을 매일의 일상으로.",
  "home.f1n":"30+","home.f1l":"년의 제조 기술","home.f2n":"비건","home.f2l":"천연 재료로 안심","home.f3n":"10〜12월","home.f3l":"제철 첫 수확 해조","home.fb1t":"비건","home.fb1d":"천연 재료・채식도 안심","home.fb2t":"두 번 구이","home.fb2d":"조미 후 다시 구워 바삭하고 고소하게","home.fb3t":"첫 수확","home.fb3d":"10〜12월 제철 해조 엄선","home.fb4t":"선물하기 좋은","home.fb4d":"명절 선물・쇼핑백 선물 세트",
  "home.featKicker":"추천 상품","home.featTitle":"일상의 반찬・함께 나누는 간식",
  "home.storyKicker":"브랜드 스토리","home.storyTitle":"일상에 함께하는 익숙한 맛",
  "home.storyLead":"다카오카야 김은 \"오랜만이에요, 다카오카야를 선물합니다\"라는 명 광고 문구로 많은 대만 소비자의 기억에 깊이 자리 잡았습니다. 30여 년 동안 저희는 천연 재료를 엄선하고, 굽고 은근하게 졸이는 공법으로 그 익숙한 김의 향을 지켜 왔습니다.",
  "home.sf1t":"엄선 재료","home.sf1d":"10〜12월 제철에 수확한 첫 수확 해조를 사용해 신선도와 풍미가 더욱 뛰어납니다.","home.sf2t":"장인의 공법","home.sf2d":"틀 성형 건조, 1차 구이, 조미, 2차 구이로 더욱 풍부한 맛을 냅니다.","home.sf3t":"비건","home.sf3d":"천연 재료로 만들어 채식하는 분도 안심하고 즐기실 수 있습니다.",
  "home.storyLink":"전체 스토리와 공법 보기",
  "home.procKicker":"재료와 제조 공법","home.procTitle":"한 장의 김에서 익숙한 향까지",
  "home.b2bKicker":"선물・기업 구매","home.b2bTitle":"명절 선물도 정성을 담아",
  "home.b2bLead":"조미김 선물 세트, 트러플 암염구이, 한국식 암염구이 쇼핑백 선물 세트로 품격 있는 선물을. 기업 대량 구매, 유통 입점, 브랜드 컬래버, OEM／ODM까지 모두 맞춰 드립니다.",
  "home.bf1t":"명절 선물 세트","home.bf1d":"쇼핑백형 포장으로 방문 선물, 비즈니스 선물에 모두 좋습니다.","home.bf2t":"대량 구매","home.bf2d":"도매, 공동구매, 기업 복지 구매까지, 혜택을 문의해 주세요.","home.bf3t":"OEM・컬래버","home.bf3d":"OEM／ODM 제조, 브랜드 컬래버, 이업종 협업.",
  "home.b2bLink":"협업 방안 알아보기",
  "home.ctaTitle":"오랜만이에요, 다카오카야를 선물합니다","home.ctaText":"익숙한 김의 향을 지금 온라인에서. 집으로, 그리고 마음으로 전해 드립니다.",
  "tag.nori":"김","tag.craft":"장인의 기술","tag.b2b":"기업 협업","tag.years":"30여 년","tag.quality":"안정된 품질",
  /* 제조 공법 6단계 */
  "proc.1t":"원료 해조","proc.1d":"제철 첫 수확 해조 엄선","proc.2t":"세척・탈수","proc.2d":"수확, 세척, 탈수","proc.3t":"틀 성형 건조","proc.3d":"생김으로 성형","proc.4t":"1차 구이","proc.4d":"구운 뒤 조미","proc.5t":"2차 구이","proc.5d":"바삭하고 고소하게, 더욱 풍부하게","proc.6t":"포장・출고","proc.6d":"한 봉지씩 꼼꼼히 검수",
  /* 상품 페이지 */
  "products.headKicker":"상품 센터","products.headTitle":"전체 상품","products.headText":"일상의 반찬, 가벼운 간식, 명절 선물까지——다카오카야 김 전 시리즈, 모두 비건입니다.","products.count":"총 {n}개 상품",
  "products.ctaTitle":"대량 구매나 OEM이 필요하신가요?","products.ctaText":"기업 선물, 유통 입점, 공동구매 혜택, OEM／ODM까지, 저희와 상담해 보세요.",
  /* 브랜드 스토리 */
  "story.headKicker":"오랜만이에요, 다카오카야를 선물합니다","story.headTitle":"그 익숙한 향을 30여 년간 지켜 왔습니다","story.headText":"따뜻한 흰쌀밥의 반찬에서 가족이 함께 나누는 간식까지, 익숙한 김의 향을 매일의 일상으로.",
  "story.introKicker":"다카오카야 소개","story.introTitle":"일상에 함께하는 익숙한 맛",
  "story.introLead":"다카오카야 김은 대만을 대표하는 전통 김 브랜드 중 하나입니다. 1980년대부터 대만 김 시장을 다져 왔으며, 일본의 기술과 현지 제품 개발을 통해 뚜렷한 김 전문 브랜드 이미지를 확립해 왔습니다.",
  "story.introP2":"\"오랜만이에요, 다카오카야를 선물합니다\"라는 명 문구는 여러 세대의 식탁 기억과 함께해 왔습니다. 30여 년 동안 저희는 언제나 천연 재료를 엄선하고, 은근하게 졸이고 굽는 공법으로 김의 가장 고소하고 바삭한 모습을 담아 왔습니다——이 익숙함이 바로 다카오카야가 계속 지키고 싶은 맛입니다.",
  "story.tlKicker":"브랜드 발자취","story.tlTitle":"지금까지의 다카오카야",
  "story.tl1y":"1980년대","story.tl1h":"대만 김 시장을 다지다","story.tl1p":"일본의 기술을 도입하고 현지 제품 개발과 결합해 김 전문 브랜드 이미지를 다졌습니다.",
  "story.tl2y":"명 광고의 시대","story.tl2h":"\"오랜만이에요, 다카오카야를 선물합니다\"","story.tl2p":"하나의 광고 문구가 대만 전역에 퍼지며, 많은 이들의 기억 속 선물의 대명사가 되었습니다.",
  "story.tl3y":"순수함에 대한 고집","story.tl3h":"천연・비건 김의 확산","story.tl3p":"천연 재료를 엄선하고 비건으로 만들어, 더 많은 분이 안심하고 즐길 수 있도록.",
  "story.tl4y":"30여 년의 기술","story.tl4h":"장인의 구이 공법이 무르익다","story.tl4p":"틀 성형 건조와 두 번 구이로 고소함과 바삭함이 안정된 품질에 이르렀습니다.",
  "story.tl5y":"오늘","story.tl5h":"다양한 제품군과 협업","story.tl5p":"조미김, 암염구이, 김 소스, 크리스프, 선물 세트를 함께 전개하며, 대량 구매와 OEM 컬래버도 제공합니다.",
  "story.procKicker":"재료와 제조 공법","story.procTitle":"한 장의 김에서 익숙한 향까지","story.procLead":"10〜12월 제철에 따는 첫 수확 해조를 엄선해, 여섯 단계의 공정을 거쳐 입안 가득 고소하고 바삭한 맛을 완성합니다.",
  "story.procNoteT":"엄선 재료","story.procNoteD":"저희는 특별히 10〜12월 제철에 따는 \"첫 수확\" 해조를 고릅니다——일 년 중 김이 가장 싱그러운 시기로, 풍미와 식감이 한층 뛰어난, 다카오카야 향의 시작점입니다.",
  "story.valKicker":"브랜드의 고집","story.valTitle":"세 가지, 30년 변함없이",
  "story.v1n":"하나","story.v1t":"천연 재료 엄선","story.v1d":"천연 재료를 바탕으로, 비건으로 만들어 안심하고 익숙하게 즐기실 수 있습니다.",
  "story.v2n":"둘","story.v2t":"장인의 구이 공법","story.v2d":"틀 성형 건조, 조미 후 두 번 구이로 김의 고소함과 바삭함을 가둡니다.",
  "story.v3n":"셋","story.v3t":"일상의 식탁 속으로","story.v3d":"반찬으로, 간식으로, 선물로. 매일의 일상 장면에 함께합니다.",
  "story.faqKicker":"자주 묻는 질문","story.faqTitle":"다카오카야 김에 대하여",
  "story.q1":"다카오카야 김은 비건인가요?","story.a1":"네. 다카오카야 김 시리즈 제품은 천연 재료로 만든 비건 제품으로, 채식하는 분도 안심하고 즐기실 수 있습니다.",
  "story.q2":"어떻게 보관하나요?","story.a2":"직사광선과 고온다습을 피해 서늘하고 건조한 곳에 보관해 주세요. 개봉 후에는 바삭함을 유지하기 위해 되도록 빨리 드시길 권장합니다. 각 품목의 유통기한은 약 10〜18개월이며, 포장 표기를 기준으로 해 주세요.",
  "story.q3":"대량 구매나 OEM이 가능한가요?","story.a3":"가능합니다. 저희는 기업 대량 구매, 유통 입점, 공동구매 혜택, 그리고 OEM／ODM 제조와 브랜드 컬래버, 이업종 협업을 제공합니다. 언제든 문의해 주세요.",
  "story.q4":"어디서 살 수 있나요?","story.a4":"본 공식 홈페이지에서 온라인으로 구매하시거나, 다카오카야 쇼피 스토어에서도 주문하실 수 있습니다. 대량 구매와 선물 세트 공동구매는 직접 문의해 주세요.",
  "story.ctaTitle":"익숙한 맛을 집으로","story.ctaText":"조미김, 암염구이, 김 소스, 명절 선물 세트까지. 모두 비건으로, 지금 온라인에서 구매하실 수 있습니다.",
  /* 대량 구매 */
  "wh.headKicker":"기업 협업・B2B","wh.headTitle":"대량 구매・OEM・브랜드 컬래버","wh.headText":"30여 년의 김 제조 경험으로, 구매, 입점부터 OEM과 컬래버까지, 고객님의 니즈에 맞춰 드립니다.",
  "wh.svcKicker":"협업 항목","wh.svcTitle":"저희가 해드릴 수 있는 일","wh.svcLead":"유통, 공동구매, 선물, 자체 브랜드까지, 다카오카야는 안정된 품질과 유연한 협업을 제공합니다.",
  "wh.s1t":"대량 구매","wh.s1d":"도매, 기업 복지, 공동구매, 행사용 물량까지, 대량 구매 혜택과 안정적인 공급을 제공합니다.","wh.s2t":"유통 입점","wh.s2d":"오프라인 매장, 이커머스 플랫폼 입점 협업과 전 품목・포장 규격 지원.","wh.s3t":"명절 선물・공동구매","wh.s3d":"조미김, 트러플 암염구이, 한국식 암염구이 쇼핑백 선물 세트로 기업 선물과 명절 공동구매에 적합합니다.","wh.s4t":"OEM／ODM","wh.s4d":"김 관련 제품 위탁 제조로, 니즈에 따라 배합, 규격, 포장을 기획해 드립니다.","wh.s5t":"브랜드 컬래버","wh.s5d":"양사의 브랜드와 유통 자원을 결합해 컬래버 상품과 화제를 함께 개발합니다.","wh.s6t":"이업종 협업","wh.s6d":"외식, 이커머스, 선물, 마케팅 행사 등 업종을 넘나드는 협업으로 새로운 가치를 함께 만듭니다.",
  "wh.whyKicker":"다카오카야를 선택하는 이유","wh.whyTitle":"전통 브랜드의 신뢰, 안정된 품질",
  "wh.w1t":"30여 년의 제조 경험","wh.w1d":"무르익은 구이・조미 공법으로 안정적이고 믿을 수 있는 품질.","wh.w2t":"비건 배합","wh.w2d":"천연 재료로 만들어 채식과 다양한 시장의 니즈에 부합합니다.","wh.w3t":"유연한 규격 대응","wh.w3d":"소포장부터 통 포장, 선물 세트부터 OEM까지 다양한 품목을 선택하실 수 있습니다.","wh.w4t":"높은 브랜드 인지도","wh.w4d":"\"오랜만이에요, 다카오카야를 선물합니다\"가 소비자의 마음에 깊이 자리 잡았습니다.",
  "wh.formKicker":"비즈니스 문의","wh.formTitle":"협업 요청 작성","wh.formLead":"요청 사항을 남겨 주시면, 최대한 빨리 연락드려 견적과 협업 방안을 제안해 드리겠습니다.","wh.formNote":"전송 후 고객님의 메일로 service@gaogangwu.com 앞 메일이 열립니다. 고객 상담 전화 0800-071-9739로 직접 전화하실 수도 있습니다.","wh.submit":"문의 보내기",
  /* 문의 */
  "ct.headKicker":"문의하기","ct.headTitle":"언제든 도와드립니다","ct.headText":"상품 문의, 대량 구매, OEM과 협업까지, 메시지를 남기거나 전화 주시면 최대한 빨리 답변드리겠습니다.",
  "ct.infoKicker":"연락처 정보","ct.infoTitle":"다양한 방법으로 연락하실 수 있습니다",
  "ct.phoneLabel":"고객 상담 전화","ct.emailLabel":"이메일","ct.shopeeLabel":"쇼피 스토어","ct.shopeeLink":"다카오카야 김 쇼피 스토어 ↗","ct.locLabel":"소재지","ct.locVal":"타이베이시",
  "ct.bizTitle":"기업 협업","ct.bizText":"대량 구매, OEM이나 브랜드 컬래버가 필요하신가요?","ct.bizLink":"기업 협업 페이지로",
  "ct.formTitle":"메시지 남기기","ct.formNote":"전송 후 고객님의 메일로 service@gaogangwu.com 앞 메일이 열립니다.","ct.submit":"메시지 보내기",
  /* 폼 항목 */
  "f.company":"회사／단체명","f.contact":"담당자","f.name":"성함","f.phone":"연락처","f.email":"이메일","f.type":"협업 유형","f.topic":"문의 주제","f.need":"요청 내용","f.msg":"문의 내용","f.req":"필수","f.select":"선택해 주세요…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"성함","f.phYou":"어떻게 불러드리면 될까요","f.phCompany":"예: ○○기업 유한회사","f.phNeed":"요청 사항, 수량, 예상 일정이나 예산 등을 적어 주세요…","f.phMsg":"문의하고 싶은 내용을 남겨 주세요…",
  "f.t1":"대량 구매","f.t2":"유통 입점","f.t3":"명절 선물・공동구매","f.t4":"OEM／ODM","f.t5":"브랜드 컬래버","f.t6":"이업종 협업","f.t7":"기타",
  "f.o1":"상품 문의","f.o2":"주문과 배송","f.o3":"대량 구매","f.o4":"OEM・컬래버","f.o5":"기타",
  /* meta */
  "meta.home.title":"다카오카야 김｜오랜만이에요, 다카오카야를 선물합니다・30여 년의 장인 김","meta.home.desc":"다카오카야 김, 일상에 함께하는 익숙한 맛. 30여 년의 전문 제조 기술로 천연 재료를 엄선. 조미김, 암염구이 김, 김 소스, 명절 선물 세트까지 모두 비건. 온라인에서 구매하세요.",
  "meta.products.title":"전체 상품｜다카오카야 김","meta.products.desc":"다카오카야 김 전 시리즈: 조미김, 암염구이 김, 김 소스, 아몬드 크리스프, 명절 선물 세트까지 모두 비건. 온라인에서 구매하세요.",
  "meta.story.title":"브랜드 스토리｜다카오카야 김","meta.story.desc":"다카오카야 김 브랜드 스토리: 30여 년의 장인 기술, 제철 해조 엄선, 모두 비건.",
  "meta.wholesale.title":"대량 구매・OEM・브랜드 컬래버｜다카오카야 김","meta.wholesale.desc":"다카오카야 김 기업 협업: 대량 구매, 유통 입점, OEM／ODM과 브랜드 컬래버.",
  "meta.contact.title":"문의하기｜다카오카야 김","meta.contact.desc":"다카오카야 김 문의: 고객 상담 전화 0800-071-9739, service@gaogangwu.com.",
  "meta.cart.title":"장바구니｜다카오카야 김","meta.cart.desc":"다카오카야 김 장바구니.",
  /* 상품(10개 품목) */
  "prod.jiagai.name":"극품 반절 칼슘 조미김","prod.jiagai.short":"클래식 조미김에 칼슘 배합을 더했습니다.","prod.jiagai.desc":"클래식 조미김에 칼슘 배합을 더해, 김의 풍미와 향, 바삭한 식감을 그대로 살렸습니다. 반찬으로도, 그대로도 좋습니다.","prod.jiagai.usage":"밥이나 주먹밥에 곁들이거나 간편한 간식으로.","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12개월","prod.jiagai.box":"20봉/박스",
  "prod.mifu3.name":"조미 6속 김(3개 세트)","prod.mifu3.short":"익숙한 조미 풍미, 소분 포장으로 나눠 먹기 편해요.","prod.mifu3.desc":"익숙한 조미김의 풍미를 작은 묶음으로 소분해 나눠 먹기 편하고, 밥이나 주먹밥, 간편한 간식으로도 좋습니다.","prod.mifu3.usage":"낱개 묶음 포장으로 휴대와 나눔 모두 편리.","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12개월","prod.mifu3.box":"8봉/박스",
  "prod.jingji42.name":"특선 실속팩 42속 입","prod.jingji42.short":"클래식 조미김의 패밀리 나눔 포장.","prod.jingji42.desc":"클래식 조미김의 패밀리 나눔 포장. 42속 입으로 먹을 만큼 꺼내기 편해, 일상 식탁과 여럿이 나눠 먹기에 좋습니다.","prod.jingji42.usage":"가정 상비와 여럿이 나누기에 알뜰한 선택.","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12개월","prod.jingji42.box":"12봉/박스",
  "prod.banqie.name":"반절 조미김","prod.banqie.short":"반절 규격으로 반찬과 밥 싸기에 편리.","prod.banqie.desc":"반절 규격으로 반찬과 밥 싸기에 편리합니다. 김의 풍미와 조미가 어우러져 일상의 흰쌀밥과 가벼운 식사를 더욱 풍부하게.","prod.banqie.usage":"밥 싸기, 김밥 말기, 밥반찬 모두 좋아요.","prod.banqie.spec":"20g","prod.banqie.shelf":"12개월","prod.banqie.box":"20봉/박스",
  "prod.sanqie.name":"극품 삼절 암염구이 김","prod.sanqie.short":"바삭하고 고소하며, 소금이 참기름 향을 돋웁니다.","prod.sanqie.desc":"바삭하고 고소하며, 소금이 참기름 향과 김 본연의 맛을 돋웁니다. 그대로, 밥과 함께, 주먹밥을 말아도 좋습니다.","prod.sanqie.usage":"그대로, 밥과 함께, 주먹밥을 말아서.","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10개월","prod.sanqie.box":"20봉/박스",
  "prod.xingren.name":"아몬드 김 크리스프","prod.xingren.short":"바삭한 김에 아몬드 알갱이와 흰깨를 더했습니다.","prod.xingren.desc":"바삭한 김에 아삭한 아몬드 알갱이와 흰깨를 더해 다채로운 식감을 냅니다. 비유탕으로 만들어 티타임이나 가벼운 나눔에 딱입니다.","prod.xingren.usage":"티타임, 정주행, 나눔에 인기 간식.","prod.xingren.spec":"40g","prod.xingren.shelf":"12개월","prod.xingren.box":"30봉/박스",
  "prod.jiang.name":"김 소스(표고 츠쿠다니)","prod.jiang.short":"표고를 넣은 김 조림으로 깊고 진한 맛.","prod.jiang.desc":"표고를 넣은 김 조림으로 깊고 진한 맛. 김, 표고 간장, 설탕으로 은근하게 졸여, 죽이나 비빔밥에, 빵이나 찐빵에도 곁들일 수 있습니다.","prod.jiang.usage":"죽, 비빔밥, 빵이나 찐빵에.","prod.jiang.spec":"150g","prod.jiang.shelf":"18개월","prod.jiang.box":"48병/박스",
  "prod.mifu-gift72.name":"조미김 선물 세트(72속)","prod.mifu-gift72.short":"클래식 조미김, 명절 선물 1순위.","prod.mifu-gift72.desc":"클래식 조미김 선물 세트로 명절 선물과 지인과의 나눔에 적합합니다. 통 포장 디자인에 넉넉한 양으로, 기억 속 \"오랜만이에요, 다카오카야를 선물합니다\"의 클래식 제품입니다.","prod.mifu-gift72.usage":"설 선물, 친지 방문에 품격 있는 선택.","prod.mifu-gift72.spec":"67.2g(72속)","prod.mifu-gift72.shelf":"12개월","prod.mifu-gift72.box":"6통/박스",
  "prod.songlu-gift.name":"트러플 암염구이 김 12입 선물 세트","prod.songlu-gift.short":"트러플 풍미와 김의 짭짤함, 진한 버섯 향.","prod.songlu-gift.desc":"트러플 풍미와 김의 짭짤함이 어우러져 진한 버섯 향이 감돕니다. 가볍고 바삭해 그대로, 밥을 싸서, 반찬으로도 좋습니다. 쇼핑백형 선물 세트로 품격 있는 선물에 어울립니다.","prod.songlu-gift.usage":"고급스러운 선물과 비즈니스 답례품에 한 단계 위의 선택.","prod.songlu-gift.spec":"54g(4.5g×12입)","prod.songlu-gift.shelf":"10개월","prod.songlu-gift.box":"6박스/박스",
  "prod.hanshi-gift.name":"한국식 암염구이 김 12입 선물 세트","prod.hanshi-gift.short":"소금이 참기름 향을 돋워 바삭하고 부드럽게.","prod.hanshi-gift.desc":"소금이 참기름 향과 김 본연의 맛을 돋우고, 바삭한 식감이 일상 반찬과 나눔에 어울립니다. 쇼핑백형 선물 세트로 친지 방문과 명절 선물에 편리합니다.","prod.hanshi-gift.usage":"명절 선물, 친지 방문에 편리한 쇼핑백 선물 세트.","prod.hanshi-gift.spec":"54g(4.5g×12입)","prod.hanshi-gift.shelf":"10개월","prod.hanshi-gift.box":"6박스/박스"
};

/* ===== id ===== */
window.GK=window.GK||{};GK.I18N=GK.I18N||{};
GK.I18N["id"]={
  "nav.home":"Beranda","nav.products":"Semua Produk","nav.story":"Kisah Merek","nav.wholesale":"Pembelian Besar・OEM","nav.contact":"Hubungi Kami",
  "top.tagline":"Lama tak jumpa — hadiah Takaokaya ・ lebih dari 30 tahun keahlian membuat nori","top.shopee":"Toko Shopee",
  "cart.btn":"Keranjang",
  "btn.buy":"Beli Sekarang","btn.add":"Tambah ke Keranjang","btn.addShort":"Tambah","btn.viewAll":"Lihat Semua Produk",
  "btn.continue":"Lanjut Belanja","btn.checkout":"Lanjut ke Pembayaran","btn.knowMore":"Kenali Takaokaya","btn.contactUs":"Hubungi Kami","btn.inquire":"Tanya Peluang Kerja Sama",
  "card.shelf":"Masa simpan",
  "cat.all":"Semua Produk","cat.mifu":"Nori Berbumbu","cat.yanshao":"Nori Panggang Batu","cat.snack":"Saus・Camilan","cat.gift":"Seri Kotak Hadiah",
  "badge.vegan":"Vegan","badge.gift":"Kotak Hadiah","badge.calcium":"Ditambah Kalsium","badge.yanshao":"Panggang Batu","badge.nonfried":"Tanpa Digoreng","badge.shiitake":"Dengan Shiitake","badge.share":"Kemasan Berbagi","badge.family":"Ukuran Keluarga",
  "pd.capacity":"Berat bersih","pd.shelf":"Masa simpan","pd.box":"Per karton","pd.usage":"Cocok untuk",
  "pd.note":"Produk ini vegan, dibuat dari bahan alami pilihan dengan proses pemanggangan. Harga dan spesifikasi mengikuti produk yang dikirim.",
  "pd.related":"Produk Terkait","pd.relatedK":"Anda mungkin juga suka","pd.crumbHome":"Beranda",
  "pd.notfoundTitle":"Produk tidak ditemukan","pd.notfoundText":"Produk ini mungkin telah ditarik atau tautannya salah.","pd.backAll":"Kembali ke semua produk",
  "cart.title":"Keranjang Belanja","cart.headText":"Periksa produk dan jumlah pilihan Anda — siap membawa pulang aroma nori yang akrab.","cart.summary":"Ringkasan Pesanan","cart.subtotal":"Subtotal","cart.shipping":"Ongkir","cart.free":"Gratis","cart.total":"Total",
  "cart.emptyTitle":"Keranjang Anda kosong","cart.emptyText":"Belum ada produk — yuk jelajahi aroma nori yang akrab itu.","cart.startShop":"Mulai Belanja",
  "cart.freeHint":"Beli {x} lagi untuk gratis ongkir","cart.freeReached":"Gratis ongkir tercapai","cart.shopeeAlt":"Bisa juga pesan di toko Shopee kami",
  "cart.remove":"Hapus","cart.checkoutToast":"Pembayaran, transaksi & pengiriman segera hadir",
  "cart.checkoutAlert":"🚧 Fitur pembayaran sedang dikembangkan\n\nLogin anggota, pembayaran online, dan pengiriman akan dibuka pada tahap kedua.\nUntuk saat ini, silakan hubungi kami lewat telepon atau email, atau pesan melalui toko Shopee kami.",
  "toast.added":"Ditambahkan ke keranjang: ","toast.removed":"Produk dihapus",
  "footer.desc":"Takaokaya Nori — cita rasa akrab yang menemani keseharian. Lebih dari 30 tahun keahlian, bahan alami pilihan, direbus perlahan dan dipanggang untuk menghadirkan keharuman dan kerenyahan nori.",
  "footer.colProducts":"Seri Produk","footer.colAbout":"Tentang Takaokaya","footer.colContact":"Hubungi Kami",
  "footer.phoneLabel":"Layanan pelanggan","footer.emailLabel":"Email","footer.processLink":"Cara pembuatan","footer.rights":"Hak cipta dilindungi.","footer.slogan":"Lama tak jumpa — hadiah Takaokaya",
  "unit.months":"{n} bulan",
  "home.heroKicker":"Sejak era 1980-an ・ lebih dari 30 tahun nori buatan ahli","home.brandLabel":"TAKAOKAYA Nori",
  "home.h1a":"Lama tak jumpa,","home.h1b":"hadiah Takaokaya",
  "home.heroSub":"Bahan alami pilihan, direbus perlahan dan dipanggang untuk menghadirkan keharuman dan kerenyahan nori — dari sepiring nasi hangat hingga camilan bersama keluarga, membawa aroma yang akrab ke setiap hari.",
  "home.f1n":"30+","home.f1l":"tahun keahlian","home.f2n":"Vegan","home.f2l":"bahan alami","home.f3n":"Okt–Des","home.f3l":"panen pertama musim puncak",
  "home.fb1t":"Vegan","home.fb1d":"Bahan alami, tanpa daging","home.fb2t":"Dipanggang dua kali","home.fb2d":"Dibumbui lalu dipanggang lagi, renyah & harum","home.fb3t":"Panen pertama","home.fb3d":"Rumput laut pilihan Okt–Des","home.fb4t":"Siap jadi hadiah","home.fb4d":"Kotak hadiah perayaan & bertangkai",
  "home.featKicker":"Produk Pilihan","home.featTitle":"Teman makan harian & camilan bersama",
  "home.storyKicker":"Kisah Merek","home.storyTitle":"Cita rasa akrab yang menemani keseharian",
  "home.storyLead":"Takaokaya Nori tertanam dalam ingatan banyak konsumen Taiwan lewat slogan klasiknya, \"Lama tak jumpa — hadiah Takaokaya.\" Selama lebih dari 30 tahun, kami tetap memilih bahan alami, dengan pemanggangan dan perebusan perlahan untuk menjaga keharuman nori yang akrab itu.",
  "home.sf1t":"Bahan pilihan","home.sf1d":"Rumput laut panen pertama dari musim puncak Okt–Des, untuk kesegaran dan cita rasa lebih baik.","home.sf2t":"Proses ahli","home.sf2d":"Dicetak-kering, dipanggang pertama, dibumbui, lalu dipanggang lagi untuk lapisan rasa yang lebih kaya.","home.sf3t":"Vegan","home.sf3d":"Dibuat dari bahan alami, cocok untuk vegetarian.",
  "home.storyLink":"Baca kisah & proses lengkapnya",
  "home.procKicker":"Bahan & Proses","home.procTitle":"Dari sehelai rumput laut, menjadi aroma yang akrab",
  "home.b2bKicker":"Hadiah・Pengadaan Perusahaan","home.b2bTitle":"Memberi hadiah di hari istimewa, dengan sepenuh hati",
  "home.b2bLead":"Kotak hadiah nori berbumbu, nori panggang batu truffle dan Korea bertangkai menjadi hadiah yang berkesan. Kami juga melayani pembelian besar, distribusi ritel, kolaborasi merek, dan OEM/ODM.",
  "home.bf1t":"Kotak hadiah perayaan","home.bf1d":"Kemasan bertangkai, cocok untuk kunjungan dan hadiah bisnis.","home.bf2t":"Pembelian besar","home.bf2d":"Grosir, belanja bersama, dan pengadaan kesejahteraan perusahaan — tanyakan harganya.","home.bf3t":"OEM & kolaborasi","home.bf3d":"Produksi OEM/ODM, kolaborasi merek, dan kemitraan lintas industri.",
  "home.b2bLink":"Pelajari opsi kerja sama",
  "home.ctaTitle":"Lama tak jumpa — hadiah Takaokaya","home.ctaText":"Aroma nori yang akrab kini hanya sejauh satu klik — diantar ke rumah, sekaligus menyentuh hati.",
  "tag.nori":"NORI","tag.craft":"Keahlian","tag.b2b":"Kerja Sama","tag.years":"30+ tahun","tag.quality":"Mutu konsisten",
  "proc.1t":"Rumput laut","proc.1d":"Pilih rumput laut panen pertama musim puncak","proc.2t":"Cuci & keringkan","proc.2d":"Dipanen, dicuci, dan ditiriskan","proc.3t":"Cetak & keringkan","proc.3d":"Dibentuk menjadi lembaran nori mentah","proc.4t":"Panggang pertama","proc.4d":"Dipanggang, lalu dibumbui","proc.5t":"Panggang kedua","proc.5d":"Renyah, harum, dan berlapis","proc.6t":"Kemas & kirim","proc.6d":"Diperiksa teliti, kemasan demi kemasan",
  "products.headKicker":"Belanja","products.headTitle":"Semua Produk","products.headText":"Teman makan harian, camilan santai, dan hadiah perayaan — seluruh rangkaian Takaokaya, semuanya vegan.","products.count":"{n} produk",
  "products.ctaTitle":"Butuh pembelian besar atau OEM?","products.ctaText":"Hadiah perusahaan, distribusi ritel, harga belanja bersama, dan OEM/ODM — mari bicarakan.",
  "story.headKicker":"Lama tak jumpa — hadiah Takaokaya","story.headTitle":"Aroma akrab itu, kami jaga selama lebih dari 30 tahun","story.headText":"Dari sepiring nasi hangat hingga camilan bersama keluarga, membawa aroma nori yang akrab ke setiap hari.",
  "story.introKicker":"Tentang Takaokaya","story.introTitle":"Cita rasa akrab yang menemani keseharian",
  "story.introLead":"Takaokaya Nori adalah salah satu merek nori warisan terkemuka di Taiwan. Sejak era 1980-an, merek ini menggarap pasar nori Taiwan, memadukan teknik Jepang dengan pengembangan produk lokal untuk membangun citra merek nori yang khas dan profesional.",
  "story.introP2":"Kalimat klasik \"Lama tak jumpa — hadiah Takaokaya\" telah menemani beberapa generasi di meja makan. Selama lebih dari 30 tahun, kami selalu memilih bahan alami, dengan perebusan perlahan dan keahlian memanggang untuk menghadirkan nori yang paling harum dan renyah — keakraban inilah cita rasa yang ingin terus Takaokaya jaga.",
  "story.tlKicker":"Jejak Perjalanan","story.tlTitle":"Perjalanan Takaokaya",
  "story.tl1y":"Era 1980-an","story.tl1h":"Menggarap pasar nori Taiwan","story.tl1p":"Memperkenalkan teknik Jepang dan pengembangan produk lokal untuk membangun citra merek nori profesional.",
  "story.tl2y":"Era iklan klasik","story.tl2h":"\"Lama tak jumpa — hadiah Takaokaya\"","story.tl2p":"Satu slogan melanda seluruh Taiwan dan menjadi sinonim untuk memberi hadiah.",
  "story.tl3y":"Setia pada kemurnian","story.tl3h":"Mempromosikan nori alami・vegan","story.tl3p":"Bahan alami dan resep vegan, agar lebih banyak orang bisa menikmatinya dengan tenang.",
  "story.tl4y":"30+ tahun keahlian","story.tl4h":"Proses panggang ahli yang matang","story.tl4p":"Cetak-kering dan panggang dua kali menghasilkan keharuman dan kerenyahan yang konsisten.",
  "story.tl5y":"Kini","story.tl5h":"Lini produk beragam & kerja sama","story.tl5p":"Nori berbumbu, panggang batu, saus nori, keripik, dan kotak hadiah berjalan beriringan, ditambah pembelian besar serta kolaborasi OEM.",
  "story.procKicker":"Bahan & Proses","story.procTitle":"Dari sehelai rumput laut, menjadi aroma yang akrab","story.procLead":"Pilih rumput laut panen pertama dari musim puncak Okt–Des, melalui enam tahap menjadi gigitan harum dan renyah.",
  "story.procNoteT":"Bahan pilihan","story.procNoteD":"Kami khusus memilih rumput laut \"panen pertama\" dari musim puncak Okt–Des — masa paling segar sepanjang tahun, dengan cita rasa dan tekstur unggul. Di sinilah aroma Takaokaya bermula.",
  "story.valKicker":"Komitmen Kami","story.valTitle":"Tiga hal, tak berubah selama 30 tahun",
  "story.v1n":"Pertama","story.v1t":"Memilih bahan alami","story.v1d":"Berakar pada bahan alami dan sepenuhnya vegan — menenangkan dan akrab.",
  "story.v2n":"Kedua","story.v2t":"Memanggang ala ahli","story.v2d":"Dicetak-kering, dibumbui, dan dipanggang dua kali untuk mengunci keharuman dan kerenyahan.",
  "story.v3n":"Ketiga","story.v3t":"Menyatu dengan meja makan harian","story.v3d":"Teman makan, camilan, atau hadiah — hadir di setiap hari.",
  "story.faqKicker":"Pertanyaan Umum","story.faqTitle":"Tentang Takaokaya Nori",
  "story.q1":"Apakah Takaokaya Nori vegan?","story.a1":"Ya. Produk Takaokaya Nori dibuat dari bahan alami dan sepenuhnya vegan, cocok untuk vegetarian.",
  "story.q2":"Bagaimana cara menyimpannya?","story.a2":"Simpan di tempat sejuk dan kering, jauh dari sinar matahari langsung, panas, dan lembap; setelah dibuka, segera habiskan agar tetap renyah. Masa simpan sekitar 10–18 bulan tergantung produk — ikuti keterangan pada kemasan.",
  "story.q3":"Bisakah memesan dalam jumlah besar atau OEM?","story.a3":"Bisa. Kami menyediakan pembelian besar, distribusi ritel, harga belanja bersama, serta produksi OEM/ODM plus kolaborasi merek dan lintas industri. Silakan hubungi kami.",
  "story.q4":"Di mana bisa membelinya?","story.a4":"Belanja di situs resmi ini atau pesan melalui toko Shopee Takaokaya; untuk pembelian besar dan belanja bersama kotak hadiah, silakan hubungi kami langsung.",
  "story.ctaTitle":"Bawa pulang cita rasa yang akrab","story.ctaText":"Nori berbumbu, panggang batu, saus nori, dan kotak hadiah perayaan — semuanya vegan, kini tersedia online.",
  "wh.headKicker":"Perusahaan・B2B","wh.headTitle":"Pembelian Besar ・ OEM ・ Kolaborasi Merek","wh.headText":"Lebih dari 30 tahun pengalaman produksi nori — dari pengadaan, distribusi, hingga OEM dan kolaborasi, disesuaikan dengan kebutuhan Anda.",
  "wh.svcKicker":"Bidang Kerja Sama","wh.svcTitle":"Apa yang bisa kami lakukan untuk Anda","wh.svcLead":"Baik ritel, belanja bersama, hadiah, maupun merek sendiri, Takaokaya menawarkan mutu konsisten dan kerja sama yang fleksibel.",
  "wh.s1t":"Pembelian besar","wh.s1d":"Grosir, kesejahteraan perusahaan, belanja bersama, dan kebutuhan acara, dengan harga partai dan pasokan yang stabil.","wh.s2t":"Distribusi ritel","wh.s2d":"Pencatatan di ritel fisik dan platform e-commerce, dengan dukungan produk dan spesifikasi kemasan lengkap.","wh.s3t":"Kotak hadiah・belanja bersama","wh.s3d":"Kotak hadiah bertangkai nori berbumbu, truffle, dan panggang batu Korea untuk hadiah perusahaan dan belanja bersama perayaan.","wh.s4t":"OEM / ODM","wh.s4d":"Produksi kontrak produk nori, dengan resep, spesifikasi, dan kemasan sesuai kebutuhan Anda.","wh.s5t":"Kolaborasi merek","wh.s5d":"Memadukan sumber daya dan jaringan kedua merek untuk mengembangkan produk dan kampanye bersama.","wh.s6t":"Kemitraan lintas industri","wh.s6d":"Kerja sama lintas bidang kuliner, e-commerce, hadiah, dan pemasaran untuk menciptakan nilai baru bersama.",
  "wh.whyKicker":"Mengapa Takaokaya","wh.whyTitle":"Kepercayaan merek warisan, mutu yang konsisten",
  "wh.w1t":"30+ tahun pengalaman produksi","wh.w1d":"Proses memanggang dan membumbui yang matang untuk mutu yang andal dan konsisten.","wh.w2t":"Resep vegan","wh.w2d":"Dibuat dari bahan alami, memenuhi kebutuhan vegetarian dan pasar yang beragam.","wh.w3t":"Spesifikasi fleksibel","wh.w3d":"Dari kemasan kecil hingga tong, kotak hadiah hingga OEM — banyak pilihan produk.","wh.w4t":"Daya ingat merek tinggi","wh.w4d":"\"Lama tak jumpa — hadiah Takaokaya\" tertanam dalam benak konsumen.",
  "wh.formKicker":"Pertanyaan Bisnis","wh.formTitle":"Isi kebutuhan kerja sama Anda","wh.formLead":"Tinggalkan kebutuhan Anda, kami akan segera menghubungi Anda dengan penawaran dan opsi kerja sama.","wh.formNote":"Setelah dikirim, email ke service@gaogangwu.com akan terbuka di aplikasi surel Anda; atau hubungi layanan pelanggan 0800-071-9739.","wh.submit":"Kirim Pertanyaan",
  "ct.headKicker":"Hubungi Kami","ct.headTitle":"Siap melayani Anda","ct.headText":"Pertanyaan produk, pembelian besar, OEM, dan kerja sama — tinggalkan pesan atau telepon, kami akan segera membalas.",
  "ct.infoKicker":"Informasi Kontak","ct.infoTitle":"Beragam cara menghubungi kami",
  "ct.phoneLabel":"Layanan pelanggan","ct.emailLabel":"Email","ct.shopeeLabel":"Toko Shopee","ct.shopeeLink":"Takaokaya Nori di Shopee ↗","ct.locLabel":"Lokasi","ct.locVal":"Taipei, Taiwan",
  "ct.bizTitle":"Kerja Sama Perusahaan","ct.bizText":"Butuh pembelian besar, OEM, atau kolaborasi merek?","ct.bizLink":"Ke halaman kerja sama perusahaan",
  "ct.formTitle":"Tinggalkan pesan untuk kami","ct.formNote":"Setelah dikirim, email ke service@gaogangwu.com akan terbuka di aplikasi surel Anda.","ct.submit":"Kirim Pesan",
  "f.company":"Nama perusahaan / instansi","f.contact":"Narahubung","f.name":"Nama","f.phone":"Telepon","f.email":"Email","f.type":"Jenis kerja sama","f.topic":"Subjek","f.need":"Keterangan kebutuhan","f.msg":"Pesan Anda","f.req":"wajib","f.select":"Silakan pilih…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"Nama Anda","f.phYou":"Panggilan Anda","f.phCompany":"Contoh: PT ABC","f.phNeed":"Jelaskan kebutuhan, jumlah, perkiraan jadwal, atau anggaran Anda…","f.phMsg":"Tinggalkan hal yang ingin Anda tanyakan…",
  "f.t1":"Pembelian besar","f.t2":"Distribusi ritel","f.t3":"Kotak hadiah・belanja bersama","f.t4":"OEM / ODM","f.t5":"Kolaborasi merek","f.t6":"Kemitraan lintas industri","f.t7":"Lainnya",
  "f.o1":"Konsultasi produk","f.o2":"Pesanan & pengiriman","f.o3":"Pembelian besar","f.o4":"OEM・kolaborasi","f.o5":"Lainnya",
  "meta.home.title":"Takaokaya Nori｜Lama tak jumpa — hadiah Takaokaya・lebih dari 30 tahun nori buatan ahli","meta.home.desc":"Takaokaya Nori — cita rasa harian yang akrab. Lebih dari 30 tahun keahlian, bahan alami; nori berbumbu, nori panggang batu, saus nori, dan kotak hadiah, semuanya vegan. Belanja online.",
  "meta.products.title":"Semua Produk｜Takaokaya Nori","meta.products.desc":"Seluruh rangkaian Takaokaya: nori berbumbu, nori panggang batu, saus nori, keripik almond, dan kotak hadiah perayaan — semuanya vegan. Belanja online.",
  "meta.story.title":"Kisah Merek｜Takaokaya Nori","meta.story.desc":"Kisah Takaokaya Nori: lebih dari 30 tahun keahlian ahli, rumput laut musim puncak, sepenuhnya vegan.",
  "meta.wholesale.title":"Pembelian Besar・OEM・Kolaborasi Merek｜Takaokaya Nori","meta.wholesale.desc":"Kerja sama perusahaan Takaokaya: pembelian besar, distribusi ritel, OEM/ODM, dan kolaborasi merek.",
  "meta.contact.title":"Hubungi Kami｜Takaokaya Nori","meta.contact.desc":"Hubungi Takaokaya Nori: layanan pelanggan 0800-071-9739, service@gaogangwu.com.",
  "meta.cart.title":"Keranjang｜Takaokaya Nori","meta.cart.desc":"Keranjang belanja Takaokaya Nori.",
  "prod.jiagai.name":"Nori Berbumbu Kalsium Premium Potong Separuh","prod.jiagai.short":"Nori berbumbu klasik dengan tambahan kalsium.","prod.jiagai.desc":"Nori berbumbu klasik dengan resep diperkaya kalsium, mempertahankan keharuman dan tekstur renyah nori. Nikmat sebagai teman makan maupun langsung dimakan.","prod.jiagai.usage":"Dengan nasi, nasi kepal, atau sebagai camilan praktis.","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12 bulan","prod.jiagai.box":"20 bungkus/karton",
  "prod.mifu3.name":"Nori Berbumbu 6 Ikat (paket isi 3)","prod.mifu3.short":"Cita rasa berbumbu yang akrab dalam kemasan praktis untuk berbagi.","prod.mifu3.desc":"Cita rasa nori berbumbu yang akrab dalam ikatan kecil yang mudah dibagi — dengan nasi, nasi kepal, atau sebagai camilan praktis.","prod.mifu3.usage":"Terbagi per porsi, mudah dibawa dan dibagikan.","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12 bulan","prod.mifu3.box":"8 bungkus/karton",
  "prod.jingji42.name":"Paket Hemat Pilihan isi 42 Ikat","prod.jingji42.short":"Kemasan berbagi ukuran keluarga dari nori berbumbu klasik.","prod.jingji42.desc":"Kemasan berbagi ukuran keluarga dari nori berbumbu klasik — 42 ikat, mudah diporsikan, cocok untuk meja makan harian dan berbagi bersama.","prod.jingji42.usage":"Pilihan hemat untuk stok keluarga dan berbagi.","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12 bulan","prod.jingji42.box":"12 bungkus/karton",
  "prod.banqie.name":"Nori Berbumbu Potong Separuh","prod.banqie.short":"Ukuran potong separuh, praktis untuk teman makan dan membungkus nasi.","prod.banqie.desc":"Ukuran potong separuh, praktis untuk teman makan dan membungkus nasi. Keharuman nori berpadu bumbu memperkaya nasi harian dan santapan ringan.","prod.banqie.usage":"Cocok untuk bungkus nasi, gulung sushi, dan teman nasi.","prod.banqie.spec":"20g","prod.banqie.shelf":"12 bulan","prod.banqie.box":"20 bungkus/karton",
  "prod.sanqie.name":"Nori Panggang Batu Premium Potong Tiga","prod.sanqie.short":"Renyah dan gurih, garam menonjolkan aroma minyak wijen.","prod.sanqie.desc":"Renyah dan gurih, dengan garam yang menonjolkan aroma minyak wijen dan cita rasa alami nori. Nikmat dimakan langsung, dengan nasi, atau sebagai bungkus nasi kepal.","prod.sanqie.usage":"Nikmati langsung, dengan nasi, atau sebagai bungkus nasi kepal.","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10 bulan","prod.sanqie.box":"20 bungkus/karton",
  "prod.xingren.name":"Keripik Nori Almond","prod.xingren.short":"Nori renyah berpadu butiran almond dan wijen putih.","prod.xingren.desc":"Nori renyah berpadu butiran almond dan wijen putih untuk tekstur berlapis. Tanpa digoreng, pas untuk teman minum teh sore atau berbagi santai.","prod.xingren.usage":"Camilan favorit untuk waktu teh, maraton serial, dan berbagi.","prod.xingren.spec":"40g","prod.xingren.shelf":"12 bulan","prod.xingren.box":"30 bungkus/karton",
  "prod.jiang.name":"Saus Nori (Tsukudani Shiitake)","prod.jiang.short":"Tsukudani nori kaya rasa dengan shiitake.","prod.jiang.desc":"Tsukudani nori kaya rasa dengan shiitake, direbus perlahan bersama nori, kecap shiitake, dan gula. Nikmat dengan bubur, dicampur nasi, atau dioles pada roti dan bakpau.","prod.jiang.usage":"Dengan bubur, nasi campur, roti, atau bakpau.","prod.jiang.spec":"150g","prod.jiang.shelf":"18 bulan","prod.jiang.box":"48 toples/karton",
  "prod.mifu-gift72.name":"Kotak Hadiah Nori Berbumbu (72 ikat)","prod.mifu-gift72.short":"Nori berbumbu klasik, pilihan utama hadiah perayaan.","prod.mifu-gift72.desc":"Kotak hadiah nori berbumbu klasik untuk hadiah perayaan dan berbagi bersama. Kemasan tong berisi melimpah — sang klasik dari \"Lama tak jumpa — hadiah Takaokaya.\"","prod.mifu-gift72.usage":"Pilihan berkesan untuk hadiah Tahun Baru dan kunjungan keluarga.","prod.mifu-gift72.spec":"67.2g（72 ikat）","prod.mifu-gift72.shelf":"12 bulan","prod.mifu-gift72.box":"6 tong/karton",
  "prod.songlu-gift.name":"Kotak Hadiah Nori Panggang Batu Truffle isi 12","prod.songlu-gift.short":"Truffle berpadu gurih nori, aroma jamur yang kaya.","prod.songlu-gift.desc":"Cita rasa truffle berpadu gurih nori dengan aroma jamur yang kaya. Tipis dan renyah — nikmat dimakan langsung, dengan nasi, atau sebagai teman makan. Kotak hadiah bertangkai, elegan untuk diberikan.","prod.songlu-gift.usage":"Pilihan berkelas untuk hadiah bermutu dan hadiah bisnis.","prod.songlu-gift.spec":"54g（4.5g×12 lembar）","prod.songlu-gift.shelf":"10 bulan","prod.songlu-gift.box":"6 kotak/karton",
  "prod.hanshi-gift.name":"Kotak Hadiah Nori Panggang Batu Korea isi 12","prod.hanshi-gift.short":"Garam menonjolkan aroma minyak wijen, renyah dan menggugah.","prod.hanshi-gift.desc":"Garam menonjolkan aroma minyak wijen dan cita rasa alami nori; teksturnya yang renyah cocok untuk teman makan harian dan berbagi. Kotak hadiah bertangkai untuk kunjungan dan hadiah perayaan.","prod.hanshi-gift.usage":"Kotak hadiah bertangkai untuk hadiah perayaan dan kunjungan.","prod.hanshi-gift.spec":"54g（4.5g×12 lembar）","prod.hanshi-gift.shelf":"10 bulan","prod.hanshi-gift.box":"6 kotak/karton"
};

/* ===== vi ===== */
window.GK=window.GK||{};GK.I18N=GK.I18N||{};
GK.I18N["vi"]={
  "nav.home":"Trang chủ","nav.products":"Tất cả sản phẩm","nav.story":"Câu chuyện thương hiệu","nav.wholesale":"Mua số lượng lớn・Gia công","nav.contact":"Liên hệ",
  "top.tagline":"Lâu rồi không gặp — tặng bạn Takaokaya ・ hơn 30 năm nghề làm rong biển","top.shopee":"Gian hàng Shopee",
  "cart.btn":"Giỏ hàng",
  "btn.buy":"Mua ngay","btn.add":"Thêm vào giỏ","btn.addShort":"Thêm","btn.viewAll":"Xem tất cả sản phẩm",
  "btn.continue":"Tiếp tục mua sắm","btn.checkout":"Tiến hành thanh toán","btn.knowMore":"Tìm hiểu Takaokaya","btn.contactUs":"Liên hệ với chúng tôi","btn.inquire":"Hỏi về phương án hợp tác",
  "card.shelf":"Hạn dùng",
  "cat.all":"Tất cả sản phẩm","cat.mifu":"Rong biển tẩm vị","cat.yanshao":"Rong biển nướng đá","cat.snack":"Sốt・Món ăn vặt","cat.gift":"Dòng hộp quà",
  "badge.vegan":"Thuần chay","badge.gift":"Hộp quà","badge.calcium":"Bổ sung canxi","badge.yanshao":"Nướng đá","badge.nonfried":"Không chiên","badge.shiitake":"Có nấm hương","badge.share":"Gói chia sẻ","badge.family":"Cỡ gia đình",
  "pd.capacity":"Khối lượng tịnh","pd.shelf":"Hạn sử dụng","pd.box":"Mỗi thùng","pd.usage":"Phù hợp cho",
  "pd.note":"Sản phẩm này thuần chay, được làm từ nguyên liệu tự nhiên tuyển chọn bằng phương pháp nướng. Giá và quy cách căn cứ theo sản phẩm thực giao.",
  "pd.related":"Sản phẩm liên quan","pd.relatedK":"Có thể bạn cũng thích","pd.crumbHome":"Trang chủ",
  "pd.notfoundTitle":"Không tìm thấy sản phẩm","pd.notfoundText":"Sản phẩm này có thể đã ngừng bán hoặc đường dẫn bị sai.","pd.backAll":"Quay lại tất cả sản phẩm",
  "cart.title":"Giỏ hàng","cart.headText":"Kiểm tra lại sản phẩm và số lượng đã chọn — sẵn sàng mang hương rong biển thân quen về nhà.","cart.summary":"Tóm tắt đơn hàng","cart.subtotal":"Tạm tính","cart.shipping":"Phí vận chuyển","cart.free":"Miễn phí","cart.total":"Tổng cộng",
  "cart.emptyTitle":"Giỏ hàng của bạn đang trống","cart.emptyText":"Chưa có sản phẩm nào — hãy khám phá hương rong biển thân quen thôi nào.","cart.startShop":"Bắt đầu mua sắm",
  "cart.freeHint":"Mua thêm {x} để được miễn phí vận chuyển","cart.freeReached":"Đã đạt mức miễn phí vận chuyển","cart.shopeeAlt":"Hoặc đặt hàng tại gian hàng Shopee của chúng tôi",
  "cart.remove":"Xóa","cart.checkoutToast":"Thanh toán, cổng giao dịch & vận chuyển sắp ra mắt",
  "cart.checkoutAlert":"🚧 Chức năng thanh toán đang được phát triển\n\nĐăng nhập thành viên, thanh toán trực tuyến và giao hàng sẽ mở trong giai đoạn hai.\nHiện tại, vui lòng liên hệ với chúng tôi qua điện thoại hoặc email, hoặc đặt hàng tại gian hàng Shopee.",
  "toast.added":"Đã thêm vào giỏ: ","toast.removed":"Đã xóa sản phẩm",
  "footer.desc":"Rong biển Takaokaya — hương vị thân quen đồng hành cùng mỗi ngày. Hơn 30 năm kinh nghiệm chế biến, nguyên liệu tự nhiên tuyển chọn, ninh chậm và nướng để làm bật hương thơm và độ giòn của rong biển.",
  "footer.colProducts":"Dòng sản phẩm","footer.colAbout":"Về Takaokaya","footer.colContact":"Liên hệ",
  "footer.phoneLabel":"Đường dây chăm sóc","footer.emailLabel":"Email","footer.processLink":"Cách chế biến","footer.rights":"Bản quyền đã được bảo lưu.","footer.slogan":"Lâu rồi không gặp — tặng bạn Takaokaya",
  "unit.months":"{n} tháng",
  "home.heroKicker":"Từ thập niên 1980 ・ hơn 30 năm rong biển thủ công","home.brandLabel":"Rong biển TAKAOKAYA",
  "home.h1a":"Lâu rồi không gặp,","home.h1b":"tặng bạn Takaokaya",
  "home.heroSub":"Nguyên liệu tự nhiên tuyển chọn, ninh chậm và nướng để làm bật hương thơm và độ giòn của rong biển — từ bát cơm nóng đến món ăn vặt sẻ chia cùng gia đình, mang hương thơm thân quen vào mỗi ngày.",
  "home.f1n":"30+","home.f1l":"năm nghề thủ công","home.f2n":"Thuần chay","home.f2l":"nguyên liệu tự nhiên","home.f3n":"Tháng 10–12","home.f3l":"vụ thu hoạch đầu mùa cao điểm",
  "home.fb1t":"Thuần chay","home.fb1d":"Nguyên liệu tự nhiên, không thịt","home.fb2t":"Nướng hai lần","home.fb2d":"Tẩm vị rồi nướng lại, giòn & thơm","home.fb3t":"Thu hoạch đầu vụ","home.fb3d":"Rong biển tuyển chọn tháng 10–12","home.fb4t":"Sẵn sàng làm quà","home.fb4d":"Hộp quà lễ tết & hộp quà xách tay",
  "home.featKicker":"Sản phẩm nổi bật","home.featTitle":"Dùng với bữa ăn hằng ngày & nhâm nhi sẻ chia",
  "home.storyKicker":"Câu chuyện thương hiệu","home.storyTitle":"Hương vị thân quen đồng hành mỗi ngày",
  "home.storyLead":"Rong biển Takaokaya in sâu trong ký ức của nhiều người tiêu dùng Đài Loan qua câu slogan kinh điển \"Lâu rồi không gặp — tặng bạn Takaokaya.\" Hơn 30 năm qua, chúng tôi vẫn kiên trì chọn nguyên liệu tự nhiên, dùng cách nướng và ninh chậm để giữ trọn hương rong biển thân quen ấy.",
  "home.sf1t":"Nguyên liệu tuyển chọn","home.sf1d":"Rong biển thu hoạch đầu vụ từ mùa cao điểm tháng 10–12, tươi hơn và đậm vị hơn.","home.sf2t":"Quy trình thủ công","home.sf2d":"Ép khuôn sấy khô, nướng lần một, tẩm vị rồi nướng lại để hương vị nhiều tầng hơn.","home.sf3t":"Thuần chay","home.sf3d":"Làm từ nguyên liệu tự nhiên, phù hợp cho người ăn chay.",
  "home.storyLink":"Đọc trọn câu chuyện & quy trình",
  "home.procKicker":"Nguyên liệu & Quy trình","home.procTitle":"Từ một lá rong, thành hương thơm thân quen",
  "home.b2bKicker":"Quà tặng・Mua sắm doanh nghiệp","home.b2bTitle":"Tặng quà dịp lễ, vẫn đầy chân thành",
  "home.b2bLead":"Hộp quà rong biển tẩm vị, rong biển nướng đá nấm truffle và kiểu Hàn dạng hộp xách tay là những món quà hào phóng. Chúng tôi cũng hỗ trợ mua số lượng lớn, phân phối bán lẻ, hợp tác thương hiệu và OEM/ODM.",
  "home.bf1t":"Hộp quà lễ tết","home.bf1d":"Bao bì dạng xách tay, hợp để thăm hỏi và làm quà doanh nghiệp.","home.bf2t":"Mua số lượng lớn","home.bf2d":"Bán sỉ, mua chung và mua sắm phúc lợi doanh nghiệp — hãy hỏi về ưu đãi.","home.bf3t":"Gia công & hợp tác","home.bf3d":"Gia công OEM/ODM, hợp tác thương hiệu và hợp tác liên ngành.",
  "home.b2bLink":"Tìm hiểu phương án hợp tác",
  "home.ctaTitle":"Lâu rồi không gặp — tặng bạn Takaokaya","home.ctaText":"Hương rong biển thân quen giờ chỉ cách một cú nhấp — giao đến tận nhà, và cả đến trái tim.",
  "tag.nori":"RONG BIỂN","tag.craft":"Thủ công","tag.b2b":"Hợp tác","tag.years":"Hơn 30 năm","tag.quality":"Chất lượng ổn định",
  "proc.1t":"Rong biển","proc.1d":"Chọn rong biển thu hoạch đầu vụ mùa cao điểm","proc.2t":"Rửa & làm ráo","proc.2d":"Thu hoạch, rửa sạch và làm ráo nước","proc.3t":"Ép khuôn & sấy","proc.3d":"Tạo thành lá rong biển tươi","proc.4t":"Nướng lần một","proc.4d":"Nướng rồi tẩm vị","proc.5t":"Nướng lần hai","proc.5d":"Giòn, thơm và nhiều tầng vị","proc.6t":"Đóng gói & giao hàng","proc.6d":"Kiểm soát kỹ từng gói",
  "products.headKicker":"Mua sắm","products.headTitle":"Tất cả sản phẩm","products.headText":"Dùng với bữa ăn hằng ngày, ăn vặt thảnh thơi và quà tặng dịp lễ — trọn bộ Takaokaya, đều thuần chay.","products.count":"{n} sản phẩm",
  "products.ctaTitle":"Cần mua số lượng lớn hoặc gia công?","products.ctaText":"Quà tặng doanh nghiệp, phân phối bán lẻ, giá mua chung và OEM/ODM — hãy cùng trao đổi.",
  "story.headKicker":"Lâu rồi không gặp — tặng bạn Takaokaya","story.headTitle":"Hương thơm thân quen ấy, chúng tôi gìn giữ hơn 30 năm","story.headText":"Từ bát cơm nóng đến món ăn vặt sẻ chia cùng gia đình, mang hương rong biển thân quen vào mỗi ngày.",
  "story.introKicker":"Về Takaokaya","story.introTitle":"Hương vị thân quen đồng hành mỗi ngày",
  "story.introLead":"Rong biển Takaokaya là một trong những thương hiệu rong biển lâu đời tiêu biểu của Đài Loan. Từ thập niên 1980, thương hiệu đã gắn bó với thị trường rong biển Đài Loan, kết hợp kỹ thuật Nhật Bản với phát triển sản phẩm bản địa để xây dựng hình ảnh thương hiệu rong biển chuyên nghiệp và đặc sắc.",
  "story.introP2":"Câu nói kinh điển \"Lâu rồi không gặp — tặng bạn Takaokaya\" đã đồng hành cùng nhiều thế hệ bên bàn ăn. Hơn 30 năm qua, chúng tôi luôn kiên trì chọn nguyên liệu tự nhiên, dùng cách ninh chậm và nghề nướng thủ công để trình bày rong biển ở trạng thái thơm và giòn nhất — chính sự thân quen này là hương vị mà Takaokaya muốn mãi gìn giữ.",
  "story.tlKicker":"Dấu ấn thương hiệu","story.tlTitle":"Hành trình của Takaokaya",
  "story.tl1y":"Thập niên 1980","story.tl1h":"Gắn bó với thị trường rong biển Đài Loan","story.tl1p":"Đưa vào kỹ thuật Nhật Bản và phát triển sản phẩm bản địa để xây dựng hình ảnh thương hiệu rong biển chuyên nghiệp.",
  "story.tl2y":"Thời quảng cáo kinh điển","story.tl2h":"\"Lâu rồi không gặp — tặng bạn Takaokaya\"","story.tl2p":"Một câu slogan lan khắp Đài Loan và trở thành cách nói quen thuộc khi tặng quà.",
  "story.tl3y":"Giữ trọn sự tinh khiết","story.tl3h":"Quảng bá rong biển tự nhiên・thuần chay","story.tl3p":"Nguyên liệu tự nhiên và công thức thuần chay, để nhiều người hơn có thể an tâm thưởng thức.",
  "story.tl4y":"Hơn 30 năm nghề thủ công","story.tl4h":"Quy trình nướng thủ công chín muồi","story.tl4p":"Ép khuôn sấy khô và nướng hai lần mang lại hương thơm và độ giòn ổn định.",
  "story.tl5y":"Ngày nay","story.tl5h":"Dòng sản phẩm đa dạng & hợp tác","story.tl5p":"Rong biển tẩm vị, nướng đá, sốt rong biển, bánh giòn và hộp quà song hành, cùng dịch vụ mua số lượng lớn và hợp tác OEM.",
  "story.procKicker":"Nguyên liệu & Quy trình","story.procTitle":"Từ một lá rong, thành hương thơm thân quen","story.procLead":"Chọn rong biển thu hoạch đầu vụ từ mùa cao điểm tháng 10–12, qua sáu công đoạn thành miếng ăn thơm giòn.",
  "story.procNoteT":"Nguyên liệu tuyển chọn","story.procNoteD":"Chúng tôi đặc biệt chọn rong biển \"thu hoạch đầu vụ\" từ mùa cao điểm tháng 10–12 — thời điểm rong biển non tươi nhất trong năm, hương vị và kết cấu đều vượt trội. Đây là nơi hương thơm Takaokaya bắt đầu.",
  "story.valKicker":"Cam kết của chúng tôi","story.valTitle":"Ba điều, không đổi suốt 30 năm",
  "story.v1n":"Thứ nhất","story.v1t":"Tuyển chọn nguyên liệu tự nhiên","story.v1d":"Lấy nguyên liệu tự nhiên làm gốc, hoàn toàn thuần chay — an tâm và thân quen.",
  "story.v2n":"Thứ hai","story.v2t":"Nghề nướng thủ công","story.v2d":"Ép khuôn sấy khô, tẩm vị và nướng hai lần để giữ trọn hương thơm và độ giòn.",
  "story.v3n":"Thứ ba","story.v3t":"Hòa vào bàn ăn hằng ngày","story.v3d":"Dùng với bữa ăn, làm món ăn vặt, hay làm quà — hiện diện trong mỗi ngày.",
  "story.faqKicker":"Câu hỏi thường gặp","story.faqTitle":"Về rong biển Takaokaya",
  "story.q1":"Rong biển Takaokaya có thuần chay không?","story.a1":"Có. Các sản phẩm rong biển Takaokaya được làm từ nguyên liệu tự nhiên và hoàn toàn thuần chay, phù hợp cho người ăn chay.",
  "story.q2":"Nên bảo quản thế nào?","story.a2":"Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp, nhiệt độ cao và ẩm ướt; sau khi mở nên dùng sớm để giữ độ giòn. Hạn sử dụng khoảng 10–18 tháng tùy sản phẩm — vui lòng theo thông tin trên bao bì.",
  "story.q3":"Có thể đặt số lượng lớn hoặc gia công không?","story.a3":"Có. Chúng tôi cung cấp dịch vụ mua số lượng lớn, phân phối bán lẻ, giá mua chung, cùng gia công OEM/ODM và hợp tác thương hiệu, liên ngành. Hãy liên hệ với chúng tôi.",
  "story.q4":"Mua ở đâu?","story.a4":"Mua trên trang chính thức này hoặc đặt hàng tại gian hàng Shopee Takaokaya; với mua số lượng lớn và mua chung hộp quà, vui lòng liên hệ trực tiếp với chúng tôi.",
  "story.ctaTitle":"Mang hương vị thân quen về nhà","story.ctaText":"Rong biển tẩm vị, nướng đá, sốt rong biển và hộp quà dịp lễ — đều thuần chay, nay đã có bán trực tuyến.",
  "wh.headKicker":"Doanh nghiệp・B2B","wh.headTitle":"Mua số lượng lớn ・ Gia công ・ Hợp tác thương hiệu","wh.headText":"Hơn 30 năm kinh nghiệm sản xuất rong biển — từ thu mua, phân phối đến gia công và hợp tác, được tùy chỉnh theo nhu cầu của bạn.",
  "wh.svcKicker":"Hạng mục hợp tác","wh.svcTitle":"Chúng tôi có thể làm gì cho bạn","wh.svcLead":"Dù là kênh bán lẻ, mua chung, quà tặng hay thương hiệu riêng, Takaokaya đều mang lại chất lượng ổn định và sự phối hợp linh hoạt.",
  "wh.s1t":"Mua số lượng lớn","wh.s1d":"Bán sỉ, phúc lợi doanh nghiệp, mua chung và nhu cầu sự kiện, với ưu đãi theo lô và nguồn cung ổn định.","wh.s2t":"Phân phối bán lẻ","wh.s2d":"Hợp tác lên kệ tại kênh bán lẻ truyền thống và sàn thương mại điện tử, hỗ trợ đầy đủ về sản phẩm và quy cách bao bì.","wh.s3t":"Hộp quà・mua chung","wh.s3d":"Hộp quà xách tay rong biển tẩm vị, nấm truffle và nướng đá kiểu Hàn, hợp cho quà tặng doanh nghiệp và mua chung dịp lễ.","wh.s4t":"Gia công OEM / ODM","wh.s4d":"Gia công sản phẩm rong biển, với công thức, quy cách và bao bì theo yêu cầu của bạn.","wh.s5t":"Hợp tác thương hiệu","wh.s5d":"Kết hợp nguồn lực và kênh của cả hai thương hiệu để cùng phát triển sản phẩm và chiến dịch.","wh.s6t":"Hợp tác liên ngành","wh.s6d":"Hợp tác liên ngành trong ẩm thực, thương mại điện tử, quà tặng và tiếp thị để cùng tạo giá trị mới.",
  "wh.whyKicker":"Vì sao chọn Takaokaya","wh.whyTitle":"Niềm tin của thương hiệu lâu đời, chất lượng ổn định",
  "wh.w1t":"Hơn 30 năm kinh nghiệm sản xuất","wh.w1d":"Quy trình nướng và tẩm vị chín muồi, chất lượng ổn định và đáng tin cậy.","wh.w2t":"Công thức thuần chay","wh.w2d":"Làm từ nguyên liệu tự nhiên, đáp ứng nhu cầu ăn chay và thị trường đa dạng.","wh.w3t":"Quy cách linh hoạt","wh.w3d":"Từ gói nhỏ đến dạng thùng, hộp quà đến gia công — đa dạng sản phẩm để chọn.","wh.w4t":"Độ nhận diện thương hiệu cao","wh.w4d":"\"Lâu rồi không gặp — tặng bạn Takaokaya\" in sâu trong tâm trí người tiêu dùng.",
  "wh.formKicker":"Trao đổi kinh doanh","wh.formTitle":"Điền nhu cầu hợp tác","wh.formLead":"Hãy để lại nhu cầu của bạn, chúng tôi sẽ sớm liên hệ với báo giá và phương án hợp tác.","wh.formNote":"Sau khi gửi, một email tới service@gaogangwu.com sẽ mở trong ứng dụng thư của bạn; hoặc gọi đường dây chăm sóc 0800-071-9739.","wh.submit":"Gửi yêu cầu",
  "ct.headKicker":"Liên hệ","ct.headTitle":"Luôn sẵn sàng phục vụ bạn","ct.headText":"Hỏi về sản phẩm, mua số lượng lớn, gia công và hợp tác — hãy để lại lời nhắn hoặc gọi điện, chúng tôi sẽ sớm phản hồi.",
  "ct.infoKicker":"Thông tin liên hệ","ct.infoTitle":"Nhiều cách liên hệ với chúng tôi",
  "ct.phoneLabel":"Đường dây chăm sóc","ct.emailLabel":"Email","ct.shopeeLabel":"Gian hàng Shopee","ct.shopeeLink":"Rong biển Takaokaya trên Shopee ↗","ct.locLabel":"Địa điểm","ct.locVal":"Đài Bắc, Đài Loan",
  "ct.bizTitle":"Hợp tác doanh nghiệp","ct.bizText":"Cần mua số lượng lớn, gia công hoặc hợp tác thương hiệu?","ct.bizLink":"Đến trang hợp tác doanh nghiệp",
  "ct.formTitle":"Gửi lời nhắn cho chúng tôi","ct.formNote":"Sau khi gửi, một email tới service@gaogangwu.com sẽ mở trong ứng dụng thư của bạn.","ct.submit":"Gửi tin nhắn",
  "f.company":"Tên công ty / đơn vị","f.contact":"Người liên hệ","f.name":"Họ tên","f.phone":"Số điện thoại","f.email":"Email","f.type":"Loại hình hợp tác","f.topic":"Chủ đề","f.need":"Mô tả nhu cầu","f.msg":"Nội dung của bạn","f.req":"bắt buộc","f.select":"Vui lòng chọn…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"Họ tên của bạn","f.phYou":"Cách xưng hô của bạn","f.phCompany":"Ví dụ: Công ty TNHH ABC","f.phNeed":"Vui lòng mô tả nhu cầu, số lượng, thời gian dự kiến hoặc ngân sách của bạn…","f.phMsg":"Vui lòng để lại điều bạn muốn hỏi…",
  "f.t1":"Mua số lượng lớn","f.t2":"Phân phối bán lẻ","f.t3":"Hộp quà・mua chung","f.t4":"Gia công OEM / ODM","f.t5":"Hợp tác thương hiệu","f.t6":"Hợp tác liên ngành","f.t7":"Khác",
  "f.o1":"Tư vấn sản phẩm","f.o2":"Đơn hàng & vận chuyển","f.o3":"Mua số lượng lớn","f.o4":"Gia công・hợp tác","f.o5":"Khác",
  "meta.home.title":"Rong biển Takaokaya｜Lâu rồi không gặp — tặng bạn Takaokaya・hơn 30 năm rong biển thủ công","meta.home.desc":"Rong biển Takaokaya — hương vị thân quen mỗi ngày. Hơn 30 năm nghề thủ công, nguyên liệu tự nhiên; rong biển tẩm vị, rong biển nướng đá, sốt rong biển và hộp quà, đều thuần chay. Mua trực tuyến.",
  "meta.products.title":"Tất cả sản phẩm｜Rong biển Takaokaya","meta.products.desc":"Trọn bộ Takaokaya: rong biển tẩm vị, rong biển nướng đá, sốt rong biển, bánh giòn hạnh nhân và hộp quà dịp lễ — đều thuần chay. Mua trực tuyến.",
  "meta.story.title":"Câu chuyện thương hiệu｜Rong biển Takaokaya","meta.story.desc":"Câu chuyện rong biển Takaokaya: hơn 30 năm nghề thủ công, rong biển mùa cao điểm, hoàn toàn thuần chay.",
  "meta.wholesale.title":"Mua số lượng lớn・Gia công・Hợp tác thương hiệu｜Rong biển Takaokaya","meta.wholesale.desc":"Hợp tác doanh nghiệp Takaokaya: mua số lượng lớn, phân phối bán lẻ, gia công OEM/ODM và hợp tác thương hiệu.",
  "meta.contact.title":"Liên hệ｜Rong biển Takaokaya","meta.contact.desc":"Liên hệ rong biển Takaokaya: đường dây chăm sóc 0800-071-9739, service@gaogangwu.com.",
  "meta.cart.title":"Giỏ hàng｜Rong biển Takaokaya","meta.cart.desc":"Giỏ hàng rong biển Takaokaya.",
  "prod.jiagai.name":"Rong biển tẩm vị bổ sung canxi cao cấp cắt nửa","prod.jiagai.short":"Rong biển tẩm vị kinh điển, bổ sung thêm canxi.","prod.jiagai.desc":"Rong biển tẩm vị kinh điển với công thức giàu canxi, giữ trọn hương thơm và độ giòn của rong biển. Ngon khi ăn cùng bữa hoặc ăn trực tiếp.","prod.jiagai.usage":"Ăn với cơm, cơm nắm, hoặc làm món ăn vặt tiện lợi.","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12 tháng","prod.jiagai.box":"20 gói/thùng",
  "prod.mifu3.name":"Rong biển tẩm vị 6 bó (bộ 3 gói)","prod.mifu3.short":"Hương vị tẩm vị thân quen trong gói nhỏ tiện chia sẻ.","prod.mifu3.desc":"Hương vị rong biển tẩm vị thân quen trong những bó nhỏ dễ chia sẻ — ăn với cơm, cơm nắm, hoặc làm món ăn vặt tiện lợi.","prod.mifu3.usage":"Đóng gói theo phần, dễ mang theo và chia sẻ.","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12 tháng","prod.mifu3.box":"8 gói/thùng",
  "prod.jingji42.name":"Gói kinh tế tuyển chọn 42 bó","prod.jingji42.short":"Gói chia sẻ cỡ gia đình của rong biển tẩm vị kinh điển.","prod.jingji42.desc":"Gói chia sẻ cỡ gia đình của rong biển tẩm vị kinh điển — 42 bó, dễ chia phần, lý tưởng cho bữa ăn hằng ngày và chia sẻ cùng nhau.","prod.jingji42.usage":"Lựa chọn tiết kiệm để tích trữ cho gia đình và chia sẻ.","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12 tháng","prod.jingji42.box":"12 gói/thùng",
  "prod.banqie.name":"Rong biển tẩm vị cắt nửa","prod.banqie.short":"Cỡ cắt nửa, tiện ăn cùng bữa và cuốn cơm.","prod.banqie.desc":"Cỡ cắt nửa, tiện ăn cùng bữa và cuốn cơm. Hương thơm rong biển hòa cùng vị tẩm làm phong phú bát cơm hằng ngày và các món ăn nhẹ.","prod.banqie.usage":"Thích hợp để cuốn cơm, cuộn sushi và ăn với cơm.","prod.banqie.spec":"20g","prod.banqie.shelf":"12 tháng","prod.banqie.box":"20 gói/thùng",
  "prod.sanqie.name":"Rong biển nướng đá cao cấp cắt ba","prod.sanqie.short":"Giòn và đậm vị, muối tôn lên hương dầu mè.","prod.sanqie.desc":"Giòn và đậm vị, với muối tôn lên hương dầu mè và vị tự nhiên của rong biển. Ngon khi ăn trực tiếp, ăn với cơm hoặc cuốn cơm nắm.","prod.sanqie.usage":"Thưởng thức trực tiếp, ăn với cơm hoặc cuốn cơm nắm.","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10 tháng","prod.sanqie.box":"20 gói/thùng",
  "prod.xingren.name":"Bánh rong biển giòn hạnh nhân","prod.xingren.short":"Rong biển giòn kết hợp hạt hạnh nhân và mè trắng.","prod.xingren.desc":"Rong biển giòn kết hợp hạt hạnh nhân giòn và mè trắng tạo nên kết cấu nhiều tầng. Không chiên, hoàn hảo cho trà chiều hoặc chia sẻ thảnh thơi.","prod.xingren.usage":"Món ăn vặt được ưa thích cho giờ trà, cày phim và chia sẻ.","prod.xingren.spec":"40g","prod.xingren.shelf":"12 tháng","prod.xingren.box":"30 gói/thùng",
  "prod.jiang.name":"Sốt rong biển (nấm hương kho tsukudani)","prod.jiang.short":"Sốt rong biển tsukudani đậm đà với nấm hương.","prod.jiang.desc":"Sốt rong biển tsukudani đậm đà với nấm hương, ninh chậm cùng rong biển, xì dầu nấm hương và đường. Ngon với cháo, trộn cơm, hoặc phết lên bánh mì và màn thầu.","prod.jiang.usage":"Ăn với cháo, cơm trộn, bánh mì hoặc màn thầu.","prod.jiang.spec":"150g","prod.jiang.shelf":"18 tháng","prod.jiang.box":"48 hũ/thùng",
  "prod.mifu-gift72.name":"Hộp quà rong biển tẩm vị (72 bó)","prod.mifu-gift72.short":"Rong biển tẩm vị kinh điển, lựa chọn quà tặng dịp lễ hàng đầu.","prod.mifu-gift72.desc":"Hộp quà rong biển tẩm vị kinh điển dành cho quà tặng dịp lễ và chia sẻ cùng nhau. Bao bì dạng thùng, phần lượng dồi dào — đúng chất kinh điển của \"Lâu rồi không gặp — tặng bạn Takaokaya.\"","prod.mifu-gift72.usage":"Lựa chọn hào phóng cho quà Tết và dịp thăm hỏi gia đình.","prod.mifu-gift72.spec":"67.2g（72 bó）","prod.mifu-gift72.shelf":"12 tháng","prod.mifu-gift72.box":"6 thùng nhỏ/thùng",
  "prod.songlu-gift.name":"Hộp quà rong biển nướng đá nấm truffle 12 miếng","prod.songlu-gift.short":"Nấm truffle hòa cùng vị mặn của rong biển, hương nấm đậm đà.","prod.songlu-gift.desc":"Hương nấm truffle hòa cùng vị mặn của rong biển với hương nấm đậm đà. Mỏng và giòn — thưởng thức trực tiếp, ăn với cơm hoặc cùng bữa ăn. Hộp quà dạng xách tay, thanh lịch để làm quà.","prod.songlu-gift.usage":"Lựa chọn tinh tế cho quà tặng chất lượng và quà doanh nghiệp.","prod.songlu-gift.spec":"54g（4.5g×12 miếng）","prod.songlu-gift.shelf":"10 tháng","prod.songlu-gift.box":"6 hộp/thùng",
  "prod.hanshi-gift.name":"Hộp quà rong biển nướng đá kiểu Hàn 12 miếng","prod.hanshi-gift.short":"Muối tôn lên hương dầu mè, giòn và cuốn miệng.","prod.hanshi-gift.desc":"Muối tôn lên hương dầu mè và vị tự nhiên của rong biển; kết cấu giòn hợp cho bữa ăn hằng ngày và chia sẻ. Hộp quà dạng xách tay cho dịp thăm hỏi và quà tặng dịp lễ.","prod.hanshi-gift.usage":"Hộp quà xách tay cho quà tặng dịp lễ và dịp thăm hỏi.","prod.hanshi-gift.spec":"54g（4.5g×12 miếng）","prod.hanshi-gift.shelf":"10 tháng","prod.hanshi-gift.box":"6 hộp/thùng"
};

/* ===== fr ===== */
window.GK=window.GK||{};GK.I18N=GK.I18N||{};
GK.I18N["fr"]={
  "nav.home":"Accueil","nav.products":"Produits","nav.story":"Notre histoire","nav.wholesale":"Gros & OEM/ODM","nav.contact":"Contact",
  "top.tagline":"Ça faisait longtemps — offrez du Takaokaya ・ plus de 30 ans de savoir-faire du nori","top.shopee":"Boutique Shopee",
  "cart.btn":"Panier",
  "btn.buy":"Acheter","btn.add":"Ajouter au panier","btn.addShort":"Ajouter","btn.viewAll":"Voir tous les produits",
  "btn.continue":"Continuer mes achats","btn.checkout":"Passer la commande","btn.knowMore":"Découvrir Takaokaya","btn.contactUs":"Nous contacter","btn.inquire":"Demander un partenariat",
  "card.shelf":"Conservation",
  "cat.all":"Tous les produits","cat.mifu":"Nori assaisonné","cat.yanshao":"Nori grillé","cat.snack":"Sauces & en-cas","cat.gift":"Coffrets cadeaux",
  "badge.vegan":"Végan","badge.gift":"Coffret cadeau","badge.calcium":"Enrichi en calcium","badge.yanshao":"Grillé sur pierre","badge.nonfried":"Sans friture","badge.shiitake":"Au shiitake","badge.share":"Format à partager","badge.family":"Format familial",
  "pd.capacity":"Poids net","pd.shelf":"Durée de conservation","pd.box":"Par carton","pd.usage":"Idéal pour",
  "pd.note":"Ce produit est végan, élaboré à partir d'ingrédients naturels soigneusement sélectionnés selon un procédé de grillage. Le prix et les spécifications peuvent varier selon le produit effectivement expédié.",
  "pd.related":"Produits associés","pd.relatedK":"Vous aimerez aussi","pd.crumbHome":"Accueil",
  "pd.notfoundTitle":"Produit introuvable","pd.notfoundText":"Cet article a peut-être été retiré, ou le lien est incorrect.","pd.backAll":"Retour à tous les produits",
  "cart.title":"Panier","cart.headText":"Vérifiez les articles et les quantités choisis — prêt à ramener chez vous ce parfum de nori si familier.","cart.summary":"Récapitulatif de la commande","cart.subtotal":"Sous-total","cart.shipping":"Livraison","cart.free":"Offerte","cart.total":"Total",
  "cart.emptyTitle":"Votre panier est vide","cart.emptyText":"Rien pour le moment — partez à la découverte de ce parfum de nori si familier.","cart.startShop":"Commencer mes achats",
  "cart.freeHint":"Ajoutez encore {x} pour la livraison offerte","cart.freeReached":"Livraison offerte débloquée","cart.shopeeAlt":"Ou commandez sur notre boutique Shopee",
  "cart.remove":"Retirer","cart.checkoutToast":"Paiement, règlement et livraison bientôt disponibles",
  "cart.checkoutAlert":"🚧 Paiement en cours de développement\n\nL'espace membre, le paiement en ligne et la livraison à domicile ouvriront en deuxième phase.\nPour l'instant, contactez-nous par téléphone ou par e-mail, ou commandez sur notre boutique Shopee.",
  "toast.added":"Ajouté au panier : ","toast.removed":"Article retiré",
  "footer.desc":"Takaokaya Nori — la saveur familière qui accompagne le quotidien. Plus de 30 ans de savoir-faire, des ingrédients naturels soigneusement sélectionnés, mijotés lentement et grillés pour révéler le parfum et le croquant du nori.",
  "footer.colProducts":"Produits","footer.colAbout":"À propos de Takaokaya","footer.colContact":"Contact",
  "footer.phoneLabel":"Service client","footer.emailLabel":"E-mail","footer.processLink":"Notre fabrication","footer.rights":"Tous droits réservés.","footer.slogan":"Ça faisait longtemps — offrez du Takaokaya",
  "unit.months":"{n} mois",
  "home.heroKicker":"Depuis les années 1980 ・ plus de 30 ans de nori artisanal","home.brandLabel":"TAKAOKAYA Nori",
  "home.h1a":"Ça faisait longtemps,","home.h1b":"offrez du Takaokaya",
  "home.heroSub":"Des ingrédients naturels soigneusement sélectionnés, mijotés lentement et grillés pour révéler le parfum et le croquant du nori — du bol de riz chaud à l'en-cas partagé en famille, pour que ce parfum familier s'invite chaque jour.",
  "home.f1n":"30+","home.f1l":"années de savoir-faire","home.f2n":"Végan","home.f2l":"ingrédients naturels","home.f3n":"Oct.–déc.","home.f3l":"première récolte de pleine saison",
  "home.fb1t":"Végan","home.fb1d":"Ingrédients naturels, sans viande","home.fb2t":"Double grillage","home.fb2d":"Assaisonné puis grillé à nouveau, croustillant et parfumé","home.fb3t":"Première récolte","home.fb3d":"Algues choisies d'oct. à déc.","home.fb4t":"Prêt à offrir","home.fb4d":"Coffrets de fête et à anse",
  "home.featKicker":"Sélection","home.featTitle":"Repas du quotidien & grignotage à partager",
  "home.storyKicker":"Notre histoire","home.storyTitle":"La saveur familière du quotidien",
  "home.storyLead":"Takaokaya Nori s'est gravé dans la mémoire de Taïwan grâce à son slogan emblématique, « Ça faisait longtemps — offrez du Takaokaya ». Depuis plus de 30 ans, nous privilégions les ingrédients naturels, le grillage et la cuisson lente pour préserver ce parfum de nori si familier.",
  "home.sf1t":"Ingrédients choisis","home.sf1d":"Algues de première récolte de la pleine saison d'oct. à déc., pour plus de fraîcheur et de goût.","home.sf2t":"Procédé artisanal","home.sf2d":"Séchage en moule, premier grillage, assaisonnement, puis second grillage pour plus de richesse.","home.sf3t":"Végan","home.sf3d":"Élaboré à partir d'ingrédients naturels, adapté aux végétariens.",
  "home.storyLink":"Lire toute l'histoire et la fabrication",
  "home.procKicker":"Ingrédients & fabrication","home.procTitle":"D'une feuille de laver à un parfum familier",
  "home.b2bKicker":"Cadeaux & entreprises","home.b2bTitle":"Offrir pour les fêtes, avec le cœur",
  "home.b2bLead":"Coffrets de nori assaisonné, coffrets à anse de nori grillé à la truffe et à la coréenne : des cadeaux généreux. Nous proposons aussi l'achat en gros, la distribution, les collaborations de marque et l'OEM/ODM.",
  "home.bf1t":"Coffrets de fête","home.bf1d":"Emballage à anse, idéal pour les visites et les cadeaux d'entreprise.","home.bf2t":"Achat en gros","home.bf2d":"Gros, achats groupés et commandes de comités d'entreprise — demandez nos tarifs.","home.bf3t":"OEM & collaboration","home.bf3d":"Fabrication OEM/ODM, co-branding et partenariats intersectoriels.",
  "home.b2bLink":"Découvrir nos solutions de partenariat",
  "home.ctaTitle":"Ça faisait longtemps — offrez du Takaokaya","home.ctaText":"Ce parfum de nori si familier est désormais à portée de clic — livré chez vous, et droit au cœur.",
  "tag.nori":"NORI","tag.craft":"Savoir-faire","tag.b2b":"Partenariat","tag.years":"30+ ans","tag.quality":"Qualité constante",
  "proc.1t":"Laver","proc.1d":"Algues de première récolte de pleine saison","proc.2t":"Lavage & séchage","proc.2d":"Récolte, lavage et déshydratation","proc.3t":"Moulage & séchage","proc.3d":"Mise en forme de feuilles de nori brut","proc.4t":"Premier grillage","proc.4d":"Grillage, puis assaisonnement","proc.5t":"Second grillage","proc.5d":"Croustillant, parfumé et tout en nuances","proc.6t":"Emballage & expédition","proc.6d":"Contrôle rigoureux, paquet par paquet",
  "products.headKicker":"Boutique","products.headTitle":"Tous les produits","products.headText":"Repas du quotidien, en-cas et cadeaux de fête — toute la gamme Takaokaya, 100 % végane.","products.count":"{n} produits",
  "products.ctaTitle":"Besoin d'achat en gros ou d'OEM ?","products.ctaText":"Cadeaux d'entreprise, distribution, tarifs d'achats groupés et OEM/ODM — parlons-en.",
  "story.headKicker":"Ça faisait longtemps — offrez du Takaokaya","story.headTitle":"Ce parfum familier, préservé depuis plus de 30 ans","story.headText":"Du bol de riz chaud à l'en-cas partagé en famille, pour que ce parfum de nori si familier s'invite chaque jour.",
  "story.introKicker":"À propos de Takaokaya","story.introTitle":"La saveur familière du quotidien",
  "story.introLead":"Takaokaya Nori est l'une des marques patrimoniales emblématiques de nori de Taïwan. Depuis les années 1980, elle cultive le marché taïwanais du nori en associant savoir-faire japonais et développement de produits locaux pour bâtir une marque spécialisée et reconnaissable.",
  "story.introP2":"La phrase culte « Ça faisait longtemps — offrez du Takaokaya » accompagne des générations autour de la table. Depuis plus de 30 ans, nous privilégions les ingrédients naturels et un savoir-faire de cuisson lente et de grillage pour révéler le nori au plus parfumé et au plus croquant — cette familiarité, c'est le goût que Takaokaya veut préserver.",
  "story.tlKicker":"Jalons","story.tlTitle":"Le parcours de Takaokaya",
  "story.tl1y":"Années 1980","story.tl1h":"Cultiver le marché taïwanais du nori","story.tl1p":"Introduction du savoir-faire japonais et développement de produits locaux pour établir une marque spécialisée dans le nori.",
  "story.tl2y":"L'ère de la publicité culte","story.tl2h":"« Ça faisait longtemps — offrez du Takaokaya »","story.tl2p":"Un seul slogan a conquis tout Taïwan et est devenu synonyme de cadeau.",
  "story.tl3y":"Rester pur","story.tl3h":"Promouvoir un nori naturel et végan","story.tl3p":"Des ingrédients naturels et des recettes véganes, pour que davantage de personnes puissent en profiter sereinement.",
  "story.tl4y":"30+ ans de savoir-faire","story.tl4h":"Un procédé de grillage artisanal abouti","story.tl4p":"Le séchage en moule et le double grillage assurent un parfum et un croquant constants.",
  "story.tl5y":"Aujourd'hui","story.tl5h":"Une gamme variée et des partenariats","story.tl5p":"Nori assaisonné, grillé, sauce de nori, chips et coffrets, ainsi que l'achat en gros et les collaborations OEM.",
  "story.procKicker":"Ingrédients & fabrication","story.procTitle":"D'une feuille de laver à un parfum familier","story.procLead":"Des algues de première récolte de la pleine saison d'oct. à déc., six étapes pour une bouchée parfumée et croquante.",
  "story.procNoteT":"Ingrédients choisis","story.procNoteD":"Nous sélectionnons spécialement les algues de « première récolte » de la pleine saison d'oct. à déc. — la période la plus tendre de l'année, au goût et à la texture supérieurs. C'est là que naît le parfum de Takaokaya.",
  "story.valKicker":"Notre engagement","story.valTitle":"Trois choses, inchangées depuis 30 ans",
  "story.v1n":"Un","story.v1t":"Des ingrédients naturels choisis","story.v1d":"Ancré dans des ingrédients naturels et entièrement végan — rassurant et familier.",
  "story.v2n":"Deux","story.v2t":"Un grillage artisanal","story.v2d":"Séché en moule, assaisonné et grillé deux fois pour retenir le parfum et le croquant.",
  "story.v3n":"Trois","story.v3t":"Au cœur du quotidien","story.v3d":"Au repas, en en-cas ou en cadeau — présent chaque jour.",
  "story.faqKicker":"FAQ","story.faqTitle":"À propos de Takaokaya Nori",
  "story.q1":"Takaokaya Nori est-il végan ?","story.a1":"Oui. Les produits Takaokaya Nori sont élaborés à partir d'ingrédients naturels et entièrement véganes, adaptés aux végétariens.",
  "story.q2":"Comment le conserver ?","story.a2":"Conservez-le dans un endroit frais et sec, à l'abri de la lumière directe du soleil, de la chaleur et de l'humidité ; une fois ouvert, consommez-le rapidement pour préserver son croquant. La durée de conservation est d'environ 10 à 18 mois selon l'article — reportez-vous à l'emballage.",
  "story.q3":"Puis-je commander en gros ou en OEM ?","story.a3":"Oui. Nous proposons l'achat en gros, la distribution, les tarifs d'achats groupés et la fabrication OEM/ODM, ainsi que des collaborations de marque et intersectorielles. N'hésitez pas à nous contacter.",
  "story.q4":"Où l'acheter ?","story.a4":"Achetez sur ce site officiel ou commandez via la boutique Shopee Takaokaya ; pour l'achat en gros et les achats groupés de coffrets, contactez-nous directement.",
  "story.ctaTitle":"Ramenez la saveur familière chez vous","story.ctaText":"Nori assaisonné, grillé, sauce de nori et coffrets de fête — 100 % véganes, désormais disponibles en ligne.",
  "wh.headKicker":"Entreprises & B2B","wh.headTitle":"Gros ・ OEM/ODM ・ Collaboration de marque","wh.headText":"Plus de 30 ans d'expérience dans la fabrication du nori — de l'achat à la distribution, de l'OEM à la collaboration, sur mesure selon vos besoins.",
  "wh.svcKicker":"Nos prestations","wh.svcTitle":"Comment nous pouvons vous aider","wh.svcLead":"Distribution, achats groupés, cadeaux ou marque propre : Takaokaya offre une qualité constante et une collaboration souple.",
  "wh.s1t":"Achat en gros","wh.s1d":"Gros, comités d'entreprise, achats groupés et volumes événementiels, avec tarifs par lot et approvisionnement fiable.","wh.s2t":"Distribution","wh.s2d":"Référencement en commerce physique et sur les plateformes e-commerce, avec un soutien complet des produits et des emballages.","wh.s3t":"Coffrets & achats groupés","wh.s3d":"Coffrets à anse de nori assaisonné, à la truffe et à la coréenne pour les cadeaux d'entreprise et les achats groupés de fête.","wh.s4t":"OEM / ODM","wh.s4d":"Fabrication à façon de produits à base de nori, avec recettes, spécifications et emballages selon vos exigences.","wh.s5t":"Collaboration de marque","wh.s5d":"Associer les ressources et les réseaux des deux marques pour co-développer produits et campagnes.","wh.s6t":"Partenariats intersectoriels","wh.s6d":"Partenariats dans la restauration, l'e-commerce, les cadeaux et le marketing pour créer ensemble de la valeur.",
  "wh.whyKicker":"Pourquoi Takaokaya","wh.whyTitle":"La confiance d'une marque patrimoniale, une qualité constante",
  "wh.w1t":"30+ ans de fabrication","wh.w1d":"Un procédé de grillage et d'assaisonnement abouti, pour une qualité fiable et constante.","wh.w2t":"Recette végane","wh.w2d":"Élaborée à partir d'ingrédients naturels, répondant aux besoins végétariens et aux marchés variés.","wh.w3t":"Spécifications souples","wh.w3d":"Des petits sachets aux seaux, des coffrets à l'OEM — un large choix d'articles.","wh.w4t":"Forte notoriété de marque","wh.w4d":"« Ça faisait longtemps — offrez du Takaokaya » vit dans l'esprit des consommateurs.",
  "wh.formKicker":"Demande commerciale","wh.formTitle":"Indiquez-nous vos besoins","wh.formLead":"Laissez-nous vos besoins et nous reviendrons vers vous rapidement avec un devis et des solutions de partenariat.","wh.formNote":"Après l'envoi, un e-mail vers service@gaogangwu.com s'ouvre dans votre messagerie ; vous pouvez aussi appeler notre service client au 0800-071-9739.","wh.submit":"Envoyer la demande",
  "ct.headKicker":"Contact","ct.headTitle":"À votre service","ct.headText":"Questions sur les produits, achat en gros, OEM et partenariats — laissez un message ou appelez-nous, nous vous répondrons vite.",
  "ct.infoKicker":"Coordonnées","ct.infoTitle":"Plusieurs moyens de nous joindre",
  "ct.phoneLabel":"Service client","ct.emailLabel":"E-mail","ct.shopeeLabel":"Boutique Shopee","ct.shopeeLink":"Takaokaya sur Shopee ↗","ct.locLabel":"Localisation","ct.locVal":"Taipei, Taïwan",
  "ct.bizTitle":"Partenariat entreprise","ct.bizText":"Besoin d'achat en gros, d'OEM ou d'une collaboration de marque ?","ct.bizLink":"Aller à la page partenariats",
  "ct.formTitle":"Envoyez-nous un message","ct.formNote":"Après l'envoi, un e-mail vers service@gaogangwu.com s'ouvre dans votre messagerie.","ct.submit":"Envoyer le message",
  "f.company":"Société / organisation","f.contact":"Personne à contacter","f.name":"Nom","f.phone":"Téléphone","f.email":"E-mail","f.type":"Type de coopération","f.topic":"Objet","f.need":"Besoins","f.msg":"Votre message","f.req":"obligatoire","f.select":"Veuillez choisir…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"Votre nom","f.phYou":"Comment vous appeler","f.phCompany":"ex. : Société ABC","f.phNeed":"Décrivez vos besoins, quantités, délais ou budget…","f.phMsg":"Dites-nous ce que vous souhaitez demander…",
  "f.t1":"Achat en gros","f.t2":"Distribution","f.t3":"Coffrets & achats groupés","f.t4":"OEM / ODM","f.t5":"Collaboration de marque","f.t6":"Partenariats intersectoriels","f.t7":"Autre",
  "f.o1":"Question sur un produit","f.o2":"Commande & livraison","f.o3":"Achat en gros","f.o4":"OEM / collaboration","f.o5":"Autre",
  "meta.home.title":"Takaokaya Nori｜Ça faisait longtemps — offrez du Takaokaya","meta.home.desc":"Takaokaya Nori — la saveur familière du quotidien. Plus de 30 ans de savoir-faire, des ingrédients naturels ; nori assaisonné, nori grillé, sauce de nori et coffrets cadeaux, 100 % véganes. Achat en ligne.",
  "meta.products.title":"Tous les produits｜Takaokaya Nori","meta.products.desc":"Toute la gamme Takaokaya : nori assaisonné, nori grillé, sauce de nori, chips aux amandes et coffrets de fête — 100 % véganes. Achat en ligne.",
  "meta.story.title":"Notre histoire｜Takaokaya Nori","meta.story.desc":"L'histoire de Takaokaya Nori : plus de 30 ans de savoir-faire artisanal, des algues de pleine saison, entièrement véganes.",
  "meta.wholesale.title":"Gros・OEM/ODM・Collaboration de marque｜Takaokaya Nori","meta.wholesale.desc":"Partenariats entreprises Takaokaya : achat en gros, distribution, OEM/ODM et collaboration de marque.",
  "meta.contact.title":"Contact｜Takaokaya Nori","meta.contact.desc":"Contactez Takaokaya Nori : service client 0800-071-9739, service@gaogangwu.com.",
  "meta.cart.title":"Panier｜Takaokaya Nori","meta.cart.desc":"Panier Takaokaya Nori.",
  "prod.jiagai.name":"Nori assaisonné demi-feuille au calcium, qualité premium","prod.jiagai.short":"Nori assaisonné classique, avec un apport de calcium.","prod.jiagai.desc":"Nori assaisonné classique enrichi en calcium, qui conserve le parfum et le croquant du nori. Parfait à table ou à déguster tel quel.","prod.jiagai.usage":"Avec du riz, des boulettes de riz, ou en en-cas improvisé.","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12 mois","prod.jiagai.box":"20 sachets/carton",
  "prod.mifu3.name":"Nori assaisonné 6 bottes (lot de 3)","prod.mifu3.short":"La saveur assaisonnée familière, en petits sachets à partager.","prod.mifu3.desc":"La saveur familière du nori assaisonné, en petites bottes faciles à partager — avec du riz, des boulettes de riz ou en en-cas improvisé.","prod.mifu3.usage":"Portions individuelles, faciles à emporter et à partager.","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12 mois","prod.mifu3.box":"8 sachets/carton",
  "prod.jingji42.name":"Lot économique sélection, 42 bottes","prod.jingji42.short":"Le format familial à partager du nori assaisonné classique.","prod.jingji42.desc":"Le format familial à partager du nori assaisonné classique — 42 bottes, faciles à doser, idéal pour les repas du quotidien et le partage.","prod.jingji42.usage":"Un choix économique pour les réserves familiales et le partage.","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12 mois","prod.jingji42.box":"12 sachets/carton",
  "prod.banqie.name":"Nori assaisonné demi-feuille","prod.banqie.short":"Format demi-feuille, pratique à table et pour envelopper le riz.","prod.banqie.desc":"Format demi-feuille, pratique à table et pour envelopper le riz. Le parfum du nori rehausse d'une touche assaisonnée le riz du quotidien et les repas légers.","prod.banqie.usage":"Parfait pour les wraps, les makis et avec du riz.","prod.banqie.spec":"20g","prod.banqie.shelf":"12 mois","prod.banqie.box":"20 sachets/carton",
  "prod.sanqie.name":"Nori grillé sur pierre trois découpes, qualité premium","prod.sanqie.short":"Croustillant et savoureux, le sel sublime le parfum d'huile de sésame.","prod.sanqie.desc":"Croustillant et savoureux, le sel sublime le parfum d'huile de sésame et le goût naturel du nori. Parfait tel quel, avec du riz ou autour de boulettes de riz.","prod.sanqie.usage":"À déguster tel quel, avec du riz ou en enveloppe de boulettes de riz.","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10 mois","prod.sanqie.box":"20 sachets/carton",
  "prod.xingren.name":"Chips de nori aux amandes","prod.xingren.short":"Nori croustillant aux éclats d'amande et sésame blanc.","prod.xingren.desc":"Nori croustillant associé à des éclats d'amande croquants et au sésame blanc pour une texture tout en nuances. Sans friture, parfait pour le goûter ou le grignotage à partager.","prod.xingren.usage":"Un en-cas apprécié au goûter, devant une série ou à partager.","prod.xingren.spec":"40g","prod.xingren.shelf":"12 mois","prod.xingren.box":"30 sachets/carton",
  "prod.jiang.name":"Sauce de nori (tsukudani au shiitake)","prod.jiang.short":"Un tsukudani de nori au shiitake, à la texture généreuse.","prod.jiang.desc":"Un tsukudani de nori au shiitake, à la texture généreuse, mijoté lentement avec du nori, de la sauce soja au shiitake et du sucre. Parfait avec du congee, mélangé au riz, ou sur du pain et des petits pains vapeur.","prod.jiang.usage":"Avec du congee, du riz mélangé, du pain ou des petits pains vapeur.","prod.jiang.spec":"150g","prod.jiang.shelf":"18 mois","prod.jiang.box":"48 pots/carton",
  "prod.mifu-gift72.name":"Coffret cadeau de nori assaisonné (72 bottes)","prod.mifu-gift72.short":"Nori assaisonné classique, un cadeau de fête de choix.","prod.mifu-gift72.desc":"Un coffret cadeau de nori assaisonné classique, idéal pour les cadeaux de fête et le partage. Conditionnement en seau, généreux — le grand classique de « Ça faisait longtemps — offrez du Takaokaya ».","prod.mifu-gift72.usage":"Un choix généreux pour les cadeaux du Nouvel An et les visites en famille.","prod.mifu-gift72.spec":"67.2g（72 bottes）","prod.mifu-gift72.shelf":"12 mois","prod.mifu-gift72.box":"6 seaux/carton",
  "prod.songlu-gift.name":"Coffret cadeau de nori grillé à la truffe, 12 pièces","prod.songlu-gift.short":"La truffe rencontre le nori salé, un parfum de champignon intense.","prod.songlu-gift.desc":"La saveur de truffe rencontre le nori salé, avec un parfum de champignon intense. Fin et croustillant — à déguster tel quel, avec du riz ou à table. Coffret cadeau à anse, élégant à offrir.","prod.songlu-gift.usage":"Un choix raffiné pour les cadeaux haut de gamme et les présents d'entreprise.","prod.songlu-gift.spec":"54g（4.5g×12 pièces）","prod.songlu-gift.shelf":"10 mois","prod.songlu-gift.box":"6 boîtes/carton",
  "prod.hanshi-gift.name":"Coffret cadeau de nori grillé à la coréenne, 12 pièces","prod.hanshi-gift.short":"Le sel sublime le parfum d'huile de sésame, croustillant et irrésistible.","prod.hanshi-gift.desc":"Le sel sublime le parfum d'huile de sésame et le goût naturel du nori ; sa texture croustillante convient aux repas du quotidien et au partage. Coffret cadeau à anse, pour les visites et les cadeaux de fête.","prod.hanshi-gift.usage":"Un coffret à anse pour les cadeaux de fête et les visites.","prod.hanshi-gift.spec":"54g（4.5g×12 pièces）","prod.hanshi-gift.shelf":"10 mois","prod.hanshi-gift.box":"6 boîtes/carton"
};

/* ===== de ===== */
window.GK=window.GK||{};GK.I18N=GK.I18N||{};
GK.I18N["de"]={
  "nav.home":"Startseite","nav.products":"Produkte","nav.story":"Unsere Geschichte","nav.wholesale":"Großhandel & OEM/ODM","nav.contact":"Kontakt",
  "top.tagline":"Lange nicht gesehen — ein Geschenk von Takaokaya ・ über 30 Jahre Nori-Handwerk","top.shopee":"Shopee-Shop",
  "cart.btn":"Warenkorb",
  "btn.buy":"Jetzt kaufen","btn.add":"In den Warenkorb","btn.addShort":"Hinzufügen","btn.viewAll":"Alle Produkte ansehen",
  "btn.continue":"Weiter einkaufen","btn.checkout":"Zur Kasse","btn.knowMore":"Über Takaokaya","btn.contactUs":"Kontakt aufnehmen","btn.inquire":"Partnerschaft anfragen",
  "card.shelf":"Haltbarkeit",
  "cat.all":"Alle Produkte","cat.mifu":"Gewürztes Nori","cat.yanshao":"Geröstetes Nori","cat.snack":"Soßen & Snacks","cat.gift":"Geschenksets",
  "badge.vegan":"Vegan","badge.gift":"Geschenkset","badge.calcium":"Mit Kalzium","badge.yanshao":"Steingeröstet","badge.nonfried":"Nicht frittiert","badge.shiitake":"Mit Shiitake","badge.share":"Zum Teilen","badge.family":"Familiengröße",
  "pd.capacity":"Nettogewicht","pd.shelf":"Haltbarkeit","pd.box":"Pro Karton","pd.usage":"Ideal für",
  "pd.note":"Dieses Produkt ist vegan und wird aus sorgfältig ausgewählten natürlichen Zutaten im Röstverfahren hergestellt. Preis und Spezifikationen richten sich nach dem tatsächlich gelieferten Produkt.",
  "pd.related":"Ähnliche Produkte","pd.relatedK":"Das könnte Ihnen auch gefallen","pd.crumbHome":"Startseite",
  "pd.notfoundTitle":"Produkt nicht gefunden","pd.notfoundText":"Dieser Artikel wurde möglicherweise entfernt oder der Link ist fehlerhaft.","pd.backAll":"Zurück zu allen Produkten",
  "cart.title":"Warenkorb","cart.headText":"Prüfen Sie Ihre ausgewählten Artikel und Mengen — bereit, den vertrauten Nori-Duft nach Hause zu holen.","cart.summary":"Bestellübersicht","cart.subtotal":"Zwischensumme","cart.shipping":"Versand","cart.free":"Kostenlos","cart.total":"Gesamt",
  "cart.emptyTitle":"Ihr Warenkorb ist leer","cart.emptyText":"Hier ist noch nichts — entdecken Sie den vertrauten Nori-Duft.","cart.startShop":"Einkauf beginnen",
  "cart.freeHint":"Für kostenlosen Versand noch {x} hinzufügen","cart.freeReached":"Kostenloser Versand freigeschaltet","cart.shopeeAlt":"Oder bestellen Sie in unserem Shopee-Shop",
  "cart.remove":"Entfernen","cart.checkoutToast":"Kasse, Zahlung & Versand bald verfügbar",
  "cart.checkoutAlert":"🚧 Kasse in Entwicklung\n\nMitglieder-Login, Online-Zahlung und Lieferung starten in Phase zwei.\nKontaktieren Sie uns vorerst per Telefon oder E-Mail oder bestellen Sie in unserem Shopee-Shop.",
  "toast.added":"Zum Warenkorb hinzugefügt: ","toast.removed":"Artikel entfernt",
  "footer.desc":"Takaokaya Nori — der vertraute Geschmack, der den Alltag begleitet. Über 30 Jahre Erfahrung, sorgfältig ausgewählte natürliche Zutaten, langsam geköchelt und geröstet, um Duft und Knusprigkeit des Nori zur Geltung zu bringen.",
  "footer.colProducts":"Produkte","footer.colAbout":"Über Takaokaya","footer.colContact":"Kontakt",
  "footer.phoneLabel":"Kundenhotline","footer.emailLabel":"E-Mail","footer.processLink":"Herstellung","footer.rights":"Alle Rechte vorbehalten.","footer.slogan":"Lange nicht gesehen — ein Geschenk von Takaokaya",
  "unit.months":"{n} Monate",
  "home.heroKicker":"Seit den 1980er-Jahren ・ über 30 Jahre handwerkliches Nori","home.brandLabel":"TAKAOKAYA Nori",
  "home.h1a":"Lange nicht gesehen,","home.h1b":"ein Geschenk von Takaokaya",
  "home.heroSub":"Sorgfältig ausgewählte natürliche Zutaten, langsam geköchelt und geröstet, um Duft und Knusprigkeit des Nori zur Geltung zu bringen — von der Schale heißen Reis bis zum Snack mit der Familie, damit dieser vertraute Duft jeden Tag begleitet.",
  "home.f1n":"30+","home.f1l":"Jahre Handwerk","home.f2n":"Vegan","home.f2l":"natürliche Zutaten","home.f3n":"Okt.–Dez.","home.f3l":"erste Ernte der Hochsaison",
  "home.fb1t":"Vegan","home.fb1d":"Natürliche Zutaten, ohne Fleisch","home.fb2t":"Zweifach geröstet","home.fb2d":"Gewürzt und erneut geröstet, knusprig & aromatisch","home.fb3t":"Erste Ernte","home.fb3d":"Ausgewählte Algen von Okt.–Dez.","home.fb4t":"Perfekt zum Verschenken","home.fb4d":"Fest- und Tragetaschen-Geschenksets",
  "home.featKicker":"Ausgewählt","home.featTitle":"Alltagsgerichte & Snacks zum Teilen",
  "home.storyKicker":"Unsere Geschichte","home.storyTitle":"Der vertraute Geschmack des Alltags",
  "home.storyLead":"Takaokaya Nori hat sich mit dem klassischen Slogan „Lange nicht gesehen — ein Geschenk von Takaokaya\" in das Gedächtnis Taiwans eingeprägt. Seit über 30 Jahren setzen wir auf natürliche Zutaten, Rösten und langsames Köcheln, um diesen vertrauten Nori-Duft zu bewahren.",
  "home.sf1t":"Ausgewählte Zutaten","home.sf1d":"Algen der ersten Ernte aus der Hochsaison von Okt.–Dez., für mehr Frische und Geschmack.","home.sf2t":"Handwerkliches Verfahren","home.sf2d":"Formgetrocknet, erstmals geröstet, gewürzt und erneut geröstet für mehr Tiefe.","home.sf3t":"Vegan","home.sf3d":"Aus natürlichen Zutaten hergestellt, für Vegetarier geeignet.",
  "home.storyLink":"Die ganze Geschichte & Herstellung lesen",
  "home.procKicker":"Zutaten & Herstellung","home.procTitle":"Von einem Blatt Laver zum vertrauten Duft",
  "home.b2bKicker":"Geschenke & Unternehmen","home.b2bTitle":"Festliches Schenken, von Herzen",
  "home.b2bLead":"Geschenksets mit gewürztem Nori sowie Tragetaschen-Geschenksets mit Trüffel- und koreanischem Steingeröst-Nori sind großzügige Geschenke. Wir bieten außerdem Großeinkauf, Vertrieb, Markenkooperationen und OEM/ODM.",
  "home.bf1t":"Festliche Geschenksets","home.bf1d":"Verpackung im Tragetaschen-Stil, ideal für Besuche und Firmengeschenke.","home.bf2t":"Großeinkauf","home.bf2d":"Großhandel, Sammelbestellungen und Betriebsbestellungen — fragen Sie nach Preisen.","home.bf3t":"OEM & Kooperation","home.bf3d":"OEM/ODM-Fertigung, Co-Branding und branchenübergreifende Partnerschaften.",
  "home.b2bLink":"Partnerschaftsmodelle entdecken",
  "home.ctaTitle":"Lange nicht gesehen — ein Geschenk von Takaokaya","home.ctaText":"Der vertraute Nori-Duft ist jetzt nur einen Klick entfernt — bis vor die Tür und direkt ins Herz.",
  "tag.nori":"NORI","tag.craft":"Handwerk","tag.b2b":"Partnerschaft","tag.years":"30+ Jahre","tag.quality":"Gleichbleibende Qualität",
  "proc.1t":"Laver","proc.1d":"Ausgewählte Algen der ersten Ernte der Hochsaison","proc.2t":"Waschen & Trocknen","proc.2d":"Ernten, waschen und entwässern","proc.3t":"Formen & Trocknen","proc.3d":"Zu rohen Nori-Blättern formen","proc.4t":"Erstes Rösten","proc.4d":"Rösten, dann würzen","proc.5t":"Zweites Rösten","proc.5d":"Knusprig, aromatisch und vielschichtig","proc.6t":"Verpacken & Versenden","proc.6d":"Sorgfältig geprüft, Packung für Packung",
  "products.headKicker":"Shop","products.headTitle":"Alle Produkte","products.headText":"Alltagsgerichte, Snacks und festliche Geschenke — das gesamte Takaokaya-Sortiment, komplett vegan.","products.count":"{n} Produkte",
  "products.ctaTitle":"Großeinkauf oder OEM gewünscht?","products.ctaText":"Firmengeschenke, Vertrieb, Preise für Sammelbestellungen und OEM/ODM — sprechen wir darüber.",
  "story.headKicker":"Lange nicht gesehen — ein Geschenk von Takaokaya","story.headTitle":"Dieser vertraute Duft, seit über 30 Jahren bewahrt","story.headText":"Von der Schale heißen Reis bis zum Snack mit der Familie, damit dieser vertraute Nori-Duft jeden Tag begleitet.",
  "story.introKicker":"Über Takaokaya","story.introTitle":"Der vertraute Geschmack des Alltags",
  "story.introLead":"Takaokaya Nori ist eine der traditionsreichen und repräsentativen Nori-Marken Taiwans. Seit den 1980er-Jahren prägt die Marke den taiwanesischen Nori-Markt und verbindet japanisches Know-how mit lokaler Produktentwicklung zu einer unverwechselbaren, spezialisierten Nori-Marke.",
  "story.introP2":"Der klassische Spruch „Lange nicht gesehen — ein Geschenk von Takaokaya\" begleitet Generationen am Esstisch. Seit über 30 Jahren setzen wir auf natürliche Zutaten und ein Handwerk aus langsamem Köcheln und Rösten, um Nori von seiner aromatischsten und knusprigsten Seite zu zeigen — diese Vertrautheit ist der Geschmack, den Takaokaya bewahren möchte.",
  "story.tlKicker":"Meilensteine","story.tlTitle":"Der Weg von Takaokaya",
  "story.tl1y":"1980er-Jahre","story.tl1h":"Den taiwanesischen Nori-Markt prägen","story.tl1p":"Einführung japanischer Techniken und lokale Produktentwicklung zum Aufbau einer spezialisierten Nori-Marke.",
  "story.tl2y":"Die Ära der Kultwerbung","story.tl2h":"„Lange nicht gesehen — ein Geschenk von Takaokaya\"","story.tl2p":"Ein einziger Slogan eroberte ganz Taiwan und wurde zum Synonym für Geschenke.",
  "story.tl3y":"Rein bleiben","story.tl3h":"Natürliches, veganes Nori fördern","story.tl3p":"Natürliche Zutaten und vegane Rezepturen, damit mehr Menschen es unbesorgt genießen können.",
  "story.tl4y":"30+ Jahre Handwerk","story.tl4h":"Ein ausgereiftes handwerkliches Röstverfahren","story.tl4p":"Formtrocknung und zweifaches Rösten sorgen für gleichbleibenden Duft und Knusprigkeit.",
  "story.tl5y":"Heute","story.tl5h":"Ein vielfältiges Sortiment und Partnerschaften","story.tl5p":"Gewürztes und geröstetes Nori, Nori-Soße, Chips und Geschenksets sowie Großeinkauf und OEM-Kooperationen.",
  "story.procKicker":"Zutaten & Herstellung","story.procTitle":"Von einem Blatt Laver zum vertrauten Duft","story.procLead":"Ausgewählte Algen der ersten Ernte aus der Hochsaison von Okt.–Dez., in sechs Schritten zu einem aromatischen, knusprigen Bissen.",
  "story.procNoteT":"Ausgewählte Zutaten","story.procNoteD":"Wir wählen eigens die Algen der „ersten Ernte\" aus der Hochsaison von Okt.–Dez. — die zarteste Zeit des Jahres, mit überlegenem Geschmack und Textur. Hier beginnt der Duft von Takaokaya.",
  "story.valKicker":"Unser Versprechen","story.valTitle":"Drei Dinge, seit 30 Jahren unverändert",
  "story.v1n":"Erstens","story.v1t":"Ausgewählte natürliche Zutaten","story.v1d":"Verwurzelt in natürlichen Zutaten und vollständig vegan — beruhigend und vertraut.",
  "story.v2n":"Zweitens","story.v2t":"Handwerkliches Rösten","story.v2d":"Formgetrocknet, gewürzt und zweifach geröstet, um Duft und Knusprigkeit einzuschließen.",
  "story.v3n":"Drittens","story.v3t":"Teil des täglichen Essens","story.v3d":"Zum Essen, als Snack oder als Geschenk — jeden Tag präsent.",
  "story.faqKicker":"FAQ","story.faqTitle":"Über Takaokaya Nori",
  "story.q1":"Ist Takaokaya Nori vegan?","story.a1":"Ja. Die Produkte von Takaokaya Nori werden aus natürlichen Zutaten hergestellt und sind vollständig vegan, auch für Vegetarier geeignet.",
  "story.q2":"Wie sollte es gelagert werden?","story.a2":"An einem kühlen, trockenen Ort lagern, geschützt vor direktem Sonnenlicht, Hitze und Feuchtigkeit; nach dem Öffnen bald verzehren, damit es knusprig bleibt. Die Haltbarkeit beträgt je nach Artikel etwa 10 bis 18 Monate — bitte beachten Sie die Verpackung.",
  "story.q3":"Kann ich im Großhandel oder per OEM bestellen?","story.a3":"Ja. Wir bieten Großeinkauf, Vertrieb, Preise für Sammelbestellungen sowie OEM/ODM-Fertigung und Marken- sowie branchenübergreifende Kooperationen. Nehmen Sie gerne Kontakt auf.",
  "story.q4":"Wo kann ich es kaufen?","story.a4":"Kaufen Sie auf dieser offiziellen Website oder bestellen Sie im Takaokaya Shopee-Shop; für Großeinkauf und Geschenkset-Sammelbestellungen kontaktieren Sie uns bitte direkt.",
  "story.ctaTitle":"Den vertrauten Geschmack nach Hause holen","story.ctaText":"Gewürztes, geröstetes Nori, Nori-Soße und festliche Geschenksets — alle vegan, jetzt online erhältlich.",
  "wh.headKicker":"Unternehmen & B2B","wh.headTitle":"Großhandel ・ OEM/ODM ・ Markenkooperation","wh.headText":"Über 30 Jahre Erfahrung in der Nori-Herstellung — vom Einkauf über den Vertrieb bis zu OEM und Kooperation, maßgeschneidert auf Ihre Bedürfnisse.",
  "wh.svcKicker":"Unser Angebot","wh.svcTitle":"Wie wir Ihnen helfen können","wh.svcLead":"Ob Vertrieb, Sammelbestellungen, Geschenke oder eigene Marke — Takaokaya bietet gleichbleibende Qualität und flexible Zusammenarbeit.",
  "wh.s1t":"Großeinkauf","wh.s1d":"Großhandel, Betriebsbestellungen, Sammelbestellungen und Eventmengen, mit Mengenpreisen und zuverlässiger Lieferung.","wh.s2t":"Vertrieb","wh.s2d":"Listung im stationären Handel und auf E-Commerce-Plattformen, mit umfassender Produkt- und Verpackungsunterstützung.","wh.s3t":"Geschenksets & Sammelbestellungen","wh.s3d":"Tragetaschen-Geschenksets mit gewürztem, Trüffel- und koreanischem Steingeröst-Nori für Firmengeschenke und festliche Sammelbestellungen.","wh.s4t":"OEM / ODM","wh.s4d":"Auftragsfertigung von Nori-Produkten, mit Rezepturen, Spezifikationen und Verpackungen nach Ihren Anforderungen.","wh.s5t":"Markenkooperation","wh.s5d":"Ressourcen und Vertriebskanäle beider Marken bündeln, um gemeinsam Produkte und Kampagnen zu entwickeln.","wh.s6t":"Branchenübergreifend","wh.s6d":"Partnerschaften in Gastronomie, E-Commerce, Geschenken und Marketing, um gemeinsam neuen Wert zu schaffen.",
  "wh.whyKicker":"Warum Takaokaya","wh.whyTitle":"Das Vertrauen einer Traditionsmarke, gleichbleibende Qualität",
  "wh.w1t":"30+ Jahre Herstellung","wh.w1d":"Ein ausgereiftes Röst- und Würzverfahren für zuverlässige, gleichbleibende Qualität.","wh.w2t":"Vegane Rezeptur","wh.w2d":"Aus natürlichen Zutaten hergestellt, erfüllt vegetarische und vielfältige Marktanforderungen.","wh.w3t":"Flexible Spezifikationen","wh.w3d":"Von kleinen Packungen bis zu Eimern, von Geschenksets bis OEM — eine große Auswahl an Artikeln.","wh.w4t":"Hohe Markenbekanntheit","wh.w4d":"„Lange nicht gesehen — ein Geschenk von Takaokaya\" lebt in den Köpfen der Verbraucher.",
  "wh.formKicker":"Geschäftsanfrage","wh.formTitle":"Teilen Sie uns Ihre Anforderungen mit","wh.formLead":"Hinterlassen Sie Ihre Anforderungen, und wir melden uns bald mit Preisen und Partnerschaftsmodellen.","wh.formNote":"Nach dem Absenden öffnet sich in Ihrem Mail-Programm eine E-Mail an service@gaogangwu.com; oder rufen Sie unsere Kundenhotline 0800-071-9739 an.","wh.submit":"Anfrage senden",
  "ct.headKicker":"Kontakt","ct.headTitle":"Gerne für Sie da","ct.headText":"Produktfragen, Großeinkauf, OEM und Partnerschaften — hinterlassen Sie eine Nachricht oder rufen Sie an, wir antworten bald.",
  "ct.infoKicker":"Kontaktdaten","ct.infoTitle":"So erreichen Sie uns",
  "ct.phoneLabel":"Kundenhotline","ct.emailLabel":"E-Mail","ct.shopeeLabel":"Shopee-Shop","ct.shopeeLink":"Takaokaya auf Shopee ↗","ct.locLabel":"Standort","ct.locVal":"Taipeh, Taiwan",
  "ct.bizTitle":"Unternehmenspartnerschaft","ct.bizText":"Benötigen Sie Großeinkauf, OEM oder eine Markenkooperation?","ct.bizLink":"Zur Partnerschaftsseite",
  "ct.formTitle":"Senden Sie uns eine Nachricht","ct.formNote":"Nach dem Absenden öffnet sich in Ihrem Mail-Programm eine E-Mail an service@gaogangwu.com.","ct.submit":"Nachricht senden",
  "f.company":"Firma / Organisation","f.contact":"Ansprechpartner","f.name":"Name","f.phone":"Telefon","f.email":"E-Mail","f.type":"Art der Zusammenarbeit","f.topic":"Betreff","f.need":"Anforderungen","f.msg":"Ihre Nachricht","f.req":"Pflichtfeld","f.select":"Bitte wählen…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"Ihr Name","f.phYou":"Wie dürfen wir Sie ansprechen","f.phCompany":"z. B. ABC GmbH","f.phNeed":"Beschreiben Sie Ihre Anforderungen, Mengen, Zeitplan oder Budget…","f.phMsg":"Teilen Sie uns mit, was Sie fragen möchten…",
  "f.t1":"Großeinkauf","f.t2":"Vertrieb","f.t3":"Geschenksets & Sammelbestellungen","f.t4":"OEM / ODM","f.t5":"Markenkooperation","f.t6":"Branchenübergreifend","f.t7":"Sonstiges",
  "f.o1":"Produktanfrage","f.o2":"Bestellung & Versand","f.o3":"Großeinkauf","f.o4":"OEM / Kooperation","f.o5":"Sonstiges",
  "meta.home.title":"Takaokaya Nori｜Lange nicht gesehen — ein Geschenk von Takaokaya","meta.home.desc":"Takaokaya Nori — der vertraute Alltagsgeschmack. Über 30 Jahre Handwerk, natürliche Zutaten; gewürztes Nori, geröstetes Nori, Nori-Soße und Geschenksets, alle vegan. Online kaufen.",
  "meta.products.title":"Alle Produkte｜Takaokaya Nori","meta.products.desc":"Das gesamte Takaokaya-Sortiment: gewürztes Nori, geröstetes Nori, Nori-Soße, Mandel-Chips und festliche Geschenksets — alle vegan. Online kaufen.",
  "meta.story.title":"Unsere Geschichte｜Takaokaya Nori","meta.story.desc":"Die Geschichte von Takaokaya Nori: über 30 Jahre handwerkliche Kunst, Algen der Hochsaison, vollständig vegan.",
  "meta.wholesale.title":"Großhandel・OEM/ODM・Markenkooperation｜Takaokaya Nori","meta.wholesale.desc":"Takaokaya Unternehmenspartnerschaften: Großeinkauf, Vertrieb, OEM/ODM und Markenkooperation.",
  "meta.contact.title":"Kontakt｜Takaokaya Nori","meta.contact.desc":"Kontaktieren Sie Takaokaya Nori: Kundenhotline 0800-071-9739, service@gaogangwu.com.",
  "meta.cart.title":"Warenkorb｜Takaokaya Nori","meta.cart.desc":"Takaokaya Nori Warenkorb.",
  "prod.jiagai.name":"Premium halbgeschnittenes Nori mit Kalzium, gewürzt","prod.jiagai.short":"Klassisches gewürztes Nori mit zusätzlichem Kalzium.","prod.jiagai.desc":"Klassisches gewürztes Nori mit kalziumangereicherter Rezeptur, das Duft und Knusprigkeit des Nori bewahrt. Ideal zum Essen oder pur.","prod.jiagai.usage":"Mit Reis, Reisbällchen oder als praktischer Snack.","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12 Monate","prod.jiagai.box":"20 Packungen/Karton",
  "prod.mifu3.name":"Gewürztes Nori 6er-Bündel (3er-Pack)","prod.mifu3.short":"Der vertraute gewürzte Geschmack in Packungen zum Teilen.","prod.mifu3.desc":"Der vertraute gewürzte Nori-Geschmack in kleinen Bündeln, die sich leicht teilen lassen — mit Reis, Reisbällchen oder als praktischer Snack.","prod.mifu3.usage":"Einzeln portioniert, leicht zum Mitnehmen und Teilen.","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12 Monate","prod.mifu3.box":"8 Packungen/Karton",
  "prod.jingji42.name":"Spar-Vorteilspack, 42 Bündel","prod.jingji42.short":"Die Familiengröße zum Teilen von klassischem gewürztem Nori.","prod.jingji42.desc":"Die Familiengröße zum Teilen von klassischem gewürztem Nori — 42 Bündel, leicht zu portionieren, ideal für den Alltag und zum Teilen.","prod.jingji42.usage":"Eine günstige Wahl für Familienvorräte und zum Teilen.","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12 Monate","prod.jingji42.box":"12 Packungen/Karton",
  "prod.banqie.name":"Halbgeschnittenes gewürztes Nori","prod.banqie.short":"Halbgeschnittene Größe, praktisch zum Essen und für Rollen.","prod.banqie.desc":"Halbgeschnittene Größe, praktisch zum Essen und zum Umwickeln von Reis. Der Duft des Nori mit gewürztem Geschmack bereichert alltäglichen Reis und leichte Gerichte.","prod.banqie.usage":"Ideal für Wraps, Sushi-Rollen und mit Reis.","prod.banqie.spec":"20g","prod.banqie.shelf":"12 Monate","prod.banqie.box":"20 Packungen/Karton",
  "prod.sanqie.name":"Premium dreifach geschnittenes steingeröstetes Nori","prod.sanqie.short":"Knusprig und herzhaft, Salz hebt das Sesamöl-Aroma hervor.","prod.sanqie.desc":"Knusprig und herzhaft, wobei Salz das Sesamöl-Aroma und den natürlichen Geschmack des Nori hervorhebt. Ideal pur, mit Reis oder um Reisbällchen gewickelt.","prod.sanqie.usage":"Pur, mit Reis oder als Hülle für Reisbällchen genießen.","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10 Monate","prod.sanqie.box":"20 Packungen/Karton",
  "prod.xingren.name":"Nori-Chips mit Mandeln","prod.xingren.short":"Knuspriges Nori mit Mandelstückchen und weißem Sesam.","prod.xingren.desc":"Knuspriges Nori kombiniert mit knackigen Mandelstückchen und weißem Sesam für eine vielschichtige Textur. Nicht frittiert, perfekt zum Nachmittagstee oder zum entspannten Teilen.","prod.xingren.usage":"Ein beliebter Snack zur Teestunde, beim Serienmarathon und zum Teilen.","prod.xingren.spec":"40g","prod.xingren.shelf":"12 Monate","prod.xingren.box":"30 Packungen/Karton",
  "prod.jiang.name":"Nori-Soße (Shiitake-Tsukudani)","prod.jiang.short":"Kräftiges Nori-Tsukudani mit Shiitake.","prod.jiang.desc":"Ein kräftiges Nori-Tsukudani mit Shiitake, langsam geköchelt mit Nori, Shiitake-Sojasoße und Zucker. Ideal zu Congee, unter Reis gemischt oder auf Brot und gedämpften Brötchen.","prod.jiang.usage":"Zu Congee, Mischreis, Brot oder gedämpften Brötchen.","prod.jiang.spec":"150g","prod.jiang.shelf":"18 Monate","prod.jiang.box":"48 Gläser/Karton",
  "prod.mifu-gift72.name":"Geschenkset gewürztes Nori (72 Bündel)","prod.mifu-gift72.short":"Klassisches gewürztes Nori, ein erstklassiges Festgeschenk.","prod.mifu-gift72.desc":"Ein klassisches Geschenkset mit gewürztem Nori für festliches Schenken und zum Teilen. Großzügige Eimerverpackung — der Klassiker von „Lange nicht gesehen — ein Geschenk von Takaokaya\".","prod.mifu-gift72.usage":"Eine großzügige Wahl für Neujahrsgeschenke und Familienbesuche.","prod.mifu-gift72.spec":"67.2g（72 Bündel）","prod.mifu-gift72.shelf":"12 Monate","prod.mifu-gift72.box":"6 Eimer/Karton",
  "prod.songlu-gift.name":"Geschenkset steingeröstetes Nori mit Trüffel, 12 Stück","prod.songlu-gift.short":"Trüffel trifft herzhaftes Nori, intensives Pilzaroma.","prod.songlu-gift.desc":"Trüffelgeschmack trifft auf herzhaftes Nori mit intensivem Pilzaroma. Leicht und knusprig — pur, mit Reis oder zum Essen genießen. Geschenkset im Tragetaschen-Stil, elegant zum Verschenken.","prod.songlu-gift.usage":"Eine edle Wahl für hochwertige Geschenke und Firmenpräsente.","prod.songlu-gift.spec":"54g（4.5g×12 Stück）","prod.songlu-gift.shelf":"10 Monate","prod.songlu-gift.box":"6 Schachteln/Karton",
  "prod.hanshi-gift.name":"Geschenkset koreanisches steingeröstetes Nori, 12 Stück","prod.hanshi-gift.short":"Salz hebt das Sesamöl-Aroma hervor, knusprig und unwiderstehlich.","prod.hanshi-gift.desc":"Salz hebt das Sesamöl-Aroma und den natürlichen Geschmack des Nori hervor; seine knusprige Textur eignet sich für den Alltag und zum Teilen. Geschenkset im Tragetaschen-Stil für Besuche und festliches Schenken.","prod.hanshi-gift.usage":"Ein Tragetaschen-Geschenkset für festliches Schenken und Besuche.","prod.hanshi-gift.spec":"54g（4.5g×12 Stück）","prod.hanshi-gift.shelf":"10 Monate","prod.hanshi-gift.box":"6 Schachteln/Karton"
};

/* ===== es ===== */
window.GK=window.GK||{};GK.I18N=GK.I18N||{};
GK.I18N["es"]={
  "nav.home":"Inicio","nav.products":"Productos","nav.story":"Nuestra historia","nav.wholesale":"Mayoreo y OEM","nav.contact":"Contacto",
  "top.tagline":"Cuánto tiempo sin verte — un regalo de Takaokaya ・ más de 30 años de artesanía del nori","top.shopee":"Tienda Shopee",
  "cart.btn":"Carrito",
  "btn.buy":"Comprar ahora","btn.add":"Añadir al carrito","btn.addShort":"Añadir","btn.viewAll":"Ver todos los productos",
  "btn.continue":"Seguir comprando","btn.checkout":"Finalizar compra","btn.knowMore":"Conoce Takaokaya","btn.contactUs":"Contáctanos","btn.inquire":"Consultar sobre alianzas",
  "card.shelf":"Caducidad",
  "cat.all":"Todos los productos","cat.mifu":"Nori sazonado","cat.yanshao":"Nori tostado","cat.snack":"Salsas y snacks","cat.gift":"Sets de regalo",
  "badge.vegan":"Vegano","badge.gift":"Set de regalo","badge.calcium":"Con calcio","badge.yanshao":"Tostado a la piedra","badge.nonfried":"Sin freír","badge.shiitake":"Con shiitake","badge.share":"Pack para compartir","badge.family":"Tamaño familiar",
  "pd.capacity":"Peso neto","pd.shelf":"Caducidad","pd.box":"Por caja","pd.usage":"Ideal para",
  "pd.note":"Este producto es vegano, elaborado con ingredientes naturales cuidadosamente seleccionados mediante un proceso de tostado. El precio y las especificaciones están sujetos al producto efectivamente enviado.",
  "pd.related":"Productos relacionados","pd.relatedK":"También te puede gustar","pd.crumbHome":"Inicio",
  "pd.notfoundTitle":"Producto no encontrado","pd.notfoundText":"Es posible que este artículo haya sido retirado o que el enlace sea incorrecto.","pd.backAll":"Volver a todos los productos",
  "cart.title":"Carrito de compras","cart.headText":"Revisa los productos y las cantidades que elegiste, listos para llevar a casa ese aroma a nori tan familiar.","cart.summary":"Resumen del pedido","cart.subtotal":"Subtotal","cart.shipping":"Envío","cart.free":"Gratis","cart.total":"Total",
  "cart.emptyTitle":"Tu carrito está vacío","cart.emptyText":"Aún no has elegido nada — ve a descubrir ese aroma a nori tan familiar.","cart.startShop":"Empezar a comprar",
  "cart.freeHint":"Añade {x} más para obtener envío gratis","cart.freeReached":"Envío gratis desbloqueado","cart.shopeeAlt":"También puedes pedir en nuestra tienda Shopee",
  "cart.remove":"Quitar","cart.checkoutToast":"Pago y envío disponibles muy pronto",
  "cart.checkoutAlert":"🚧 Pago en desarrollo\n\nEl inicio de sesión de miembros, el pago en línea y la entrega a domicilio se habilitarán en la segunda fase.\nPor ahora, contáctanos por teléfono o correo electrónico, o haz tu pedido en nuestra tienda Shopee.",
  "toast.added":"Añadido al carrito: ","toast.removed":"Producto eliminado",
  "footer.desc":"Takaokaya Nori — el sabor familiar que acompaña la vida diaria. Más de 30 años de experiencia, ingredientes naturales cuidadosamente seleccionados, cocidos a fuego lento y tostados para realzar el aroma y la textura crujiente del nori.",
  "footer.colProducts":"Productos","footer.colAbout":"Sobre Takaokaya","footer.colContact":"Contacto",
  "footer.phoneLabel":"Línea de atención","footer.emailLabel":"Correo electrónico","footer.processLink":"Cómo se elabora","footer.rights":"Todos los derechos reservados.","footer.slogan":"Cuánto tiempo sin verte — un regalo de Takaokaya",
  "unit.months":"{n} meses",
  "home.heroKicker":"Desde los años 80 ・ más de 30 años de artesanía del nori","home.brandLabel":"TAKAOKAYA Nori",
  "home.h1a":"Cuánto tiempo sin verte,","home.h1b":"un regalo de Takaokaya",
  "home.heroSub":"Ingredientes naturales cuidadosamente seleccionados, cocidos a fuego lento y tostados para realzar el aroma y la textura crujiente del nori — desde un plato de arroz caliente hasta un snack para compartir en familia, llevando ese aroma familiar a cada día.",
  "home.f1n":"30+","home.f1l":"años de artesanía","home.f2n":"Vegano","home.f2l":"ingredientes naturales","home.f3n":"Oct–Dic","home.f3l":"primera cosecha de temporada",
  "home.fb1t":"Vegano","home.fb1d":"Ingredientes naturales, sin productos de origen animal","home.fb2t":"Doble tostado","home.fb2d":"Sazonado y tostado de nuevo, crujiente y aromático","home.fb3t":"Primera cosecha","home.fb3d":"Algas seleccionadas de oct–dic","home.fb4t":"Listo para regalar","home.fb4d":"Sets de regalo festivos y con asa",
  "home.featKicker":"Destacados","home.featTitle":"Comidas diarias y snacks para compartir",
  "home.storyKicker":"Nuestra historia","home.storyTitle":"El sabor familiar de la vida diaria",
  "home.storyLead":"Takaokaya Nori está grabado en la memoria de Taiwán gracias a su eslogan clásico: «Cuánto tiempo sin verte — un regalo de Takaokaya». Durante más de 30 años hemos insistido en los ingredientes naturales, el tostado y la cocción lenta para preservar ese aroma a nori tan familiar.",
  "home.sf1t":"Ingredientes seleccionados","home.sf1d":"Algas de primera cosecha de la temporada alta de oct–dic, para mayor frescura y sabor.","home.sf2t":"Proceso artesanal","home.sf2d":"Secado en molde, primer tostado, sazonado y vuelto a tostar para capas más ricas.","home.sf3t":"Vegano","home.sf3d":"Elaborado con ingredientes naturales, apto para vegetarianos.",
  "home.storyLink":"Lee la historia y el proceso completos",
  "home.procKicker":"Ingredientes y proceso","home.procTitle":"De una hoja de alga a un aroma familiar",
  "home.b2bKicker":"Regalos y empresas","home.b2bTitle":"Regalar en fechas especiales, con el corazón",
  "home.b2bLead":"Los sets de regalo de nori sazonado, de trufa y de nori tostado a la piedra al estilo coreano con asa son regalos generosos. También ofrecemos compras al por mayor, distribución minorista, colaboraciones de marca y OEM/ODM.",
  "home.bf1t":"Sets de regalo festivos","home.bf1d":"Empaque tipo bolsa con asa, ideal para visitas y regalos corporativos.","home.bf2t":"Compras al por mayor","home.bf2d":"Mayoreo, compras grupales y pedidos de bienestar corporativo — consulta precios.","home.bf3t":"OEM y colaboraciones","home.bf3d":"Fabricación OEM/ODM, co-branding de marcas y alianzas entre sectores.",
  "home.b2bLink":"Descubre las opciones de alianza",
  "home.ctaTitle":"Cuánto tiempo sin verte — un regalo de Takaokaya","home.ctaText":"Ese aroma a nori tan familiar está ahora a un clic — entregado en tu puerta, y en el corazón.",
  "tag.nori":"NORI","tag.craft":"Artesanía","tag.b2b":"Alianzas","tag.years":"Más de 30 años","tag.quality":"Calidad constante",
  "proc.1t":"Alga laver","proc.1d":"Algas de primera cosecha de temporada alta seleccionadas","proc.2t":"Lavado y secado","proc.2d":"Cosecha, lavado y deshidratación","proc.3t":"Moldeado y secado","proc.3d":"Formado en hojas de nori crudo","proc.4t":"Primer tostado","proc.4d":"Tostar y luego sazonar","proc.5t":"Segundo tostado","proc.5d":"Crujiente, aromático y con capas","proc.6t":"Empaque y envío","proc.6d":"Revisado con cuidado, paquete a paquete",
  "products.headKicker":"Tienda","products.headTitle":"Todos los productos","products.headText":"Comidas diarias, snacks informales y regalos festivos — toda la gama Takaokaya, 100 % vegana.","products.count":"{n} productos",
  "products.ctaTitle":"¿Necesitas compras al por mayor u OEM?","products.ctaText":"Regalos corporativos, distribución minorista, precios de compra grupal y OEM/ODM — hablemos.",
  "story.headKicker":"Cuánto tiempo sin verte — un regalo de Takaokaya","story.headTitle":"Ese aroma familiar, protegido durante más de 30 años","story.headText":"Desde un plato de arroz caliente hasta un snack para compartir en familia, llevando ese aroma a nori tan familiar a cada día.",
  "story.introKicker":"Sobre Takaokaya","story.introTitle":"El sabor familiar de la vida diaria",
  "story.introLead":"Takaokaya Nori es una de las marcas de nori de mayor tradición de Taiwán. Desde los años 80 ha cultivado el mercado taiwanés del nori, combinando técnicas japonesas con el desarrollo de productos locales para construir una marca de nori especializada e inconfundible.",
  "story.introP2":"La frase clásica «Cuánto tiempo sin verte — un regalo de Takaokaya» ha acompañado a varias generaciones en la mesa. Durante más de 30 años hemos insistido en los ingredientes naturales y en una artesanía de cocción lenta y tostado para presentar el nori en su forma más aromática y crujiente — esa familiaridad es el sabor que Takaokaya quiere proteger.",
  "story.tlKicker":"Hitos","story.tlTitle":"El recorrido de Takaokaya",
  "story.tl1y":"Años 80","story.tl1h":"Cultivando el mercado del nori en Taiwán","story.tl1p":"Introducción de técnicas japonesas y desarrollo de productos locales para establecer una marca de nori especializada.",
  "story.tl2y":"La era del anuncio clásico","story.tl2h":"«Cuánto tiempo sin verte — un regalo de Takaokaya»","story.tl2p":"Un solo eslogan recorrió todo Taiwán y se convirtió en sinónimo de regalar.",
  "story.tl3y":"Fieles a lo puro","story.tl3h":"Promoviendo un nori natural y vegano","story.tl3p":"Ingredientes naturales y recetas veganas, para que más personas puedan disfrutarlo con tranquilidad.",
  "story.tl4y":"Más de 30 años de artesanía","story.tl4h":"Un proceso artesanal de tostado maduro","story.tl4p":"El secado en molde y el doble tostado logran un aroma y una textura crujiente constantes.",
  "story.tl5y":"Hoy","story.tl5h":"Una gama diversa y alianzas","story.tl5p":"Nori sazonado, tostado a la piedra, salsa de nori, crujientes y sets de regalo, además de compras al por mayor y colaboraciones OEM.",
  "story.procKicker":"Ingredientes y proceso","story.procTitle":"De una hoja de alga a un aroma familiar","story.procLead":"Algas de primera cosecha seleccionadas de la temporada alta de oct–dic, a través de seis pasos hasta un bocado aromático y crujiente.",
  "story.procNoteT":"Ingredientes seleccionados","story.procNoteD":"Elegimos especialmente algas de «primera cosecha» de la temporada alta de oct–dic — la época más tierna del año, con un sabor y una textura superiores. Es donde nace el aroma de Takaokaya.",
  "story.valKicker":"Nuestro compromiso","story.valTitle":"Tres cosas, sin cambios durante 30 años",
  "story.v1n":"Uno","story.v1t":"Ingredientes naturales seleccionados","story.v1d":"Basado en ingredientes naturales y totalmente vegano — reconfortante y familiar.",
  "story.v2n":"Dos","story.v2t":"Tostado artesanal","story.v2d":"Secado en molde, sazonado y doblemente tostado para retener el aroma y la textura crujiente.",
  "story.v3n":"Tres","story.v3t":"Parte de las comidas diarias","story.v3d":"En las comidas, como snack o como regalo — presente en cada día.",
  "story.faqKicker":"Preguntas frecuentes","story.faqTitle":"Sobre Takaokaya Nori",
  "story.q1":"¿Takaokaya Nori es vegano?","story.a1":"Sí. Los productos Takaokaya Nori se elaboran con ingredientes naturales y son totalmente veganos, aptos para vegetarianos.",
  "story.q2":"¿Cómo debe conservarse?","story.a2":"Consérvalo en un lugar fresco y seco, alejado de la luz solar directa, el calor y la humedad; una vez abierto, consúmelo pronto para mantenerlo crujiente. La caducidad es de unos 10 a 18 meses según el artículo — sigue las indicaciones del empaque.",
  "story.q3":"¿Puedo pedir al por mayor o mediante OEM?","story.a3":"Sí. Ofrecemos compras al por mayor, distribución minorista, precios de compra grupal y fabricación OEM/ODM, además de colaboraciones de marca y entre sectores. Ponte en contacto con nosotros.",
  "story.q4":"¿Dónde puedo comprarlo?","story.a4":"Compra en este sitio web oficial o haz tu pedido a través de la tienda Takaokaya en Shopee; para compras al por mayor y compras grupales de sets de regalo, contáctanos directamente.",
  "story.ctaTitle":"Lleva a casa el sabor familiar","story.ctaText":"Nori sazonado, tostado, salsa de nori y sets de regalo festivos — todo vegano, ahora disponible en línea.",
  "wh.headKicker":"Empresas y B2B","wh.headTitle":"Mayoreo ・ OEM ・ Colaboración de marca","wh.headText":"Más de 30 años fabricando nori — desde las compras y la distribución hasta el OEM y las colaboraciones, adaptados a tus necesidades.",
  "wh.svcKicker":"Lo que ofrecemos","wh.svcTitle":"Cómo podemos ayudarte","wh.svcLead":"Ya sea en venta minorista, compras grupales, regalos o tu propia marca, Takaokaya ofrece calidad constante y una colaboración flexible.",
  "wh.s1t":"Compras al por mayor","wh.s1d":"Mayoreo, bienestar corporativo, compras grupales y volúmenes para eventos, con precios por lote y suministro fiable.","wh.s2t":"Distribución minorista","wh.s2d":"Presencia en comercios físicos y plataformas de e-commerce, con soporte completo de productos y formatos de empaque.","wh.s3t":"Sets de regalo y compras grupales","wh.s3d":"Sets de regalo con asa de nori sazonado, de trufa y tostado a la piedra al estilo coreano, para regalos corporativos y compras grupales festivas.","wh.s4t":"OEM / ODM","wh.s4d":"Fabricación por contrato de productos de nori, con recetas, especificaciones y empaques según tus requisitos.","wh.s5t":"Colaboración de marca","wh.s5d":"Combina los recursos y canales de ambas marcas para desarrollar productos y campañas en conjunto.","wh.s6t":"Alianzas entre sectores","wh.s6d":"Alianzas en gastronomía, e-commerce, regalos y marketing para crear nuevo valor juntos.",
  "wh.whyKicker":"Por qué elegir Takaokaya","wh.whyTitle":"La confianza de una marca con tradición, calidad constante",
  "wh.w1t":"Más de 30 años de fabricación","wh.w1d":"Un proceso maduro de tostado y sazonado para una calidad fiable y constante.","wh.w2t":"Receta vegana","wh.w2d":"Elaborado con ingredientes naturales, cumpliendo las necesidades vegetarianas y de mercados diversos.","wh.w3t":"Especificaciones flexibles","wh.w3d":"Desde paquetes pequeños hasta barriles, de sets de regalo a OEM — una amplia variedad de artículos.","wh.w4t":"Alto recuerdo de marca","wh.w4d":"«Cuánto tiempo sin verte — un regalo de Takaokaya» vive en la mente de los consumidores.",
  "wh.formKicker":"Consulta comercial","wh.formTitle":"Cuéntanos tus necesidades","wh.formLead":"Déjanos tus requisitos y te responderemos pronto con precios y opciones de alianza.","wh.formNote":"Al enviar, se abrirá en tu aplicación de correo un mensaje dirigido a service@gaogangwu.com; o llama a nuestra línea de atención 0800-071-9739.","wh.submit":"Enviar consulta",
  "ct.headKicker":"Contacto","ct.headTitle":"Estamos para ayudarte","ct.headText":"Consultas de productos, compras al por mayor, OEM y alianzas — déjanos un mensaje o llámanos, y te responderemos pronto.",
  "ct.infoKicker":"Datos de contacto","ct.infoTitle":"Formas de contactarnos",
  "ct.phoneLabel":"Línea de atención","ct.emailLabel":"Correo electrónico","ct.shopeeLabel":"Tienda Shopee","ct.shopeeLink":"Takaokaya en Shopee ↗","ct.locLabel":"Ubicación","ct.locVal":"Taipéi, Taiwán",
  "ct.bizTitle":"Alianzas corporativas","ct.bizText":"¿Necesitas compras al por mayor, OEM o colaboración de marca?","ct.bizLink":"Ir a la página de alianzas",
  "ct.formTitle":"Envíanos un mensaje","ct.formNote":"Al enviar, se abrirá en tu aplicación de correo un mensaje dirigido a service@gaogangwu.com.","ct.submit":"Enviar mensaje",
  "f.company":"Empresa / organización","f.contact":"Persona de contacto","f.name":"Nombre","f.phone":"Teléfono","f.email":"Correo electrónico","f.type":"Tipo de colaboración","f.topic":"Asunto","f.need":"Requisitos","f.msg":"Tu mensaje","f.req":"obligatorio","f.select":"Selecciona…",
  "f.phPhone":"09xx-xxx-xxx","f.phName":"Tu nombre","f.phYou":"Cómo debemos dirigirnos a ti","f.phCompany":"p. ej. ABC S.A. de C.V.","f.phNeed":"Describe tus necesidades, cantidad, plazos o presupuesto…","f.phMsg":"Cuéntanos qué te gustaría preguntar…",
  "f.t1":"Compras al por mayor","f.t2":"Distribución minorista","f.t3":"Sets de regalo y compras grupales","f.t4":"OEM / ODM","f.t5":"Colaboración de marca","f.t6":"Alianzas entre sectores","f.t7":"Otro",
  "f.o1":"Consulta de producto","f.o2":"Pedido y envío","f.o3":"Compras al por mayor","f.o4":"OEM / colaboración","f.o5":"Otro",
  "meta.home.title":"Takaokaya Nori｜Cuánto tiempo sin verte — un regalo de Takaokaya","meta.home.desc":"Takaokaya Nori — el sabor familiar de cada día. Más de 30 años de artesanía, ingredientes naturales; nori sazonado, nori tostado, salsa de nori y sets de regalo, todo vegano. Compra en línea.",
  "meta.products.title":"Todos los productos｜Takaokaya Nori","meta.products.desc":"Toda la gama Takaokaya: nori sazonado, nori tostado, salsa de nori, crujientes de almendra y sets de regalo festivos — todo vegano. Compra en línea.",
  "meta.story.title":"Nuestra historia｜Takaokaya Nori","meta.story.desc":"La historia de Takaokaya Nori: más de 30 años de artesanía, algas de temporada alta, totalmente vegano.",
  "meta.wholesale.title":"Mayoreo・OEM・Colaboración de marca｜Takaokaya Nori","meta.wholesale.desc":"Alianzas corporativas de Takaokaya: compras al por mayor, distribución minorista, OEM/ODM y colaboración de marca.",
  "meta.contact.title":"Contacto｜Takaokaya Nori","meta.contact.desc":"Contacta a Takaokaya Nori: línea de atención 0800-071-9739, service@gaogangwu.com.",
  "meta.cart.title":"Carrito｜Takaokaya Nori","meta.cart.desc":"Carrito de compras de Takaokaya Nori.",
  "prod.jiagai.name":"Nori sazonado premium con calcio, medio corte","prod.jiagai.short":"Nori sazonado clásico con calcio añadido.","prod.jiagai.desc":"Nori sazonado clásico con una receta enriquecida con calcio, que conserva el aroma y la textura crujiente del nori. Ideal para acompañar las comidas o disfrutar solo.","prod.jiagai.usage":"Con arroz, bolas de arroz o como snack a mano.","prod.jiagai.spec":"20g","prod.jiagai.shelf":"12 meses","prod.jiagai.box":"20 paquetes/caja",
  "prod.mifu3.name":"Nori sazonado de 6 tiras (pack de 3)","prod.mifu3.short":"Ese sabor sazonado familiar en paquetes ideales para compartir.","prod.mifu3.desc":"Ese sabor familiar del nori sazonado en pequeñas tiras fáciles de compartir — con arroz, bolas de arroz o como snack a mano.","prod.mifu3.usage":"En porciones individuales, fáciles de llevar y compartir.","prod.mifu3.spec":"39.2g","prod.mifu3.shelf":"12 meses","prod.mifu3.box":"8 paquetes/caja",
  "prod.jingji42.name":"Pack económico, 42 tiras","prod.jingji42.short":"El pack familiar para compartir de nori sazonado clásico.","prod.jingji42.desc":"El pack familiar para compartir de nori sazonado clásico — 42 tiras, fáciles de porcionar, ideal para las comidas diarias y para compartir.","prod.jingji42.usage":"Una opción económica para abastecer el hogar y compartir.","prod.jingji42.spec":"39.2g","prod.jingji42.shelf":"12 meses","prod.jingji42.box":"12 paquetes/caja",
  "prod.banqie.name":"Nori sazonado a medio corte","prod.banqie.short":"Formato a medio corte, práctico para las comidas y los rollos.","prod.banqie.desc":"Formato a medio corte, práctico para acompañar las comidas y envolver arroz. El aroma del nori con un toque sazonado enriquece el arroz diario y los bocados ligeros.","prod.banqie.usage":"Ideal para envolver, hacer sushi y acompañar el arroz.","prod.banqie.spec":"20g","prod.banqie.shelf":"12 meses","prod.banqie.box":"20 paquetes/caja",
  "prod.sanqie.name":"Nori premium tostado a la piedra, triple corte","prod.sanqie.short":"Crujiente y sabroso, con la sal que realza el aroma del aceite de sésamo.","prod.sanqie.desc":"Crujiente y sabroso, con la sal que realza el aroma del aceite de sésamo y el sabor natural del nori. Perfecto solo, con arroz o envuelto en bolas de arroz.","prod.sanqie.usage":"Disfrútalo solo, con arroz o como envoltura de bolas de arroz.","prod.sanqie.spec":"32.8g","prod.sanqie.shelf":"10 meses","prod.sanqie.box":"20 paquetes/caja",
  "prod.xingren.name":"Crujientes de nori con almendra","prod.xingren.short":"Nori crujiente con trozos de almendra y sésamo blanco.","prod.xingren.desc":"Nori crujiente combinado con trozos de almendra y sésamo blanco para una textura con capas. Sin freír, perfecto para la merienda o para compartir de forma informal.","prod.xingren.usage":"Un snack popular para la hora del té, maratones de series y para compartir.","prod.xingren.spec":"40g","prod.xingren.shelf":"12 meses","prod.xingren.box":"30 paquetes/caja",
  "prod.jiang.name":"Salsa de nori (tsukudani de shiitake)","prod.jiang.short":"Tsukudani de nori con shiitake, de sabor intenso.","prod.jiang.desc":"Un intenso tsukudani de nori con shiitake, cocido a fuego lento con nori, salsa de soja de shiitake y azúcar. Perfecto con congee, mezclado con arroz o sobre pan y panecillos al vapor.","prod.jiang.usage":"Con congee, arroz mezclado, pan o panecillos al vapor.","prod.jiang.spec":"150g","prod.jiang.shelf":"18 meses","prod.jiang.box":"48 frascos/caja",
  "prod.mifu-gift72.name":"Set de regalo de nori sazonado (72 tiras)","prod.mifu-gift72.short":"Nori sazonado clásico, un regalo festivo por excelencia.","prod.mifu-gift72.desc":"Un set de regalo de nori sazonado clásico para regalos festivos y para compartir. Generoso empaque en barril — el clásico de «Cuánto tiempo sin verte — un regalo de Takaokaya».","prod.mifu-gift72.usage":"Una opción generosa para regalos de Año Nuevo y visitas familiares.","prod.mifu-gift72.spec":"67.2g (72 tiras)","prod.mifu-gift72.shelf":"12 meses","prod.mifu-gift72.box":"6 barriles/caja",
  "prod.songlu-gift.name":"Set de regalo de nori de trufa tostado a la piedra, 12 piezas","prod.songlu-gift.short":"La trufa se une al nori sabroso, con un intenso aroma a hongos.","prod.songlu-gift.desc":"El sabor a trufa se une al nori sabroso con un intenso aroma a hongos. Ligero y crujiente — disfrútalo solo, con arroz o en las comidas. Set de regalo con asa, elegante para regalar.","prod.songlu-gift.usage":"Una opción refinada para regalos de calidad y presentes corporativos.","prod.songlu-gift.spec":"54g (4.5g×12 piezas)","prod.songlu-gift.shelf":"10 meses","prod.songlu-gift.box":"6 cajas/caja",
  "prod.hanshi-gift.name":"Set de regalo de nori tostado a la piedra al estilo coreano, 12 piezas","prod.hanshi-gift.short":"La sal realza el aroma del aceite de sésamo, crujiente y delicioso.","prod.hanshi-gift.desc":"La sal realza el aroma del aceite de sésamo y el sabor natural del nori; su textura crujiente es ideal para las comidas diarias y para compartir. Set de regalo con asa para visitas y regalos festivos.","prod.hanshi-gift.usage":"Un set de regalo con asa para regalos festivos y visitas.","prod.hanshi-gift.spec":"54g (4.5g×12 piezas)","prod.hanshi-gift.shelf":"10 meses","prod.hanshi-gift.box":"6 cajas/caja"
};

/* ===== 會員介面翻譯：日/韓/印尼/越/法/德/西 ===== */
(function () {
  var M = {
    "ja": {
      "nav.account":"アカウント","auth.login":"ログイン","auth.pw":"パスワード","auth.pwConfirm":"パスワード（確認）","auth.pwHint":"6文字以上",
      "account.headKicker":"アカウント","account.headTitle":"マイ高岡屋","account.headText":"ログインして注文履歴の確認やプロフィール管理ができます。",
      "account.loginTab":"ログイン","account.registerTab":"新規登録","account.loginBtn":"ログイン","account.registerBtn":"アカウント作成",
      "account.toRegister":"アカウントをお持ちでない方はこちら","account.toLogin":"すでにアカウントをお持ちの方はログイン",
      "account.welcome":"おかえりなさい","account.profile":"プロフィール","account.logout":"ログアウト","account.save":"保存","account.saved":"保存しました","account.loggedOut":"ログアウトしました",
      "account.ordersTitle":"注文履歴","account.noOrders":"まだ注文がありません。ぜひお買い物を。","account.goShop":"買い物をはじめる",
      "account.orderTotal":"金額","account.statusPending":"処理中","account.itemsCount":"{n} 点",
      "account.demoNote":"※ これは会員システムのフロントエンド試作です。アカウントと注文はブラウザ内にのみ保存されます。正式公開時にはバックエンド（安全な認証・パスワード暗号化・注文保存・オンライン決済）に接続します。",
      "account.loginOk":"ログインしました","account.registerOk":"登録してログインしました","account.placed":"ご注文を受け付けました",
      "account.err.empty":"すべての項目を入力してください","account.err.email":"メールアドレスの形式が正しくありません","account.err.pwshort":"パスワードは6文字以上にしてください","account.err.exists":"このメールアドレスは登録済みです","account.err.nouser":"アカウントが見つかりません","account.err.badpw":"パスワードが違います","account.err.pwmismatch":"パスワードが一致しません",
      "cart.loginPrompt":"ログインすると注文履歴を保存できます。先にログイン／登録しますか？\n（「キャンセル」でゲストとして購入）"
    },
    "ko": {
      "nav.account":"계정","auth.login":"로그인","auth.pw":"비밀번호","auth.pwConfirm":"비밀번호 확인","auth.pwHint":"6자 이상",
      "account.headKicker":"계정","account.headTitle":"마이 다카오카야","account.headText":"로그인하여 주문 내역을 확인하고 프로필을 관리하세요.",
      "account.loginTab":"로그인","account.registerTab":"회원가입","account.loginBtn":"로그인","account.registerBtn":"계정 만들기",
      "account.toRegister":"아직 계정이 없으신가요? 가입하기","account.toLogin":"이미 계정이 있으신가요? 로그인",
      "account.welcome":"다시 오신 것을 환영합니다","account.profile":"프로필","account.logout":"로그아웃","account.save":"저장","account.saved":"저장되었습니다","account.loggedOut":"로그아웃되었습니다",
      "account.ordersTitle":"내 주문","account.noOrders":"아직 주문이 없습니다. 둘러보세요.","account.goShop":"쇼핑 시작하기",
      "account.orderTotal":"금액","account.statusPending":"처리 중","account.itemsCount":"{n}개",
      "account.demoNote":"※ 이것은 회원 시스템의 프런트엔드 시제품으로, 계정과 주문은 브라우저에만 저장됩니다. 정식 운영 시 백엔드(보안 인증, 비밀번호 암호화, 주문 저장, 온라인 결제)에 연결됩니다.",
      "account.loginOk":"로그인되었습니다","account.registerOk":"가입 후 로그인되었습니다","account.placed":"주문이 접수되었습니다",
      "account.err.empty":"모든 항목을 입력해 주세요","account.err.email":"이메일 형식이 올바르지 않습니다","account.err.pwshort":"비밀번호는 6자 이상이어야 합니다","account.err.exists":"이미 가입된 이메일입니다","account.err.nouser":"계정을 찾을 수 없습니다","account.err.badpw":"비밀번호가 올바르지 않습니다","account.err.pwmismatch":"비밀번호가 일치하지 않습니다",
      "cart.loginPrompt":"로그인하면 주문 내역을 저장할 수 있습니다. 먼저 로그인/가입하시겠어요?\n(취소를 누르면 비회원으로 결제)"
    },
    "id": {
      "nav.account":"Akun","auth.login":"Masuk","auth.pw":"Kata sandi","auth.pwConfirm":"Konfirmasi kata sandi","auth.pwHint":"Minimal 6 karakter",
      "account.headKicker":"Akun","account.headTitle":"Takaokaya Saya","account.headText":"Masuk untuk melihat pesanan dan mengelola profil Anda.",
      "account.loginTab":"Masuk","account.registerTab":"Daftar","account.loginBtn":"Masuk","account.registerBtn":"Buat akun",
      "account.toRegister":"Belum punya akun? Daftar","account.toLogin":"Sudah punya akun? Masuk",
      "account.welcome":"Selamat datang kembali","account.profile":"Profil","account.logout":"Keluar","account.save":"Simpan","account.saved":"Tersimpan","account.loggedOut":"Telah keluar",
      "account.ordersTitle":"Pesanan Saya","account.noOrders":"Belum ada pesanan — ayo jelajahi.","account.goShop":"Mulai belanja",
      "account.orderTotal":"Total","account.statusPending":"Diproses","account.itemsCount":"{n} item",
      "account.demoNote":"Catatan: ini adalah prototipe front-end sistem keanggotaan; akun dan pesanan hanya disimpan di browser Anda. Situs resmi akan terhubung ke backend untuk autentikasi aman, enkripsi kata sandi, penyimpanan pesanan, dan pembayaran online.",
      "account.loginOk":"Berhasil masuk","account.registerOk":"Terdaftar dan masuk","account.placed":"Pesanan dibuat",
      "account.err.empty":"Harap isi semua kolom","account.err.email":"Format email tidak valid","account.err.pwshort":"Kata sandi minimal 6 karakter","account.err.exists":"Email ini sudah terdaftar","account.err.nouser":"Akun tidak ditemukan","account.err.badpw":"Kata sandi salah","account.err.pwmismatch":"Kata sandi tidak cocok",
      "cart.loginPrompt":"Masuk untuk menyimpan riwayat pesanan. Masuk / daftar dulu?\n(Tekan Batal untuk checkout sebagai tamu)"
    },
    "vi": {
      "nav.account":"Tài khoản","auth.login":"Đăng nhập","auth.pw":"Mật khẩu","auth.pwConfirm":"Xác nhận mật khẩu","auth.pwHint":"Tối thiểu 6 ký tự",
      "account.headKicker":"Tài khoản","account.headTitle":"Takaokaya của tôi","account.headText":"Đăng nhập để xem đơn hàng và quản lý hồ sơ của bạn.",
      "account.loginTab":"Đăng nhập","account.registerTab":"Đăng ký","account.loginBtn":"Đăng nhập","account.registerBtn":"Tạo tài khoản",
      "account.toRegister":"Chưa có tài khoản? Đăng ký","account.toLogin":"Đã có tài khoản? Đăng nhập",
      "account.welcome":"Chào mừng trở lại","account.profile":"Hồ sơ","account.logout":"Đăng xuất","account.save":"Lưu","account.saved":"Đã lưu","account.loggedOut":"Đã đăng xuất",
      "account.ordersTitle":"Đơn hàng của tôi","account.noOrders":"Chưa có đơn hàng — hãy khám phá nhé.","account.goShop":"Bắt đầu mua sắm",
      "account.orderTotal":"Tổng tiền","account.statusPending":"Đang xử lý","account.itemsCount":"{n} sản phẩm",
      "account.demoNote":"Lưu ý: đây là bản mẫu giao diện của hệ thống thành viên; tài khoản và đơn hàng chỉ lưu trong trình duyệt của bạn. Trang chính thức sẽ kết nối backend để xác thực an toàn, mã hóa mật khẩu, lưu đơn hàng và thanh toán trực tuyến.",
      "account.loginOk":"Đã đăng nhập","account.registerOk":"Đã đăng ký và đăng nhập","account.placed":"Đã đặt hàng",
      "account.err.empty":"Vui lòng điền tất cả các trường","account.err.email":"Định dạng email không hợp lệ","account.err.pwshort":"Mật khẩu phải có ít nhất 6 ký tự","account.err.exists":"Email này đã được đăng ký","account.err.nouser":"Không tìm thấy tài khoản","account.err.badpw":"Mật khẩu không đúng","account.err.pwmismatch":"Mật khẩu không khớp",
      "cart.loginPrompt":"Đăng nhập để lưu lịch sử đơn hàng. Đăng nhập / đăng ký trước chứ?\n(Nhấn Hủy để thanh toán với tư cách khách)"
    },
    "fr": {
      "nav.account":"Compte","auth.login":"Connexion","auth.pw":"Mot de passe","auth.pwConfirm":"Confirmer le mot de passe","auth.pwHint":"Au moins 6 caractères",
      "account.headKicker":"Compte","account.headTitle":"Mon Takaokaya","account.headText":"Connectez-vous pour voir vos commandes et gérer votre profil.",
      "account.loginTab":"Connexion","account.registerTab":"Inscription","account.loginBtn":"Se connecter","account.registerBtn":"Créer un compte",
      "account.toRegister":"Pas encore de compte ? Inscrivez-vous","account.toLogin":"Vous avez déjà un compte ? Connectez-vous",
      "account.welcome":"Bon retour","account.profile":"Profil","account.logout":"Déconnexion","account.save":"Enregistrer","account.saved":"Enregistré","account.loggedOut":"Déconnecté",
      "account.ordersTitle":"Mes commandes","account.noOrders":"Aucune commande pour le moment — explorez.","account.goShop":"Commencer vos achats",
      "account.orderTotal":"Total","account.statusPending":"En cours de traitement","account.itemsCount":"{n} articles",
      "account.demoNote":"Remarque : ceci est un prototype front-end du système de membres ; les comptes et commandes sont stockés uniquement dans votre navigateur. Le site officiel se connectera à un backend pour l'authentification sécurisée, le chiffrement des mots de passe, l'enregistrement des commandes et le paiement en ligne.",
      "account.loginOk":"Connecté","account.registerOk":"Inscrit et connecté","account.placed":"Commande passée",
      "account.err.empty":"Veuillez remplir tous les champs","account.err.email":"Format d'e-mail invalide","account.err.pwshort":"Le mot de passe doit comporter au moins 6 caractères","account.err.exists":"Cet e-mail est déjà enregistré","account.err.nouser":"Compte introuvable","account.err.badpw":"Mot de passe incorrect","account.err.pwmismatch":"Les mots de passe ne correspondent pas",
      "cart.loginPrompt":"Connectez-vous pour enregistrer votre historique de commandes. Se connecter / s'inscrire d'abord ?\n(Appuyez sur Annuler pour commander en tant qu'invité)"
    },
    "de": {
      "nav.account":"Konto","auth.login":"Anmelden","auth.pw":"Passwort","auth.pwConfirm":"Passwort bestätigen","auth.pwHint":"Mindestens 6 Zeichen",
      "account.headKicker":"Konto","account.headTitle":"Mein Takaokaya","account.headText":"Melden Sie sich an, um Ihre Bestellungen zu sehen und Ihr Profil zu verwalten.",
      "account.loginTab":"Anmelden","account.registerTab":"Registrieren","account.loginBtn":"Anmelden","account.registerBtn":"Konto erstellen",
      "account.toRegister":"Noch kein Konto? Registrieren","account.toLogin":"Schon ein Konto? Anmelden",
      "account.welcome":"Willkommen zurück","account.profile":"Profil","account.logout":"Abmelden","account.save":"Speichern","account.saved":"Gespeichert","account.loggedOut":"Abgemeldet",
      "account.ordersTitle":"Meine Bestellungen","account.noOrders":"Noch keine Bestellungen – schauen Sie sich um.","account.goShop":"Zum Shop",
      "account.orderTotal":"Gesamt","account.statusPending":"In Bearbeitung","account.itemsCount":"{n} Artikel",
      "account.demoNote":"Hinweis: Dies ist ein Frontend-Prototyp des Mitgliedersystems; Konten und Bestellungen werden nur in Ihrem Browser gespeichert. Die offizielle Website wird an ein Backend für sichere Authentifizierung, Passwortverschlüsselung, Bestellspeicherung und Online-Zahlung angebunden.",
      "account.loginOk":"Angemeldet","account.registerOk":"Registriert und angemeldet","account.placed":"Bestellung aufgegeben",
      "account.err.empty":"Bitte füllen Sie alle Felder aus","account.err.email":"Ungültiges E-Mail-Format","account.err.pwshort":"Das Passwort muss mindestens 6 Zeichen lang sein","account.err.exists":"Diese E-Mail ist bereits registriert","account.err.nouser":"Konto nicht gefunden","account.err.badpw":"Falsches Passwort","account.err.pwmismatch":"Passwörter stimmen nicht überein",
      "cart.loginPrompt":"Melden Sie sich an, um Ihren Bestellverlauf zu speichern. Zuerst anmelden / registrieren?\n(Abbrechen für Gast-Bestellung)"
    },
    "es": {
      "nav.account":"Cuenta","auth.login":"Iniciar sesión","auth.pw":"Contraseña","auth.pwConfirm":"Confirmar contraseña","auth.pwHint":"Al menos 6 caracteres",
      "account.headKicker":"Cuenta","account.headTitle":"Mi Takaokaya","account.headText":"Inicia sesión para ver tus pedidos y gestionar tu perfil.",
      "account.loginTab":"Iniciar sesión","account.registerTab":"Registrarse","account.loginBtn":"Iniciar sesión","account.registerBtn":"Crear cuenta",
      "account.toRegister":"¿Aún no tienes cuenta? Regístrate","account.toLogin":"¿Ya tienes cuenta? Inicia sesión",
      "account.welcome":"Bienvenido de nuevo","account.profile":"Perfil","account.logout":"Cerrar sesión","account.save":"Guardar","account.saved":"Guardado","account.loggedOut":"Sesión cerrada",
      "account.ordersTitle":"Mis pedidos","account.noOrders":"Aún no hay pedidos — explora.","account.goShop":"Empezar a comprar",
      "account.orderTotal":"Total","account.statusPending":"En proceso","account.itemsCount":"{n} artículos",
      "account.demoNote":"Nota: este es un prototipo de front-end del sistema de socios; las cuentas y los pedidos se guardan solo en tu navegador. El sitio oficial se conectará a un backend para autenticación segura, cifrado de contraseñas, almacenamiento de pedidos y pago en línea.",
      "account.loginOk":"Sesión iniciada","account.registerOk":"Registrado y con sesión iniciada","account.placed":"Pedido realizado",
      "account.err.empty":"Por favor, rellena todos los campos","account.err.email":"Formato de correo no válido","account.err.pwshort":"La contraseña debe tener al menos 6 caracteres","account.err.exists":"Este correo ya está registrado","account.err.nouser":"Cuenta no encontrada","account.err.badpw":"Contraseña incorrecta","account.err.pwmismatch":"Las contraseñas no coinciden",
      "cart.loginPrompt":"Inicia sesión para guardar tu historial de pedidos. ¿Iniciar sesión / registrarte primero?\n(Pulsa Cancelar para comprar como invitado)"
    }
  };
  Object.keys(M).forEach(function (l) {
    GK.I18N[l] = GK.I18N[l] || {};
    var o = M[l]; for (var k in o) { GK.I18N[l][k] = o[k]; }
  });
})();
