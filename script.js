const SETTINGS_KEY = "codm-search-settings";
const VALID_SCOPES = ["All", "Assault", "SMG", "LMG", "Shotgun", "Sniper", "Marksman"];
const VALID_SORTS = ["rating", "favorites", "az", "newest"];

const DEFAULT_SETTINGS = {
  scope: "All",
  sort: "rating",
  resultsCount: "12",
  exactMatch: false,
  favoritesOnly: false,
};

let currentPage = 1;
let totalPages = 1;
let currentQuery = "";
let currentUser = null;
let myBuildsOnly = false;
let pendingMyBuilds = false;
let pendingPostBuild = false;
let pendingUserLayout = false;
let pendingUserProfile = false;
let pendingFavorite = false;
let pendingFavoritesOnly = false;
let currentDetailBuildId = null;
let currentDetailFavorited = false;
let authMode = "login";

let postOptionsLoaded = false;
let postMinAttachments = 1;
let postMaxAttachments = 5;
let postSlotOrder = [
  "Muzzle", "Barrel", "Optic", "Stock",
  "Perk", "Laser", "Underbarrel", "Ammunition", "Rear Grip",
];

function escapeHtml(value) { // Used in: loadBuildsPage, loadBuildDetail, loadPostBuildOptions, loadGunAttachmentSlots, loadUserLayouts, loadUserProfile
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function readSettings() { // Used in: getActiveSettings, setupAuth (handleLogout), setupSettings
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    return {
      scope: VALID_SCOPES.includes(saved.scope) ? saved.scope : DEFAULT_SETTINGS.scope,
      sort: VALID_SORTS.includes(saved.sort) ? saved.sort : DEFAULT_SETTINGS.sort,
      resultsCount: saved.resultsCount || DEFAULT_SETTINGS.resultsCount,
      exactMatch: Boolean(saved.exactMatch),
      favoritesOnly: Boolean(saved.favoritesOnly),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function getActiveSettings() { // Used in: setupAuth (auth submit), loadBuildsPage, setupSettings
  const form = document.querySelector("#settings-form");
  if (!form) return readSettings();

  return {
    scope: form.querySelector("#scope").value,
    sort: form.querySelector("#sort").value,
    resultsCount: form.querySelector("#results-count").value,
    exactMatch: form.querySelector("#exact-match").checked,
    favoritesOnly: Boolean(form.querySelector("#favorites-only")?.checked),
  };
}

function describeSettings(settings) { // Used in: loadBuildsPage
  const sortLabels = {
    rating: "Highest rated",
    favorites: "Most favorited",
    az: "A–Z",
    newest: "Newest first",
  };
  const scopeLabel = settings.scope === "All" ? "All gun types" : settings.scope;
  const match = settings.exactMatch ? "exact match" : "related terms";
  return `${scopeLabel} · ${sortLabels[settings.sort] || "Highest rated"} · ${match}`;
}

function updateAuthUI() { // Used in: checkAuthStatus, setupAuth (logout/login/myBuilds/favorite), toggleFavorite, loadBuildsPage, loadBuildDetail, init (.then)
  const authBtn = document.querySelector("#auth-btn");
  const logoutBtn = document.querySelector("#logout-btn");
  const myBuildsBtn = document.querySelector("#my-builds-btn");
  const pageTitle = document.querySelector("#page-title");
  const isUserProfilePage = Boolean(document.querySelector("#user-profile-page"));

  if (!currentUser) {
    myBuildsOnly = false;
  }

  if (authBtn) {
    authBtn.textContent = currentUser
      ? `${currentUser.username}#${currentUser.tag}`
      : "Login";
    authBtn.classList.toggle("is-active", Boolean(currentUser && isUserProfilePage));
  }

  if (logoutBtn) {
    const loggedIn = Boolean(currentUser);
    logoutBtn.hidden = !loggedIn;
    logoutBtn.style.display = loggedIn ? "" : "none";
  }

  if (myBuildsBtn) {
    myBuildsBtn.classList.toggle("is-active", Boolean(currentUser && myBuildsOnly));
  }

  if (pageTitle) {
    pageTitle.textContent = myBuildsOnly ? "My loadouts" : "Find your next skill";
  }
}

function updateFavoriteButtonUI() { // Used in: setupAuth (logout), toggleFavorite, loadBuildDetail (build.html)
  const favBtn = document.querySelector("#favorite-btn");
  if (!favBtn) return;

  const isFav = Boolean(currentUser && currentDetailFavorited);
  favBtn.classList.toggle("is-favorited", isFav);
  favBtn.setAttribute("aria-pressed", String(isFav));
  favBtn.textContent = isFav ? "★ Favorited" : "☆ Favorite";
}

function clearPendingActions() { // Used in: setupAuth, toggleFavorite, setupFavoriteButton, loadBuildsPage, setupPostBuild, loadUserLayouts, setupUserLayout, loadUserProfile, setupUserProfile, setupSettings, init (.then)
  pendingMyBuilds = false;
  pendingPostBuild = false;
  pendingUserLayout = false;
  pendingUserProfile = false;
  pendingFavorite = false;
  pendingFavoritesOnly = false;
}

function openAuthModal(notice = "") { // Used in: setupAuth, toggleFavorite, setupFavoriteButton, loadBuildsPage, setupPostBuild, loadUserLayouts, setupUserLayout, loadUserProfile, setupUserProfile, setupSettings, init (.then)
  const modal = document.querySelector("#auth-modal");
  const noticeEl = document.querySelector("#auth-notice");
  const errorEl = document.querySelector("#auth-error");
  if (!modal) return;

  if (noticeEl) noticeEl.textContent = notice;
  if (errorEl) errorEl.textContent = "";
  modal.hidden = false;
  document.querySelector("#auth-username")?.focus();
}

function closeAuthModal() { // Used in: setupAuth
  const modal = document.querySelector("#auth-modal");
  if (modal) modal.hidden = true;
}

async function checkAuthStatus() { // Used in: init (all pages)
  try {
    const res = await fetch("./auth.php");
    const data = await res.json();
    currentUser = data.logged_in ? data.user : null;
  } catch {
    currentUser = null;
  }
  updateAuthUI();
}

function setupAuth() { // Used in: init (all pages)
  const authBtn = document.querySelector("#auth-btn");
  const logoutBtn = document.querySelector("#logout-btn");
  const postBuildBtn = document.querySelector("#post-build-btn");
  const myBuildsBtn = document.querySelector("#my-builds-btn");
  const userLayoutBtn = document.querySelector("#user-layout-btn");
  const userProfileBtn = document.querySelector("#user-profile-btn");
  const closeBtn = document.querySelector("#auth-close");
  const backdrop = document.querySelector("#auth-backdrop");
  const form = document.querySelector("#auth-form");
  const toggleBtn = document.querySelector("#auth-toggle-mode");
  const titleEl = document.querySelector("#auth-modal-title");
  const submitBtn = document.querySelector("#auth-submit-btn");
  const errorEl = document.querySelector("#auth-error");
  const hasResultsGrid = Boolean(document.querySelector("#results"));
  const isPostPage = Boolean(document.querySelector("#post-build-page"));
  const isUserLayoutPage = Boolean(document.querySelector("#user-layout-page"));
  const isUserProfilePage = Boolean(document.querySelector("#user-profile-page"));
  const isDetailPage = Boolean(document.querySelector("#build-detail"));

  async function handleLogout() { // Used in: setupAuth (logoutBtn click) // Used in: script.js
    if (!currentUser) return;
    const body = new URLSearchParams({ action: "logout" });
    await fetch("./auth.php", { method: "POST", body });
    currentUser = null;
    myBuildsOnly = false;
    currentDetailFavorited = false;

    // Clear saved favoritesOnly flag on logout
    const saved = readSettings();
    if (saved.favoritesOnly) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...saved, favoritesOnly: false }));
    }
    const favToggle = document.querySelector("#favorites-only");
    if (favToggle) favToggle.checked = false;

    updateAuthUI();
    updateFavoriteButtonUI();
    await updatePostBuildAccess();
    await updateUserLayoutAccess();
    await updateUserProfileAccess();
    if (hasResultsGrid) loadBuildsPage(1);
  }

  authBtn?.addEventListener("click", () => {
    if (currentUser) {
      if (!isUserProfilePage) {
        window.location.href = "./user.html";
      }
    } else {
      clearPendingActions();
      openAuthModal("");
    }
  });

  logoutBtn?.addEventListener("click", handleLogout);

  postBuildBtn?.addEventListener("click", () => {
    if (!currentUser) {
      clearPendingActions();
      pendingPostBuild = true;
      openAuthModal("Log in to post a new build.");
      return;
    }
    if (!isPostPage) {
      window.location.href = "./post_build.html";
    }
  });

  userLayoutBtn?.addEventListener("click", () => {
    if (!currentUser) {
      clearPendingActions();
      pendingUserLayout = true;
      openAuthModal("Log in to view your user layouts.");
      return;
    }
    if (!isUserLayoutPage) {
      window.location.href = "./user_layout.html";
    }
  });

  userProfileBtn?.addEventListener("click", () => {
    if (!currentUser) {
      clearPendingActions();
      pendingUserProfile = true;
      openAuthModal("Log in to view your profile.");
      return;
    }
    if (!isUserProfilePage) {
      window.location.href = "./user.html";
    }
  });

  myBuildsBtn?.addEventListener("click", () => {
    if (!currentUser) {
      clearPendingActions();
      pendingMyBuilds = true;
      openAuthModal("Log in to see your saved build cards.");
      return;
    }
    if (!hasResultsGrid) {
      window.location.href = "./index.html?mine=1";
      return;
    }
    myBuildsOnly = !myBuildsOnly;
    updateAuthUI();
    loadBuildsPage(1);
  });

  closeBtn?.addEventListener("click", () => {
    clearPendingActions();
    closeAuthModal();
  });

  backdrop?.addEventListener("click", () => {
    clearPendingActions();
    closeAuthModal();
  });

  toggleBtn?.addEventListener("click", () => {
    authMode = authMode === "login" ? "register" : "login";
    if (titleEl) titleEl.textContent = authMode === "login" ? "Log in" : "Create account";
    if (submitBtn) submitBtn.textContent = authMode === "login" ? "Log in" : "Sign up";
    if (toggleBtn) {
      toggleBtn.textContent =
        authMode === "login" ? "Need an account? Sign up" : "Already have an account? Log in";
    }
    if (errorEl) errorEl.textContent = "";
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (errorEl) errorEl.textContent = "";

    const formData = new URLSearchParams(new FormData(form));
    formData.set("action", authMode);

    try {
      const res = await fetch("./auth.php", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        if (errorEl) errorEl.textContent = data.error || "Authentication failed.";
        return;
      }

      currentUser = data.user;
      form.reset();
      closeAuthModal();

      if (pendingPostBuild) {
        pendingPostBuild = false;
        if (!isPostPage) {
          window.location.href = "./post_build.html";
          return;
        }
      } else if (pendingUserLayout) {
        pendingUserLayout = false;
        if (!isUserLayoutPage) {
          window.location.href = "./user_layout.html";
          return;
        }
      } else if (pendingUserProfile) {
        pendingUserProfile = false;
        if (!isUserProfilePage) {
          window.location.href = "./user.html";
          return;
        }
      } else if (pendingMyBuilds) {
        pendingMyBuilds = false;
        if (!hasResultsGrid) {
          window.location.href = "./index.html?mine=1";
          return;
        }
        myBuildsOnly = true;
      } else if (pendingFavorite) {
        pendingFavorite = false;
        updateAuthUI();
        if (isDetailPage) {
          await loadBuildDetail({ countView: false });
          if (currentDetailBuildId && !currentDetailFavorited) {
            await toggleFavorite(currentDetailBuildId);
          }
        }
        return;
      } else if (pendingFavoritesOnly) {
        pendingFavoritesOnly = false;
        const favToggle = document.querySelector("#favorites-only");
        if (favToggle) favToggle.checked = true;
        localStorage.setItem(
          SETTINGS_KEY,
          JSON.stringify({ ...getActiveSettings(), favoritesOnly: true })
        );
      }

      updateAuthUI();
      await updatePostBuildAccess();
      await updateUserLayoutAccess();
      await updateUserProfileAccess();
      if (hasResultsGrid) loadBuildsPage(1);
      if (isDetailPage) await loadBuildDetail({ countView: false });
    } catch {
      if (errorEl) errorEl.textContent = "Could not connect to auth.php.";
    }
  });
}

async function toggleFavorite(buildId) { // Used in: setupAuth (pendingFavorite), setupFavoriteButton (build.html)
  const favBtn = document.querySelector("#favorite-btn");
  const favCountEl = document.querySelector("#detail-favorites");
  const msgEl = document.querySelector("#favorite-message");

  if (!favBtn || !buildId) return;
  favBtn.disabled = true;
  if (msgEl) msgEl.textContent = "";

  try {
    const res = await fetch("./favorite.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ build_id: Number(buildId) }),
    });
    const data = await res.json();

    if (res.status === 401 && data.auth_required) {
      currentUser = null;
      currentDetailFavorited = false;
      clearPendingActions();
      pendingFavorite = true;
      updateAuthUI();
      updateFavoriteButtonUI();
      openAuthModal("Your session expired. Log in to favorite this build.");
      return;
    }

    if (!res.ok) {
      if (msgEl) msgEl.textContent = data.error || "Could not update favorite.";
      return;
    }

    currentDetailFavorited = Boolean(data.favorited);
    if (favCountEl) favCountEl.textContent = Number(data.favorite_count).toLocaleString();
    updateFavoriteButtonUI();
  } catch {
    if (msgEl) msgEl.textContent = "Could not connect to favorite.php.";
  } finally {
    favBtn.disabled = false;
  }
}

function setupFavoriteButton() { // Used in: init (build.html)
  const favBtn = document.querySelector("#favorite-btn");
  if (!favBtn) return;

  favBtn.addEventListener("click", () => {
    if (!currentDetailBuildId) return;
    if (!currentUser) {
      clearPendingActions();
      pendingFavorite = true;
      openAuthModal("Log in to favorite this build.");
      return;
    }
    toggleFavorite(currentDetailBuildId);
  });
}

async function loadBuildsPage(page = 1) { // Used in: setupAuth, setupSettings, setupSearch, setupPagination, init (index.html, settings.html)
  const results = document.querySelector("#results");
  const prevBtn = document.querySelector("#prev-page");
  const nextBtn = document.querySelector("#next-page");
  const pageInput = document.querySelector("#page-input");
  const totalLabel = document.querySelector("#total-pages-label");
  const summary = document.querySelector("#search-summary");

  if (!results) return;
  results.innerHTML = "<p>Loading builds...</p>";

  const settings = getActiveSettings();
  const useFavorites = Boolean(settings.favoritesOnly && currentUser);

  const params = new URLSearchParams({
    page: String(page),
    gun_type: settings.scope,
    sort: settings.sort,
    exact: settings.exactMatch ? "1" : "0",
    mine: myBuildsOnly ? "1" : "0",
    favorites: useFavorites ? "1" : "0",
  });
  if (currentQuery) params.set("q", currentQuery);

  try {
    const response = await fetch(`./filter.php?${params.toString()}`);
    const data = await response.json();

    if (response.status === 401 && data.auth_required) {
      currentUser = null;
      const wasFavorites = useFavorites;
      myBuildsOnly = false;
      clearPendingActions();
      if (wasFavorites) {
        pendingFavoritesOnly = true;
        const favToggle = document.querySelector("#favorites-only");
        if (favToggle) favToggle.checked = false;
      } else {
        pendingMyBuilds = true;
      }
      updateAuthUI();
      openAuthModal("Your session expired. Log in to continue.");
      return;
    }

    if (!response.ok) {
      results.innerHTML = `<p>${escapeHtml(data.error || "Failed to load builds.")}</p>`;
      return;
    }

    currentPage = data.page;
    totalPages = data.total_pages;

    let emptyMsg = "No matching builds found.";
    if (myBuildsOnly && useFavorites) {
      emptyMsg = "None of your builds are in your favorites yet.";
    } else if (useFavorites) {
      emptyMsg = "You haven't favorited any matching builds yet.";
    } else if (myBuildsOnly) {
      emptyMsg = "You haven't created any builds yet.";
    }

    results.innerHTML = data.builds.length
      ? data.builds
          .map((build) => {
            const ratingText = build.avg_rating !== null ? `★ ${build.avg_rating}` : "No ratings";
            const favText = `♥ ${build.favorite_count}`;
            const rawImg = String(build.img || "").trim();
            const imgHtml = isSafeImageSrc(rawImg)
              ? `<div class="card-media">
                   <img
                     class="card-gun-img"
                     src="${escapeHtml(rawImg)}"
                     data-raw-src="${escapeHtml(rawImg)}"
                     alt="${escapeHtml(build.gun_name)} weapon render"
                   />
                 </div>`
              : `<div class="card-media card-media--empty">
                   <span>${escapeHtml(build.gun_type)}</span>
                 </div>`;
            return `
              <a class="feature-card" href="./build.html?build_id=${encodeURIComponent(build.build_id)}" data-build-id="${build.build_id}">
                ${imgHtml}
                <h2 class="card-title">${escapeHtml(build.title)}</h2>
                <p class="card-gun">${escapeHtml(build.gun_name)} (${escapeHtml(build.gun_type)}) · By ${escapeHtml(build.creator_name)} · ${build.views.toLocaleString()} views</p>
                <span class="card-rating">${ratingText} · ${favText}</span>
              </a>
            `;
          })
          .join("")
      : `<p>${emptyMsg}</p>`;

    results.querySelectorAll("img.card-gun-img").forEach((img) => {
      img.addEventListener("error", () => {
        const media = img.closest(".card-media");
        if (media) {
          media.classList.add("card-media--empty");
          media.innerHTML = `<span>No image</span>`;
        }
      });
    });

    if (summary) {
      const tags = [];
      if (myBuildsOnly) tags.push("Your builds");
      if (useFavorites) tags.push("Favorites only");
      const scopeNote = tags.length ? `${tags.join(" · ")} · ` : "";
      const queryPrefix = currentQuery ? `Results for “${currentQuery}”: ` : "";
      const loginNote =
        settings.favoritesOnly && !currentUser ? " (Log in to filter favorites.)" : "";
      summary.textContent = `${scopeNote}${queryPrefix}${data.total_items} build(s) · ${describeSettings(settings)}.${loginNote}`;
    }

    if (pageInput) {
      pageInput.value = currentPage;
      pageInput.max = totalPages;
    }
    if (totalLabel) totalLabel.textContent = `of ${totalPages}`;
    if (prevBtn) prevBtn.disabled = currentPage <= 1;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
  } catch (err) {
    console.error("Error loading builds:", err);
    results.innerHTML = "<p>Failed to load builds.</p>";
  }
}

function renderDetailGunImage(build) { // Used in: loadBuildDetail (build.html)
  const imgEl = document.querySelector("#detail-gun-img");
  const fallbackEl = document.querySelector("#detail-media-fallback");
  if (!imgEl || !fallbackEl) return;

  const rawImg = String(build.img || "").trim();
  if (!isSafeImageSrc(rawImg)) {
    imgEl.hidden = true;
    imgEl.removeAttribute("src");
    fallbackEl.hidden = false;
    fallbackEl.textContent = build.gun_name || "Weapon render";
    return;
  }

  imgEl.alt = `${build.gun_name || "Weapon"} render`;
  imgEl.onerror = () => {
    imgEl.hidden = true;
    fallbackEl.hidden = false;
    fallbackEl.textContent = build.gun_name || "No image";
  };
  imgEl.onload = () => {
    fallbackEl.hidden = true;
    imgEl.hidden = false;
  };
  imgEl.src = rawImg;
}

async function loadBuildDetail({ countView = false } = {}) { // Used in: setupAuth, init (build.html)
  const detailRoot = document.querySelector("#build-detail");
  if (!detailRoot) return;

  const statusEl = document.querySelector("#detail-status");
  const contentEl = document.querySelector("#detail-content");
  const buildId = new URLSearchParams(window.location.search).get("build_id") || "";

  if (!/^\d+$/.test(buildId) || Number(buildId) <= 0) {
    statusEl.textContent = "Invalid or missing build ID.";
    return;
  }

  try {
    const viewParam = countView ? "&count_view=1" : "";
    const response = await fetch(`./build.php?build_id=${encodeURIComponent(buildId)}${viewParam}`);
    const build = await response.json();

    if (!response.ok) {
      statusEl.textContent = build.error || "Build not found.";
      return;
    }

    currentDetailBuildId = build.build_id;
    currentDetailFavorited = Boolean(build.is_favorited);
    updateFavoriteButtonUI();

    document.title = `${build.title} — Build Details`;
    document.querySelector("#detail-eyebrow").textContent = `${build.gun_name} · ${build.gun_type}`;
    document.querySelector("#detail-title").textContent = build.title;
    document.querySelector("#detail-creator").textContent = `Created by ${build.creator_name}#${build.creator_tag}`;
    renderDetailGunImage(build);
    document.querySelector("#detail-rating").textContent =
      build.avg_rating !== null ? `★ ${build.avg_rating}` : "No ratings yet";
    document.querySelector("#detail-reviews").textContent =
      `${build.review_count} ${build.review_count === 1 ? "review" : "reviews"}`;

    document.querySelector("#detail-damage").textContent = String(build.damage);
    document.querySelector("#detail-views").textContent = build.views.toLocaleString();
    document.querySelector("#detail-favorites").textContent = build.favorite_count.toLocaleString();

    const shareCodeEl = document.querySelector("#detail-share-code");
    const copyBtn = document.querySelector("#copy-share-code");
    if (build.share_code) {
      shareCodeEl.textContent = build.share_code;
      copyBtn.disabled = false;
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(build.share_code);
          copyBtn.textContent = "Copied!";
          setTimeout(() => {
            copyBtn.textContent = "Copy";
          }, 1500);
        } catch {
          copyBtn.textContent = "Copy failed";
        }
      };
    } else {
      shareCodeEl.textContent = "Not set";
      copyBtn.disabled = true;
      copyBtn.onclick = null;
    }

    const equipped = Array.isArray(build.attachments) ? build.attachments.slice(0, 5) : [];
    const dotsEl = document.querySelector("#attachment-dots");
    const countTextEl = document.querySelector("#attachment-count-text");

    if (dotsEl) {
      dotsEl.innerHTML = Array.from(
        { length: 5 },
        (_, i) => `<span class="attachment-dot${i < equipped.length ? " is-filled" : ""}"></span>`
      ).join("");
    }
    if (countTextEl) {
      countTextEl.textContent = `${equipped.length} / 5`;
    }

    const attachmentList = document.querySelector("#detail-attachments");
    attachmentList.innerHTML = equipped.length
      ? equipped
          .map((att) => {
            const slotLabel = att.slot_name || att.category || "Attachment";
            return `
              <li class="attachment-item">
                <span class="attachment-slot">${escapeHtml(slotLabel)}</span>
                <div class="attachment-info">
                  <strong>${escapeHtml(att.name)}</strong>
                </div>
                <code class="attachment-code">${escapeHtml(att.code)}</code>
              </li>
            `;
          })
          .join("")
      : `<li class="attachment-empty">No attachments equipped for this build.</li>`;

    statusEl.hidden = true;
    contentEl.hidden = false;
  } catch (err) {
    console.error("Error loading build details:", err);
    statusEl.textContent = "Failed to load build details.";
  }
}

function syncPostAttachmentCounter() { // Used in: loadGunAttachmentSlots, updatePostBuildAccess, setupPostBuild (post_build.html)
  const slotsContainer = document.querySelector("#attachment-slots");
  const dotsEl = document.querySelector("#post-attachment-dots");
  const countEl = document.querySelector("#post-attachment-count");
  if (!slotsContainer) return;

  const selects = [...slotsContainer.querySelectorAll("select[data-slot-select]")];
  const selectedCount = selects.filter((sel) => sel.value !== "").length;

  if (dotsEl) {
    dotsEl.innerHTML = Array.from(
      { length: postMaxAttachments },
      (_, i) => `<span class="attachment-dot${i < selectedCount ? " is-filled" : ""}"></span>`
    ).join("");
  }
  if (countEl) {
    countEl.textContent = `${selectedCount} / ${postMaxAttachments}`;
  }

  const atLimit = selectedCount >= postMaxAttachments;
  selects.forEach((sel) => {
    sel.disabled = atLimit && sel.value === "";
  });
}

async function loadPostBuildOptions() { // Used in: updatePostBuildAccess (post_build.html)
  if (postOptionsLoaded) return;
  const gunSelect = document.querySelector("#post-gun");
  const commSelect = document.querySelector("#post-community");
  const errorEl = document.querySelector("#post-error");
  if (!gunSelect) return;

  try {
    const res = await fetch("./create_build.php");
    const data = await res.json();
    if (!res.ok) {
      if (errorEl) errorEl.textContent = data.error || "Failed to load guns.";
      return;
    }

    if (Array.isArray(data.slot_order)) postSlotOrder = data.slot_order;
    if (Number.isInteger(data.min_attachments)) postMinAttachments = data.min_attachments;
    if (Number.isInteger(data.max_attachments)) postMaxAttachments = data.max_attachments;

    gunSelect.innerHTML = `<option value="">Select a gun...</option>` +
      data.guns
        .map(
          (g) => `<option value="${g.gun_id}">${escapeHtml(g.name)} (${escapeHtml(g.gun_type)})</option>`
        )
        .join("");

    if (commSelect && Array.isArray(data.communities)) {
      commSelect.innerHTML = `<option value="">None</option>` +
        data.communities
          .map(
            (c) => `<option value="${c.community_id}">${escapeHtml(c.name)}</option>`
          )
          .join("");
      if (data.communities.length === 1) {
        commSelect.value = String(data.communities[0].community_id);
      }
    }

    postOptionsLoaded = true;
  } catch {
    if (errorEl) errorEl.textContent = "Could not load form options from create_build.php.";
  }
}

async function loadGunAttachmentSlots(gunId) { // Used in: setupPostBuild (post_build.html)
  const slotsContainer = document.querySelector("#attachment-slots");
  const hintEl = document.querySelector("#post-attachment-hint");
  if (!slotsContainer) return;

  if (!gunId) {
    slotsContainer.innerHTML = `<p class="slot-hint">Select a gun first to view available attachment slots.</p>`;
    if (hintEl) hintEl.textContent = "Pick a gun above to load its compatible Gunsmith slots.";
    syncPostAttachmentCounter();
    return;
  }

  slotsContainer.innerHTML = `<p class="slot-hint">Loading compatible attachments...</p>`;

  try {
    const res = await fetch(`./create_build.php?gun_id=${encodeURIComponent(gunId)}`);
    const data = await res.json();
    if (!res.ok) {
      slotsContainer.innerHTML = `<p class="slot-hint">${escapeHtml(data.error || "Failed to load attachments.")}</p>`;
      syncPostAttachmentCounter();
      return;
    }

    const bySlot = new Map();
    for (const att of data.attachments || []) {
      const slot = att.slot_name || "Other";
      if (!bySlot.has(slot)) bySlot.set(slot, []);
      bySlot.get(slot).push(att);
    }

    const orderedSlots = [...bySlot.keys()].sort((a, b) => {
      const ia = postSlotOrder.indexOf(a);
      const ib = postSlotOrder.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    if (!orderedSlots.length) {
      slotsContainer.innerHTML = `<p class="slot-hint">No compatible attachments found for this gun.</p>`;
      syncPostAttachmentCounter();
      return;
    }

    if (hintEl) {
      hintEl.textContent = `Choose ${postMinAttachments} to ${postMaxAttachments} attachments (one per slot).`;
    }

    slotsContainer.innerHTML = orderedSlots
      .map((slotName, idx) => {
        const selectId = `slot-select-${idx}`;
        const options = bySlot
          .get(slotName)
          .map(
            (att) =>
              `<option value="${att.attachment_id}">${escapeHtml(att.name)} (${escapeHtml(att.code)})</option>`
          )
          .join("");
        return `
          <div class="slot-field">
            <label for="${selectId}">${escapeHtml(slotName)}</label>
            <select id="${selectId}" data-slot-select data-slot-name="${escapeHtml(slotName)}">
              <option value="">— None —</option>
              ${options}
            </select>
          </div>
        `;
      })
      .join("");

    slotsContainer.querySelectorAll("select[data-slot-select]").forEach((sel) => {
      sel.addEventListener("change", syncPostAttachmentCounter);
    });

    syncPostAttachmentCounter();
  } catch {
    slotsContainer.innerHTML = `<p class="slot-hint">Could not load attachments for this gun.</p>`;
    syncPostAttachmentCounter();
  }
}

async function updatePostBuildAccess() { // Used in: setupAuth, setupPostBuild, init (post_build.html)
  const page = document.querySelector("#post-build-page");
  if (!page) return;

  const promptEl = document.querySelector("#post-login-prompt");
  const formEl = document.querySelector("#post-build-form");

  if (!currentUser) {
    if (promptEl) promptEl.hidden = false;
    if (formEl) formEl.hidden = true;
    return;
  }

  if (promptEl) promptEl.hidden = true;
  if (formEl) formEl.hidden = false;
  await loadPostBuildOptions();
  syncPostAttachmentCounter();
}

function setupPostBuild() { // Used in: init (post_build.html)
  const page = document.querySelector("#post-build-page");
  if (!page) return;

  const form = document.querySelector("#post-build-form");
  const gunSelect = document.querySelector("#post-gun");
  const resetBtn = document.querySelector("#post-reset-btn");
  const submitBtn = document.querySelector("#post-submit-btn");
  const errorEl = document.querySelector("#post-error");
  const openLoginBtn = document.querySelector("#post-open-login");

  openLoginBtn?.addEventListener("click", () => {
    clearPendingActions();
    pendingPostBuild = true;
    openAuthModal("Log in to post a new build.");
  });

  gunSelect?.addEventListener("change", () => {
    if (errorEl) errorEl.textContent = "";
    loadGunAttachmentSlots(gunSelect.value);
  });

  resetBtn?.addEventListener("click", () => {
    form.reset();
    if (errorEl) errorEl.textContent = "";
    loadGunAttachmentSlots("");
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (errorEl) errorEl.textContent = "";

    const title = document.querySelector("#post-title").value.trim();
    const gunId = gunSelect.value;
    const shareCode = document.querySelector("#post-share-code").value.trim();
    const commId = document.querySelector("#post-community").value;
    const selectedAttachments = [...document.querySelectorAll("#attachment-slots select[data-slot-select]")]
      .map((sel) => sel.value)
      .filter((val) => val !== "")
      .map((val) => Number(val));

    if (!title) {
      errorEl.textContent = "Please enter a build title.";
      return;
    }
    if (!gunId) {
      errorEl.textContent = "Please select a gun.";
      return;
    }
    if (selectedAttachments.length < postMinAttachments) {
      const noun = postMinAttachments === 1 ? "attachment" : "attachments";
      errorEl.textContent = `Please select at least ${postMinAttachments} ${noun}.`;
      return;
    }
    if (selectedAttachments.length > postMaxAttachments) {
      errorEl.textContent = `You can equip at most ${postMaxAttachments} attachments.`;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Posting...";

    try {
      const res = await fetch("./create_build.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          gun_id: Number(gunId),
          share_code: shareCode,
          community_id: commId === "" ? null : Number(commId),
          attachments: selectedAttachments,
        }),
      });
      const data = await res.json();

      if (res.status === 401 && data.auth_required) {
        currentUser = null;
        clearPendingActions();
        pendingPostBuild = true;
        updateAuthUI();
        await updatePostBuildAccess();
        openAuthModal("Your session expired. Log in to post your build.");
        return;
      }

      if (!res.ok) {
        errorEl.textContent = data.error || "Failed to post build.";
        return;
      }

      window.location.href = `./build.html?build_id=${encodeURIComponent(data.build_id)}`;
    } catch {
      errorEl.textContent = "Could not connect to create_build.php.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Post build";
    }
  });

  syncPostAttachmentCounter();
}

function formatColumnLabel(columnName) { // Used in: loadUserLayouts (user_layout.html)
  return columnName
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function isSafeImageSrc(value) { // Used in: loadBuildsPage, loadUserLayouts (index.html, settings.html, user_layout.html)
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return false;
  return /^(https?:\/\/|\.\/|\.\.\/|\/|[a-zA-Z0-9_\-./]+\.(png|jpe?g|webp|gif|svg)(\?.*)?$)/i.test(
    trimmed
  );
}

async function loadUserLayouts() { // Used in: updateUserLayoutAccess (user_layout.html)
  const statusEl = document.querySelector("#layout-status");
  const contentEl = document.querySelector("#layout-content");
  const countEl = document.querySelector("#layout-count");
  const listEl = document.querySelector("#layout-list");
  if (!contentEl || !listEl) return;

  if (statusEl) {
    statusEl.hidden = false;
    statusEl.textContent = "Loading layouts...";
  }
  contentEl.hidden = true;

  try {
    const res = await fetch("./user_layout.php");
    const data = await res.json();

    if (res.status === 401 && data.auth_required) {
      currentUser = null;
      clearPendingActions();
      pendingUserLayout = true;
      updateAuthUI();
      if (statusEl) statusEl.hidden = true;
      const promptEl = document.querySelector("#layout-login-prompt");
      if (promptEl) promptEl.hidden = false;
      openAuthModal("Your session expired. Log in to view your user layouts.");
      return;
    }

    if (!res.ok) {
      if (statusEl) statusEl.textContent = data.error || "Failed to load user layouts.";
      return;
    }

    const layouts = Array.isArray(data.layouts) ? data.layouts : [];
    if (countEl) {
      countEl.textContent = `${layouts.length} ${layouts.length === 1 ? "layout" : "layouts"}`;
    }

    const primaryKeys = new Set([
      "layout_name",
      "controll_style",
      "hud_share_code",
      "layout_image",
      "img",
    ]);

    listEl.innerHTML = layouts.length
      ? layouts
          .map((row) => {
            const title = row.layout_name || "Untitled layout";
            const styleBadge = row.controll_style
              ? `<span class="layout-style-badge">${escapeHtml(row.controll_style)}</span>`
              : "";

            const shareHtml =
              "hud_share_code" in row
                ? row.hud_share_code
                  ? `<div class="layout-share-inline">
                       <code>${escapeHtml(row.hud_share_code)}</code>
                       <button type="button" class="page-btn" data-copy-code="${escapeHtml(row.hud_share_code)}">Copy</button>
                     </div>`
                  : `<p class="layout-muted">HUD share code: Not set</p>`
                : "";

            const rawImage = String(row.img || row.layout_image || "").trim();
            const imageHtml = rawImage
              ? isSafeImageSrc(rawImage)
                ? `<div class="layout-image-wrap">
                     <img
                       class="layout-image"
                       src="${escapeHtml(rawImage)}"
                       data-raw-src="${escapeHtml(rawImage)}"
                       alt="${escapeHtml(title)} layout screenshot"
                     />
                   </div>`
                : `<p class="layout-muted">Layout image: <code>${escapeHtml(rawImage)}</code></p>`
              : "";

            const fieldRows = Object.entries(row)
              .filter(([key]) => !primaryKeys.has(key))
              .map(([key, val]) => {
                const display = val === null || val === "" ? "—" : String(val);
                return `
                  <div class="layout-field-row">
                    <dt>${escapeHtml(formatColumnLabel(key))}</dt>
                    <dd>${escapeHtml(display)}</dd>
                  </div>
                `;
              })
              .join("");

            const fieldsHtml = fieldRows ? `<dl class="layout-fields">${fieldRows}</dl>` : "";

            return `
              <article class="layout-card">
                <div class="layout-card-head">
                  <h2>${escapeHtml(title)}</h2>
                  ${styleBadge}
                </div>
                ${shareHtml}
                ${imageHtml}
                ${fieldsHtml}
              </article>
            `;
          })
          .join("")
      : `<p class="layout-muted">No layouts saved in user_layouts yet.</p>`;

    // Fallback text if a stored image path fails to load
    listEl.querySelectorAll("img.layout-image").forEach((img) => {
      img.addEventListener("error", () => {
        const wrap = img.closest(".layout-image-wrap");
        if (wrap) {
          wrap.innerHTML = `<p class="layout-muted">Image unavailable: <code>${escapeHtml(img.dataset.rawSrc || "")}</code></p>`;
        }
      });
    });

    if (statusEl) statusEl.hidden = true;
    contentEl.hidden = false;
  } catch {
    if (statusEl) statusEl.textContent = "Could not connect to user_layout.php.";
  }
}

async function updateUserLayoutAccess() { // Used in: setupAuth, init (user_layout.html)
  const page = document.querySelector("#user-layout-page");
  if (!page) return;

  const promptEl = document.querySelector("#layout-login-prompt");
  const contentEl = document.querySelector("#layout-content");
  const statusEl = document.querySelector("#layout-status");

  if (!currentUser) {
    if (promptEl) promptEl.hidden = false;
    if (contentEl) contentEl.hidden = true;
    if (statusEl) statusEl.hidden = true;
    return;
  }

  if (promptEl) promptEl.hidden = true;
  await loadUserLayouts();
}

function setupUserLayout() { // Used in: init (user_layout.html)
  const page = document.querySelector("#user-layout-page");
  if (!page) return;

  document.querySelector("#layout-open-login")?.addEventListener("click", () => {
    clearPendingActions();
    pendingUserLayout = true;
    openAuthModal("Log in to view your user layouts.");
  });

  document.querySelector("#layout-list")?.addEventListener("click", async (event) => {
    const copyBtn = event.target.closest("button[data-copy-code]");
    if (!copyBtn) return;

    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copyCode || "");
      copyBtn.textContent = "Copied!";
      setTimeout(() => {
        copyBtn.textContent = "Copy";
      }, 1500);
    } catch {
      copyBtn.textContent = "Copy failed";
    }
  });
}

async function loadUserProfile() { // Used in: updateUserProfileAccess (user.html)
  const statusEl = document.querySelector("#profile-status");
  const contentEl = document.querySelector("#profile-content");
  if (!contentEl) return;

  if (statusEl) {
    statusEl.hidden = false;
    statusEl.textContent = "Loading profile...";
  }
  contentEl.hidden = true;

  try {
    const res = await fetch("./user_profile.php");
    const data = await res.json();

    if (res.status === 401 && data.auth_required) {
      currentUser = null;
      clearPendingActions();
      pendingUserProfile = true;
      updateAuthUI();
      if (statusEl) statusEl.hidden = true;
      const promptEl = document.querySelector("#profile-login-prompt");
      if (promptEl) promptEl.hidden = false;
      openAuthModal("Your session expired. Log in to view your profile.");
      return;
    }

    if (!res.ok) {
      if (statusEl) statusEl.textContent = data.error || "Failed to load profile.";
      return;
    }

    const u = data.user || {};
    const p = data.profile || {};
    const s = data.settings || {};

    document.querySelector("#profile-role").textContent = String(u.role || "user").toUpperCase();
    document.querySelector("#profile-username").textContent = u.username || "Player";
    document.querySelector("#profile-meta").textContent =
      `${u.tag ? `#${u.tag}` : ""} · Joined ${u.created || "—"}`;

    document.querySelector("#profile-uid").textContent = p.in_game_uid || "Not set";
    document.querySelector("#profile-gun-class").textContent = p.fav_gun_class || "Not set";
    document.querySelector("#profile-region").textContent = p.region || "Not set";
    document.querySelector("#profile-ads").textContent =
      s.ads_sensitivity != null ? String(s.ads_sensitivity) : "Not set";
    document.querySelector("#profile-bio").textContent = p.bio || "No bio set yet.";

    const settingsList = document.querySelector("#profile-settings-list");
    if (settingsList) {
      const rows = [
        ["Theme Mode", s.theme_mode ?? "—"],
        ["Gyroscope", s.gyroscope_enabled ? "Enabled" : "Disabled"],
        ["Recommended Device", s.recc_device ?? "—"],
        ["Settings Code", s.Settings_code ?? "—"],
      ];
      settingsList.innerHTML = rows
        .map(
          ([label, val]) => `
            <div class="layout-field-row">
              <dt>${escapeHtml(label)}</dt>
              <dd>${escapeHtml(String(val))}</dd>
            </div>
          `
        )
        .join("");
    }

    if (statusEl) statusEl.hidden = true;
    contentEl.hidden = false;
  } catch {
    if (statusEl) statusEl.textContent = "Could not connect to user_profile.php.";
  }
}

async function updateUserProfileAccess() { // Used in: setupAuth, init (user.html)
  const page = document.querySelector("#user-profile-page");
  if (!page) return;

  const promptEl = document.querySelector("#profile-login-prompt");
  const contentEl = document.querySelector("#profile-content");
  const statusEl = document.querySelector("#profile-status");

  if (!currentUser) {
    if (promptEl) promptEl.hidden = false;
    if (contentEl) contentEl.hidden = true;
    if (statusEl) statusEl.hidden = true;
    return;
  }

  if (promptEl) promptEl.hidden = true;
  await loadUserProfile();
}

function setupUserProfile() { // Used in: init (user.html)
  const page = document.querySelector("#user-profile-page");
  if (!page) return;

  document.querySelector("#profile-open-login")?.addEventListener("click", () => {
    clearPendingActions();
    pendingUserProfile = true;
    openAuthModal("Log in to view your profile.");
  });
}

function setupSearch() { // Used in: init (index.html, settings.html)
  const form = document.querySelector("#search-form");
  const input = document.querySelector("#search-input");
  if (!form || !input) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    currentQuery = input.value.trim();
    loadBuildsPage(1);
  });

  input.addEventListener("search", () => {
    if (input.value.trim() === "" && currentQuery !== "") {
      currentQuery = "";
      loadBuildsPage(1);
    }
  });
}

function setupSettings() { // Used in: init (settings.html)
  const form = document.querySelector("#settings-form");
  if (!form) return;

  const searchInput = form.querySelector("#search-input");
  const scope = form.querySelector("#scope");
  const sort = form.querySelector("#sort");
  const resultsCount = form.querySelector("#results-count");
  const exactMatch = form.querySelector("#exact-match");
  const favoritesOnly = form.querySelector("#favorites-only");
  const resetButton = document.querySelector("#reset-settings");

  function populate(settings) { // Used in: setupSettings (init & reset) // Used in: script.js
    scope.value = settings.scope;
    sort.value = settings.sort;
    resultsCount.value = settings.resultsCount;
    exactMatch.checked = settings.exactMatch;
    if (favoritesOnly) favoritesOnly.checked = settings.favoritesOnly;
  }

  populate(readSettings());

  [scope, sort, exactMatch].forEach((el) => {
    el.addEventListener("change", () => loadBuildsPage(1));
  });

  favoritesOnly?.addEventListener("change", () => {
    if (favoritesOnly.checked && !currentUser) {
      favoritesOnly.checked = false;
      clearPendingActions();
      pendingFavoritesOnly = true;
      openAuthModal("Log in to filter by your favorite builds.");
      return;
    }
    loadBuildsPage(1);
  });

  if (searchInput) {
    searchInput.addEventListener("search", () => {
      if (searchInput.value.trim() === "" && currentQuery !== "") {
        currentQuery = "";
        loadBuildsPage(1);
      }
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (searchInput) currentQuery = searchInput.value.trim();
    if (favoritesOnly?.checked && !currentUser) {
      favoritesOnly.checked = false;
      clearPendingActions();
      pendingFavoritesOnly = true;
      openAuthModal("Log in to filter by your favorite builds.");
      return;
    }
    const settings = getActiveSettings();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    loadBuildsPage(1);
  });

  resetButton.addEventListener("click", () => {
    localStorage.removeItem(SETTINGS_KEY);
    populate(DEFAULT_SETTINGS);
    currentQuery = "";
    if (searchInput) searchInput.value = "";
    loadBuildsPage(1);
  });
}

function setupPagination() { // Used in: init (index.html, settings.html)
  const prevBtn = document.querySelector("#prev-page");
  const nextBtn = document.querySelector("#next-page");
  const jumpForm = document.querySelector("#page-jump-form");
  const pageInput = document.querySelector("#page-input");

  if (!document.querySelector("#results")) return;

  prevBtn?.addEventListener("click", () => {
    if (currentPage > 1) loadBuildsPage(currentPage - 1);
  });

  nextBtn?.addEventListener("click", () => {
    if (currentPage < totalPages) loadBuildsPage(currentPage + 1);
  });

  jumpForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const target = parseInt(pageInput.value, 10);
    if (!Number.isNaN(target)) {
      loadBuildsPage(Math.min(Math.max(1, target), totalPages));
    }
  });
}

setupAuth();
setupSettings();
setupSearch();
setupPagination();
setupPostBuild();
setupUserLayout();
setupUserProfile();
setupFavoriteButton();

checkAuthStatus().then(async () => {
  if (document.querySelector("#results")) {
    if (new URLSearchParams(window.location.search).get("mine") === "1") {
      if (currentUser) {
        myBuildsOnly = true;
        updateAuthUI();
      } else {
        clearPendingActions();
        pendingMyBuilds = true;
        openAuthModal("Log in to see your saved build cards.");
      }
    }
    loadBuildsPage(1);
  }
  await loadBuildDetail({ countView: true });
  if (document.querySelector("#post-build-page")) {
    await updatePostBuildAccess();
    if (!currentUser) {
      clearPendingActions();
      pendingPostBuild = true;
      openAuthModal("Log in to post a new build.");
    }
  }
  if (document.querySelector("#user-layout-page")) {
    await updateUserLayoutAccess();
    if (!currentUser && document.querySelector("#auth-modal")?.hidden) {
      clearPendingActions();
      pendingUserLayout = true;
      openAuthModal("Log in to view your user layouts.");
    }
  }
  if (document.querySelector("#user-profile-page")) {
    await updateUserProfileAccess();
    if (!currentUser && document.querySelector("#auth-modal")?.hidden) {
      clearPendingActions();
      pendingUserProfile = true;
      openAuthModal("Log in to view your profile.");
    }
  }
});
