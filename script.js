// ⚠️ Google Apps Script "Web app" URL ni shu yerga qo'ying:
const API_URL = "https://script.google.com/macros/s/AKfycbzuiwb2hVKBo74ZA7QSn6vnoJtYT8w9u3WH8bqhG9ai5Q4xx2z4PKNzdYd1W9EuOu5T/exec";

const REGIONS = {"01":"Toshkent sh.","10":"Toshkent v.","20":"Sirdaryo","25":"Jizzax","30":"Samarqand","40":"Farg'ona","50":"Namangan","60":"Andijon","70":"Qashqadaryo","75":"Surxondaryo","80":"Buxoro","85":"Navoiy","90":"Xorazm","95":"Qoraqalpog'iston"};
const LETTERS = "ABCDEFGHKLMNPRSTUVXYZ";
const NICE = ["777","001","007","100","111","222","333","444","555","666","888","999","123","321","700","500","101","707","789","010"];
const PAGES = [["index.html","Bosh sahifa"],["raqamlar.html","Raqamlar"],["yaratish.html","Raqam yaratish"],["bron.html","Bron qilish"],["savol-javob.html","Savol-javob"],["aloqa.html","Aloqa"]];

const $ = id => document.getElementById(id);
let reserved = new Set();

/* ---------- Umumiy: menyu va footer ---------- */
(function layout(){
  const cur = location.pathname.split("/").pop() || "index.html";
  const nav = document.createElement("div");
  nav.className = "topbar";
  nav.innerHTML = `<div class="in"><a class="brand" href="index.html">🚗 AvtoRaqam</a><nav class="menu">` +
    PAGES.map(([h, t]) => `<a href="${h}" class="${h === cur ? "active" : ""}">${t}</a>`).join("") + `</nav></div>`;
  document.body.prepend(nav);
  const ft = document.createElement("footer");
  ft.className = "footer";
  ft.innerHTML = `© ${new Date().getFullYear()} AvtoRaqam · Barcha huquqlar himoyalangan · <a href="aloqa.html">Aloqa</a>`;
  document.body.append(ft);
})();

/* ---------- Raqamlar ---------- */
function rng(seed){ return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function buildPlates(){
  const list = [];
  Object.keys(REGIONS).forEach((reg, i) => {
    const r = rng(1000 + i * 77);
    NICE.forEach((d, k) => {
      const L = LETTERS[Math.floor(r() * LETTERS.length)];
      const A = LETTERS[Math.floor(r() * LETTERS.length)] + LETTERS[Math.floor(r() * LETTERS.length)];
      if (k % 2 === 0 || r() > .5) list.push(`${reg} ${L} ${d} ${A}`);
    });
  });
  return list;
}
const PLATES = buildPlates();

function plateEl(p){
  const [reg, l, d, a] = p.split(" ");
  return `<div class="plate"><div class="flag"><i></i>UZ</div>
  <div class="txt"><span class="reg">${reg}</span><span>${l} ${d} ${a}</span></div></div>`;
}
function fillRegions(sel, all){
  sel.innerHTML = (all ? '<option value="">Barcha hududlar</option>' : "") +
    Object.entries(REGIONS).map(([c, n]) => `<option value="${c}">${c} – ${n}</option>`).join("");
}
// Tanlangan raqamni saqlab, bron sahifasiga o'tish
function choose(p){ sessionStorage.setItem("plate", p); location.href = "bron.html"; }

function renderPlates(list, el){
  el.innerHTML = list.map(p => {
    const taken = reserved.has(p);
    return `<div class="item ${taken ? "taken" : ""}" data-p="${p}">${plateEl(p)}<small>${taken ? "Band qilingan" : REGIONS[p.slice(0,2)]}</small></div>`;
  }).join("");
}
function onPick(el){
  el.addEventListener("click", e => {
    const it = e.target.closest(".item");
    if (it && !it.classList.contains("taken")) choose(it.dataset.p);
  });
}

async function loadReserved(cb){
  if (API_URL.startsWith("PASTE")) return;
  try {
    const j = await (await fetch(API_URL + "?action=list")).json();
    reserved = new Set(j.reserved || []);
    cb && cb();
  } catch (e) { console.warn("Band ro'yxatini olib bo'lmadi", e); }
}

/* ---------- Bosh sahifa ---------- */
if ($("featured")) {
  const draw = () => renderPlates(PLATES.filter(p => p.startsWith("01")).slice(0, 6), $("featured"));
  draw(); onPick($("featured")); loadReserved(draw);
}

/* ---------- Raqamlar sahifasi ---------- */
if ($("grid")) {
  fillRegions($("fRegion"), true);
  const draw = () => {
    const reg = $("fRegion").value, q = $("fSearch").value.trim();
    const items = PLATES.filter(p => (!reg || p.startsWith(reg)) && (!q || p.split(" ")[2].includes(q)));
    renderPlates(items, $("grid"));
    $("empty").hidden = items.length > 0;
    $("count").textContent = items.length + " ta raqam";
  };
  $("fRegion").onchange = draw;
  $("fSearch").oninput = e => { e.target.value = e.target.value.replace(/\D/g, ""); draw(); };
  draw(); onPick($("grid")); loadReserved(draw);
}

/* ---------- Raqam yaratish sahifasi ---------- */
if ($("bRegion")) {
  fillRegions($("bRegion"), false);
  const val = () => {
    const l = $("bLetter").value.toUpperCase(), d = $("bDigits").value, a = $("bLetters").value.toUpperCase();
    return { l, d, a, p: `${$("bRegion").value} ${l || "_"} ${d.padEnd(3, "_")} ${a.padEnd(2, "_")}` };
  };
  const upd = () => { $("builderPreview").innerHTML = plateEl(val().p); };
  ["bRegion","bLetter","bDigits","bLetters"].forEach(id => $(id).addEventListener("input", () => {
    if (id === "bDigits") $(id).value = $(id).value.replace(/\D/g, "");
    if (id === "bLetter" || id === "bLetters") $(id).value = $(id).value.toUpperCase().replace(new RegExp(`[^${LETTERS}]`, "g"), "");
    upd();
  }));
  $("builderPick").onclick = () => {
    const { l, d, a, p } = val();
    if (!l || d.length !== 3 || a.length !== 2) return alert("Raqamni to'liq kiriting: harf, 3 ta raqam, 2 ta harf (masalan: 01 A 777 AA)");
    if (reserved.has(p)) return alert("Bu raqam allaqachon band qilingan!");
    choose(p);
  };
  upd(); loadReserved();
}

/* ---------- Bron sahifasi ---------- */
if ($("form")) {
  let selected = sessionStorage.getItem("plate") || "";
  const showChosen = () => {
    if (selected) { $("chosen").classList.remove("muted"); $("chosen").innerHTML = "Tanlangan raqam:<br><br>" + plateEl(selected); }
    else { $("chosen").classList.add("muted"); $("chosen").innerHTML = 'Hali raqam tanlanmagan. <a href="raqamlar.html">Raqamlardan tanlang</a> yoki <a href="yaratish.html">o\'zingiz yarating</a>.'; }
  };
  showChosen();
  loadReserved(() => { if (reserved.has(selected)) { selected = ""; sessionStorage.removeItem("plate"); showChosen(); $("msg").className = "msg err"; $("msg").textContent = "Afsuski, bu raqam band qilingan. Boshqasini tanlang."; } });

  $("form").addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("msg"), f = e.target; msg.className = "msg"; msg.textContent = "";
    const err = t => { msg.className = "msg err"; msg.textContent = t; };
    if (!selected) return err("Avval raqam tanlang!");
    if (!f.ism.value.trim() || !f.familya.value.trim()) return err("Ism va familyani kiriting!");
    if (!/^(\+?998)?\d{9}$/.test(f.tel.value.replace(/[^\d+]/g, ""))) return err("Telefon raqam noto'g'ri!");
    if (API_URL.startsWith("PASTE")) return err("script.js ichiga API_URL ni qo'ying!");
    const body = new URLSearchParams({ ism: f.ism.value.trim(), familya: f.familya.value.trim(), tel: f.tel.value.trim(), raqam: selected, xabar: f.xabar.value.trim() });
    $("submitBtn").disabled = true; $("submitBtn").textContent = "Yuborilmoqda...";
    try {
      await fetch(API_URL, { method: "POST", mode: "no-cors", body });
      sessionStorage.removeItem("plate"); selected = ""; f.reset(); showChosen();
      msg.className = "msg ok"; msg.textContent = "✅ Bron qabul qilindi! Tez orada siz bilan bog'lanamiz.";
    } catch (x) { err("Xatolik! Qayta urinib ko'ring."); }
    $("submitBtn").disabled = false; $("submitBtn").textContent = "Bron qilish";
  });
}