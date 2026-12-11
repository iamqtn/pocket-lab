const setupNotice = document.getElementById("setupNotice");
const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const loginMessage = document.getElementById("loginMessage");
const saveMessage = document.getElementById("saveMessage");
let db = null, currentFiles = {cover:null, screens:[], rom:null}, cachedGames = [];

function showMessage(el, text, ok=false) { el.textContent = text; el.style.color = ok ? "var(--lavender-grey)" : "var(--punch-red)"; }
function slugify(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
function safeName(name) { return name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9._-]/g,"-"); }
function fileUrl(path) { return db.storage.from("game-assets").getPublicUrl(path).data.publicUrl; }

async function upload(file, folder) {
  const path = `${folder}/${Date.now()}-${safeName(file.name)}`;
  const { error } = await db.storage.from("game-assets").upload(path, file, { upsert:false, cacheControl:"3600" });
  if (error) throw error;
  return fileUrl(path);
}
function getVal(id) { return document.getElementById(id).value.trim(); }
function setVal(id,v) { document.getElementById(id).value = v ?? ""; }

async function refreshGames() {
  const {data,error} = await db.from("games").select("*").order("created_at",{ascending:false});
  if(error) throw error;
  cachedGames = data || [];
  const host = document.getElementById("adminGames");
  host.innerHTML = cachedGames.length ? cachedGames.map(g => `
    <div class="admin-game-row"><img src="${g.cover_url || ''}" alt=""><div class="admin-game-info"><strong>${escapeText(g.title)}</strong><span>${g.published ? "PUBLIÉ" : "BROUILLON"} · ${g.status === "available" ? "Disponible" : "En préparation"}</span></div>
    <div class="admin-game-actions"><button data-edit="${g.id}">Modifier</button><button class="delete" data-delete="${g.id}">Supprimer</button></div></div>`).join("") : "<p>Aucun jeu pour le moment.</p>";
  host.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editGame(b.dataset.edit));
  host.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteGame(b.dataset.delete));
}
function escapeText(s) { return String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

function resetForm() {
  document.getElementById("gameForm").reset();
  setVal("gameId",""); setVal("platform","Nintendo DS / DSi"); setVal("credits","Pocket Lab");
  document.getElementById("published").checked = true;
  document.getElementById("editorTitle").textContent = "Ajouter un jeu";
  document.getElementById("saveBtn").innerHTML = 'Publier le jeu <span>↗</span>';
  document.getElementById("cancelEdit").hidden = true;
  document.getElementById("coverPreview").innerHTML = "";
  document.getElementById("screensPreview").innerHTML = "";
  currentFiles = {cover:null,screens:[],rom:null};
}
function editGame(id) {
  const g = cachedGames.find(x=>x.id===id); if(!g) return;
  setVal("gameId",g.id); setVal("title",g.title); setVal("slug",g.slug); setVal("genre",g.genre);
  setVal("platform",g.platform); setVal("version",g.version); setVal("year",g.year); setVal("status",g.status);
  setVal("controls",g.controls); setVal("description",g.description); setVal("longDescription",g.long_description);
  setVal("credits",g.credits); document.getElementById("published").checked=!!g.published;
  document.getElementById("editorTitle").textContent="Modifier : "+g.title;
  document.getElementById("saveBtn").innerHTML='Enregistrer les modifications <span>↗</span>';
  document.getElementById("cancelEdit").hidden=false;
  document.getElementById("coverPreview").innerHTML=g.cover_url?`<img src="${g.cover_url}" alt="Jaquette actuelle">`:"";
  document.getElementById("screensPreview").textContent=(g.screenshot_urls||[]).length+" capture(s) déjà enregistrée(s). Ajoute de nouveaux fichiers pour les compléter.";
  currentFiles={cover:null,screens:[],rom:null};
  window.scrollTo({top:0,behavior:"smooth"});
}
async function deleteGame(id) {
  const g=cachedGames.find(x=>x.id===id); if(!g || !confirm(`Supprimer « ${g.title} » du catalogue ?`)) return;
  const {error}=await db.from("games").delete().eq("id",id);
  if(error) return alert(error.message);
  await refreshGames();
}
document.getElementById("title").addEventListener("input",e=>{if(!getVal("gameId"))setVal("slug",slugify(e.target.value));});
document.getElementById("coverFile").addEventListener("change",e=>{
  const f=e.target.files[0]; currentFiles.cover=f;
  document.getElementById("coverPreview").innerHTML=f?`<span>${escapeText(f.name)}</span>`:"";
});
document.getElementById("screensFiles").addEventListener("change",e=>{
  currentFiles.screens=[...e.target.files];
  document.getElementById("screensPreview").textContent=currentFiles.screens.map(f=>f.name).join(" · ");
});
document.getElementById("romFile").addEventListener("change",e=>currentFiles.rom=e.target.files[0]||null);
document.getElementById("cancelEdit").onclick=resetForm;

document.getElementById("loginForm").addEventListener("submit",async e=>{
  e.preventDefault(); showMessage(loginMessage,"Connexion...");
  const {error}=await db.auth.signInWithPassword({email:getVal("email"),password:document.getElementById("password").value});
  if(error){showMessage(loginMessage,error.message);return;}
  await showDashboard();
});
async function showDashboard() {
  loginPanel.hidden=true; dashboard.hidden=false;
  try { await refreshGames(); } catch(e) { showMessage(saveMessage,e.message); }
}
document.getElementById("logoutBtn").onclick=async()=>{await db.auth.signOut();dashboard.hidden=true;loginPanel.hidden=false;};
document.getElementById("gameForm").addEventListener("submit",async e=>{
  e.preventDefault(); showMessage(saveMessage,"Publication en cours…");
  const saveBtn=document.getElementById("saveBtn"); saveBtn.disabled=true;
  try {
    const id=getVal("gameId"), slug=getVal("slug");
    let existing=cachedGames.find(g=>g.id===id);
    let coverUrl=existing?.cover_url || "";
    if(currentFiles.cover) coverUrl=await upload(currentFiles.cover,`${slug}/cover`);
    if(!coverUrl) throw new Error("Ajoute une jaquette pour ce jeu.");
    let screenshotUrls=existing?.screenshot_urls || [];
    if(currentFiles.screens.length) {
      const uploaded=await Promise.all(currentFiles.screens.map(f=>upload(f,`${slug}/screenshots`)));
      screenshotUrls=[...screenshotUrls,...uploaded];
    }
    let downloadUrl=existing?.download_url || "";
    if(currentFiles.rom) downloadUrl=await upload(currentFiles.rom,`${slug}/downloads`);
    const payload={
      slug,title:getVal("title"),genre:getVal("genre"),platform:getVal("platform"),
      status:getVal("status"),version:getVal("version"),year:Number(getVal("year"))||new Date().getFullYear(),
      description:getVal("description"),long_description:getVal("longDescription"),
      cover_url:coverUrl,screenshot_urls:screenshotUrls,download_url:downloadUrl,
      controls:getVal("controls"),credits:getVal("credits"),published:document.getElementById("published").checked
    };
    const result=id ? await db.from("games").update(payload).eq("id",id) : await db.from("games").insert(payload);
    if(result.error) throw result.error;
    showMessage(saveMessage,"Jeu enregistré ! Le catalogue public sera mis à jour automatiquement.",true);
    resetForm(); await refreshGames();
  } catch(err) { showMessage(saveMessage,err.message || "Une erreur est survenue."); }
  finally { saveBtn.disabled=false; }
});

(async function init(){
  if(!window.pocketDbConfigured || !window.pocketDbConfigured()) {
    setupNotice.hidden=false; loginPanel.hidden=true; return;
  }
  db=window.pocketDb(); setupNotice.hidden=true; loginPanel.hidden=false;
  const {data:{session}}=await db.auth.getSession();
  if(session) await showDashboard();
})();