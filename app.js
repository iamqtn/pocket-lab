const grid = document.getElementById("gameGrid");
const overlay = document.getElementById("detailOverlay");
const detail = document.getElementById("detailContent");
let activeGame = null;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function ratingsFor(id) {
  const values = JSON.parse(localStorage.getItem("pl-ratings") || "{}");
  return values[id] || [];
}
function averageRating(id) {
  const values = ratingsFor(id);
  return values.length ? (values.reduce((a,b)=>a+b,0)/values.length).toFixed(1) : "—";
}
function renderGames(filter = "all") {
  const visible = GAMES.filter(g => filter === "all" || g.status === filter);
  grid.innerHTML = visible.map((g, i) => `
    <article class="game-card" style="--card-index:${i}">
      <button class="cover-button" data-open="${g.id}" aria-label="Voir ${escapeHTML(g.title)}">
        <img src="${g.cover}" alt="Visuel de ${escapeHTML(g.title)}">
        <span class="cover-arrow">↗</span>
      </button>
      <div class="card-meta"><span>${escapeHTML(g.genre)}</span><span class="game-status ${g.status}">${escapeHTML(g.statusLabel)}</span></div>
      <div class="card-title-row"><h3>${escapeHTML(g.title)}</h3><span class="card-rating">★ ${averageRating(g.id)}</span></div>
      <p>${escapeHTML(g.description)}</p>
      <button class="card-link" data-open="${g.id}">Voir le jeu <span>→</span></button>
    </article>`).join("");
  grid.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => openGame(b.dataset.open)));
}
function openGame(id) {
  activeGame = GAMES.find(g => g.id === id);
  if (!activeGame) return;
  const g = activeGame;
  const comments = JSON.parse(localStorage.getItem("pl-comments") || "{}")[id] || [];
  const ratings = ratingsFor(id);
  detail.innerHTML = `
    <div class="detail-hero"><img src="${g.cover}" alt="Visuel de ${escapeHTML(g.title)}"><div><p class="eyebrow">${escapeHTML(g.genre)}</p><h2 id="detailTitle">${escapeHTML(g.title)}</h2><span class="game-status ${g.status}">${escapeHTML(g.statusLabel)}</span><p class="detail-description">${escapeHTML(g.longDescription)}</p><div class="detail-facts"><span>PLATEFORME<strong>${escapeHTML(g.platform)}</strong></span><span>VERSION<strong>${escapeHTML(g.version)}</strong></span><span>ANNÉE<strong>${escapeHTML(g.year)}</strong></span></div>${g.download && g.download !== "#" ? `<a class="button button-primary download-button" href="${g.download}" download>Télécharger le jeu <span>↓</span></a>` : '<span class="coming-label">Téléchargement bientôt disponible</span>'}</div></div>
    <section class="screens-section"><p class="eyebrow">APERÇUS</p><div class="screens">${g.screenshots.map((s,i)=>`<button class="screen-shot" data-image="${s}" aria-label="Agrandir la capture ${i+1}"><img src="${s}" alt="Capture ${i+1} de ${escapeHTML(g.title)}"></button>`).join("")}</div></section>
    <section class="feedback-section"><div class="feedback-head"><div><p class="eyebrow">AVIS DE LA COMMUNAUTÉ</p><h3>Tu as testé ?</h3></div><div class="average"><strong>${averageRating(id)}</strong><span>★ MOYENNE<br>${ratings.length} NOTE(S)</span></div></div>
      <div class="rating-box"><span>TA NOTE</span><div class="stars" role="group" aria-label="Noter de 1 à 5">${[1,2,3,4,5].map(n=>`<button class="star" data-rating="${n}" aria-label="${n} sur 5">★</button>`).join("")}</div><span class="rating-hint" id="ratingHint">Choisis une note</span></div>
      <form class="comment-form" id="commentForm"><label for="nickname">PSEUDO</label><input id="nickname" maxlength="24" placeholder="Ton pseudo" required><label for="commentText">COMMENTAIRE</label><textarea id="commentText" maxlength="500" rows="3" placeholder="Ton avis sur le jeu..." required></textarea><button class="button button-primary" type="submit">Publier mon avis <span>↗</span></button></form>
      <div class="comments" id="comments">${comments.length ? comments.slice().reverse().map(c=>`<div class="comment"><div><strong>${escapeHTML(c.name)}</strong><span>${escapeHTML(c.date)}</span></div><p>${escapeHTML(c.text)}</p></div>`).join("") : '<p class="empty-comments">Pas encore de commentaire. Lance la conversation !</p>'}</div>
      <p class="local-note">Prototype : notes et commentaires enregistrés uniquement dans ce navigateur. Pour les partager entre visiteurs, il faudra connecter une base de données.</p>
    </section>`;
  overlay.classList.add("open"); overlay.setAttribute("aria-hidden","false"); document.body.classList.add("no-scroll");
  let selected = 0;
  detail.querySelectorAll("[data-rating]").forEach(btn => btn.addEventListener("click", () => {
    selected = Number(btn.dataset.rating);
    detail.querySelectorAll(".star").forEach(s => s.classList.toggle("selected", Number(s.dataset.rating) <= selected));
    document.getElementById("ratingHint").textContent = `${selected} / 5 — merci !`;
  }));
  detail.querySelector("#commentForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("nickname").value.trim();
    const text = document.getElementById("commentText").value.trim();
    if (!selected) { document.getElementById("ratingHint").textContent = "Choisis d'abord une note."; return; }
    const allComments = JSON.parse(localStorage.getItem("pl-comments") || "{}");
    allComments[id] = allComments[id] || [];
    allComments[id].push({name, text, date: new Date().toLocaleDateString("fr-FR")});
    localStorage.setItem("pl-comments", JSON.stringify(allComments));
    const allRatings = JSON.parse(localStorage.getItem("pl-ratings") || "{}");
    allRatings[id] = allRatings[id] || [];
    allRatings[id].push(selected);
    localStorage.setItem("pl-ratings", JSON.stringify(allRatings));
    openGame(id); renderGames(document.querySelector(".filter.active").dataset.filter);
  });
  detail.querySelectorAll("[data-image]").forEach(btn => btn.addEventListener("click", () => {
    const src = btn.dataset.image;
    const lightbox = document.createElement("div");
    lightbox.className = "lightbox";
    lightbox.innerHTML = `<button aria-label="Fermer">×</button><img src="${src}" alt="Capture agrandie">`;
    lightbox.addEventListener("click", () => lightbox.remove());
    document.body.appendChild(lightbox);
  }));
}
function closeGame() { overlay.classList.remove("open"); overlay.setAttribute("aria-hidden","true"); document.body.classList.remove("no-scroll"); }
document.getElementById("closeDetail").addEventListener("click", closeGame);
overlay.addEventListener("click", e => { if (e.target === overlay) closeGame(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeGame(); });
document.querySelectorAll(".filter").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));
  b.classList.add("active"); renderGames(b.dataset.filter);
}));
async function loadRemoteGames() {
  if (!window.pocketDbConfigured || !window.pocketDbConfigured()) {
    renderGames();
    return;
  }
  const db = window.pocketDb();
  const { data, error } = await db.from("games").select("*").eq("published", true).order("created_at", { ascending: false });
  if (error) {
    console.warn("Pocket Lab: impossible de charger le catalogue Supabase", error);
    renderGames();
    return;
  }
  if (data && data.length) {
    const remoteGames = data.map(g => ({
      id: g.slug, title: g.title, genre: g.genre, platform: g.platform,
      status: g.status, statusLabel: g.status === "available" ? "DISPONIBLE" : "EN PRÉPARATION",
      version: g.version || "—", year: g.year || String(new Date().getFullYear()),
      description: g.description || "", longDescription: g.long_description || "",
      cover: g.cover_url, screenshots: g.screenshot_urls || [],
      download: g.download_url || "", controls: g.controls || "", credits: g.credits || "Pocket Lab"
    }));
    const remoteSlugs = new Set(remoteGames.map(g => g.id));
    // Keep the original Flutter Beak demo until it is replaced from the admin panel.
    GAMES = [...remoteGames, ...GAMES.filter(g => g.id !== "project-two" && !remoteSlugs.has(g.id))];
  }
  renderGames();
}
loadRemoteGames();