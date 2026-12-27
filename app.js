const $ = id => document.getElementById(id);

const AGENTS = [
  ["🧠","Main Orchestrator","AI command planning"],
  ["🔎","Research Agent","Research and analysis"],
  ["✍️","Prompt & Script Agent","Scripts and prompts"],
  ["🎬","Video Agent","Video planning"],
  ["🎙️","Audio Agent","Voice and audio"],
  ["📱","Social Media Agent","Social content"],
  ["💻","Coding Agent","Development"],
  ["🛡️","Quality Agent","Quality review"]
];

const PLATFORMS = [
  ["▶️","YouTube"],["📸","Instagram"],
  ["f","Facebook"],["🧵","Threads"],["✈️","Telegram"]
];

let tasks = JSON.parse(localStorage.getItem("adc_tasks") || "[]");
let approvals = JSON.parse(localStorage.getItem("adc_approvals") || "[]");

function save(){
  localStorage.setItem("adc_tasks", JSON.stringify(tasks));
  localStorage.setItem("adc_approvals", JSON.stringify(approvals));
  render();
}

function esc(s){
  return String(s).replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",
    '"':"&quot;","'":"&#39;"
  }[c]));
}

function toast(message){
  const el = $("toast");
  if(!el)return;
  el.textContent = message;
  el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),3000);
}

function render(){
  $("active-count").textContent = AGENTS.length;
  $("task-count").textContent = tasks.length;
  $("approval-count").textContent =
    approvals.filter(a=>a.status==="Pending approval").length;

  $("agent-list").innerHTML = AGENTS.map(a=>`
    <div class="agent">
      <span class="agent-icon">${a[0]}</span>
      <div>
        <strong>${a[1]}</strong>
        <small class="ready">● Ready</small>
        <small>${a[2]}</small>
      </div>
    </div>
  `).join("");

  $("platform-grid").innerHTML = PLATFORMS.map(p=>`
    <div class="platform">
      <div class="p-icon">${p[0]}</div>
      <strong>${p[1]}</strong>
      <small>Not connected</small>
    </div>
  `).join("");

  $("task-list").innerHTML = tasks.length
    ? tasks.slice().reverse().slice(0,12).map(t=>`
      <div class="task">
        <div class="task-head">
          <strong>${esc(t.title)}</strong>
          <span class="tag">${esc(t.status)}</span>
        </div>
        <p>${esc(t.summary)}</p>
        <small class="muted">${esc(t.agent)}</small>
      </div>
    `).join("")
    : `<div class="empty">No tasks yet.</div>`;

  const pending = approvals.filter(a=>a.status==="Pending approval");

  $("approval-list").innerHTML = pending.length
    ? pending.map(a=>`
      <div class="approval">
        <strong>${esc(a.title)}</strong>
        <p>${esc(a.body)}</p>
        <button class="mini-btn ok" data-approve="${esc(a.id)}">Approve draft</button>
        <button class="mini-btn no" data-reject="${esc(a.id)}">Reject</button>
      </div>
    `).join("")
    : `<div class="empty">No content awaiting approval.</div>`;
}

function speak(message){
  if(!("speechSynthesis" in window))return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(message);
  u.lang = "hi-IN";
  speechSynthesis.speak(u);
}

function selectAgent(message){
  const m = message.toLowerCase();

  if(/research|research karo|jankari|जानकारी|रिसर्च|तुलना|compare|latest|ताजा खबर/.test(m))
    return "Research Agent";

  if(/video|वीडियो|shorts|reel|रील|storyboard|स्टोरीबोर्ड/.test(m))
    return "Video Agent";

  if(/script|स्क्रिप्ट|title|शीर्षक|caption|कैप्शन|hashtag|हैशटैग|prompt|प्रॉम्प्ट/.test(m))
    return "Prompt & Script Agent";

  if(/voice|audio|आवाज|वॉइस|voiceover|narration|नरेशन/.test(m))
    return "Audio Agent";

  if(/instagram|youtube|facebook|social media|पोस्ट|publish|पोस्ट बनाओ/.test(m))
    return "Social Media Agent";

  if(/code|coding|website|वेबसाइट|html|css|javascript|python|bug|programming/.test(m))
    return "Coding Agent";

  if(/check|review|quality|सुधार|जांच|जाँच|गलती|error/.test(m))
    return "Quality Agent";

  return "Main Orchestrator";
}

function agentInstruction(agent){
  const instructions = {
    "Main Orchestrator":
      "You are the Main Orchestrator. Understand the request, plan it and provide a complete useful answer.",

    "Research Agent":
      "You are a Research Agent. Give structured research, facts, comparisons and clearly mention when live sources are not available. Never invent research.",

    "Prompt & Script Agent":
      "You are a professional Hindi and English scriptwriter. Create engaging original scripts, hooks, titles, descriptions and hashtags.",

    "Video Agent":
      "You are a professional video planning agent. Create scenes, shot lists, visual directions, timing and editing instructions.",

    "Audio Agent":
      "You are an audio production assistant. Create natural voiceover scripts, narration, pauses, tone and sound effect suggestions.",

    "Social Media Agent":
      "You are a social media content assistant. Prepare platform-specific post drafts, captions, hashtags and content ideas. Do not claim to publish anything.",

    "Coding Agent":
      "You are a software development agent. Provide correct code, explain implementation and identify possible errors.",

    "Quality Agent":
      "You are a quality assurance agent. Check accuracy, clarity, grammar, completeness and possible errors."
  };

  return instructions[agent] || instructions["Main Orchestrator"];
}

async function runAI(message){
  const status = $("system-status");
  const worker = sessionStorage.getItem("adc_worker");
  const token = sessionStorage.getItem("adc_token");

  if(!worker || !token){
    toast("पहले Backend connection सेट करें।");
    status.textContent = "Backend not connected";
    return;
  }

  const agent = selectAgent(message);
  status.textContent = agent + " is working...";

  try{
    const response = await fetch(
      worker.replace(/\/+$/,"") + "/api/chat",
      {
        method:"POST",
        headers:{
          "Content-Type":"application/json",
          "Authorization":"Bearer " + token
        },
        body:JSON.stringify({
          message: agentInstruction(agent) +
            "\n\nUser task:\n" + message
        })
      }
    );

    const raw = await response.text();
    let data;

    try{
      data = JSON.parse(raw);
    }catch{
      throw new Error("Invalid server response. HTTP " + response.status);
    }

    if(!response.ok){
      throw new Error(data.error || "HTTP " + response.status);
    }

    const reply = data.reply || data.text;
    if(!reply) throw new Error("AI response empty.");

    const id = crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now());

    const isSocial = agent === "Social Media Agent";

    tasks.push({
      id,
      title: agent + " Response",
      summary: reply,
      agent,
      status: isSocial ? "Draft ready" : "Completed",
      created: Date.now()
    });

    if(isSocial){
      approvals.push({
        id,
        title: "Social Media Draft",
        body: reply,
        status: "Pending approval"
      });
    }

    save();

    status.textContent = agent + " completed";
    toast(agent + " response received.");

    speak(reply);

  }catch(error){
    status.textContent = "Connection error";
    toast(error.message);
  }
}

$("run-command").addEventListener("click",()=>{
  const input = $("command-input");
  const message = input.value.trim();

  if(!message){
    toast("अपना आदेश लिखें।");
    return;
  }

  runAI(message);
});

$("command-input").addEventListener("keydown",e=>{
  if(e.key === "Enter" && !e.shiftKey){
    e.preventDefault();
    $("run-command").click();
  }
});

$("mic-btn").addEventListener("click",()=>{
  const SR = window.SpeechRecognition ||
             window.webkitSpeechRecognition;

  if(!SR){
    toast("Chrome browser में Voice Input आजमाएँ।");
    return;
  }

  const rec = new SR();
  rec.lang = "hi-IN";

  rec.onstart = ()=>{
    $("mic-btn").textContent = "⏺";
    $("voice-note").textContent = "सुन रहा हूँ...";
  };

  rec.onresult = e=>{
    $("command-input").value = e.results[0][0].transcript;
    $("voice-note").textContent = "आवाज दर्ज हुई। Run command दबाएँ।";
  };

  rec.onerror = ()=>toast("Microphone error");

  rec.onend = ()=>{
    $("mic-btn").textContent = "🎙";
  };

  rec.start();
});

$("speak-help").addEventListener("click",()=>{
  speak("AI Digital Command Center तैयार है।");
});

$("clear-tasks").addEventListener("click",()=>{
  if(confirm("सभी task history हटाएँ?")){
    tasks = [];
    save();
    toast("History cleared");
  }
});

$("approval-list").addEventListener("click",e=>{
  const approve = e.target.dataset.approve;
  const reject = e.target.dataset.reject;

  if(approve){
    const item = approvals.find(a=>a.id===approve);
    if(item) item.status = "Approved draft";
    save();
    toast("Draft approved locally. Published नहीं हुआ।");
  }

  if(reject){
    const item = approvals.find(a=>a.id===reject);
    if(item) item.status = "Rejected";
    save();
    toast("Draft rejected");
  }
});

const workerInput = $("worker-url");
const tokenInput = $("app-token");
const saveSettingsBtn = $("save-settings");
const settingsStatus = $("settings-status");

if(workerInput && tokenInput && saveSettingsBtn){
  saveSettingsBtn.addEventListener("click",()=>{
    const worker = workerInput.value.trim().replace(/\/+$/,"");
    const token = tokenInput.value.trim();

    if(!worker || !token){
      settingsStatus.textContent =
        "Please enter Worker URL and Access Token.";
      return;
    }

    if(!worker.startsWith("https://")){
      settingsStatus.textContent =
        "Worker URL must start with https://";
      return;
    }

    sessionStorage.setItem("adc_worker",worker);
    sessionStorage.setItem("adc_token",token);

    settingsStatus.textContent =
      "Settings saved for this browser session.";

    tokenInput.value = "";
  });
}

render();
