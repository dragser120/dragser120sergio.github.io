const CATS = [
  {id:"basicas", name:"Matemáticas básicas", color:"#378ADD"},
  {id:"diferencial", name:"Cálculo Diferencial", color:"#7F77DD"},
  {id:"logica1", name:"Lógica 1", color:"#1D9E75"},
  {id:"logica2", name:"Lógica 2", color:"#0F6E56"},
  {id:"discretas", name:"Matemáticas Discretas", color:"#5DCAA5"},
  {id:"conjuntos", name:"Teoría de Conjuntos", color:"#639922"},
  {id:"prog2", name:"Programación 2", color:"#D85A30"},
  {id:"ingles", name:"Inglés 2", color:"#D4537E"},
  {id:"escritura", name:"Escritura Científica", color:"#F2A65A"},
];
const DIAS = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];
const BLOQUES = ["6-8","8-10","10-12","12-14","14-16","16-18","18-20","20-22"];

let data = { challenges: [], completions: {} };
let schedule = {};
let activeCat = CATS[0].id;
let apiKey = "";

function todayISO(){ return new Date().toISOString().slice(0,10); }
function catById(id){ return CATS.find(c=>c.id===id) || CATS[0]; }

function loadAll(){
  try{
    const r1 = localStorage.getItem("retos-datos");
    if(r1) data = JSON.parse(r1);
  }catch(e){}
  try{
    const r2 = localStorage.getItem("horario-semanal");
    if(r2) schedule = JSON.parse(r2);
  }catch(e){}
  try{
    const key = localStorage.getItem("gemini-api-key");
    if(key) apiKey = key;
  }catch(e){}
  try{
    const chat = localStorage.getItem("sergio-chat");
    if(chat) chatHistory = JSON.parse(chat);
  }catch(e){}
  render();
  renderChat();
}
function saveRetos(){
  try{ localStorage.setItem("retos-datos", JSON.stringify(data)); }catch(e){}
}
function saveSchedule(){
  try{ localStorage.setItem("horario-semanal", JSON.stringify(schedule)); }catch(e){}
}

function computeStreak(){
  let streak = 0;
  let cursor = new Date();
  while(true){
    const iso = cursor.toISOString().slice(0,10);
    const done = data.completions[iso];
    if(done && done.length>0){ streak++; cursor.setDate(cursor.getDate()-1); }
    else break;
  }
  return streak;
}

function renderCats(){
  const wrap = document.getElementById("cat-scroll");
  wrap.innerHTML = "";
  CATS.forEach(c=>{
    const chip = document.createElement("div");
    chip.className = "cat-chip" + (c.id===activeCat ? " active" : "");
    chip.textContent = c.name;
    chip.style.background = c.id===activeCat ? c.color : "";
    chip.onclick = ()=>{ activeCat = c.id; render(); };
    wrap.appendChild(chip);
  });
}

function renderRetos(){
  const list = document.getElementById("reto-list");
  list.innerHTML = "";
  const today = todayISO();
  const doneToday = data.completions[today] || [];
  const filtered = data.challenges.filter(c=>c.cat===activeCat);
  if(filtered.length===0){
    list.innerHTML = '<div class="empty">Sin retos en esta categoría todavía.</div>';
    return;
  }
  filtered.forEach(c=>{
    const done = doneToday.includes(c.id);
    const row = document.createElement("div");
    row.className = "reto";
    const cat = catById(c.cat);
    row.innerHTML = `
      <div class="check ${done?'done':''}" data-id="${c.id}">${done?'✓':''}</div>
      <div class="dot" style="background:${cat.color}"></div>
      <div class="txt ${done?'done':''}">${c.text}</div>
      <div class="del" data-del="${c.id}">✕</div>
    `;
    list.appendChild(row);
  });
  list.querySelectorAll(".check").forEach(el=>{
    el.onclick = ()=> toggleToday(el.dataset.id);
  });
  list.querySelectorAll("[data-del]").forEach(el=>{
    el.onclick = ()=> removeChallenge(el.dataset.del);
  });
}

function toggleToday(id){
  const today = todayISO();
  const arr = data.completions[today] || [];
  data.completions[today] = arr.includes(id) ? arr.filter(x=>x!==id) : [...arr, id];
  saveRetos(); render();
}
function removeChallenge(id){
  data.challenges = data.challenges.filter(c=>c.id!==id);
  for(const d in data.completions) data.completions[d] = data.completions[d].filter(x=>x!==id);
  saveRetos(); render();
}
function addChallenge(){
  const input = document.getElementById("new-reto");
  const text = input.value.trim();
  if(!text) return;
  data.challenges.push({ id: Date.now().toString(), text, cat: activeCat });
  input.value = "";
  saveRetos(); render();
}

function renderStreak(){
  document.getElementById("streak-num").textContent = computeStreak();
  const heat = document.getElementById("heat7");
  heat.innerHTML = "";
  for(let i=6;i>=0;i--){
    const d = new Date(); d.setDate(d.getDate()-i);
    const iso = d.toISOString().slice(0,10);
    const on = (data.completions[iso]||[]).length>0;
    const span = document.createElement("span");
    if(on) span.className="on";
    heat.appendChild(span);
  }
}

function renderSchedule(){
  const table = document.getElementById("sched-table");
  let html = "<thead><tr><th></th>" + DIAS.map(d=>`<th>${d}</th>`).join("") + "</tr></thead><tbody>";
  BLOQUES.forEach(b=>{
    html += `<tr><td class="hour">${b}</td>`;
    DIAS.forEach(d=>{
      const key = d+"-"+b;
      const catId = schedule[key];
      const cat = catId ? catById(catId) : null;
      html += `<td style="position:relative">
        <div class="cell" data-key="${key}" style="background:${cat?cat.color+'26':'rgba(255,255,255,.04)'};color:${cat?cat.color:'transparent'};border-color:${cat?cat.color+'55':'transparent'}">
          ${cat ? cat.name.split(" ")[0] : ""}
        </div>
      </td>`;
    });
    html += "</tr>";
  });
  html += "</tbody>";
  table.innerHTML = html;
  table.querySelectorAll(".cell").forEach(el=>{
    el.onclick = (e)=> openPicker(el, el.dataset.key);
  });
}

function openPicker(anchor, key){
  document.querySelectorAll(".picker").forEach(p=>p.remove());
  const picker = document.createElement("div");
  picker.className = "picker";
  let html = `<button data-clear>Vacío</button>`;
  CATS.forEach(c=>{
    html += `<button data-set="${c.id}" style="color:${c.color}">${c.name}</button>`;
  });
  picker.innerHTML = html;
  anchor.parentElement.appendChild(picker);
  picker.querySelector("[data-clear]").onclick = ()=>{ delete schedule[key]; saveSchedule(); renderSchedule(); };
  picker.querySelectorAll("[data-set]").forEach(b=>{
    b.onclick = ()=>{ schedule[key] = b.dataset.set; saveSchedule(); renderSchedule(); };
  });
  setTimeout(()=>{
    document.addEventListener("click", function close(ev){
      if(!picker.contains(ev.target) && ev.target!==anchor){ picker.remove(); document.removeEventListener("click", close); }
    });
  },0);
}

function renderProgress(){
  const list = document.getElementById("prog-list");
  const totals = {};
  CATS.forEach(c=> totals[c.id]=0);
  Object.values(data.completions).forEach(ids=>{
    ids.forEach(id=>{
      const ch = data.challenges.find(c=>c.id===id);
      if(ch) totals[ch.cat] = (totals[ch.cat]||0)+1;
    });
  });
  const max = Math.max(1, ...Object.values(totals));
  list.innerHTML = "";
  CATS.forEach(c=>{
    const row = document.createElement("div");
    row.className = "prog-row";
    row.innerHTML = `
      <div class="prog-dot" style="background:${c.color}"></div>
      <div class="prog-name">${c.name}</div>
      <div class="bar-bg"><div class="bar-fill" style="width:${(totals[c.id]/max)*100}%;background:${c.color}"></div></div>
      <div class="prog-count">${totals[c.id]}</div>
    `;
    list.appendChild(row);
  });

  const grid = document.getElementById("month-grid");
  grid.innerHTML = "";
  for(let i=27;i>=0;i--){
    const d = new Date(); d.setDate(d.getDate()-i);
    const iso = d.toISOString().slice(0,10);
    const on = (data.completions[iso]||[]).length>0;
    const span = document.createElement("span");
    span.title = iso;
    if(on) span.className="on";
    grid.appendChild(span);
  }
}

function render(){
  renderCats();
  renderRetos();
  renderStreak();
  renderSchedule();
  renderProgress();
  const chipName = document.getElementById("chip-cat-name");
  if(chipName) chipName.textContent = catById(activeCat).name;
  const status = document.getElementById("key-status");
  if(status){
    status.textContent = apiKey
      ? "Key guardada en este navegador. Se envía directo a Google, a nadie más."
      : "Se guarda solo en este navegador (localStorage), nunca se envía a nadie más que a Google. Sácala gratis en aistudio.google.com, sin tarjeta.";
  }
}

document.getElementById("clear-chat").addEventListener("click", ()=>{
  chatHistory = [];
  saveChat();
  renderChat();
});
document.getElementById("save-key").addEventListener("click", ()=>{
  const val = document.getElementById("api-key-input").value.trim();
  if(!val) return;
  apiKey = val;
  try{ localStorage.setItem("gemini-api-key", val); }catch(e){}
  document.getElementById("api-key-input").value = "";
  render();
});

document.querySelectorAll("nav button").forEach(btn=>{
  btn.onclick = ()=>{
    document.querySelectorAll("nav button").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    ["retos","horario","progreso","asistente"].forEach(t=>{
      document.getElementById("tab-"+t).style.display = (t===btn.dataset.tab) ? "block" : "none";
    });
  };
});
document.getElementById("add-reto").onclick = addChallenge;
document.getElementById("new-reto").addEventListener("keydown", e=>{ if(e.key==="Enter") addChallenge(); });

let chatHistory = [];
let voiceEnabled = false;
let spanishVoice = null;

function pickSpanishVoice(){
  const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  spanishVoice = voices.find(v=>v.lang && v.lang.toLowerCase().startsWith("es")) || null;
}
if(window.speechSynthesis){
  pickSpanishVoice();
  window.speechSynthesis.onvoiceschanged = pickSpanishVoice;
}

function speak(text){
  if(!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "es-ES";
  if(spanishVoice) utter.voice = spanishVoice;
  utter.rate = 1;
  window.speechSynthesis.speak(utter);
}

document.getElementById("voice-toggle").addEventListener("click", ()=>{
  voiceEnabled = !voiceEnabled;
  document.getElementById("voice-toggle").textContent = voiceEnabled ? "🔊 Voz: activada" : "🔊 Voz: desactivada";
  document.getElementById("voice-toggle").style.background = voiceEnabled ? "var(--amber)" : "var(--panel-2)";
  document.getElementById("voice-toggle").style.color = voiceEnabled ? "var(--amber-ink)" : "";
  if(!voiceEnabled && window.speechSynthesis) window.speechSynthesis.cancel();
});

function buildContext(){
  const streak = computeStreak();
  const cat = catById(activeCat);
  const retosActivos = data.challenges.filter(c=>c.cat===activeCat).map(c=>c.text);
  const totals = {};
  Object.values(data.completions).forEach(ids=> ids.forEach(id=>{
    const ch = data.challenges.find(c=>c.id===id);
    if(ch) totals[ch.cat] = (totals[ch.cat]||0)+1;
  }));
  const resumen = CATS.map(c=> `${c.name}: ${totals[c.id]||0} retos completados`).join("; ");
  return `Te llamas S.E.R.G.I.O (Sistema de Estudio y Retos con Gestión Inteligente y Organización), el asistente dentro del panel personal de Samuel, estudiante de primer año de Matemáticas y Ciencia de Datos en la Universidad El Bosque, Bogotá. `
    + `No estás limitado solo a ejercicios: también puedes ayudarle con cualquier duda del semestre, organización, o simplemente conversar si lo necesita. `
    + `Racha actual: ${streak} días. Categoría activa ahora mismo: ${cat.name}. `
    + `Retos que ya tiene en esa categoría: ${retosActivos.length ? retosActivos.join(", ") : "ninguno todavía"}. `
    + `Progreso acumulado por materia: ${resumen}. `
    + `Responde en español, corto y directo, en formato de lista cuando propongas ejercicios o retos concretos.`;
}

function saveChat(){
  try{ localStorage.setItem("sergio-chat", JSON.stringify(chatHistory)); }catch(e){}
}

function renderChat(){
  saveChat();
  const log = document.getElementById("chat-log");
  log.innerHTML = "";
  chatHistory.forEach(m=>{
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.alignItems = "flex-end";
    row.style.gap = "6px";
    row.style.alignSelf = m.role==="user" ? "flex-end" : "flex-start";
    const div = document.createElement("div");
    div.className = "msg " + (m.role==="user" ? "msg-user" : "msg-ai");
    div.textContent = m.content;
    if(m.role==="user"){
      row.appendChild(div);
    } else {
      const play = document.createElement("div");
      play.textContent = "🔊";
      play.style.cursor = "pointer";
      play.style.fontSize = "13px";
      play.style.opacity = "0.7";
      play.onclick = ()=> speak(m.content);
      row.appendChild(div);
      row.appendChild(play);
    }
    log.appendChild(row);
  });
  log.scrollTop = log.scrollHeight;
}

async function sendToAssistant(text){
  if(!text.trim()) return;
  if(!apiKey){
    chatHistory.push({role:"user", content:text});
    chatHistory.push({role:"assistant", content:"Todavía no tienes tu Gemini API key guardada. Sácala gratis en aistudio.google.com, pégala arriba y dale a Guardar, luego vuelve a preguntarme."});
    renderChat();
    return;
  }
  chatHistory.push({role:"user", content:text});
  renderChat();
  const log = document.getElementById("chat-log");
  const loadingEl = document.createElement("div");
  loadingEl.className = "msg-loading";
  loadingEl.textContent = "Pensando...";
  log.appendChild(loadingEl);
  log.scrollTop = log.scrollHeight;

  try{
    const geminiContents = chatHistory
      .filter(m=>m.role==="user"||m.role==="assistant")
      .map(m=>({ role: m.role==="assistant" ? "model" : "user", parts: [{ text: m.content }] }));
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=" + encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: buildContext() }] },
          contents: geminiContents
        })
      }
    );
    const dataResp = await response.json();
    if(dataResp.error){
      chatHistory.push({role:"assistant", content:"Error de la API: " + (dataResp.error.message || "revisa que tu key sea correcta.")});
    } else {
      const cand = (dataResp.candidates && dataResp.candidates[0]) || null;
      const textOut = (cand && cand.content && cand.content.parts ? cand.content.parts.map(p=>p.text||"").join("\n") : "").trim()
        || "No pude generar una respuesta, intenta de nuevo.";
      chatHistory.push({role:"assistant", content:textOut});
      if(voiceEnabled) speak(textOut);
    }
  }catch(e){
    chatHistory.push({role:"assistant", content:"Hubo un error al conectar con el asistente. Intenta de nuevo."});
  }
  loadingEl.remove();
  renderChat();
}

document.getElementById("chat-send").onclick = ()=>{
  const input = document.getElementById("chat-input");
  const text = input.value;
  input.value = "";
  sendToAssistant(text);
};
document.getElementById("chat-input").addEventListener("keydown", e=>{
  if(e.key==="Enter"){
    const text = e.target.value;
    e.target.value = "";
    sendToAssistant(text);
  }
});
document.querySelectorAll("[data-suggest]").forEach(chip=>{
  chip.addEventListener("click", ()=>{
    const kind = chip.dataset.suggest;
    const cat = catById(activeCat);
    let prompt = "";
    if(kind==="ejercicios") prompt = `Proponme 3 ejercicios concretos y variados de ${cat.name} que pueda usar como retos diarios.`;
    if(kind==="racha") prompt = "Revisa mi racha y mi progreso, y dime en qué materia me estoy quedando atrás.";
    if(kind==="plan") prompt = "Arma un plan de repaso corto para esta semana basado en mi progreso actual.";
    sendToAssistant(prompt);
  });
});

loadAll();