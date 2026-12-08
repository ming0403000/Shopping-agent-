/* 奇斯小舖 網站程式（所有頁面共用）
   商品資料從 products.json 讀取，照片放在 images/ 資料夾。
   一般更新只要用後台（admin.html）或改 products.json，不需要動這個檔案。 */
const DEFAULT_SITE_NAME = "奇斯小舖";
const STATUS = {instock:"現貨", preorder:"預購", soldout:"已售完"};
const PALETTE = {
  doll: [["#F4B6C2","#8A5A44","#E05A7A"],["#C9D6F2","#3B3B58","#2A4BA0"],["#F2E3C6","#6B4A3A","#B5523B"],["#D9F0E3","#2E2E2E","#2E8B62"]],
  tj:   [["#E8C9A0","#7A5634","#C0392B"],["#EFE6D2","#5A4632","#2A4BA0"],["#CFE3F2","#2E4A66","#2E8B62"],["#F2D4D4","#6B2E2E","#2E8B62"]]
};
const DEFAULT_CATS = [{id:"doll", name:"娃娃"}, {id:"tj", name:"Trader Joe's"}];
const PAGE = document.body.dataset.page || "";
const $ = id => document.getElementById(id);
const fmt = n => "NT$" + Number(n||0).toLocaleString("en-US");
/* 價格填 0 或 999999 以上＝「詢價」商品，顯示「歡迎詢價」，不算進小計 */
const isAsk = p => !Number(p.price) || Number(p.price) >= 999999;
const priceText = (p, qty=1) => isAsk(p) ? "歡迎詢價" : fmt(p.price*qty);
/* 特價：price＝客人實際要付的價格；originalPrice 比 price 高時，原價劃掉、旁邊顯示特價 */
const onSale = p => !isAsk(p) && Number(p.originalPrice) > Number(p.price);
const offPct = p => Math.round((1 - p.price / p.originalPrice) * 100);
const priceHTML = (p, qty=1) => onSale(p)
  ? `<s class="was">${fmt(p.originalPrice*qty)}</s><span class="now">${fmt(p.price*qty)}</span>`
  : esc(priceText(p, qty));
const sumItems = items => items.reduce((s,i)=>s+(isAsk(i)?0:i.price*i.qty),0);
/* 組合優惠（後台設定，存在 products.json 的 promo）：
   勾選的分類裡任選，每湊滿 every 件折 off 元；特價商品也算，詢價商品不算。 */
const promoOn = () => { const P = DATA.promo; return !!(P && P.on && Number(P.every) >= 2 && Number(P.off) > 0 && Array.isArray(P.cats) && P.cats.length); };
const inPromo = p => promoOn() && DATA.promo.cats.includes(p.category) && !isAsk(p);
const promoText = () => String(DATA.promo?.text || "").trim() || `指定商品任選 ${DATA.promo.every} 件折 ${fmt(DATA.promo.off)}`;
function promoCalc(items){
  if (!promoOn()) return {count:0, sets:0, discount:0, need:0};
  const every = Number(DATA.promo.every), off = Number(DATA.promo.off);
  const count = items.reduce((s,i)=>s+(inPromo(i)?i.qty:0),0);
  const sets = Math.floor(count / every);
  return {count, sets, discount: sets * off, need: count % every ? every - count % every : 0};
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const val = id => $(id).value.trim();
const params = new URLSearchParams(location.search);
let DATA = {products: []};
const siteName = () => String(DATA.siteName || "").trim() || DEFAULT_SITE_NAME;

/* ---------- 購物清單：存在瀏覽器裡，換頁也不會消失 ---------- */
const CART_KEY = "chihs-cart";
let cart = {};
function loadCart(){ try{ cart = JSON.parse(localStorage.getItem(CART_KEY) || "{}") || {}; }catch{ cart = {}; } }
function saveCart(){ try{ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }catch{} updateCartCount(); }
function pruneCart(){
  const ok = new Set(DATA.products.filter(p => p.status !== "soldout").map(p => p.id));
  for (const k of Object.keys(cart)) if (!ok.has(k) || !(cart[k] > 0)) delete cart[k];
}
function cartItems(){ return DATA.products.filter(p => cart[p.id] > 0).map(p => ({...p, qty:cart[p.id]})); }
function addToCart(id, n=1){ cart[id] = (cart[id]||0) + n; saveCart(); }
function updateCartCount(){
  const items = cartItems(); const n = items.reduce((s,i)=>s+i.qty,0);
  document.querySelectorAll(".cart-link .count").forEach(el => { el.textContent = n; el.toggleAttribute("data-zero", n===0); });
  const bar = $("cartbar");
  if (bar){ bar.hidden = n===0 || PAGE==="order"; $("cartbarText").textContent = `已選 ${n} 件・${fmt(sumItems(items) - promoCalc(items).discount)}`; }
}

/* ---------- 插圖（沒有照片時顯示） ---------- */
function dollSVG([skin, hair, dress]){
  return `<svg viewBox="0 0 100 120" aria-hidden="true"><ellipse cx="50" cy="114" rx="26" ry="4" fill="currentColor" opacity=".12"/><path d="M50 54 L22 108 H78 Z" fill="${dress}"/><path d="M30 40 Q50 -2 70 40 L72 64 Q62 50 50 50 Q38 50 28 64 Z" fill="${hair}"/><circle cx="50" cy="36" r="17" fill="${skin}"/><path d="M33 32 Q50 14 67 32 Q58 22 50 22 Q42 22 33 32 Z" fill="${hair}"/><circle cx="44" cy="38" r="2" fill="#2A2A2A"/><circle cx="56" cy="38" r="2" fill="#2A2A2A"/><circle cx="40" cy="43" r="3" fill="#F28FA8" opacity=".55"/><circle cx="60" cy="43" r="3" fill="#F28FA8" opacity=".55"/></svg>`;
}
function bagSVG([bag, handle, stripe]){
  return `<svg viewBox="0 0 100 120" aria-hidden="true"><ellipse cx="50" cy="114" rx="30" ry="4" fill="currentColor" opacity=".12"/><path d="M36 44 Q36 18 50 18 Q64 18 64 44" fill="none" stroke="${handle}" stroke-width="5" stroke-linecap="round"/><path d="M20 42 H80 L76 108 H24 Z" fill="${bag}"/><rect x="30" y="62" width="40" height="6" rx="3" fill="${stripe}"/><rect x="36" y="74" width="28" height="4" rx="2" fill="${handle}" opacity=".5"/></svg>`;
}
function boxSVG([box, ribbon, tag]){
  return `<svg viewBox="0 0 100 120" aria-hidden="true"><ellipse cx="50" cy="114" rx="30" ry="4" fill="currentColor" opacity=".12"/><rect x="20" y="52" width="60" height="56" rx="4" fill="${box}"/><rect x="16" y="40" width="68" height="16" rx="4" fill="${box}" stroke="${ribbon}" stroke-opacity=".25"/><rect x="45" y="40" width="10" height="68" fill="${tag}"/><path d="M50 40 Q36 22 32 34 Q30 42 50 40 Q70 42 68 34 Q64 22 50 40 Z" fill="${tag}"/></svg>`;
}
const idx = p => Math.max(0, DATA.products.indexOf(p));
function colorsFor(p){ const set = PALETTE[p.category] || PALETTE.tj; return set[idx(p) % set.length]; }
function illustration(p){
  if (p.category === "doll") return dollSVG(colorsFor(p));
  if (p.category === "tj") return bagSVG(colorsFor(p));
  return boxSVG(colorsFor(p));
}
const illoBg = p => `color-mix(in srgb, ${colorsFor(p)[0]} 45%, var(--surface))`;
function picHTML(p, lazy=true){
  return p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" ${lazy?'loading="lazy"':''} data-fallback="${esc(p.id)}">` : illustration(p);
}
// 照片檔名打錯或還沒上傳時，改顯示插圖
function wireFallbacks(root){
  root.querySelectorAll("img[data-fallback]").forEach(img => img.addEventListener("error", () => {
    const p = DATA.products.find(x => x.id === img.dataset.fallback); if (!p) return;
    img.parentElement.style.background = illoBg(p); img.outerHTML = illustration(p);
  }, {once:true}));
}
const productURL = p => "product.html?id=" + encodeURIComponent(p.id);
function categories(){ return Array.isArray(DATA.categories) && DATA.categories.length ? DATA.categories : DEFAULT_CATS; }
const catName = id => (categories().find(c => c.id === id) || {}).name || "";

/* 「加入清單」按鈕：已加入時再按一次可以取消 */
function addBtnHTML(p){
  if (!p) return "";
  if (p.status === "soldout") return `<button class="add" type="button" disabled>已售完</button>`;
  const n = cart[p.id] || 0;
  return n > 0
    ? `<button class="add in" type="button" data-id="${esc(p.id)}" aria-pressed="true" title="再按一次取消"><span class="t-in">✓ 已加入${n>1?` ${n}`:""}</span><span class="t-rm">取消加入</span></button>`
    : `<button class="add" type="button" data-id="${esc(p.id)}" aria-pressed="false">加入清單</button>`;
}
function cardHTML(p){
  const inCart = cart[p.id] > 0;
  return `<article class="card">
    <a class="hit" href="${productURL(p)}">
      <div class="pic" style="background:${p.image ? "var(--bg)" : illoBg(p)}">
        <span class="badge ${esc(p.status)}">${STATUS[p.status]||""}</span>${onSale(p)?`<span class="badge sale">特價</span>`:""}${picHTML(p)}
      </div>
      <div class="info" style="padding-bottom:0"><h3>${esc(p.name)}</h3>${p.description?`<p class="desc">${esc(p.description)}</p>`:""}</div>
    </a>
    <div class="info" style="flex:0;padding-top:6px">
      <div class="meta">
        <span class="price">${priceHTML(p)}${p.status==="preorder"&&!isAsk(p)?' <small>訂金 50%</small>':''}</span>
        ${addBtnHTML(p)}
      </div>
    </div>
  </article>`;
}
function renderCards(el, list, emptyMsg){
  el.innerHTML = list.length ? list.map(cardHTML).join("") : `<p class="empty-grid">${emptyMsg}</p>`;
  wireFallbacks(el);
}

/* ---------- 每一頁共用：店名、LINE、目前頁面 ---------- */
function renderShell(){
  const t = document.body.dataset.title;
  document.title = t ? `${t}｜${siteName()}` : siteName();
  document.querySelectorAll(".siteName").forEach(el => el.textContent = siteName());
  const url = "https://line.me/R/ti/p/" + encodeURIComponent(DATA.lineId || "");
  document.querySelectorAll(".lineLink").forEach(a => { a.href = url; a.hidden = !DATA.lineId; });
  document.querySelectorAll(".lineIdText").forEach(el => el.textContent = DATA.lineId || "");
  document.querySelectorAll("[data-needs-line]").forEach(el => el.hidden = !DATA.lineId);
  document.querySelectorAll("[data-no-line]").forEach(el => el.hidden = !!DATA.lineId);
  document.querySelectorAll(".copyLineId").forEach(btn => btn.addEventListener("click", () => {
    navigator.clipboard?.writeText(DATA.lineId || "").then(()=>{ btn.textContent="已複製"; }).catch(()=>{});
  }));
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set("nextShip", DATA.nextShip || "—"); set("eta", DATA.eta || "—"); set("cutoff", DATA.cutoff || "—");
  set("batchNo", DATA.batch ? "BATCH NO. " + DATA.batch : "");
  updateCartCount();
}
document.querySelectorAll("nav.links a").forEach(a => { if (a.dataset.nav === PAGE) a.setAttribute("aria-current","page"); });
// 舊網址（例如 index.html#shop）自動導到新頁面
if (PAGE === "home"){
  const old = {"#shop":"shop.html", "#order":"order.html", "#wish":"wish.html", "#faq":"faq.html", "#route":"guide.html"}[location.hash];
  if (old) location.replace(old);
}

/* ---------- 加入清單按鈕（所有頁面） ---------- */
document.addEventListener("click", e => {
  const add = e.target.closest(".add[data-id]");
  if (add){
    const id = add.dataset.id;
    // 已加入的再按一次＝從清單移除
    if (cart[id] > 0){ delete cart[id]; saveCart(); }
    else addToCart(id);
    add.outerHTML = addBtnHTML(DATA.products.find(x => x.id === id));
    syncProductButtons(id);
  }
});

/* ---------- 首頁 ---------- */
function pageHome(){
  // 首頁大標題區：後台有填就用後台的文字，沒填就維持預設
  ["heroLine1","heroHighlight","heroLine2","heroLede","heroBtn1","heroBtn2"].forEach(k => {
    const v = String(DATA[k] || "").trim(); if (v && $(k)) $(k).textContent = v;
  });
  const avail = DATA.products.filter(p => p.status !== "soldout");
  const list = [...avail.filter(p => p.status==="instock"), ...avail.filter(p => p.status!=="instock")].slice(0, 8);
  renderCards($("featured"), list, "商品準備中，歡迎先用許願代購告訴我們想要什麼。");
  const used = new Set(DATA.products.map(p => p.category));
  $("catLinks").innerHTML = categories().filter(c => used.has(c.id))
    .map(c => `<a href="shop.html?cat=${encodeURIComponent(c.id)}">${esc(c.name)}</a>`).join("");
}

/* ---------- 全部商品 ---------- */
let filter = "all";
function pageShop(){
  const used = new Set(DATA.products.map(p => p.category));
  const chips = [["all","全部"], ...categories().filter(c => used.has(c.id)).map(c => ["c:" + c.id, c.name]), ["s:instock","現貨"], ["s:preorder","預購"]];
  if (params.get("cat")) filter = "c:" + params.get("cat");
  if (params.get("status")) filter = "s:" + params.get("status");
  if (!chips.some(([f]) => f === filter)) filter = "all";
  const draw = () => {
    $("filters").innerHTML = chips.map(([f, t]) => `<button class="chip" type="button" data-f="${esc(f)}" aria-pressed="${f === filter}">${esc(t)}</button>`).join("");
    const list = DATA.products.filter(p => filter==="all" || filter==="c:" + p.category || filter==="s:" + p.status);
    renderCards($("grid"), list, `這個分類目前沒有商品，歡迎<a href="wish.html">許願代購</a>告訴我們想要什麼。`);
  };
  $("filters").addEventListener("click", e => {
    const chip = e.target.closest(".chip"); if (!chip) return;
    filter = chip.dataset.f; draw();
    const u = new URL(location); u.searchParams.delete("cat"); u.searchParams.delete("status");
    if (filter.startsWith("c:")) u.searchParams.set("cat", filter.slice(2));
    if (filter.startsWith("s:")) u.searchParams.set("status", filter.slice(2));
    history.replaceState(null, "", u);
  });
  draw();
}

/* ---------- 商品詳情 ---------- */
/* 商品頁的按鈕跟著清單狀態更新 */
function syncProductButtons(id){
  if (PAGE !== "product" || params.get("id") !== id || !$("q-add")) return;
  const n = cart[id] || 0;
  $("q-add").textContent = n ? `再加入（清單已有 ${n} 件）` : "加入購物清單";
  $("q-rm").hidden = !n;
}
function pageProduct(){
  const p = DATA.products.find(x => x.id === params.get("id"));
  const box = $("pd");
  if (!p){
    box.innerHTML = `<div class="empty-grid" style="grid-column:1/-1">找不到這個商品，可能已經下架了。<br><a href="shop.html">回到全部商品</a></div>`;
    $("related-sec").hidden = true; return;
  }
  document.body.dataset.title = p.name; document.title = `${p.name}｜${siteName()}`;
  const cat = catName(p.category);
  $("crumbs").innerHTML = `<a href="/">首頁</a>›<a href="shop.html">全部商品</a>${cat?`›<a href="shop.html?cat=${encodeURIComponent(p.category)}">${esc(cat)}</a>`:""}›<span>${esc(p.name)}</span>`;
  let qty = 1;
  const soldout = p.status === "soldout";
  const payNote = isAsk(p) ? "先詢價，確認後再付款" : p.status==="preorder" ? "先付 50% 訂金，到台後付尾款" : "確認有貨後全額匯款";
  box.innerHTML = `
    <div class="pic" style="background:${p.image ? "var(--bg)" : illoBg(p)}">${picHTML(p, false)}</div>
    <div class="body">
      <span class="badge ${esc(p.status)} status-badge">${STATUS[p.status]||""}</span>
      <h1>${esc(p.name)}</h1>
      <div class="price">${priceHTML(p)}${onSale(p)?` <span class="badge sale inline">省 ${fmt(p.originalPrice-p.price)}</span>`:""}</div>
      ${inPromo(p)?`<p class="promo-tag">${esc(promoText())}</p>`:""}
      ${p.description?`<p class="desc">${esc(p.description)}</p>`:""}
      <div class="buy">
        ${soldout ? `<button class="btn btn-ghost" disabled>已售完</button><a class="btn btn-primary" href="wish.html?item=${encodeURIComponent(p.name)}">許願補貨</a>` : `
        <div class="qty big"><button type="button" id="q-dec" aria-label="減少">−</button><span class="mono" id="q-n">1</span><button type="button" id="q-inc" aria-label="增加">+</button></div>
        <button class="btn btn-primary" type="button" id="q-add">加入購物清單</button>
        <button class="btn btn-ghost" type="button" id="q-rm" hidden>從清單移除</button>`}
      </div>
      <p class="ok-msg" id="q-ok" hidden>已加入！<a href="order.html">前往填單</a>，或繼續逛逛。</p>
      <ul class="facts">
        <li><span>商品狀態</span><span>${STATUS[p.status]||"—"}${p.status==="preorder"?"（截單後在紐約採購）":""}</span></li>
        <li><span>價格包含</span><span>商品、美國消費稅、紐約寄台灣國際運費</span></li>
        <li><span>付款方式</span><span>${payNote}</span></li>
        <li><span>台灣取貨</span><span>7-11／全家店到店 +NT$60，或台北面交</span></li>
        <li><span>預計到貨</span><span>截單後約 3–4 週（<a href="guide.html#schedule">看出貨時程</a>）</span></li>
      </ul>
    </div>`;
  wireFallbacks(box);
  if (!soldout){
    $("q-dec").onclick = () => { qty = Math.max(1, qty-1); $("q-n").textContent = qty; };
    $("q-inc").onclick = () => { qty++; $("q-n").textContent = qty; };
    $("q-add").onclick = () => { addToCart(p.id, qty); $("q-ok").hidden = false; syncProductButtons(p.id); };
    $("q-rm").onclick = () => { delete cart[p.id]; saveCart(); $("q-ok").hidden = true; syncProductButtons(p.id); };
    syncProductButtons(p.id);
  }
  const related = DATA.products.filter(x => x.id !== p.id && x.category === p.category && x.status !== "soldout").slice(0, 4);
  if (related.length) renderCards($("related"), related, ""); else $("related-sec").hidden = true;
}

/* ---------- 購物清單與填單 ---------- */
/* 把訂單送到店主的 Google 試算表（網址在 products.json 的 orderEndpoint，從後台設定）。 */
async function sendToShop(payload){
  const url = String(DATA.orderEndpoint || "").trim();
  if(!url) throw new Error("尚未設定 orderEndpoint");
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 20000);
  try{
    const res = await fetch(url, {method:"POST", body:JSON.stringify(payload), signal:ctrl.signal});
    const j = await res.json();
    if(!j.ok){ const e = new Error(j.error || "送出失敗"); if(j.error) e.userMsg = j.error; throw e; }
    return j;
  }finally{ clearTimeout(timer); }
}
function renderCart(){
  const items = cartItems(); const el = $("cart"); const total = sumItems(items);
  if(!items.length){
    el.innerHTML = `<div class="cart-empty">還沒有選商品。<br><a href="shop.html">去逛逛商品</a>，或到<a href="wish.html">許願代購</a>貼連結。</div>`;
  } else {
    el.innerHTML = items.map(i => `<div class="cart-item">
        <div style="min-width:0"><a href="${productURL(i)}" style="color:inherit">${esc(i.name)}</a><div class="mono" style="font-size:.8rem;color:var(--muted)">${priceHTML(i)} · ${STATUS[i.status]}</div></div>
        <div class="qty"><button type="button" data-dec="${esc(i.id)}" aria-label="減少">−</button><span class="mono">${i.qty}</span><button type="button" data-inc="${esc(i.id)}" aria-label="增加">+</button></div>
        <div class="mono">${priceHTML(i,i.qty)}</div>
      </div>`).join("") + cartFoot(items, total);
  }
  updateCartCount();
}
function cartFoot(items, total){
  const pr = promoCalc(items);
  let h = `<div class="total"><span>商品小計</span><span class="mono">${fmt(total)}</span></div>`;
  if (pr.discount) h += `<div class="promo-line"><span>${esc(promoText())}${pr.sets > 1 ? ` ×${pr.sets}` : ""}</span><span class="mono">−${fmt(pr.discount)}</span></div>
    <div class="total grand"><span>折扣後小計</span><span class="mono">${fmt(total - pr.discount)}</span></div>`;
  if (pr.need) h += `<p class="promo-hint">${esc(promoText())}：再加 ${pr.need} 件就${pr.sets ? "再" : ""}折 ${fmt(DATA.promo.off)}，<a href="shop.html">去挑選 →</a></p>`;
  return h;
}
function pageOrder(){
  renderCart();
  $("cart").addEventListener("click", e => {
    const inc = e.target.closest("[data-inc]"); const dec = e.target.closest("[data-dec]");
    if (inc) cart[inc.dataset.inc]++;
    else if (dec){ cart[dec.dataset.dec]--; if (cart[dec.dataset.dec] <= 0) delete cart[dec.dataset.dec]; }
    else return;
    saveCart(); $("o-done").hidden = true; renderCart();
  });
  $("orderForm").addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("o-err"); const items = cartItems(); const missing = [];
    if(!items.length) missing.push("至少選一件商品");
    if(!val("o-name")) missing.push("姓名");
    if(!val("o-line")) missing.push("LINE ID 或手機");
    if(missing.length){ err.textContent = "請補上：" + missing.join("、"); err.hidden=false; return; }
    err.hidden = true;
    const pr = promoCalc(items);
    const payload = {type:"order", website:val("o-hp"),
      subtotal: sumItems(items), discount: pr.discount, promo: pr.discount ? promoText() : "",
      items: items.map(i=>({id:i.id, name:i.name, qty:i.qty})),
      name:val("o-name"), contact:val("o-line"), ship:val("o-ship"), store:val("o-store"), note:val("o-note")};
    const btn = $("o-submit"); btn.disabled = true; btn.textContent = "送出中…";
    try{
      const r = await sendToShop(payload);
      $("o-id").textContent = r.id;
      /* 試算表程式還沒算折扣（沒回傳 discount）時，先在這裡扣掉，客人看到的金額才會對 */
      const disc = r.discount != null ? Number(r.discount) : pr.discount;
      const due = r.discount != null ? r.total : r.total - pr.discount;
      $("o-total").textContent = r.hasAsk ? "清單裡有詢價商品，我們會跟你報價後再確認總金額。" : (r.total ? `應付金額：${fmt(due)}（含運費 ${fmt(r.fee||0)}${disc ? `，已折 ${fmt(disc)}` : ""}，以我們確認的金額為準）` : "");
      $("o-done").hidden = false;
      cart = {}; saveCart(); renderCart();
      ["o-store","o-note"].forEach(id => $(id).value = "");
      $("o-done").scrollIntoView({behavior:"smooth", block:"center"});
    }catch(ex){
      err.textContent = ex.userMsg || "送出失敗，可能是網路不穩，請再按一次「送出訂單」。";
      err.hidden = false;
    }finally{ btn.disabled = false; btn.textContent = "送出訂單"; }
  });
}

/* ---------- 許願代購 ---------- */
function pageWish(){
  if (params.get("item")) $("w-link").value = params.get("item");
  $("wishForm").addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("w-err"); const missing=[];
    if(!val("w-link")) missing.push("商品連結或名稱");
    if(!val("w-name")) missing.push("姓名");
    if(!val("w-line")) missing.push("LINE ID 或手機");
    if(missing.length){ err.textContent = "請補上：" + missing.join("、"); err.hidden=false; return; }
    err.hidden = true;
    const payload = {type:"wish", website:val("w-hp"), link:val("w-link"), qty:val("w-qty"), budget:"",
      note:val("w-note"), name:val("w-name"), contact:val("w-line")};
    const btn = $("w-submit"); btn.disabled = true; btn.textContent = "送出中…";
    try{
      const r = await sendToShop(payload);
      $("w-id").textContent = r.id; $("w-done").hidden = false;
      ["w-link","w-note"].forEach(id => $(id).value = ""); $("w-qty").value = 1;
    }catch(ex){
      err.textContent = ex.userMsg || "送出失敗，可能是網路不穩，請再按一次「送出許願」。"; err.hidden = false;
    }finally{ btn.disabled = false; btn.textContent = "送出許願"; }
  });
}

/* ---------- 啟動 ---------- */
(async () => {
  loadCart();
  try{
    const res = await fetch("products.json", {cache: "no-cache"});
    if(!res.ok) throw new Error("http " + res.status);
    DATA = await res.json();
    if(!Array.isArray(DATA.products)) DATA.products = [];
  }catch(err){
    console.error("讀取 products.json 失敗：", err);
    const g = $("grid") || $("featured") || $("pd");
    if (g) g.innerHTML = `<p class="load-err">商品資料讀取失敗，請稍後重新整理。</p>`;
    if (PAGE === "wish") pageWish();
    return;
  }
  pruneCart(); saveCart();
  renderShell();
  ({home:pageHome, shop:pageShop, product:pageProduct, order:pageOrder, wish:pageWish}[PAGE] || (()=>{}))();
})();
