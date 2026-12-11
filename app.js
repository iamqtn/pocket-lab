
const grid = document.getElementById("gameGrid");
const overlay = document.getElementById("detailOverlay");
const detail = document.getElementById("detailContent");

let activeGame = null;
let currentFilter = "all";
let selectedRating = 0;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function dbReady() {
  return typeof window.pocketDbConfigured === "function"
    && window.pocketDbConfigured();
}

function getDb() {
  return dbReady() ? window.pocketDb() : null;
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("fr-FR");
}

function renderGames(filter = currentFilter) {
  currentFilter = filter;

  const visible = GAMES.filter(game =>
    filter === "all" || game.status === filter
  );

  grid.innerHTML = visible.map((game, index) => `
    <article class="game-card" style="--card-index:${index}">
      <button class="cover-button"
        data-open="${escapeHTML(game.id)}"
        aria-label="Voir ${escapeHTML(game.title)}">
        <img src="${escapeHTML(game.cover)}"
          alt="Visuel de ${escapeHTML(game.title)}">
        <span class="cover-arrow">↗</span>
      </button>

      <div class="card-meta">
        <span>${escapeHTML(game.genre)}</span>
        <span class="game-status ${escapeHTML(game.status)}">
          ${escapeHTML(game.statusLabel)}
        </span>
      </div>

      <div class="card-title-row">
        <h3>${escapeHTML(game.title)}</h3>
        <span class="card-rating">★ —</span>
      </div>

      <p>${escapeHTML(game.description)}</p>

      <button class="card-link" data-open="${escapeHTML(game.id)}">
        Voir le jeu <span>→</span>
      </button>
    </article>
  `).join("");

  grid.querySelectorAll("[data-open]").forEach(button => {
    button.addEventListener("click", () => openGame(button.dataset.open));
  });

  loadAllGameAverages();
}

async function getFeedback(gameSlug) {
  const db = getDb();

  if (!db) {
    return { data: [], error: new Error("Supabase non configuré") };
  }

  return await db
    .from("game_feedback")
    .select("id, nickname, comment, rating, created_at")
    .eq("game_slug", gameSlug)
    .order("created_at", { ascending: false });
}

async function loadAllGameAverages() {
  const db = getDb();
  if (!db) return;

  const { data, error } = await db
    .from("game_feedback")
    .select("game_slug, rating");

  if (error) {
    console.error("Erreur de chargement des notes :", error);
    return;
  }

  const averages = {};

  (data || []).forEach(item => {
    if (!averages[item.game_slug]) {
      averages[item.game_slug] = [];
    }
    averages[item.game_slug].push(item.rating);
  });

  document.querySelectorAll(".game-card").forEach(card => {
    const button = card.querySelector("[data-open]");
    if (!button) return;

    const slug = button.dataset.open;
    const values = averages[slug] || [];
    const average = values.length
      ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
      : "—";

    const rating = card.querySelector(".card-rating");
    if (rating) rating.textContent = `★ ${average}`;
  });
}

async function renderFeedback(gameSlug) {
  const container = detail.querySelector("#comments");
  const averageElement = detail.querySelector("#averageRating");
  const countElement = detail.querySelector("#ratingCount");

  if (!container) return;

  if (!dbReady()) {
    container.innerHTML =
      '<p class="empty-comments">La connexion aux avis n’est pas configurée.</p>';
    return;
  }

  container.innerHTML =
    '<p class="empty-comments">Chargement des avis…</p>';

  const { data, error } = await getFeedback(gameSlug);

  if (error) {
    console.error("Erreur de chargement des avis :", error);
    container.innerHTML =
      '<p class="empty-comments">Impossible de charger les avis. Réessaie plus tard.</p>';
    return;
  }

  const reviews = data || [];
  const count = reviews.length;

  const average = count
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / count).toFixed(1)
    : "—";

  if (averageElement) averageElement.textContent = average;
  if (countElement) {
    countElement.textContent = `${count} NOTE${count > 1 ? "S" : ""}`;
  }

  if (!reviews.length) {
    container.innerHTML =
      '<p class="empty-comments">Pas encore de commentaire. Lance la conversation !</p>';
    return;
  }

  container.innerHTML = reviews.map(review => `
    <div class="comment">
      <div>
        <strong>${escapeHTML(review.nickname)}</strong>
        <span>${escapeHTML(formatDate(review.created_at))}</span>
      </div>
      <p class="comment-rating">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</p>
      <p>${escapeHTML(review.comment)}</p>
    </div>
  `).join("");
}

function openGame(id) {
  activeGame = GAMES.find(game => game.id === id);
  if (!activeGame) return;

  const game = activeGame;
  selectedRating = 0;

  detail.innerHTML = `
    <div class="detail-hero">
      <img src="${escapeHTML(game.cover)}"
        alt="Visuel de ${escapeHTML(game.title)}">

      <div>
        <p class="eyebrow">${escapeHTML(game.genre)}</p>
        <h2 id="detailTitle">${escapeHTML(game.title)}</h2>

        <span class="game-status ${escapeHTML(game.status)}">
          ${escapeHTML(game.statusLabel)}
        </span>

        <p class="detail-description">
          ${escapeHTML(game.longDescription)}
        </p>

        <div class="detail-facts">
          <span>PLATEFORME<strong>${escapeHTML(game.platform)}</strong></span>
          <span>VERSION<strong>${escapeHTML(game.version)}</strong></span>
          <span>ANNÉE<strong>${escapeHTML(game.year)}</strong></span>
        </div>

        ${game.download && game.download !== "#"
          ? `<a class="button button-primary download-button"
              href="${escapeHTML(game.download)}" download>
              Télécharger le jeu <span>↓</span>
            </a>`
          : '<span class="coming-label">Téléchargement bientôt disponible</span>'
        }
      </div>
    </div>

    <section class="screens-section">
      <p class="eyebrow">APERÇUS</p>
      <div class="screens">
        ${(game.screenshots || []).map((screenshot, index) => `
          <button class="screen-shot" data-image="${escapeHTML(screenshot)}"
            aria-label="Agrandir la capture ${index + 1}">
            <img src="${escapeHTML(screenshot)}"
              alt="Capture ${index + 1} de ${escapeHTML(game.title)}">
          </button>
        `).join("")}
      </div>
    </section>

    <section class="feedback-section">
      <div class="feedback-head">
        <div>
          <p class="eyebrow">AVIS DE LA COMMUNAUTÉ</p>
          <h3>Tu as testé ?</h3>
        </div>

        <div class="average">
          <strong id="averageRating">—</strong>
          <span>★ MOYENNE<br>
            <span id="ratingCount">CHARGEMENT…</span>
          </span>
        </div>
      </div>

      <div class="rating-box">
        <span>TA NOTE</span>
        <div class="stars" role="group" aria-label="Noter de 1 à 5">
          ${[1, 2, 3, 4, 5].map(number => `
            <button type="button" class="star"
              data-rating="${number}"
              aria-label="${number} sur 5">★</button>
          `).join("")}
        </div>
        <span class="rating-hint" id="ratingHint">Choisis une note</span>
      </div>

      <form class="comment-form" id="commentForm">
        <label for="nickname">PSEUDO</label>
        <input id="nickname" maxlength="24"
          placeholder="Ton pseudo" required>

        <label for="commentText">COMMENTAIRE</label>
        <textarea id="commentText" maxlength="500" rows="3"
          placeholder="Ton avis sur le jeu..." required></textarea>

        <button class="button button-primary" type="submit">
          Publier mon avis <span>↗</span>
        </button>
      </form>

      <div class="comments" id="comments">
        <p class="empty-comments">Chargement des avis…</p>
      </div>

      <p class="local-note">
        Les notes et commentaires sont partagés entre les visiteurs grâce à Supabase.
      </p>
    </section>
  `;

  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");

  detail.querySelectorAll("[data-rating]").forEach(button => {
    button.addEventListener("click", () => {
      selectedRating = Number(button.dataset.rating);

      detail.querySelectorAll(".star").forEach(star => {
        star.classList.toggle(
          "selected",
          Number(star.dataset.rating) <= selectedRating
        );
      });

      detail.querySelector("#ratingHint").textContent =
        `${selectedRating} / 5 — merci !`;
    });
  });

  detail.querySelector("#commentForm").addEventListener("submit", submitFeedback);

  detail.querySelectorAll("[data-image]").forEach(button => {
    button.addEventListener("click", () => {
      const lightbox = document.createElement("div");
      lightbox.className = "lightbox";

      const closeButton = document.createElement("button");
      closeButton.setAttribute("aria-label", "Fermer");
      closeButton.textContent = "×";

      const image = document.createElement("img");
      image.src = button.dataset.image;
      image.alt = "Capture agrandie";

      lightbox.append(closeButton, image);
      lightbox.addEventListener("click", () => lightbox.remove());

      document.body.appendChild(lightbox);
    });
  });

  renderFeedback(id);
}

async function submitFeedback(event) {
  event.preventDefault();

  const hint = detail.querySelector("#ratingHint");
  const submitButton = detail.querySelector('button[type="submit"]');

  const nickname = detail.querySelector("#nickname").value.trim();
  const comment = detail.querySelector("#commentText").value.trim();

  if (!selectedRating) {
    hint.textContent = "Choisis d'abord une note.";
    return;
  }

  if (!nickname || !comment) {
    hint.textContent = "Remplis ton pseudo et ton commentaire.";
    return;
  }

  if (!dbReady()) {
    hint.textContent = "La connexion à la base de données est indisponible.";
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Publication…";

  const db = getDb();

  const { error } = await db
    .from("game_feedback")
    .insert({
      game_slug: activeGame.id,
      nickname,
      comment,
      rating: selectedRating
    });

  if (error) {
    console.error("Erreur de publication :", error);
    hint.textContent = "Impossible de publier. Réessaie plus tard.";
    submitButton.disabled = false;
    submitButton.innerHTML = 'Publier mon avis <span>↗</span>';
    return;
  }

  openGame(activeGame.id);
  renderGames(currentFilter);
}

function closeGame() {
  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}

document.getElementById("closeDetail").addEventListener("click", closeGame);

overlay.addEventListener("click", event => {
  if (event.target === overlay) closeGame();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeGame();
});

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");
    renderGames(button.dataset.filter);
  });
});

async function loadRemoteGames() {
  if (!dbReady()) {
    renderGames();
    return;
  }

  const db = getDb();

  const { data, error } = await db
    .from("games")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("Pocket Lab : impossible de charger le catalogue Supabase", error);
    renderGames();
    return;
  }

  if (data && data.length) {
    const remoteGames = data.map(game => ({
      id: game.slug,
      title: game.title,
      genre: game.genre,
      platform: game.platform,
      status: game.status,
      statusLabel: game.status === "available"
        ? "DISPONIBLE"
        : "EN PRÉPARATION",
      version: game.version || "—",
      year: game.year || String(new Date().getFullYear()),
      description: game.description || "",
      longDescription: game.long_description || "",
      cover: game.cover_url,
      screenshots: game.screenshot_urls || [],
      download: game.download_url || "",
      controls: game.controls || "",
      credits: game.credits || "Pocket Lab"
    }));

    const remoteSlugs = new Set(remoteGames.map(game => game.id));

    GAMES = [
      ...remoteGames,
      ...GAMES.filter(game =>
        game.id !== "project-two" && !remoteSlugs.has(game.id)
      )
    ];
  }

  renderGames();
}

loadRemoteGames();
