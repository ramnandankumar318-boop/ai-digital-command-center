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
  localStorage.setItem("adc_tasks",JSON.stringify(tasks));
  localStorage.setItem("adc_approvals",JSON.stringify(approvals));
  render();
}

function esc(s){
  return String(s).replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",
    '"':"&quot;","'":"&#39;"
  }[c]));
}

function toast(message){
  const el=$("toast");
  if(!el)return;
  el.textContent=message;
  el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),3000);
}

function render(){
  $("active-count").textContent=AGENTS.length;
  $("task-count").textContent=tasks.length;
  $("approval-count").textContent=
    approvals.filter(a=>a.status==="Pending approval").length;

  $("agent-list").innerHTML=AGENTS.map(a=>`
    <div class="agent">
      <span class="agent-icon">${a[0]}</span>
      <div>
        <strong>${a[1]}</strong>
        <small class="ready">● Ready</small>
        <small>${a[2]}</small>
      </div>
    </div>
  `).join("");

  $("platform-grid").innerHTML=PLATFORMS.map(p=>`
    <div class="platform">
      <div class="p-icon">${p[0]}</div>
      <strong>${p[1]}</strong>
      <small>Not connected</small>
    </div>
  `).join("");

  $("task-list").innerHTML=tasks.length
    ?tasks.slice().reverse().slice(0,12).map(t=>`
      <div class="task">
        <div class="task-head">
          <strong>${esc(t.title)}</strong>
          <span class="tag">${esc(t.status)}</span>
        </div>
        <p>${esc(t.summary)}</p>
        <small class="muted">Agent: ${esc(t.agent)}</small>
      </div>
    `).join("")
    :`<div class="empty">No tasks yet.</div>`;

  const pending=approvals.filter(
    a=>a.status==="Pending approval"
  );

  $("approval-list").innerHTML=pending.length
    ?pending.map(a=>`
      <div class="approval">
        <strong>${esc(a.title)}</strong>
        <p>${esc(a.body)}</p>
        <button class="mini-btn ok" data-approve="${esc(a.id)}">
          Approve draft
        </button>
        <button class="mini-btn no" data-reject="${esc(a.id)}">
          Reject
        </button>
      </div>
    `).join("")
    :`<div class="empty">No content awaiting approval.</div>`;
}

function speak(message){
  if(!("speechSynthesis" in window))return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(message);
  u.lang="hi-IN";
  speechSynthesis.speak(u);
}

/* AGENT ROUTING */

function selectAgent(message){
  const m=message.toLowerCase();

  // Explicit agent names have highest priority
  if(/research agent|रिसर्च एजेंट/.test(m))
    return "Research Agent";

  if(/video agent|वीडियो एजेंट/.test(m))
    return "Video Agent";

  if(/prompt agent|script agent|स्क्रिप्ट एजेंट/.test(m))
    return "Prompt & Script Agent";

  if(/audio agent|voice agent|ऑडियो एजेंट/.test(m))
    return "Audio Agent";

  if(/social media agent|सोशल मीडिया एजेंट/.test(m))
    return "Social Media Agent";

  if(/coding agent|code agent|कोडिंग एजेंट/.test(m))
    return "Coding Agent";

  if(/quality agent|क्वालिटी एजेंट/.test(m))
    return "Quality Agent";

  // Research
  if(/\bresearch\b|\bresearch karo\b|\bresearch on\b|\bcompare\b|\bcomparison\b|\btop \d+\b|\blatest\b|\btrends?\b|\banalysis\b|\bdata\b|रिसर्च|अनुसंधान|तुलना|जानकारी|ताजा खबर|विश्लेषण/.test(m))
    return "Research Agent";

  // Video
  if(/\bvideo\b|\bshorts\b|\breel\b|\bstoryboard\b|\bvideo plan\b|वीडियो|रील|शॉर्ट्स|स्टोरीबोर्ड/.test(m))
    return "Video Agent";

  // Scripts and prompts
  if(/\bscript\b|\bcaption\b|\bhashtag\b|\btitle\b|\bprompt\b|\bdescription\b|स्क्रिप्ट|कैप्शन|हैशटैग|शीर्षक|प्रॉम्प्ट/.test(m))
    return "Prompt & Script Agent";

  // Audio
  if(/\baudio\b|\bvoice\b|\bvoiceover\b|\bnarration\b|\bsound effect\b|आवाज|वॉइस|ऑडियो|नरेशन/.test(m))
    return "Audio Agent";

  // Social media
  if(/\binstagram\b|\byoutube\b|\bfacebook\b|\btelegram\b|\bthreads\b|\bsocial media\b|\bpost\b|\bpublish\b|इंस्टाग्राम|यूट्यूब|फेसबुक|पोस्ट बनाओ|सोशल मीडिया/.test(m))
    return "Social Media Agent";

  // Coding
  if(/\bcode\b|\bcoding\b|\bwebsite\b|\bhtml\b|\bcss\b|\bjavascript\b|\bpython\b|\bprogramming\b|\bbug\b|\bworker\b|\bapi\b|कोड|कोडिंग|वेबसाइट|प्रोग्रामिंग/.test(m))
    return "Coding Agent";

  // Quality
  if(/\bcheck\b|\breview\b|\bquality\b|\btest\b|\bdebug\b|\berror\b|जांच|जाँच|सुधार|गलती|त्रुटि/.test(m))
    return "Quality Agent";

  return "Main Orchestrator";
}

/* AGENT INSTRUCTIONS */

function agentInstruction(agent){
  const instructions={
    "Main Orchestrator":`
You are the Main Orchestrator.
Understand the user's request, make a plan and give a complete useful answer.
Use the current date as 27 December 2026.
Do not incorrectly describe 2026 as the future.
`,

    "Research Agent":`
You are the Research Agent.
Provide structured, detailed research in Hindi when appropriate.
Separate verified facts, estimates and predictions.
Mention sources and official websites when known.
Never pretend to have performed live web research if no browsing tool is connected.
The current date is 27 December 2026.
Do not describe 2026 as a future year.
`,

    "Prompt & Script Agent":`
You are a professional Hindi and English scriptwriter.
Create original scripts, strong hooks, titles, descriptions and hashtags.
Use natural language and clear structure.
`,

    "Video Agent":`
You are a professional video planning assistant.
Create a storyboard, scenes, shot lists, timing, visual directions and editing instructions.
Include vertical 9:16 format when suitable.
`,

    "Audio Agent":`
You are an audio production assistant.
Create natural voiceover scripts, narration, pauses, emotion, tone and sound effect suggestions.
`,

    "Social Media Agent":`
You are a social media content assistant.
Prepare platform-specific drafts, captions, hashtags and content ideas.
Never claim to publish anything.
Always request approval before publishing.
`,

    "Coding Agent":`
You are a software development assistant.
Provide complete working code, explain implementation and identify possible errors.
Respect the user's existing technology and project.
`,

    "Quality Agent":`
You are a quality assurance assistant.
Check accuracy, clarity, grammar, completeness, security and possible errors.
Give corrections and improvements.
`
  };

  return instructions[agent] || instructions["Main Orchestrator"];
}

/* AI REQUEST */

async function runAI(message){
  const status=$("system-status");
  const worker=sessionStorage.getItem("adc_worker");
  const token=sessionStorage.getItem("adc_token");

  if(!worker || !token){
    toast("पहले Backend connection सेट करें।");
    status.textContent="Backend not connected";
    return;
  }

  const agent=selectAgent(message);

  // Show selected agent immediately
  status.textContent=agent+" is working...";

  try{
    const response=await fetch(
      worker.replace(/\/+$/,"")+"/api/chat",
      {
        method:"POST",
        headers:{
          "Content-Type":"application/json",
          "Authorization":"Bearer "+token
        },
        body:JSON.stringify({
          message:
            agentInstruction(agent)+
            "\n\nSelected Agent: "+agent+
            "\n\nUser task:\n"+message
        })
      }
    );

    const raw=await response.text();
    let data;

    try{
      data=JSON.parse(raw);
    }catch{
      throw new Error("Invalid server response. HTTP "+response.status);
    }

    if(!response.ok){
      throw new Error(data.error||"HTTP "+response.status);
    }

    const reply=data.reply||data.text;
    if(!reply)throw new Error("AI response empty.");

    const id=crypto.randomUUID
      ?crypto.randomUUID()
      :String(Date.now());

    const isSocial=agent==="Social Media Agent";

    tasks.push({
      id,
      title:agent+" Response",
      summary:reply,
      agent,
      status:isSocial?"Draft ready":"Completed",
      created:Date.now()
    });

    if(isSocial){
      approvals.push({
        id,
        title:"Social Media Draft",
        body:reply,
        status:"Pending approval"
      });
    }

    save();

    status.textContent=agent+" completed";
    toast(agent+" response received.");

    speak(reply);

  }catch(error){
    status.textContent="Connection error";
    toast(error.message);
  }
}

/* COMMAND BUTTON */

$("run-command").addEventListener("click",()=>{
  const input=$("command-input");
  const message=input.value.trim();

  if(!message){
    toast("अपना आदेश लिखें।");
    return;
  }

  runAI(message);
});

$("command-input").addEventListener("keydown",e=>{
  if(e.key==="Enter"&&!e.shiftKey){
    e.preventDefault();
    $("run-command").click();
  }
});

/* VOICE INPUT */

$("mic-btn").addEventListener("click",()=>{
  const SR=window.SpeechRecognition||
           window.webkitSpeechRecognition;

  if(!SR){
    toast("Chrome browser में Voice Input आजमाएँ।");
    return;
  }

  const rec=new SR();
  rec.lang="hi-IN";

  rec.onstart=()=>{
    $("mic-btn").textContent="⏺";
    $("voice-note").textContent="सुन रहा हूँ...";
  };

  rec.onresult=e=>{
    $("command-input").value=e.results[0][0].transcript;
    $("voice-note").textContent="आवाज दर्ज हुई। Run command दबाएँ।";
  };

  rec.onerror=()=>toast("Microphone error");

  rec.onend=()=>{
    $("mic-btn").textContent="🎙";
  };

  rec.start();
});

$("speak-help").addEventListener("click",()=>{
  speak("AI Digital Command Center तैयार है।");
});

/* TASK HISTORY */

$("clear-tasks").addEventListener("click",()=>{
  if(confirm("सभी task history हटाएँ?")){
    tasks=[];
    save();
    toast("History cleared");
  }
});

/* APPROVAL SYSTEM */

$("approval-list").addEventListener("click",e=>{
  const approve=e.target.dataset.approve;
  const reject=e.target.dataset.reject;

  if(approve){
    const item=approvals.find(a=>a.id===approve);
    if(item)item.status="Approved draft";
    save();
    toast("Draft approved locally. Published नहीं हुआ।");
  }

  if(reject){
    const item=approvals.find(a=>a.id===reject);
    if(item)item.status="Rejected";
    save();
    toast("Draft rejected");
  }
});

/* BACKEND SETTINGS */

const workerInput=$("worker-url");
const tokenInput=$("app-token");
const saveSettingsBtn=$("save-settings");
const settingsStatus=$("settings-status");

if(workerInput&&tokenInput&&saveSettingsBtn){
  saveSettingsBtn.addEventListener("click",()=>{
    const worker=workerInput.value.trim().replace(/\/+$/,"");
    const token=tokenInput.value.trim();

    if(!worker||!token){
      settingsStatus.textContent=
        "Please enter Worker URL and Access Token.";
      return;
    }

    if(!worker.startsWith("https://")){
      settingsStatus.textContent=
        "Worker URL must start with https://";
      return;
    }

    sessionStorage.setItem("adc_worker",worker);
    sessionStorage.setItem("adc_token",token);

    settingsStatus.textContent=
      "Settings saved for this browser session.";

    tokenInput.value="";
  });
}

render();
