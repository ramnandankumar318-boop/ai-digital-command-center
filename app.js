const $ = (id) => document.getElementById(id);
const AGENTS = [
  ["🧠","Main Orchestrator","Plans tasks and routes commands"],
  ["🔎","Research Agent","Research plans and source checklist"],
  ["✍️","Prompt & Script Agent","Prompts, captions and scripts"],
  ["🎬","Video Agent","Storyboard and production checklist"],
  ["🎙️","Audio Agent","Voiceover and audio workflow"],
  ["📱","Social Media Agent","Platform-ready content drafts"],
  ["💻","Coding Agent","Code and app development plans"],
  ["🛡️","Quality Agent","Review and approval checks"]
];
const PLATFORMS = [["▶️","YouTube"],["📸","Instagram"],["f","Facebook"],["🧵","Threads"],["✈️","Telegram"]];
let tasks = JSON.parse(localStorage.getItem("adc_tasks") || "[]");
let approvals = JSON.parse(localStorage.getItem("adc_approvals") || "[]");
let deferredInstall = null;
const save = () => { localStorage.setItem("adc_tasks",JSON.stringify(tasks)); localStorage.setItem("adc_approvals",JSON.stringify(approvals)); render(); };
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function render(){
  $("active-count").textContent=AGENTS.length;
  $("task-count").textContent=tasks.length;
  $("approval-count").textContent=approvals.filter(a=>a.status==="Pending approval").length;
  $("agent-list").innerHTML=AGENTS.map(a=>`<div class="agent"><span class="agent-icon">${a[0]}</span><div><strong>${a[1]}</strong><small class="ready">● Ready · local MVP</small><small>${a[2]}</small></div></div>`).join("");
  $("platform-grid").innerHTML=PLATFORMS.map(p=>`<div class="platform"><div class="p-icon">${p[0]}</div><strong>${p[1]}</strong><small>Not connected</small></div>`).join("");
  $("task-list").innerHTML=tasks.length?tasks.slice().reverse().slice(0,12).map(t=>`<div class="task"><div class="task-head"><strong>${esc(t.title)}</strong><span class="tag">${esc(t.status)}</span></div><p>${esc(t.summary)}</p><small class="muted">${esc(t.agent)} · ${new Date(t.created).toLocaleString()}</small></div>`).join(""):`<div class="empty">No tasks yet. Give your first command above.</div>`;
  const pending=approvals.filter(a=>a.status==="Pending approval");
  $("approval-list").innerHTML=pending.length?pending.map(a=>`<div class="approval"><div class="task-head"><strong>${esc(a.title)}</strong><span class="tag">Draft only</span></div><p>${esc(a.body)}</p><small class="muted">Platforms: ${esc(a.platforms.join(", "))}</small><div class="task-actions"><button class="mini-btn ok" data-approve="${a.id}">Approve draft</button><button class="mini-btn no" data-reject="${a.id}">Reject</button></div></div>`).join(""):`<div class="empty">No content awaiting approval.</div>`;
}
function routeCommand(raw){
  const text=raw.trim(); if(!text) return;
  const lower=text.toLowerCase();
  let agent="Main Orchestrator", title="Command plan", summary="Break this request into steps and return a checked result.";
  if(/research|research|खोज|जानकारी|trending|trend/.test(lower)){agent="Research Agent";title="Research task";summary="Define research question → gather credible sources → compare claims → prepare findings and source links."}
  else if(/script|caption|कहानी|story|episode|स्क्रिप्ट|prompt/.test(lower)){agent="Prompt & Script Agent";title="Writing task";summary="Clarify audience and format → create structured draft → check hook, clarity, originality and language."}
  else if(/video|reel|short|वीडियो/.test(lower)){agent="Video Agent";title="Video production plan";summary="Create concept → script → storyboard → assets → voiceover → edit → subtitles → thumbnail → quality review."}
  else if(/voice|audio|आवाज|बोल/.test(lower)){agent="Audio Agent";title="Audio production task";summary="Prepare narration text → select available voice method → generate audio → review pronunciation and timing."}
  else if(/youtube|instagram|facebook|threads|telegram|publish|पोस्ट|upload/.test(lower)){agent="Social Media Agent";title="Social content preparation";summary="Prepare platform-specific copy and media checklist. No account is connected; no publishing will occur."}
  else if(/code|website|app|html|javascript|coding|वेबसाइट/.test(lower)){agent="Coding Agent";title="Development task";summary="Define requirements → plan files → implement → test → document deployment."}
  const t={id:crypto.randomUUID(),title,summary,agent,status:"Planned",created:Date.now(),input:text};
  tasks.push(t);
  // Create a draft approval item for commands that explicitly request social content or publication.
  if(/youtube|instagram|facebook|threads|telegram|publish|पोस्ट|upload|reel|short/.test(lower)){
    const selected=PLATFORMS.map(p=>p[1]).filter(p=>lower.includes(p.toLowerCase()));
    approvals.push({id:crypto.randomUUID(),title:"Social content draft",body:`Requested: ${text}\n\nThis MVP has created a preparation placeholder, not a finished post. Generate and attach final media/caption before real publishing.`,platforms:selected.length?selected:["Choose platform"],status:"Pending approval",created:Date.now()});
  }
  save(); $("command-input").value="";
  toast(`${agent} received the task. Draft plan created.`);
  speak(`${agent} ko task assign kar diya gaya hai. Abhi local MVP plan create hua hai.`);
}
function speak(text){
  if(!("speechSynthesis" in window)){toast("Speech output not supported in this browser.");return}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="hi-IN";speechSynthesis.speak(u);
}
$("run-command").addEventListener("click",()=>routeCommand($("command-input").value));
$("command-input").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();routeCommand(e.target.value)}});
$("mic-btn").addEventListener("click",()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast("Voice input unavailable. Try Chrome on Android or type your command.");$("voice-note").textContent="This browser does not expose SpeechRecognition. Text commands still work.";return}
  const rec=new SR();rec.lang="hi-IN";rec.interimResults=false;rec.maxAlternatives=1;
  rec.onstart=()=>{$("mic-btn").textContent="⏺";$("voice-note").textContent="Listening… Hindi / Hinglish mein boliye."};
  rec.onresult=e=>{$("command-input").value=e.results[0][0].transcript;$("voice-note").textContent="Voice captured. Press Run command to execute.";};
  rec.onerror=e=>{$("voice-note").textContent="Voice error: "+e.error+". You can type instead.";toast("Microphone / speech recognition error.");};
  rec.onend=()=>{$("mic-btn").textContent="🎙"};
  rec.start();
});
$("speak-help").addEventListener("click",()=>speak(`AI Digital Command Center ready hai. ${tasks.length} tasks saved hain. ${approvals.filter(a=>a.status==="Pending approval").length} approvals pending hain. Publishing connectors abhi connected nahi hain.`));
$("clear-tasks").addEventListener("click",()=>{if(confirm("Clear all local task history?")){tasks=[];save();toast("Task history cleared.")}});
$("approval-list").addEventListener("click",e=>{
  const ok=e.target.dataset.approve, no=e.target.dataset.reject;
  if(ok){const a=approvals.find(x=>x.id===ok);if(a){a.status="Approved draft";save();toast("Draft approved locally. Nothing was published.");}}
  if(no){const a=approvals.find(x=>x.id===no);if(a){a.status="Rejected";save();toast("Draft rejected.");}}
});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("install-btn").classList.remove("hidden")});
$("install-btn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("install-btn").classList.add("hidden")});
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
render();
