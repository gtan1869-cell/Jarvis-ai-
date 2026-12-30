const SUPABASE_URL = "https://xggyqozabeloavhbzazj.supabase.co";
const SUPABASE_KEY = "sb_publishable_YrOy9RecAnJEvLUbHma4dA_cjk-zmSP";
const ADMIN_EMAIL = "gtan1869@gmail.com";
const API_URL = "https://jarvis-ai-backbend.onrender.com/command";

const supabaseClient = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce" 
      }
    })
  : null;

let currentUser = null;
let currentRole = "free";
let busy = false;
let recognition = null;
let lastAnswer = "";
let conversationHistory = [];
let conversationUserId = null;

const $ = id => document.getElementById(id);

function showOnly(section){
 ["loginSection","dashboard","adminPanel","inside","instagramPanel"].forEach(id=>{
  $(id).style.display = id === section ? "block" : "none";
 });
}


const JARVIS_OAUTH_REDIRECT = "com.jarvis.assistant://auth/callback";
let lastHandledOAuthUrl = "";
let jarvisOAuthCompleted = false;

function jarvisIsNative() {
 return !!(window.Capacitor &&
   typeof window.Capacitor.isNativePlatform === "function" &&
   window.Capacitor.isNativePlatform());
}

async function startJarvisOAuth(provider, buttonId) {
 const btn = $(buttonId);
 const msg = $("loginMessage");

 btn.disabled = true;
 jarvisOAuthCompleted = false;
 msg.innerText = "Connecting to " + provider + "...";

 try {
  if (!supabaseClient) {
   throw new Error("Supabase client not initialized.");
  }

  const native = jarvisIsNative();

  const { data, error } = await supabaseClient.auth.signInWithOAuth({
   provider: provider.toLowerCase(),
   options: {
    redirectTo: native ? JARVIS_OAUTH_REDIRECT : window.location.origin,
    skipBrowserRedirect: native
   }
  });

  if (error) throw error;
  if (!data || !data.url) {
   throw new Error("OAuth login URL was not generated.");
  }

  if (native) {
   const browser = window.Capacitor.Plugins?.Browser;
   if (!browser) throw new Error("Capacitor Browser plugin unavailable.");
   await browser.open({ url: data.url });
  }
 } catch (error) {
  console.error(provider + " login failed:", error);
  msg.innerText = provider + " login error: " + error.message;
  btn.disabled = false;
 }
}

async function loginWithGoogle() {
 await startJarvisOAuth("Google", "googleLoginBtn");
}

async function loginWithGitHub() {
 await startJarvisOAuth("GitHub", "loginBtn");
}

async function handleJarvisOAuthRedirect(callbackUrl) {
 if (!callbackUrl ||
     !callbackUrl.startsWith(JARVIS_OAUTH_REDIRECT)) return;

 if (lastHandledOAuthUrl === callbackUrl) return;
 lastHandledOAuthUrl = callbackUrl;

 const msg = $("loginMessage");

 try {
  const callback = new URL(callbackUrl);
  const oauthError = callback.searchParams.get("error_description") ||
                     callback.searchParams.get("error");

  if (oauthError) throw new Error(oauthError);

  const code = callback.searchParams.get("code");
  if (!code) throw new Error("OAuth authorization code missing.");

  msg.innerText = "Verifying login with Supabase...";

  const { data, error } =
   await supabaseClient.auth.exchangeCodeForSession(code);

  if (error) throw error;

  if (!data.session?.user) {
   throw new Error("Login session was not created.");
  }

  jarvisOAuthCompleted = true;

  try {
   await window.Capacitor.Plugins.Browser.close();
  } catch (_) {}

  msg.innerText = "Login successful. Loading JARVIS...";
 } catch (error) {
  console.error("OAuth callback failed:", error);
  msg.innerText = "Login failed: " + error.message;
  $("loginBtn").disabled = false;
  $("googleLoginBtn").disabled = false;
  lastHandledOAuthUrl = "";
 }
}

function setupJarvisOAuthReturn() {
 if (!jarvisIsNative()) return;

 const app = window.Capacitor.Plugins?.App;
 if (!app) {
  console.error("Capacitor App plugin unavailable.");
  return;
 }

 app.addListener("appUrlOpen", event => {
  handleJarvisOAuthRedirect(event.url);
 });

 const browser = window.Capacitor.Plugins?.Browser;
 if (browser) {
  browser.addListener("browserFinished", () => {
   if (!jarvisOAuthCompleted) {
    $("loginBtn").disabled = false;
    $("googleLoginBtn").disabled = false;
    $("loginMessage").innerText =
     "Login cancelled. You can try again.";
   }
  });
 }

 app.getLaunchUrl().then(result => {
  if (result?.url) handleJarvisOAuthRedirect(result.url);
 }).catch(error => {
  console.error("Unable to read launch URL:", error);
 });
}

setupJarvisOAuthReturn();

async function loadProfile(user){
 if(conversationUserId !== user.id){
  conversationHistory = [];
  conversationUserId = user.id;
  if($("history")) $("history").innerHTML = "";
 }
 currentUser = user;
 $("loginMessage").innerText = "Loading your account...";

 let profile = null;
 let profileError = null;

 // Trigger ko profile create karne ka thoda samay dete hain.
 for(let attempt=0;attempt<4;attempt++){
  const result = await supabaseClient
   .from("profiles")
   .select("display_name, role")
   .eq("id",user.id)
   .maybeSingle();

  profile = result.data;
  profileError = result.error;

  if(profile || profileError) break;
  await new Promise(resolve=>setTimeout(resolve,1000));
 }

 if(profileError){
  $("loginMessage").innerText = "Profile error: " + profileError.message;
  showOnly("loginSection");
  return;
 }

 if(!profile){
  $("loginMessage").innerText =
   "Profile nahi mila. Supabase profiles trigger check karein.";
  showOnly("loginSection");
  return;
 }

 currentRole = profile.role || "free";

 // Admin ke liye email aur database role dono verify honge.
 const isAdmin =
  user.email &&
  user.email.toLowerCase() === ADMIN_EMAIL &&
  currentRole === "admin";

 $("userEmail").innerText = user.email || "GitHub account";
 $("userRole").innerText = isAdmin ? "ADMIN" : "FREE";
 $("adminEmail").innerText = user.email || "";

 $("adminBtn").style.display = isAdmin ? "inline-block" : "none";
 showOnly("dashboard");
}

async function logout(){
 stopVoice();
 await supabaseClient.auth.signOut();
 conversationHistory = [];
 conversationUserId = null;
 currentUser = null;
 currentRole = "free";
 showOnly("loginSection");
 $("loginMessage").innerText = "You are logged out.";
}

function showInstagram(){
 if(!currentUser) return;
 showOnly("instagramPanel");
}

function openPage(){
 if(!currentUser) return;
 showOnly("inside");
 $("status").innerText = "● SYSTEM ONLINE";
 const splash = $("jarvisStartupLoader");
 if(splash){
  splash.classList.remove("is-hidden");
  splash.style.display = "flex";
  const label = splash.querySelector(".jarvis-status");
  if(label) label.textContent = "INITIALIZING JARVIS...";
  window.clearTimeout(window.jarvisStartupTimer);
  window.jarvisStartupTimer = window.setTimeout(()=>{
   splash.classList.add("is-hidden");
   window.setTimeout(()=>{ splash.style.display = "none"; }, 750);
  }, 1900);
 }
 window.setTimeout(()=>$("command").focus(), 2100);
}

async function showAdmin(){
 if(!currentUser || currentRole !== "admin" ||
    currentUser.email.toLowerCase() !== ADMIN_EMAIL){
  alert("Admin access denied.");
  return;
 }
 showOnly("adminPanel");
 $("adminEmail").innerText = currentUser.email;
 await loadAdminUsers();
}

async function loadAdminUsers(){
 if(!currentUser || currentRole !== "admin" ||
    currentUser.email.toLowerCase() !== ADMIN_EMAIL){
  $("adminStatus").innerText = "Admin access denied.";
  return;
 }

 $("adminStatus").innerText = "Loading users...";
 $("usersTable").innerHTML =
  '<tr><td colspan="3" style="padding:12px">Loading...</td></tr>';

 try{
  const {data,error} = await supabaseClient.rpc("admin_list_users");

  if(error) throw error;

  const users = data || [];
  const total = users.length;
  const free = users.filter(u => (u.role || "free") === "free").length;
  const admins = users.filter(u => u.role === "admin").length;

  $("totalUsers").innerText = total;
  $("freeUsers").innerText = free;
  $("adminUsers").innerText = admins;

  const table = $("usersTable");
  table.innerHTML = "";

  if(total === 0){
   const row = document.createElement("tr");
   const cell = document.createElement("td");
   cell.colSpan = 3;
   cell.style.padding = "12px";
   cell.innerText = "No registered users found.";
   row.appendChild(cell);
   table.appendChild(row);
  }

  users.forEach(user => {
   const row = document.createElement("tr");
   row.style.borderBottom = "1px solid #183a55";

   const email = document.createElement("td");
   email.style.padding = "10px";
   email.style.overflowWrap = "anywhere";
   email.innerText = user.email || "No email";

   const role = document.createElement("td");
   role.style.padding = "10px";
   role.innerText = (user.role || "free").toUpperCase();

   const joined = document.createElement("td");
   joined.style.padding = "10px";
   joined.innerText = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-IN")
    : "-";

   row.append(email, role, joined);
   table.appendChild(row);
  });

  $("adminStatus").innerText = "Dashboard updated successfully.";
 }catch(error){
  $("adminStatus").innerText = "Error: " + error.message;
  $("usersTable").innerHTML =
   '<tr><td colspan="3" style="padding:12px">Could not load users.</td></tr>';
 }
}

function backDashboard(){
 stopVoice();
 if(currentUser) showOnly("dashboard");
}

function showToast(message){$("toast").innerText=message}

function addHistory(question,answer){
 const history=$("history");

 const user=document.createElement("div");
 user.className="message user-message";
 user.innerText="Sir: "+question;

 const reply=document.createElement("div");
 reply.className="cat-reply";

 const avatar=document.createElement("div");
 avatar.className="cat-icon";
 avatar.innerText="🐱";

 const jarvis=document.createElement("div");
 jarvis.className="message jarvis-message";
 jarvis.innerText="JARVIS: "+answer;

 reply.append(avatar,jarvis);
 history.append(user,reply);
 history.scrollTop=history.scrollHeight;
}

async function send(){
 const input=$("command");
 const command=input.value.trim();
 if(!command || busy || !currentUser) return;

 busy=true;
 $("sendBtn").disabled=true;
 $("loader").style.display="block";
 $("catStage").classList.add("thinking");
 $("catStatus").innerText="Sir, main soch raha hoon...";
 $("answer").innerText="JARVIS is processing your request...";
 showToast("");

 try{
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),60000);
  let response;

  try{
   response=await fetch(API_URL,{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({command, history:conversationHistory.slice(-12)}),
    signal:controller.signal
   });
  }finally{clearTimeout(timeout)}

  if(!response.ok) throw new Error("Server error: "+response.status);
  const data=await response.json();
  if(!data.response) throw new Error("Empty response received");

  lastAnswer=String(data.response);
  $("answer").innerText=lastAnswer;

  conversationHistory.push(
   {role:"user",content:command},
   {role:"assistant",content:lastAnswer}
  );
  conversationHistory=conversationHistory.slice(-12);

  addHistory(command,lastAnswer);
  input.value="";
 }catch(error){
  $("answer").innerText=error.name==="AbortError"
   ?"Request timed out. Sir, dobara try karein."
   :"Connection error: "+error.message;
 }finally{
  busy=false;
  $("sendBtn").disabled=false;
  $("loader").style.display="none";
 }
}

function startVoice(){
 const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SpeechRecognition){showToast("Voice recognition is not supported.");return}
 stopVoice();
 recognition=new SpeechRecognition();
 recognition.lang="hi-IN";
 recognition.continuous=false;
 recognition.interimResults=false;
 recognition.onstart=()=>showToast("Listening... Sir, boliye.");
 recognition.onresult=event=>{
  $("command").value=event.results[0][0].transcript;
  showToast("Voice received.");
  send();
 };
 recognition.onerror=event=>showToast("Voice error: "+event.error);
 recognition.onend=()=>{recognition=null};
 try{recognition.start()}catch(error){showToast("Microphone start nahi ho paya.")}
}

function stopVoice(){
 if(recognition){recognition.stop();recognition=null}
 if("speechSynthesis" in window)speechSynthesis.cancel();
}

function speakAnswer(){
 if(!lastAnswer){showToast("Abhi koi jawab available nahi hai.");return}
 if(!("speechSynthesis" in window)){showToast("Speech output supported nahi hai.");return}
 speechSynthesis.cancel();
 const speech=new SpeechSynthesisUtterance(lastAnswer);
 speech.lang="hi-IN";
 speech.rate=1;
 speech.pitch=1;
 speechSynthesis.speak(speech);
 showToast("JARVIS is speaking...");
}

function newChat(){
 conversationHistory=[];
 $("history").innerHTML="";
 $("command").value="";
 $("answer").innerText="Namaste sir! Nayi conversation shuru karein.";
 lastAnswer="";
 showToast("New chat started.");
}

$("command").addEventListener("keydown",event=>{
 if(event.key==="Enter"){event.preventDefault();send()}
});

// Restore existing login after refresh and handle OAuth return.
async function initialize(){
 if (!supabaseClient) {
  $("loginMessage").innerText = "Supabase could not load. Check internet connection.";
  return;
 }
 const {data,error}=await supabaseClient.auth.getSession();
 if(error){
  $("loginMessage").innerText=error.message;
  return;
 }
 if(data.session?.user){
  await loadProfile(data.session.user);
 }else{
  showOnly("loginSection");
 }
}

if (supabaseClient) {
supabaseClient.auth.onAuthStateChange((event,session)=>{
 if(event==="SIGNED_IN" && session?.user){
  setTimeout(()=>loadProfile(session.user),0);
 }
 if(event==="SIGNED_OUT"){
  currentUser=null;
  currentRole="free";
  showOnly("loginSection");
 }
});
}
initialize();
