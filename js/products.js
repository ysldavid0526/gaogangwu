/* =========================================================
   高岡屋海苔 — 商品資料（單一資料來源）
   內容與規格取自「品牌與產品推薦書」。
   ⚠ price 為暫定參考售價，請以實際報價調整。
   ========================================================= */
window.GK = window.GK || {};

GK.CATEGORIES = [
  { key: "all",     label: "全部商品" },
  { key: "mifu",    label: "味付海苔" },
  { key: "yanshao", label: "岩燒海苔" },
  { key: "snack",   label: "醬料・點心" },
  { key: "gift",    label: "禮盒系列" }
];

GK.PRODUCTS = [
  {
    id: "jiagai",
    name: "極品半切加鈣味付海苔",
    cat: "mifu", catLabel: "味付海苔",
    price: 130,
    spec: "20g", shelf: "12 個月", box: "20 包/箱",
    img: "assets/img/prod-jiagai.jpg",
    badges: ["vegan", "calcium"],
    short: "經典味付海苔，額外添加鈣質配方。",
    desc: "經典味付海苔搭配加鈣配方，保留海苔的鮮香與爽脆口感，適合佐餐，也可直接享用。",
    usage: "搭配白飯、飯糰，或作為隨手零嘴。"
  },
  {
    id: "mifu3",
    name: "味付6束海苔（三入組）",
    cat: "mifu", catLabel: "味付海苔",
    price: 110,
    spec: "39.2g", shelf: "12 個月", box: "8 包/箱",
    img: "assets/img/prod-mifu3.jpg",
    badges: ["vegan", "share"],
    short: "熟悉的味付風味，小束分裝便於分享。",
    desc: "熟悉的味付海苔風味，小束分裝便於分享，可搭配白飯、飯糰或作為隨手零嘴。",
    usage: "小束獨立包裝，攜帶、分享都方便。"
  },
  {
    id: "jingji42",
    name: "特選經濟包 42 束入",
    cat: "mifu", catLabel: "味付海苔",
    price: 199,
    spec: "39.2g", shelf: "12 個月", box: "12 包/箱",
    img: "assets/img/prod-jingji42.jpg",
    badges: ["vegan", "family"],
    short: "經典味付海苔的家庭分享包裝。",
    desc: "經典味付海苔的家庭分享包裝，42 束入，方便依食用份量取用，適合日常餐桌與多人分享。",
    usage: "家庭常備、多人分享的實惠選擇。"
  },
  {
    id: "banqie",
    name: "半切味付海苔",
    cat: "mifu", catLabel: "味付海苔",
    price: 120,
    spec: "20g", shelf: "12 個月", box: "20 包/箱",
    img: "assets/img/prod-banqie.jpg",
    badges: ["vegan"],
    short: "半切規格，方便佐餐與包飯。",
    desc: "半切規格，方便佐餐與包飯。海苔的鮮香搭配味付調味，豐富日常白飯與輕食的口感。",
    usage: "包飯、捲壽司、佐白飯皆宜。"
  },
  {
    id: "sanqie",
    name: "極品三切岩燒海苔",
    cat: "yanshao", catLabel: "岩燒海苔",
    price: 150,
    spec: "32.8g", shelf: "10 個月", box: "20 包/箱",
    img: "assets/img/prod-sanqie-yanshao.jpg",
    badges: ["vegan", "yanshao"],
    short: "酥脆爽口，鹽香襯托麻油香氣。",
    desc: "酥脆爽口，鹽香襯托麻油香氣與海苔原味。適合直接吃、配飯或包飯糰。",
    usage: "直接享用、配飯或包飯糰。"
  },
  {
    id: "xingren",
    name: "杏仁海苔脆片",
    cat: "snack", catLabel: "醬料・點心",
    price: 120,
    spec: "40g", shelf: "12 個月", box: "30 包/箱",
    img: "assets/img/prod-xingren.jpg",
    badges: ["vegan", "nonfried"],
    short: "酥脆海苔結合杏仁脆粒與白芝麻。",
    desc: "酥脆海苔結合杏仁脆粒與白芝麻，呈現多層次口感。非油炸製作，適合下午茶或休閒分享。",
    usage: "下午茶、追劇、休閒分享的人氣零嘴。"
  },
  {
    id: "jiang",
    name: "海苔醬（椎茸佃煮）",
    cat: "snack", catLabel: "醬料・點心",
    price: 160,
    spec: "150g", shelf: "18 個月", box: "48 罐/箱",
    img: "assets/img/prod-haitaijiang.jpg",
    badges: ["vegan", "shiitake"],
    short: "椎茸入料的海苔佃煮，口感醇厚。",
    desc: "椎茸入料的海苔佃煮，口感醇厚。以海苔、椎茸醬油與白糖慢煮，可配粥、拌飯，也可搭配麵包或饅頭。",
    usage: "配粥、拌飯、抹麵包或饅頭。"
  },
  {
    id: "mifu-gift72",
    name: "味付海苔禮盒（72 束）",
    cat: "gift", catLabel: "禮盒系列",
    price: 399,
    spec: "67.2g（72 束）", shelf: "12 個月", box: "6 桶/箱",
    img: "assets/img/prod-mifu-gift72.jpg",
    badges: ["gift", "vegan"],
    short: "經典味付海苔，節慶贈禮首選。",
    desc: "經典味付海苔禮盒，適合節慶贈禮與親友分享。桶裝設計、份量充足，是記憶中「好久不見，送你高岡屋」的經典款。",
    usage: "過年送禮、探親拜訪的大方之選。"
  },
  {
    id: "songlu-gift",
    name: "松露岩燒海苔 12 入禮盒",
    cat: "gift", catLabel: "禮盒系列",
    price: 329,
    spec: "54g（4.5g×12 入）", shelf: "10 個月", box: "6 盒/箱",
    img: "assets/img/prod-songlu-gift.jpg",
    badges: ["gift", "vegan"],
    short: "松露風味結合海苔鹹香，濃郁菌菇香氣。",
    desc: "松露風味結合海苔鹹香，帶有濃郁菌菇香氣。輕薄酥脆，可直接享用、包飯或佐餐。提袋式禮盒，送禮體面大方。",
    usage: "質感送禮、商務伴手的進階之選。"
  },
  {
    id: "hanshi-gift",
    name: "韓式岩燒海苔 12 入禮盒",
    cat: "gift", catLabel: "禮盒系列",
    price: 299,
    spec: "54g（4.5g×12 入）", shelf: "10 個月", box: "6 盒/箱",
    img: "assets/img/prod-hanshi-gift.jpg",
    badges: ["gift", "vegan"],
    short: "鹽香襯托麻油香氣，酥脆順口。",
    desc: "鹽香襯托麻油香氣與海苔原味，酥脆口感適合日常佐餐與分享。提袋式禮盒，方便親友拜訪與節慶贈禮。",
    usage: "節慶送禮、親友拜訪的提袋禮盒。"
  }
];

GK.getProduct = function (id) {
  return GK.PRODUCTS.find(function (p) { return p.id === id; });
};
GK.formatPrice = function (n) {
  return "NT$" + Number(n).toLocaleString("en-US");
};
