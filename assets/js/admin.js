"use strict";
/* RIDEFORM 示範後台（純前端）：
   - 登入以 SHA-256 雜湊比對，程式碼中不存放明文密碼。
   - 這不是真正的安全後台：驗證與資料都在瀏覽器端，僅供示範與本機管理。
   - 資料存於 localStorage（rideform_admin_data_v1），前台同瀏覽器讀取覆寫。 */

const $ = id => document.getElementById(id);
const NT = n => "NT$ " + Math.round(Number(n) || 0).toLocaleString("zh-TW");
const EXPECTED_HASH = "37a83ac00d6128facdcc7884e3d3de75f4b45edcaeaa2400702fd2aac9b046df";
const SESSION_KEY = "rideform_admin_session_v1";
const FAIL_KEY = "rideform_admin_fails_v1";
const D = window.RideformData;

let data = D.loadAdminData() || D.defaultAdminData();

function esc(s){
  return String(s ?? "").replace(/[&<>"']/g, c =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function persist(msg){
  try{
    D.saveAdminData(data);
    $("dataStatus").textContent = (msg || "✓ 已儲存") + "（" + new Date().toLocaleTimeString("zh-TW") + "，僅此瀏覽器）";
  }catch(e){
    $("dataStatus").textContent = "⚠ 儲存失敗：瀏覽器儲存空間可能已滿或被封鎖。";
  }
}

/* ---------- 登入 ---------- */
async function sha256Hex(text){
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function failState(){
  try{ return JSON.parse(sessionStorage.getItem(FAIL_KEY)) || {count:0, until:0}; }
  catch(e){ return {count:0, until:0}; }
}
function setFailState(s){ try{ sessionStorage.setItem(FAIL_KEY, JSON.stringify(s)); }catch(e){} }
let cooldownTimer = null;
function applyCooldown(){
  const {until} = failState();
  const remain = Math.ceil((until - Date.now()) / 1000);
  const btn = $("loginBtn");
  if(remain > 0){
    btn.disabled = true;
    btn.textContent = `請等待 ${remain} 秒後再試`;
    clearTimeout(cooldownTimer);
    cooldownTimer = setTimeout(applyCooldown, 1000);
  }else{
    btn.disabled = false;
    btn.textContent = "登入";
  }
}
async function handleLogin(e){
  e.preventDefault();
  const fs = failState();
  if(fs.until > Date.now()){ applyCooldown(); return; }
  const account = $("loginAccount").value.trim();
  const password = $("loginPassword").value;
  const hash = await sha256Hex(`rideform-admin-v1:${account}:${password}`);
  if(hash === EXPECTED_HASH){
    setFailState({count:0, until:0});
    try{ sessionStorage.setItem(SESSION_KEY, "1"); }catch(err){}
    $("loginPassword").value = "";
    $("loginError").textContent = "";
    showDashboard();
  }else{
    fs.count += 1;
    if(fs.count >= 5){ fs.until = Date.now() + 30000; fs.count = 0; }
    setFailState(fs);
    $("loginError").textContent = fs.until > Date.now()
      ? "登入失敗次數過多，請等待 30 秒後再試。"
      : "帳號或密碼錯誤，請重新輸入。";
    applyCooldown();
  }
}
function isLoggedIn(){
  try{ return sessionStorage.getItem(SESSION_KEY) === "1"; }catch(e){ return false; }
}
function showDashboard(){
  $("loginView").hidden = true;
  $("dashboardView").hidden = false;
  $("logoutBtn").hidden = false;
  renderAll();
}
function logout(){
  try{ sessionStorage.removeItem(SESSION_KEY); }catch(e){}
  $("dashboardView").hidden = true;
  $("loginView").hidden = false;
  $("logoutBtn").hidden = true;
}

/* ---------- 分頁 ---------- */
function bindTabs(){
  document.querySelectorAll(".admin-tabs [data-tab]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".admin-tabs [data-tab]").forEach(b =>
        b.setAttribute("aria-selected", String(b === btn)));
      ["bikes","parts","inquiries","backup"].forEach(t =>
        $("panel-" + t).hidden = t !== btn.dataset.tab);
    });
  });
}

/* ---------- 車款管理 ---------- */
const TYPE_LABEL = {scooter:"速克達",naked:"街車",sport:"跑車",adventure:"多功能",cafe:"復古",electric:"電動"};
function renderBikes(){
  $("bikeList").innerHTML = data.bikes.length ? data.bikes.map(b=>`
    <div class="admin-row">
      ${b.img ? `<img src="${esc(b.img)}" alt="${esc(b.alt || b.name)}" loading="lazy">` : ""}
      <div class="row-main">
        <h3>${esc(b.name)} <span class="status-pill ${b.published!==false?"status-on":"status-off"}">${b.published!==false?"上架中":"已下架"}</span></h3>
        <p>${esc(b.examples || "")}</p>
        <p>${TYPE_LABEL[b.type] || esc(b.type)}｜${b.license==="large"?"大型重機":"普通重機"}｜${NT(b.priceMin)} – ${NT(b.priceMax)}</p>
      </div>
      <div class="row-actions">
        <button type="button" class="btn btn-small" data-bike-toggle="${esc(b.id)}">${b.published!==false?"下架":"上架"}</button>
        <button type="button" class="btn btn-small" data-bike-edit="${esc(b.id)}">編輯</button>
        <button type="button" class="btn btn-small btn-danger-ghost" data-bike-del="${esc(b.id)}">刪除</button>
      </div>
    </div>`).join("")
  : '<p class="empty-note">目前沒有車款，點「新增車款」建立第一筆。</p>';
  $("bikeList").querySelectorAll("[data-bike-toggle]").forEach(btn =>
    btn.addEventListener("click", ()=>{
      const b = data.bikes.find(x => x.id === btn.dataset.bikeToggle);
      if(b){ b.published = b.published === false ? true : false; persist(); renderBikes(); }
    }));
  $("bikeList").querySelectorAll("[data-bike-edit]").forEach(btn =>
    btn.addEventListener("click", ()=> openBikeForm(data.bikes.find(x => x.id === btn.dataset.bikeEdit))));
  $("bikeList").querySelectorAll("[data-bike-del]").forEach(btn =>
    btn.addEventListener("click", ()=>{
      const b = data.bikes.find(x => x.id === btn.dataset.bikeDel);
      if(b && confirm(`確定刪除車款「${b.name}」？此動作無法復原。`)){
        data.bikes = data.bikes.filter(x => x.id !== b.id);
        persist(); renderBikes();
      }
    }));
}
function setChecks(wrapId, values){
  $(wrapId).querySelectorAll("input[type=checkbox]").forEach(cb =>
    cb.checked = (values || []).includes(cb.value));
}
function getChecks(wrapId){
  return [...$(wrapId).querySelectorAll("input:checked")].map(cb => cb.value);
}
function openBikeForm(b){
  $("bikeFormTitle").textContent = b ? "編輯車款" : "新增車款";
  $("bfId").value = b?.id || "";
  $("bfName").value = b?.name || "";
  $("bfExamples").value = b?.examples || "";
  $("bfType").value = b?.type || "naked";
  $("bfLicense").value = b?.license || "large";
  $("bfPower").value = b?.power || "fuel";
  $("bfCc").value = b?.cc ?? "";
  $("bfPriceMin").value = b?.priceMin ?? "";
  $("bfPriceMax").value = b?.priceMax ?? "";
  $("bfLevel").value = String(b?.level || 1);
  $("bfSpecs").value = (b?.specs || []).join(",");
  $("bfImg").value = b?.img || "";
  $("bfAlt").value = b?.alt || "";
  setChecks("bfUses", b?.uses || ["commute"]);
  setChecks("bfStyles", b?.styles || ["naked"]);
  $("bfDesc").value = b?.desc || "";
  $("bfPublished").checked = b ? b.published !== false : true;
  $("bikeFormError").textContent = "";
  $("bikeForm").hidden = false;
  $("bikeForm").scrollIntoView({behavior:"smooth"});
}
function saveBike(e){
  e.preventDefault();
  const priceMin = Number($("bfPriceMin").value), priceMax = Number($("bfPriceMax").value);
  if(!$("bfName").value.trim()){ $("bikeFormError").textContent = "請填寫車款名稱。"; return; }
  if(!(priceMin >= 0) || !(priceMax >= priceMin)){
    $("bikeFormError").textContent = "價格填寫有誤：上限需大於或等於下限。"; return;
  }
  const bike = {
    id: $("bfId").value || "bike-" + Date.now(),
    name: $("bfName").value.trim(),
    examples: $("bfExamples").value.trim(),
    type: $("bfType").value,
    license: $("bfLicense").value,
    power: $("bfPower").value,
    cc: Number($("bfCc").value) || 0,
    priceMin, priceMax,
    level: Number($("bfLevel").value),
    specs: $("bfSpecs").value.split(/[,，]/).map(s => s.trim()).filter(Boolean),
    img: $("bfImg").value.trim(),
    alt: $("bfAlt").value.trim() || $("bfName").value.trim(),
    uses: getChecks("bfUses"),
    styles: getChecks("bfStyles"),
    desc: $("bfDesc").value.trim(),
    published: $("bfPublished").checked
  };
  const i = data.bikes.findIndex(x => x.id === bike.id);
  if(i >= 0) data.bikes[i] = bike; else data.bikes.push(bike);
  persist(); renderBikes();
  $("bikeForm").hidden = true;
}

/* ---------- 改裝項目管理 ---------- */
function renderParts(){
  $("partList").innerHTML = data.parts.length ? data.parts.map(p=>`
    <div class="admin-row">
      <div class="row-main">
        <h3>${esc(p.name)} <span class="status-pill ${p.published!==false?"status-on":"status-off"}">${p.published!==false?"上架中":"已下架"}</span></h3>
        <p>${esc(p.note || "")}</p>
        <p>${esc(D.PHASES[p.phase] || ("Phase " + p.phase))}｜${NT(p.min)} – ${NT(p.max)}</p>
      </div>
      <div class="row-actions">
        <button type="button" class="btn btn-small" data-part-toggle="${esc(p.id)}">${p.published!==false?"下架":"上架"}</button>
        <button type="button" class="btn btn-small" data-part-edit="${esc(p.id)}">編輯</button>
        <button type="button" class="btn btn-small btn-danger-ghost" data-part-del="${esc(p.id)}">刪除</button>
      </div>
    </div>`).join("")
  : '<p class="empty-note">目前沒有改裝項目，點「新增項目」建立第一筆。</p>';
  $("partList").querySelectorAll("[data-part-toggle]").forEach(btn =>
    btn.addEventListener("click", ()=>{
      const p = data.parts.find(x => x.id === btn.dataset.partToggle);
      if(p){ p.published = p.published === false ? true : false; persist(); renderParts(); }
    }));
  $("partList").querySelectorAll("[data-part-edit]").forEach(btn =>
    btn.addEventListener("click", ()=> openPartForm(data.parts.find(x => x.id === btn.dataset.partEdit))));
  $("partList").querySelectorAll("[data-part-del]").forEach(btn =>
    btn.addEventListener("click", ()=>{
      const p = data.parts.find(x => x.id === btn.dataset.partDel);
      if(p && confirm(`確定刪除改裝項目「${p.name}」？此動作無法復原。`)){
        data.parts = data.parts.filter(x => x.id !== p.id);
        persist(); renderParts();
      }
    }));
}
function openPartForm(p){
  $("partFormTitle").textContent = p ? "編輯改裝項目" : "新增改裝項目";
  $("pfId").value = p?.id || "";
  $("pfName").value = p?.name || "";
  $("pfPhase").value = String(p?.phase || 1);
  $("pfMin").value = p?.min ?? "";
  $("pfMax").value = p?.max ?? "";
  $("pfNote").value = p?.note || "";
  $("pfPublished").checked = p ? p.published !== false : true;
  $("partFormError").textContent = "";
  $("partForm").hidden = false;
  $("partForm").scrollIntoView({behavior:"smooth"});
}
function savePart(e){
  e.preventDefault();
  const min = Number($("pfMin").value), max = Number($("pfMax").value);
  if(!$("pfName").value.trim()){ $("partFormError").textContent = "請填寫項目名稱。"; return; }
  if(!(min >= 0) || !(max >= min)){
    $("partFormError").textContent = "價格填寫有誤：上限需大於或等於下限。"; return;
  }
  const part = {
    id: $("pfId").value || "part-" + Date.now(),
    name: $("pfName").value.trim(),
    phase: Number($("pfPhase").value),
    min, max,
    note: $("pfNote").value.trim(),
    published: $("pfPublished").checked
  };
  const i = data.parts.findIndex(x => x.id === part.id);
  if(i >= 0) data.parts[i] = part; else data.parts.push(part);
  persist(); renderParts();
  $("partForm").hidden = true;
}

/* ---------- 客人詢問 ---------- */
const STATUS_LABEL = {new:"新詢問", contacted:"已聯絡", done:"已完成"};
const COND_LABEL = {"1":"優良，無事故", "0.85":"普通，有使用痕跡", "0.65":"待整理／曾倒車"};
function renderInquiries(){
  const list = data.inquiries || [];
  const newCount = list.filter(x => (x.status || "new") === "new").length;
  $("inqBadge").hidden = newCount === 0;
  $("inqBadge").textContent = newCount;
  $("inquiryList").innerHTML = list.length ? list.map(q=>`
    <div class="admin-row">
      <div class="row-main">
        <h3>${esc(q.brand || "（未填車款）")} <span class="status-pill ${q.status==="done"?"status-off":"status-on"}">${STATUS_LABEL[q.status] || "新詢問"}</span></h3>
        <p>${esc(q.year || "—")} 年｜里程 ${Number(q.km || 0).toLocaleString("zh-TW")} km｜新車價 ${NT(q.price)}｜車況 ${esc(COND_LABEL[String(q.cond)] || q.cond || "—")}</p>
        <p>粗估收購：${NT((q.est || 0) * 0.9)} – ${NT((q.est || 0) * 1.1)}｜聯絡方式：${esc(q.contact || "（未填）")}</p>
        <p class="inq-meta">送出時間：${q.at ? new Date(q.at).toLocaleString("zh-TW") : "—"}</p>
      </div>
      <div class="row-actions">
        <select class="status-select" data-inq-status="${esc(q.id)}" aria-label="詢問狀態">
          ${Object.entries(STATUS_LABEL).map(([v,l]) =>
            `<option value="${v}" ${ (q.status||"new")===v ? "selected" : ""}>${l}</option>`).join("")}
        </select>
        <button type="button" class="btn btn-small btn-danger-ghost" data-inq-del="${esc(q.id)}">刪除</button>
      </div>
    </div>`).join("")
  : '<p class="empty-note">目前沒有詢問紀錄。客人（或你自己測試）在前台送出賣車估價表單後，會出現在這裡（同一瀏覽器）。</p>';
  $("inquiryList").querySelectorAll("[data-inq-status]").forEach(sel =>
    sel.addEventListener("change", ()=>{
      const q = data.inquiries.find(x => x.id === sel.dataset.inqStatus);
      if(q){ q.status = sel.value; persist(); renderInquiries(); }
    }));
  $("inquiryList").querySelectorAll("[data-inq-del]").forEach(btn =>
    btn.addEventListener("click", ()=>{
      if(confirm("確定刪除這筆詢問？此動作無法復原。")){
        data.inquiries = data.inquiries.filter(x => x.id !== btn.dataset.inqDel);
        persist(); renderInquiries();
      }
    }));
}

/* ---------- 備份 ---------- */
function exportBackup(){
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "rideform-admin-backup.json";
  a.click();
  URL.revokeObjectURL(a.href);
  $("backupStatus").textContent = "✓ 備份已下載。";
}
function importBackup(file){
  file.text().then(text=>{
    let parsed;
    try{ parsed = JSON.parse(text); }catch(e){
      $("backupStatus").textContent = "⚠ 匯入失敗：不是有效的 JSON 檔。"; return;
    }
    if(!parsed || !Array.isArray(parsed.bikes) || !Array.isArray(parsed.parts)){
      $("backupStatus").textContent = "⚠ 匯入失敗：檔案格式不符（缺少 bikes／parts）。"; return;
    }
    if(!confirm("匯入將覆蓋目前後台資料，確定繼續？")) return;
    data = {version:1, bikes:parsed.bikes, parts:parsed.parts,
            inquiries:Array.isArray(parsed.inquiries) ? parsed.inquiries : []};
    persist("✓ 備份已匯入並儲存");
    renderAll();
    $("backupStatus").textContent = "✓ 匯入完成，前台重新整理後生效。";
  }).catch(()=>{ $("backupStatus").textContent = "⚠ 匯入失敗：無法讀取檔案。"; });
}
function resetData(){
  if(!confirm("確定清除此瀏覽器的後台修改與詢問紀錄，回到預設資料？此動作無法復原。")) return;
  try{ localStorage.removeItem(D.ADMIN_DATA_KEY); }catch(e){}
  data = D.defaultAdminData();
  renderAll();
  $("dataStatus").textContent = "✓ 已重設為預設資料。";
  $("backupStatus").textContent = "✓ 已重設，前台重新整理後回到預設內容。";
}

/* ---------- 初始化 ---------- */
function renderAll(){ renderBikes(); renderParts(); renderInquiries(); }
$("loginForm").addEventListener("submit", handleLogin);
$("logoutBtn").addEventListener("click", logout);
bindTabs();
$("addBikeBtn").addEventListener("click", ()=> openBikeForm(null));
$("bikeForm").addEventListener("submit", saveBike);
$("bikeFormCancel").addEventListener("click", ()=>{ $("bikeForm").hidden = true; });
$("addPartBtn").addEventListener("click", ()=> openPartForm(null));
$("partForm").addEventListener("submit", savePart);
$("partFormCancel").addEventListener("click", ()=>{ $("partForm").hidden = true; });
$("exportBtn").addEventListener("click", exportBackup);
$("importFile").addEventListener("change", e=>{
  if(e.target.files[0]) importBackup(e.target.files[0]);
  e.target.value = "";
});
$("resetDataBtn").addEventListener("click", resetData);
applyCooldown();
if(isLoggedIn()) showDashboard();
