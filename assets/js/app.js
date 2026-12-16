"use strict";
/* RIDEFORM 馭風車庫 — 購車規劃 / 車款探索 / 改裝擬定 / 預算總覽
純前端示範：價格為台灣市場指示區間，表單資料僅存於 localStorage。 */

const NT = n => "NT$ " + Math.round(n).toLocaleString("zh-TW");
const $ = id => document.getElementById(id);
/* 圖片載入失敗時自動換成備援真實照片，避免破圖 */
const IMG_FALLBACK = "https://images.pexels.com/photos/2965353/pexels-photo-2965353.jpeg?auto=compress&cs=tinysrgb&w=1600";
document.addEventListener("error", e=>{
  const t=e.target;
  if(t && t.tagName==="IMG" && !t.dataset.fallbackApplied){
    t.dataset.fallbackApplied="1";
    if(t.src!==IMG_FALLBACK) t.src=IMG_FALLBACK;
  }
}, true);

/* ---------- 車款／改裝資料（來自 data.js；後台覆寫優先） ---------- */
const BIKES = window.RideformData.effectiveBikes();
const bikeMid = b => (b.priceMin + b.priceMax) / 2;
const MOD_STYLES = window.RideformData.DEFAULT_MOD_STYLES;
const PARTS = window.RideformData.effectiveParts();
const MOD_PHASES = window.RideformData.PHASES;

/* ---------- 狀態 ---------- */
const state = {
budget:300000, license:"large", use:"mountain", exp:"intermediate",
style:"naked", power:"any", down:0.2, years:5,
selectedBikeId:null, modStyle:"cafe", parts:["tires","brakes","dashcam"], gear:25000
};
const SAVE_KEY = "rideform-plan-v1";
function save(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(state)); $("saveNote").textContent = "✓ 計畫已自動保存在此瀏覽器（" + new Date().toLocaleTimeString("zh-TW") + "）";}catch(e){}}
function load(){
try{
const raw = localStorage.getItem(SAVE_KEY);
if(raw) Object.assign(state, JSON.parse(raw));
}catch(e){}
}

/* ---------- 試算 ---------- */
function monthlyPayment(principal, years, apr=0.065){
if(principal<=0) return 0;
const r = apr/12, n = years*12;
return principal * r / (1 - Math.pow(1+r, -n));
}
function firstYearCost(bike){
// 指示估算：稅費 + 保險 + 保養 + 油/電費
let tax, insurance, maint, energy;
if(bike.power==="electric"){ tax=0; insurance=bike.license==="large"?22000:9000; maint=6000; energy=9000;}
else if(bike.cc<=250){ tax=1620; insurance=12000; maint=9000; energy=14000;}
else if(bike.cc<=600){ tax=4860; insurance=24000; maint=14000; energy=20000;}
else if(bike.cc<=1200){ tax=11230; insurance=34000; maint=19000; energy=26000;}
else { tax=23090; insurance=42000; maint=24000; energy=30000;}
return {tax, insurance, maint, energy, total:tax+insurance+maint+energy};
}

/* ---------- 購車推薦 ---------- */
function recommend(){
const expLevel = {beginner:1, intermediate:2, advanced:3}[state.exp];
const scored = BIKES
.filter(b => b.license===state.license)
.filter(b => state.power==="any" || b.power===state.power)
.map(b=>{
let score = 0; const reasons = [];
const mid = bikeMid(b);
if(mid <= state.budget){ score += 40; reasons.push("在預算內");}
else if(mid <= state.budget*1.2){ score += 18; reasons.push("略高於預算，可考慮分期或中古");}
else { score -= 25;}
if(b.uses.includes(state.use)){ score += 30; reasons.push("符合主要用途");}
if(state.style!=="any" && b.styles.includes(state.style)){ score += 22; reasons.push("符合偏好風格");}
if(b.level <= expLevel){ score += 12;} else { score -= 18; reasons.push("動力較強，新手需謹慎");}
score -= Math.abs(mid-state.budget)/state.budget*10;
return {bike:b, score, reasons};
})
.sort((a,b)=>b.score-a.score)
.slice(0,3);
return scored;
}
function renderRecommendations(){
const recs = recommend();
const wrap = $("recommendations");
if(!recs.length){
wrap.innerHTML = '<div class="card"><h3>目前條件下沒有合適車款</h3><p class="fineprint">請放寬預算或調整動力偏好再試一次。</p></div>';
return null;
}
wrap.innerHTML = recs.map((r,i)=>{
const b=r.bike;
return `<article class="rec-card">
<img src="${b.img}" alt="${b.alt}" loading="lazy">
<div class="rec-body">
<span class="rec-tag">${i===0?"首選推薦":"候選 "+(i+1)}</span>
<h3>${b.name}</h3>
<p>${b.examples}</p>
<p class="rec-price">${NT(b.priceMin)} – ${NT(b.priceMax)}</p>
<p>${r.reasons.join("・")}</p>
<button type="button" class="btn btn-small" data-select-bike="${b.id}">加入預算規劃</button>
</div>
</article>`;
}).join("");
wrap.querySelectorAll("[data-select-bike]").forEach(btn=>{
btn.addEventListener("click",()=>{ selectBike(btn.dataset.selectBike, true);});
});
const top = recs[0].bike;
const price = bikeMid(top), downPay = price*state.down;
const fy = firstYearCost(top);
$("costBike").textContent = NT(price);
$("costDown").textContent = NT(downPay);
$("costMonthly").textContent = NT(monthlyPayment(price-downPay, state.years)) + " /月";
$("costFirstYear").textContent = NT(fy.total);
$("costBreakdown").textContent =
`*首年持有成本明細：牌照稅＋燃料費 ${NT(fy.tax)}、保險估算 ${NT(fy.insurance)}、保養 ${NT(fy.maint)}、油／電費 ${NT(fy.energy)}（以年騎乘約 8,000 公里估算，不含改裝與裝備）。`;
if(!state.selectedBikeId) state.selectedBikeId = top.id;
return top;
}

/* ---------- 車款探索 ---------- */
function renderBikes(){
const type = $("filterType").value, cap = Number($("filterBudget").value);
const list = BIKES.filter(b => (type==="all"||b.type===type) && b.priceMin<=cap);
$("filterCount").textContent = `共 ${list.length} 款`;
$("bikeGrid").innerHTML = list.length? list.map(b=>`
<article class="bike-card">
<img src="${b.img}" alt="${b.alt}" loading="lazy">
<div class="bike-body">
<h3>${b.name}</h3>
<p class="bike-meta">${b.examples}</p>
<ul class="bike-specs">${b.specs.map(s=>`<li>${s}</li>`).join("")}<li>${b.license==="large"?"大型重機":"普通重機"}</li></ul>
<p class="bike-meta">${b.desc}</p>
<div class="bike-foot">
<span class="bike-price">${NT(b.priceMin)} 起</span>
<button type="button" class="btn btn-small" data-select-bike="${b.id}">加入規劃</button>
</div>
</div>
</article>`).join("")
: '<p class="empty-note">此篩選條件下沒有車款，請放寬預算或類型。</p>';
$("bikeGrid").querySelectorAll("[data-select-bike]").forEach(btn=>{
btn.addEventListener("click",()=>{ selectBike(btn.dataset.selectBike, true);});
});
}
function selectBike(id, scroll){
state.selectedBikeId = id;
renderSummary(); save();
if(scroll) $("summary").scrollIntoView({behavior:"smooth"});
}

/* ---------- 改裝擬定 ---------- */
function renderModStyles(){
$("modStyles").innerHTML = MOD_STYLES.map(s=>`
<button type="button" class="style-btn" role="radio" aria-checked="${s.id===state.modStyle}" data-style="${s.id}">
${s.name}<small>${s.sub}</small>
</button>`).join("");
$("modStyles").querySelectorAll("[data-style]").forEach(btn=>{
btn.addEventListener("click",()=>{ state.modStyle = btn.dataset.style; renderMods(); save();});
});
}
function renderParts(){
const style = MOD_STYLES.find(s=>s.id===state.modStyle);
$("partsList").innerHTML = PARTS.map(p=>`
<label class="part">
<input type="checkbox" value="${p.id}" ${state.parts.includes(p.id)?"checked":""} aria-label="${p.name}">
<span><strong>${p.name} ${style.parts.includes(p.id)?'<span class="rec-badge">★ 此風格推薦</span>':""}</strong>
<small>${p.note}｜${MOD_PHASES[p.phase]}</small></span>
<span class="part-price">${NT(p.min)}–${NT(p.max)}</span>
</label>`).join("");
$("partsList").querySelectorAll("input[type=checkbox]").forEach(cb=>{
cb.addEventListener("change",()=>{
state.parts = [...$("partsList").querySelectorAll("input:checked")].map(x=>x.value);
renderModTotals(); renderSummary(); save();
});
});
}
function modTotals(){
const chosen = PARTS.filter(p=>state.parts.includes(p.id));
return {
chosen,
min: chosen.reduce((s,p)=>s+p.min,0),
max: chosen.reduce((s,p)=>s+p.max,0),
mid: chosen.reduce((s,p)=>s+(p.min+p.max)/2,0)
};
}
function renderModTotals(){
const t = modTotals();
$("modTotal").textContent = t.chosen.length? NT(t.mid): "NT$ 0";
$("modRange").textContent = t.chosen.length
? `區間估算 ${NT(t.min)} – ${NT(t.max)}（含零件，工資依店家與車型另計）`
: "尚未勾選任何改裝項目。";
$("phasePlan").innerHTML = [1,2,3].map(ph=>{
const items = t.chosen.filter(p=>p.phase===ph);
const sum = items.reduce((s,p)=>s+(p.min+p.max)/2,0);
return `<div class="phase"><h4>${MOD_PHASES[ph]}${items.length?` · 約 ${NT(sum)}`:""}</h4>
<p>${items.length? items.map(p=>p.name).join("、"): "此階段尚未規劃項目"}</p></div>`;
}).join("");
}
function renderMods(){
renderModStyles(); renderParts(); renderModTotals();
const style = MOD_STYLES.find(s=>s.id===state.modStyle);
const img = $("modStyleImg");
img.src = style.img; img.alt = style.alt;
$("modStyleDesc").textContent = `${style.name}｜${style.desc}`;
}

/* ---------- 預算總覽 ---------- */
const ALLOC = [
{key:"bike", label:"車款", color:"#ff7a1a"},
{key:"mods", label:"改裝", color:"#ffb347"},
{key:"gear", label:"人身裝備", color:"#3ecf8e"},
{key:"firstYear", label:"首年稅費保險保養", color:"#5aa9e6"}
];
function summaryData(){
const bike = BIKES.find(b=>b.id===state.selectedBikeId) || recommend()[0]?.bike;
if(!bike) return null;
const mods = modTotals().mid;
const fy = firstYearCost(bike).total;
const parts = {bike:bikeMid(bike), mods, gear:state.gear, firstYear:fy};
const total = Object.values(parts).reduce((s,v)=>s+v,0);
const loanBase = parts.bike + mods;
const monthly = monthlyPayment(loanBase*(1-state.down), state.years);
return {bike, parts, total, monthly};
}
function renderSummary(){
const d = summaryData();
if(!d) return;
const style = MOD_STYLES.find(s=>s.id===state.modStyle);
$("summaryTitle").textContent = `${d.bike.name} × ${style.name} 風格計畫`;
$("allocBar").innerHTML = ALLOC.map(a=>{
const pct = d.total? (d.parts[a.key]/d.total*100): 0;
return `<span style="width:${pct}%;background:${a.color}" title="${a.label} ${pct.toFixed(0)}%"></span>`;
}).join("");
$("allocBar").setAttribute("aria-label",
"預算分配：" + ALLOC.map(a=>`${a.label} ${Math.round(d.parts[a.key]/d.total*100)}%`).join("、"));
$("allocLegend").innerHTML = ALLOC.map(a=>`
<li><span><i style="background:${a.color}"></i>${a.label}</span><strong>${NT(d.parts[a.key])}</strong></li>`).join("");
$("sumTotal").textContent = NT(d.total);
$("sumMonthly").textContent = NT(d.monthly) + " /月";
$("gearOut").textContent = NT(state.gear);
}
function summaryText(){
const d = summaryData(); if(!d) return "";
const style = MOD_STYLES.find(s=>s.id===state.modStyle);
const parts = PARTS.filter(p=>state.parts.includes(p.id)).map(p=>p.name).join("、") || "無";
return [
"",
`車款：${d.bike.name}（${d.bike.examples}）約 ${NT(d.parts.bike)}`,
`改裝風格：${style.name}（${parts}）約 ${NT(d.parts.mods)}`,
`人身裝備：${NT(d.parts.gear)}`,
`首年稅費保險保養：${NT(d.parts.firstYear)}`,
`首年總預算：${NT(d.total)}`,
`預估月付（車＋改裝，頭期 ${Math.round(state.down*100)}%，${state.years} 年）：${NT(d.monthly)}／月`,
"※ 價格為指示估算，實際以經銷商與金融機構為準。"
].join("\n");
}

/* ---------- 事件綁定 ---------- */
function syncFormFromState(){
$("budgetRange").value = state.budget;
$("budgetOut").textContent = NT(state.budget);
document.querySelectorAll('input[name=license]').forEach(r=>{ r.checked = r.value===state.license;});
$("useSelect").value = state.use;
$("expSelect").value = state.exp;
$("styleSelect").value = state.style;
$("powerSelect").value = state.power;
$("downSelect").value = String(state.down);
$("yearsSelect").value = String(state.years);
$("gearRange").value = state.gear;
}
function refresh(){ renderRecommendations(); renderSummary(); save();}
function bind(){
$("budgetRange").addEventListener("input", e=>{
state.budget = Number(e.target.value);
$("budgetOut").textContent = NT(state.budget);
refresh();
});
document.querySelectorAll('input[name=license]').forEach(r=>{
r.addEventListener("change",()=>{ state.license=r.value; state.selectedBikeId=null; refresh();});
});
const map = [["useSelect","use"],["expSelect","exp"],["styleSelect","style"],["powerSelect","power"]];
map.forEach(([id,key])=> $(id).addEventListener("change", e=>{ state[key]=e.target.value; refresh();}));
$("downSelect").addEventListener("change", e=>{ state.down=Number(e.target.value); refresh();});
$("yearsSelect").addEventListener("change", e=>{ state.years=Number(e.target.value); refresh();});
$("filterType").addEventListener("change", renderBikes);
$("filterBudget").addEventListener("change", renderBikes);
$("applyStyleBtn").addEventListener("click", ()=>{
const style = MOD_STYLES.find(s=>s.id===state.modStyle);
state.parts = [...new Set([...state.parts,...style.parts])];
renderParts(); renderModTotals(); renderSummary(); save();
});
$("gearRange").addEventListener("input", e=>{
state.gear = Number(e.target.value); renderSummary(); save();
});
$("copyBtn").addEventListener("click", async ()=>{
const text = summaryText();
try{ await navigator.clipboard.writeText(text); $("saveNote").textContent = "✓ 計畫摘要已複製，可貼到 LINE 或訊息分享。";}
catch(e){
const ta=document.createElement("textarea"); ta.value=text; document.body.appendChild(ta);
ta.select(); document.execCommand("copy"); ta.remove();
$("saveNote").textContent = "✓ 計畫摘要已複製。";
}
});
$("printBtn").addEventListener("click", ()=>window.print());
$("resetBtn").addEventListener("click", ()=>{
try{ localStorage.removeItem(SAVE_KEY);}catch(e){}
Object.assign(state,{budget:300000,license:"large",use:"mountain",exp:"intermediate",style:"naked",power:"any",down:0.2,years:5,selectedBikeId:null,modStyle:"cafe",parts:["tires","brakes","dashcam"],gear:25000});
syncFormFromState(); renderMods(); refresh();
$("saveNote").textContent = "已清除並重設為預設值。";
});
$("sellForm").addEventListener("submit", e=>{
e.preventDefault();
const year=Number($("sellYear").value), km=Number($("sellKm").value),
price=Number($("sellPrice").value), cond=Number($("sellCond").value);
const age=Math.max(0, new Date().getFullYear()-year);
let factor=Math.pow(0.88, age); // 每年約折舊 12%
factor*=Math.max(0.55, 1-Math.max(0,km-age*6000)/300000); // 超額里程折減
const est=price*factor*cond;
const record={id:"inq-"+Date.now(),kind:"sell",brand:$("sellBrand").value,year,km,price,cond,contact:$("sellContact").value,est:Math.round(est),status:"new",at:new Date().toISOString()};
try{ localStorage.setItem("rideform-sell-demo", JSON.stringify(record));}catch(err){}
try{ window.RideformData.addInquiry(record);}catch(err){}
$("sellResult").textContent =
`粗估收購區間約 ${NT(est*0.9)} – ${NT(est*1.1)}（示範估算，正式價格需實車檢測；資料僅存於此瀏覽器，未對外傳送）。`;
});
const nav=$("siteNav"), toggle=$("navToggle");
toggle.addEventListener("click", ()=>{
const open=nav.classList.toggle("open");
toggle.setAttribute("aria-expanded", String(open));
});
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{
nav.classList.remove("open"); toggle.setAttribute("aria-expanded","false");
}));
}

/* ---------- 初始化 ---------- */
load();
syncFormFromState();
bind();
renderRecommendations();
renderBikes();
renderMods();
renderSummary();
$("year").textContent = new Date().getFullYear();
