"use strict";
/* RIDEFORM 共用資料層：內建預設車款／改裝資料 + 後台 localStorage 覆寫。
   前台 (app.js) 與示範後台 (admin.js) 共用此檔。
   後台修改存於 localStorage key rideform_admin_data_v1，僅影響此瀏覽器。 */
const ADMIN_DATA_KEY = "rideform_admin_data_v1";
/* ---------- 車款資料（範例車款，價格為指示區間） ---------- */
const DEFAULT_BIKES = [
{id:"scooter158",name:"都會速克達 125–158cc",examples:"SYM JET SL、Yamaha 勁戰、KYMCO Racing S",type:"scooter",license:"ordinary",power:"fuel",cc:158,priceMin:85000,priceMax:125000,img:"https://images.pexels.com/photos/16793163/pexels-photo-16793163.jpeg?auto=compress&cs=tinysrgb&w=600&loading=lazy",alt:"紅色速克達停在城市街道旁",specs:["自動排檔","置物空間大","油耗佳"],uses:["commute"],styles:["scooter"],level:1,desc:"市區通勤最省心的選擇，保養便宜、停車方便。"},
{id:"escooter",name:"電動速克達",examples:"Gogoro、Yamaha EC-05、KYMCO iONEX",type:"electric",license:"ordinary",power:"electric",cc:0,priceMin:70000,priceMax:130000,img:"https://images.pexels.com/photos/18341153/pexels-photo-18341153/free-photo-of-scooters-on-street-in-city.jpeg?auto=compress&w=1260&h=750&dpr=1",alt:"台北街頭大量機車騎士",specs:["換電／充電","免牌照稅","加速直接"],uses:["commute"],styles:["electric","scooter"],level:1,desc:"固定路線通勤成本最低，留意換電站與電池方案。"},
{id:"naked250",name:"入門街車 250cc",examples:"Honda CB250R、Suzuki Gixxer 250、KTM 250 Duke",type:"naked",license:"ordinary",power:"fuel",cc:250,priceMin:165000,priceMax:225000,img:"https://images.pexels.com/photos/27856129/pexels-photo-27856129/free-photo-of-vag-landskap-natur-man.jpeg?auto=compress&w=600",alt:"騎士與 Yamaha 街車停在公路上",specs:["手排檔車","輕巧好操控","山路入門"],uses:["commute","mountain"],styles:["naked"],level:1,desc:"普通重機駕照可騎的檔車入門，練習基本功最佳。"},
{id:"sport250",name:"入門跑車 250cc",examples:"Kawasaki Ninja 250、Honda CBR250RR",type:"sport",license:"ordinary",power:"fuel",cc:250,priceMin:205000,priceMax:275000,img:"https://images.pexels.com/photos/18862817/pexels-photo-18862817/free-photo-of-man-wearing-sportswear-riding-on-a-motorcycle.jpeg?auto=compress&cs=tinysrgb&w=600",alt:"騎士騎乘跑車行駛於公路",specs:["整流罩","高轉引擎","賽道氛圍"],uses:["mountain"],styles:["sport"],level:2,desc:"想要跑車外型與騎姿，又不想直上大排量。"},
{id:"cafe500",name:"復古街車 500cc",examples:"Honda Rebel 500、CL500、Royal Enfield Interceptor 650",type:"cafe",license:"large",power:"fuel",cc:500,priceMin:268000,priceMax:358000,img:"https://images.pexels.com/photos/2393816/pexels-photo-2393816.jpeg?auto=compress&cs=tinysrgb&h=627&fit=crop&w=1200",alt:"復古改裝摩托車停靠磚牆旁",specs:["低座高","改裝潛力大","扭力取向"],uses:["commute","mountain","twoup"],styles:["cafe"],level:1,desc:"風格鮮明、好上手，是 Café Racer 改裝的熱門底子。"},
{id:"adv500",name:"多功能車 500cc",examples:"Honda CB500X、Suzuki V-Strom 650、Kawasaki Versys 650",type:"adventure",license:"large",power:"fuel",cc:500,priceMin:298000,priceMax:378000,img:"https://images.pexels.com/photos/12566352/pexels-photo-12566352.jpeg?w=1260&h=750&dpr=1",alt:"多功能摩托車停在山丘上眺望山谷",specs:["長行程避震","直立騎姿","可裝三箱"],uses:["touring","twoup","mountain"],styles:["adventure"],level:2,desc:"環島、雙載、爛路都從容，長途舒適性最佳。"},
{id:"naked700",name:"中量級街車 650–700cc",examples:"Yamaha MT-07、Kawasaki Z650、Honda CB650R",type:"naked",license:"large",power:"fuel",cc:689,priceMin:328000,priceMax:408000,img:"https://images.pexels.com/photos/10396353/pexels-photo-10396353.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",alt:"騎士與街車停在公路上",specs:["雙缸扭力","電控配備","山路主力"],uses:["mountain","commute","twoup"],styles:["naked"],level:2,desc:"台灣山路與快速道路的黃金排量，樂趣與成本平衡。"},
{id:"sport650",name:"跑旅／跑車 650cc",examples:"Honda CBR650R、Kawasaki Ninja 650、Yamaha YZF-R7",type:"sport",license:"large",power:"fuel",cc:650,priceMin:358000,priceMax:458000,img:"https://images.pexels.com/photos/28315361/pexels-photo-28315361.jpeg?auto=compress&cs=tinysrgb&w=600",alt:"跑車騎士行駛於公路",specs:["四缸聲浪","快排選配","彎道穩定"],uses:["mountain","touring"],styles:["sport"],level:3,desc:"兼顧跑車外型與長途可用性，進階騎士首選。"},
{id:"touring900",name:"長途旅行車 900cc+",examples:"Yamaha Tracer 9、Honda Africa Twin、BMW F 900 GS",type:"adventure",license:"large",power:"fuel",cc:900,priceMin:558000,priceMax:788000,img:"https://images.pexels.com/photos/11932179/pexels-photo-11932179.jpeg?auto=compress&cs=tinysrgb&w=600",alt:"兩位騎士騎乘旅行車行經山區",specs:["定速巡航","電子避震","三箱標配選項"],uses:["touring","twoup"],styles:["adventure"],level:3,desc:"為長距離與雙載而生，配備與舒適性拉滿。"},
{id:"cruiser",name:"美式巡航車",examples:"Harley-Davidson Sportster、Indian Scout、Honda Rebel 1100",type:"cafe",license:"large",power:"fuel",cc:1200,priceMin:688000,priceMax:1180000,img:"https://images.pexels.com/photos/29027765/pexels-photo-29027765.jpeg?auto=compress&cs=tinysrgb&w=600&loading=lazy",alt:"黑色美式巡航摩托車特寫",specs:["低重心","V 型雙缸","氣勢外型"],uses:["touring","twoup","commute"],styles:["cafe"],level:2,desc:"騎的是態度與聲浪，適合悠閒巡航與假日出遊。"},
{id:"ebike",name:"電動重機",examples:"LiveWire、Zero SR/F、Energica",type:"electric",license:"large",power:"electric",cc:0,priceMin:698000,priceMax:1180000,img:"https://images.pexels.com/photos/5331977/pexels-photo-5331977.jpeg?auto=compress&cs=tinysrgb&w=1200",alt:"電動摩托車停在現代建築前",specs:["瞬間扭力","快充支援","低保養"],uses:["commute","mountain"],styles:["electric","naked"],level:2,desc:"加速與科技感頂尖，長途需規劃充電站點。"}
];
const bikeMidDefault = b => (b.priceMin + b.priceMax) / 2;

/* ---------- 改裝資料 ---------- */
const DEFAULT_MOD_STYLES = [
{id:"cafe",name:"Café Racer",sub:"復古競速",desc:"低把、單座駝峰、圓燈與金屬油箱，線條俐落。適合復古街車底子，重點在比例與細節。",img:"https://images.pexels.com/photos/28159852/pexels-photo-28159852/free-photo-of-citta-rosso-strada-veicolo.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500",alt:"復古改裝摩托車停靠磚牆旁",parts:["exhaust","bodykit","lights","tires","brakes"]},
{id:"scrambler",name:"Scrambler",sub:"越野復古",desc:"高把、粗花胎、引擎下護板與高置排氣，城市與林道都能跑。",img:"https://images.pexels.com/photos/1289510/pexels-photo-1289510.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",alt:"多功能摩托車停在山丘上",parts:["tires","suspension","exhaust","luggage","dashcam"]},
{id:"streetfighter",name:"Streetfighter",sub:"街頭戰鬥",desc:"裸露車架、銳利車頭與性能取向調校，街車的侵略感拉滿。",img:"https://images.pexels.com/photos/21610727/pexels-photo-21610727/free-photo-of-ligero-carretera-cielo-hombre.jpeg?auto=compress&cs=tinysrgb&w=600",alt:"騎士與街車停在公路上",parts:["exhaust","suspension","brakes","tires","lights"]},
{id:"touring",name:"Touring 長途",sub:"環島舒適",desc:"風鏡、三箱、護弓、霧燈與舒適座墊，把長途疲勞降到最低。",img:"https://images.pexels.com/photos/18484837/pexels-photo-18484837/free-photo-of-d-ng-phong-c-nh-nh-ng-ng-i-d-i.jpeg?auto=compress&cs=tinysrgb&w=600",alt:"旅行車騎士行經山區公路",parts:["luggage","lights","dashcam","suspension","tires"]},
{id:"jdm",name:"日系街車",sub:"俐落實用",desc:"短牌架、精品拉桿、彩貼與輕量化部件，日常好騎又吸睛。",img:"https://images.pexels.com/photos/31402054/pexels-photo-31402054.jpeg?auto=compress&cs=tinysrgb&w=600&loading=lazy",alt:"日系街車與騎士",parts:["bodykit","exhaust","brakes","dashcam","lights"]},
{id:"minimal",name:"Minimal",sub:"極簡乾淨",desc:"只改必要的：安全、紀錄與一點質感點綴，預算花在刀口上。",img:"https://images.pexels.com/photos/30486031/pexels-photo-30486031/free-photo-of-stunning-black-and-white-motorcycle-in-hamburg.jpeg?auto=compress&cs=tinysrgb&w=600",alt:"極簡風格電動摩托車",parts:["dashcam","tires","brakes"]}
];
const DEFAULT_PARTS = [
{id:"tires",name:"輪胎升級",note:"抓地與濕地排水，安全投資第一名",min:6000,max:18000,phase:1},
{id:"brakes",name:"煞車系統",note:"來令、金屬油管、總泵或卡鉗",min:8000,max:45000,phase:1},
{id:"dashcam",name:"行車記錄器",note:"前後雙鏡頭＋GPS，事故自保必備",min:5000,max:15000,phase:1},
{id:"suspension",name:"避震升級",note:"前叉套件／後避震，依體重與用途設定",min:15000,max:80000,phase:2},
{id:"exhaust",name:"排氣管",note:"選認證管，留意噪音檢驗與文件",min:12000,max:65000,phase:2},
{id:"luggage",name:"箱架／行李系統",note:"後箱、側箱、油箱包與固定架",min:8000,max:55000,phase:2},
{id:"bodykit",name:"外觀套件",note:"整流罩、座墊、短牌架、彩貼烤漆",min:10000,max:70000,phase:3},
{id:"lights",name:"燈系升級",note:"LED 頭燈、霧燈、方向燈，須符法規",min:6000,max:35000,phase:3}
];
const PHASES = {1:"Phase 1 · 安全先行",2:"Phase 2 · 性能與實用",3:"Phase 3 · 風格完成"};


function cloneData(v){ return JSON.parse(JSON.stringify(v)); }
function loadAdminData(){
  try{
    const raw = localStorage.getItem(ADMIN_DATA_KEY);
    if(!raw) return null;
    const d = JSON.parse(raw);
    if(!d || !Array.isArray(d.bikes) || !Array.isArray(d.parts)) return null;
    if(!Array.isArray(d.inquiries)) d.inquiries = [];
    return d;
  }catch(e){ return null; }
}
function saveAdminData(d){
  d.version = 1;
  d.updatedAt = new Date().toISOString();
  localStorage.setItem(ADMIN_DATA_KEY, JSON.stringify(d));
}
function defaultAdminData(){
  return {version:1, bikes:cloneData(DEFAULT_BIKES), parts:cloneData(DEFAULT_PARTS), inquiries:[]};
}
/* 前台實際使用的資料：有後台覆寫就用覆寫（僅已上架），否則用內建預設 */
function effectiveBikes(){
  const d = loadAdminData();
  const list = d ? d.bikes : DEFAULT_BIKES;
  return list.filter(b => b && b.published !== false);
}
function effectiveParts(){
  const d = loadAdminData();
  const list = d ? d.parts : DEFAULT_PARTS;
  return list.filter(p => p && p.published !== false);
}
function addInquiry(record){
  const d = loadAdminData() || defaultAdminData();
  d.inquiries.unshift(record);
  saveAdminData(d);
}
window.RideformData = {ADMIN_DATA_KEY, DEFAULT_BIKES, DEFAULT_MOD_STYLES, DEFAULT_PARTS, PHASES,
  loadAdminData, saveAdminData, defaultAdminData, effectiveBikes, effectiveParts, addInquiry, cloneData};
