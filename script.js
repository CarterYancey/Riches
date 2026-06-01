const COLORS = ["white", "blue", "green", "red", "black"];
const LABELS = { white: "Diamond", blue: "Sapphire", green: "Emerald", red: "Ruby", black: "Onyx", joker: "Gold" };
const SYMBOLS = { white: "◇", blue: "◆", green: "◆", red: "◆", black: "◆", joker: "✦" };
const TIER_DATA = {
  1: [
    ["green",0,{blue:1,green:3,red:1}], ["black",0,{white:1,blue:1,green:1,red:1}], ["white",0,{blue:2,black:1}], ["blue",1,{red:4}], ["red",0,{white:2,red:2}],
    ["black",0,{green:2,black:2}], ["green",1,{black:4}], ["white",0,{blue:1,green:2,red:1,black:1}], ["blue",0,{white:1,green:1,red:2}], ["red",0,{white:3,black:1}],
    ["white",1,{green:4}], ["black",0,{white:2,blue:1}], ["blue",0,{green:2,black:1}], ["green",0,{white:1,red:2}], ["red",1,{blue:4}]
  ],
  2: [
    ["white",2,{blue:2,green:3}], ["blue",1,{white:2,green:2,red:3}], ["green",2,{blue:5}], ["red",2,{white:1,red:4,black:2}], ["black",1,{white:3,blue:2,black:2}],
    ["white",3,{black:6}], ["blue",2,{white:5}], ["green",1,{blue:3,green:2,black:2}], ["red",3,{green:6}], ["black",2,{red:5}], ["white",1,{green:3,red:3,black:2}]
  ],
  3: [
    ["white",4,{blue:3,green:3,black:6}], ["blue",5,{white:3,blue:7}], ["green",4,{white:3,blue:6,green:3}], ["red",5,{red:7,black:3}], ["black",4,{green:3,red:6,black:3}],
    ["white",5,{white:7,black:3}], ["blue",4,{white:6,blue:3,black:3}], ["green",5,{green:7,red:3}], ["red",4,{white:3,red:3,black:6}], ["black",5,{blue:3,black:7}]
  ]
};
const NOBLE_DATA = [
  { name:"Isabella", req:{white:3,blue:3,green:3} }, { name:"Lorenzo", req:{blue:3,green:3,red:3} }, { name:"Catherine", req:{green:3,red:3,black:3} }
];
let state;
let selected = {};
let overflowSelected = {};
const $ = (id) => document.getElementById(id);
const total = (obj) => Object.values(obj).reduce((sum,n)=>sum+n,0);
const shuffled = (arr) => [...arr].sort(()=>Math.random()-.5);
const tokenHtml = (color,count="") => `<span class="token ${color}">${count || SYMBOLS[color]}</span>`;

function newGame(){
  state = {
    bank:{white:4,blue:4,green:4,red:4,black:4,joker:5}, active:0, round:1, finalRound:null, winner:false,
    decks:{}, market:{}, nobles:shuffled(NOBLE_DATA).map((n,i)=>({...n,id:`n${i}`})), logs:[],
    players:["Player 1","Player 2"].map(name=>({name,tokens:{white:0,blue:0,green:0,red:0,black:0,joker:0},cards:[],reserved:[],nobles:[]}))
  };
  [1,2,3].forEach(tier=>{ state.decks[tier]=shuffled(TIER_DATA[tier].map((c,i)=>card(c,tier,i))); state.market[tier]=state.decks[tier].splice(0,4); });
  selected={}; addLog("A new contest for riches begins."); render();
}
function card(data,tier,i){ return {id:`${tier}-${i}-${Math.random().toString(36).slice(2,6)}`,tier,bonus:data[0],points:data[1],cost:data[2]}; }
function player(){ return state.players[state.active]; }
function bonuses(p){ const out=Object.fromEntries(COLORS.map(c=>[c,0])); p.cards.forEach(c=>out[c.bonus]++); return out; }
function score(p){ return p.cards.reduce((s,c)=>s+c.points,0)+p.nobles.length*3; }
function costToPay(p,c){ const b=bonuses(p), pay={}; COLORS.forEach(color=>pay[color]=Math.max(0,(c.cost[color]||0)-b[color])); return pay; }
function canBuy(p,c){ return total(costToPay(p,c)) <= total(COLORS.reduce((o,col)=>(o[col]=Math.min(p.tokens[col],costToPay(p,c)[col]),o),{}))+p.tokens.joker && COLORS.reduce((missing,col)=>missing+Math.max(0,costToPay(p,c)[col]-p.tokens[col]),0)<=p.tokens.joker; }
function costHtml(cost){ return COLORS.filter(c=>cost[c]).map(c=>`<span class="cost"><i class="mini ${c}">${cost[c]}</i>${LABELS[c]}</span>`).join(""); }
function render(){ renderBank(); renderNobles(); renderMarket(); renderPlayers(); renderLog(); $("turn-name").textContent=player().name; }
function renderBank(){
  $("gem-bank").innerHTML=COLORS.map(c=>`<div class="gem-row ${selected[c]?"selected":""}" data-gem="${c}">${tokenHtml(c)}<span class="gem-name">${LABELS[c]}</span><span class="selection-count">+${selected[c]||0}</span><b class="gem-count">${state.bank[c]}</b></div>`).join("")+`<div class="gem-row">${tokenHtml("joker")}<span class="gem-name">Gold joker</span><b class="gem-count">${state.bank.joker}</b></div>`;
  document.querySelectorAll("[data-gem]").forEach(el=>el.onclick=()=>selectGem(el.dataset.gem));
  const n=total(selected); $("take-btn").disabled=!(n===2||n===3); $("bank-helper").textContent=n?`${n} gem${n>1?"s":""} selected. Confirm your move.`:"Take up to 3 different gems, or 2 of one color.";
}
function selectGem(c){
  if(!state.bank[c]) return toast("That gem stack is empty.");
  if(selected[c]) {
    if(selected[c]===1 && total(selected)===1 && state.bank[c]>=4) selected[c]=2;
    else selected[c]=0;
  } else if(total(selected)<3 && Object.values(selected).every(n=>n<=1)) selected[c]=1;
  else return toast("Choose 3 different gems, or 2 matching gems from a stack of 4+.");
  renderBank();
}
function takeSelected(){ const picks=Object.entries(selected).filter(([,n])=>n); const n=total(selected); if(!((n===3&&picks.length===3)||(n===2&&picks.length===2)||(n===2&&picks.length===1&&state.bank[picks[0][0]]>=4))) return toast("That token combination is not allowed."); picks.forEach(([c,n])=>{state.bank[c]-=n;player().tokens[c]+=n}); addLog(`<b>${player().name}</b> took ${picks.map(([c,n])=>`${n} ${LABELS[c]}`).join(", ")}.`); selected={}; finishAction(); }
function renderNobles(){ $("nobles").innerHTML=state.nobles.map(n=>`<div class="noble" title="${n.name}"><strong>3</strong><small>${Object.entries(n.req).map(([c,v])=>`<i class="mini ${c}">${v}</i>`).join("")}</small></div>`).join("")||`<p class="helper">All nobles have visited.</p>`; }
function renderMarket(){ $("market").innerHTML=[3,2,1].map(tier=>`<div class="market-tier"><div class="deck"><div><small>TIER ${tier}</small><b>${state.decks[tier].length}</b><small>CARDS</small><button class="deck-reserve" data-reserve-deck="${tier}" ${!state.decks[tier].length||player().reserved.length>=3?"disabled":""}>Reserve blind</button></div></div>${state.market[tier].map(c=>cardHtml(c,"market")).join("")}</div>`).join(""); bindCards(); }
function cardHtml(c,source){ const p=player(), affordable=canBuy(p,c), reserveOk=p.reserved.length<3; return `<article class="card" style="--accent:var(--${c.bonus})"><span class="card-points">${c.points||"·"}</span><i class="bonus-gem"></i><div class="costs">${costHtml(c.cost)}</div><div class="card-actions"><button class="buy" data-buy="${c.id}" data-source="${source}" ${affordable?"":"disabled"}>Buy</button>${source==="market"?`<button data-reserve="${c.id}" ${reserveOk?"":"disabled"}>Reserve</button>`:""}</div></article>`; }
function bindCards(){ document.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>buyCard(b.dataset.buy,b.dataset.source)); document.querySelectorAll("[data-reserve]").forEach(b=>b.onclick=()=>reserveCard(b.dataset.reserve)); document.querySelectorAll("[data-reserve-deck]").forEach(b=>b.onclick=()=>reserveDeck(Number(b.dataset.reserveDeck))); }
function locate(id,source){ if(source==="reserved") return {list:player().reserved,index:player().reserved.findIndex(c=>c.id===id)}; for(const tier of [1,2,3]){const index=state.market[tier].findIndex(c=>c.id===id);if(index>=0)return{list:state.market[tier],index,tier};} }
function refill(tier,list,index){ if(tier&&state.decks[tier].length) list.splice(index,1,state.decks[tier].shift()); else list.splice(index,1); }
function buyCard(id,source){ const found=locate(id,source), c=found.list[found.index], p=player(); if(!canBuy(p,c)) return toast("You do not have enough gems yet."); const due=costToPay(p,c); let jokers=0; COLORS.forEach(color=>{const spend=Math.min(p.tokens[color],due[color]);p.tokens[color]-=spend;state.bank[color]+=spend;const missing=due[color]-spend;p.tokens.joker-=missing;state.bank.joker+=missing;jokers+=missing}); p.cards.push(c); refill(found.tier,found.list,found.index); addLog(`<b>${p.name}</b> purchased a ${LABELS[c.bonus]} development${c.points?` for ${c.points} prestige`:""}${jokers?` using ${jokers} gold`:""}.`); finishAction(); }
function reserveCard(id){ const p=player(); if(p.reserved.length>=3)return toast("You may reserve only three cards."); const found=locate(id,"market"),c=found.list[found.index];p.reserved.push(c);refill(found.tier,found.list,found.index);const claimed=claimGold(p);addLog(`<b>${p.name}</b> reserved a Tier ${c.tier} development${claimed?" and claimed gold":""}.`);finishAction(); }
function reserveDeck(tier){ const p=player();if(p.reserved.length>=3)return toast("You may reserve only three cards.");if(!state.decks[tier].length)return toast("That deck is empty.");p.reserved.push(state.decks[tier].shift());const claimed=claimGold(p);addLog(`<b>${p.name}</b> reserved a hidden Tier ${tier} development${claimed?" and claimed gold":""}.`);finishAction(); }
function claimGold(p){if(!state.bank.joker)return false;state.bank.joker--;p.tokens.joker++;return true;}
function finishAction(){
  if(total(player().tokens)>10){overflowSelected={};renderOverflow();$("overflow-dialog").showModal();return;}
  completeTurn();
}
function completeTurn(){
  const p=player(),b=bonuses(p), eligible=state.nobles.filter(n=>Object.entries(n.req).every(([c,v])=>b[c]>=v));
  if(eligible.length){ const n=eligible[0];p.nobles.push(n);state.nobles=state.nobles.filter(x=>x.id!==n.id);addLog(`<b>${p.name}</b> received a visit from ${n.name} (+3 prestige).`); }
  if(score(p)>=15&&!state.finalRound){state.finalRound=state.round;addLog(`<b>${p.name}</b> reached 15 prestige. The final round begins!`);}
  if(state.finalRound&&state.active===state.players.length-1){ showWinner(); return; }
  state.active=(state.active+1)%state.players.length;if(state.active===0)state.round++;render();
}
function renderOverflow(){ const p=player();$("overflow-tokens").innerHTML=Object.entries(p.tokens).flatMap(([c,n])=>Array.from({length:n},(_,i)=>`<span class="token ${c}" data-return="${c}" data-i="${i}">${SYMBOLS[c]}</span>`)).join("");document.querySelectorAll("[data-return]").forEach(el=>el.onclick=()=>{const key=`${el.dataset.return}-${el.dataset.i}`;overflowSelected[key]=overflowSelected[key]?null:el.dataset.return;el.classList.toggle("selected");$("return-btn").disabled=Object.values(overflowSelected).filter(Boolean).length!==total(p.tokens)-10;});$("return-btn").disabled=true; }
function returnTokens(){Object.values(overflowSelected).filter(Boolean).forEach(c=>{player().tokens[c]--;state.bank[c]++});$("overflow-dialog").close();completeTurn();}
function showWinner(){state.winner=true;const ranked=[...state.players].sort((a,b)=>score(b)-score(a)||a.cards.length-b.cards.length);$("winner-title").textContent=`${ranked[0].name} wins the crown`;$("winner-copy").textContent=`With ${score(ranked[0])} prestige and ${ranked[0].cards.length} developments, ${ranked[0].name} has assembled the grandest collection.`;$("winner-dialog").showModal();render();}
function renderPlayers(){ $("players").innerHTML=state.players.map((p,i)=>{const b=bonuses(p);return `<section class="player-card ${i===state.active?"active":""}"><div class="player-head"><div><p class="eyebrow">${i===state.active?"PLAYING NOW":"AT THE TABLE"}</p><h3>${p.name}</h3></div><div class="score">${score(p)}<small>PRESTIGE</small></div></div><div class="player-tokens">${Object.entries(p.tokens).filter(([,n])=>n).map(([c,n])=>tokenHtml(c,n)).join("")||`<span class="helper">No tokens yet</span>`}</div><div class="bonuses">${COLORS.map(c=>`<span class="bonus-pill"><i class="mini ${c}">${b[c]}</i></span>`).join("")}</div><div class="player-meta"><span>▣ ${p.cards.length} developments</span><span>♜ ${p.reserved.length} reserved</span><span>✦ ${p.nobles.length} nobles</span></div>${i===state.active&&p.reserved.length?`<div class="reserved"><p class="eyebrow" style="margin-top:13px">RESERVED</p><div style="display:grid;grid-template-columns:repeat(${Math.min(p.reserved.length,3)},1fr);gap:4px">${p.reserved.map(c=>cardHtml(c,"reserved")).join("")}</div></div>`:""}</section>`}).join("");bindCards(); }
function addLog(msg){state.logs.unshift(msg);state.logs=state.logs.slice(0,7)}
function renderLog(){ $("game-log").innerHTML=state.logs.map(x=>`<div class="log-item">${x}</div>`).join(""); }
let toastTimer;function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2200)}
$("take-btn").onclick=takeSelected;$("return-btn").onclick=returnTokens;$("rules-btn").onclick=()=>$("rules-dialog").showModal();document.querySelector("[data-close]").onclick=()=>$("rules-dialog").close();$("new-game-btn").onclick=()=>confirm("Start over with a fresh game?")&&newGame();$("winner-new").onclick=()=>{$("winner-dialog").close();newGame()};newGame();
