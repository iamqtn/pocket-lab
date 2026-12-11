const grid = document.getElementById("gameGrid");
const overlay = document.getElementById("detailOverlay");
const detail = document.getElementById("detailContent");
let activeGame = null;
const feedbackCache = new Map();
const dbReady = () => window.pocketDbConfigured && window.pocketDbConfigured();
const db = () => dbReady() ? window.pocketDb() : null;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function localRatingsFor(id) {
  const values = JSON.parse(localStorage.getItem("pl-ratings") || "{}");
  return values[id] || [];
}
function ratingsFor(id) {
  if (dbReady()) return (feedbackCache.get(id) || []).map(x => x.rating);
  return localRatingsFor(id);
}
function averageRating(id) {
  const values = ratingsFor(id);
  return values.length ? (values.reduce((a,b)=>a+b,0)/values.length).toFixed(1) : "â€”";
}
async function loadFeedback(id) {
  if (!dbReady()) return null;
  const { data, error } = await db().from("game_feedback")
    .select("id, game_slug, nickname, comment, rating, created_at")
    .eq("game_slug", id).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  feedbackCache.set(id, data || []);
  return data || [];
}
function renderGames(filter = "all") {
  const visible = GAMES.filter(g => filter === "all" || g.status === filter);
  grid.innerHTML = visible.map((g, i) => `
    <article class="game-card" style="--card-index:${i}">
      <button class="cover-button" data-open="${escapeHTML(g.id)}" aria-label="Voir ${escapeHTML(g.title)}">
        <img src="${escapeHTML(g.cover)}" alt="Visuel de ${escapeHTML(g.title)}">
        <span class="cover-arrow">â†—</span>
      </button>
      <div class="card-meta"><span>${escapeHTML(g.genre)}</span><span class="game-status ${escapeHTML(g.status)}">${escapeHTML(g.statusLabel)}</span></div>
      <div class="card-title-row"><h3>${escapeHTML(g.title)}</h3><span class="card-rating">â˜… ${averageRating(g.id)}</span></div>
      <p>${escapeHTML(g.description)}</p>
      <button class="card-link" data-open="${escapeHTML(g.id)}">Voir le jeu <span>â†’</span></button>
    </article>`).join("");
  grid.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => openGame(b.dataset.open)));
}
function renderFeedback(comments) {
  return comments.length ? comments.map(c => `
    <div class="comment"><div><strong>${escapeHTML(c.nickname || c.name)}</strong><span>${new Date(c.created_at || Date.now()).toLocaleDateString("fr-FR")}</span></div>
    <p>${escapeHTML(c.comment || c.text)}</p><span class="comment-rating">${"â˜…".repeat(Number(c.rating)||0)}</span></div>`).join("")
    : '<p class="empty-comments">Pas encore de commentaire. Lance la conversation !</p>';
}
async function openGame(id) {
  activeGame = GAMES.find(g => g.id === id);
  if (!activeGame) return;
  const g = activeGame;
  let comments = [];
  let feedbackError = "";
  if (dbReady()) {
    try { comments = await loadFeedback(id); }
    catch (e) { feedbackError = e.message || "Impossible de charger les avis."; }
  } else {
    comments = (JSON.parse(localStorage.getItem("pl-comments") || "{}")[id] || []).slice().reverse();
  }
  const ratings = ratingsFor(id);
  detail.innerHTML = `
    <div class="detail-hero"><img src="${escapeHTML(g.cover)}" alt="Visuel de ${escapeHTML(g.title)}"><div><p class="eyebrow">${escapeHTML(g.genre)}</p><h2 id="detailTitle">${escapeHTML(g.title)}</h2><span class="game-status ${escapeHTML(g.status)}">${escapeHTML(g.statusLabel)}</span><p class="detail-description">${escapeHTML(g.longDescription)}</p><div class="detail-facts"><span>PLATEFORME<strong>${escapeHTML(g.platform)}</strong></span><span>VERSION<strong>${escapeHTML(g.version)}</strong></span><span>ANNÃ‰E<strong>${escapeHTML(g.year)}</strong></span></div>${g.download && g.download !== "#" ? `<a class="button button-primary download-button" href="${escapeHTML(g.download)}" download>TÃ©lÃ©charger le jeu <span>â†“</span></a>` : '<span class="coming-label">TÃ©lÃ©chargement bientÃ´t disponible</span>'}</div></div>
    <section class="screens-section"><p class="eyebrow">APERÃ‡US</p><div class="screens">${(g.screenshots || []).map((s,i)=>`<button class="screen-shot" data-image="${escapeHTML(s)}" aria-label="Agrandir la capture ${i+1}"><img src="${escapeHTML(s)}" alt="Capture ${i+1} de ${escapeHTML(g.title)}"></button>`).join("")}</div></section>
    <section class="feedback-section"><div class="feedback-head"><div><p class="eyebrow">AVIS DE LA COMMUNAUTÃ‰</p><h3>Tu as testÃ© ?</h3></div><div class="average"><strong>${averageRating(id)}</strong><span>â˜… MOYENNE<br>${ratings.length} NOTE(S)</span></div></div>
      <div class="rating-box"><span>TA NOTE</span><div class="stars" role="group" aria-label="Noter de 1 Ã  5">${[1,2,3,4,5].map(n=>`<button class="star" data-rating="${n}" aria-label="${n} sur 5">â˜…</button>`).join("")}</div><span class="rating-hint" id="ratingHint">Choisis une note</span></div>
      <form class="comment-form" id="commentForm"><label for="nickname">PSEUDO</label><input id="nickname" maxlength="24" minlength="2" placeholder="Ton pseudo" required><label for="commentText">COMMENTAIRE</label><textarea id="commentText" maxlength="500" minlength="3" rows="3" placeholder="Ton avis sur le jeu..." required></textarea><button class="button button-primary" type="submit">Publier mon avis <span>â†—</span></button></form>
      <div class="comments" id="comments">${feedbackError ? `<p class="empty-comments">${escapeHTML(feedbackError)}</p>` : renderFeedback(comments)}</div>
      ${dbReady() ? '<p class="local-note">Les avis sont partagÃ©s entre les visiteurs grÃ¢ce Ã  Supabase. Merci de rester respectueux.</p>' : '<p class="local-note">Mode local : configure Supabase pour partager les notes et commentaires entre visiteurs.</p>'}
    </section>`;
  overlay.classList.add("open"); overlay.setAttribute("aria-hidden","false"); document.body.classList.add("no-scroll");
  let selected = 0;
  detail.querySelectorAll("[data-rating]").forEach(btn => btn.addEventListener("click", () => {
    selected = Number(btn.dataset.rating);
    detail.querySelectorAll(".star").forEach(s => s.classList.toggle("selected", Number(s.dataset.rating) <= selected));
    document.getElementById("ratingHint").textContent = `${selected} / 5 â€” merci !`;
  }));
  detail.querySelector("#commentForm").addEventListener("submit", async e => {
    e.preventDefault();
    const name = document.getElementById("nickname").value.trim();
    const text = document.getElementById("commentText").value.trim();
    const hint = document.getElementById("ratingHint");
    const submit = e.currentTarget.querySelector('button[type="submit"]');
    if (!selected) { hint.textContent = "Choisis d'abord une note."; return; }
    if (name.length < 2 || text.length < 3) { hint.textContent = "Pseudo ou commentaire trop court."; return; }
    submit.disabled = true;
    hint.textContent = "Publication en coursâ€¦";
    try {
      if (dbReady()) {
        const { error } = await db().from("game_feedback").insert({
          game_slug: id, nickname: name, comment: text, rating: selected
        });
        if (error) throw error;
        await loadFeedback(id);
      } else {
        const allComments = JSON.parse(localStorage.getItem("pl-comments") || "{}");
        allComments[id] = allComments[id] || [];
        allComments[id].push({name, text, date: new Date().toLocaleDateString("fr-FR")});
        localStorage.setItem("pl-comments", JSON.stringify(allComments));
        const allRatings = JSON.parse(localStorage.getItem("pl-ratings") || "{}");
        allRatings[id] = allRatings[id] || [];
        allRatings[id].push(selected);
        localStorage.setItem("pl-ratings", JSON.stringify(allRatings));
      }
      await openGame(id);
      renderGames(document.querySelector(".filter.active").dataset.filter);
    } catch (err) {
      hint.textContent = err.message || "Impossible de publier l'avis.";
      submit.disabled = false;
    }
  });
  detail.querySelectorAll("[data-image]").forEach(btn => btn.addEventListener("click", () => {
    const src = btn.dataset.image;
    const lightbox = document.createElement("div");
    lightbox.className = "lightbox";
    lightbox.innerHTML = `<button aria-label="Fermer">Ã—</button><img src="${src}" alt="Capture agrandie">`;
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
  if (!dbReady()) { renderGames(); return; }
  const { data, error } = await db().from("games").select("*").eq("published", true).order("created_at", { ascending: false });
  if (error) { console.warn("Pocket Lab: impossible de charger le catalogue Supabase", error); renderGames(); return; }
  if (data && data.length) {
    const remoteGames = data.map(g => ({
      id: g.slug, title: g.title, genre: g.genre, platform: g.platform,
      status: g.status, statusLabel: g.status === "available" ? "DISPONIBLE" : "EN PRÃ‰PARATION",
      version: g.version || "â€”", year: g.year || String(new Date().getFullYear()),
      description: g.description || "", longDescription: g.long_description || "",
      cover: g.cover_url, screenshots: g.screenshot_urls || [],
      download: g.download_url || "", controls: g.controls || "", credits: g.credits || "Pocket Lab"
    }));
    const remoteSlugs = new Set(remoteGames.map(g => g.id));
    GAMES = [...remoteGames, ...GAMES.filter(g => g.id !== "project-two" && !remoteSlugs.has(g.id))];
  }
  renderGames();
}
loadRemoteGames();
