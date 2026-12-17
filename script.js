const SETTINGS_KEY = "codm-search-settings";
const VALID_SCOPES = ["All", "Assault", "SMG", "LMG", "Shotgun", "Sniper", "Marksman"];
const VALID_SORTS = ["rating", "az", "newest"];

const DEFAULT_SETTINGS = {
  scope: "All",
  sort: "rating",
  resultsCount: "12",
  exactMatch: false,
};

let currentPage = 1;
let totalPages = 1;
let currentQuery = "";
let currentUser = null;
let myBuildsOnly = false;
let pendingMyBuilds = false;
let authMode = "login";

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    return {
      scope: VALID_SCOPES.includes(saved.scope) ? saved.scope : DEFAULT_SETTINGS.scope,
      sort: VALID_SORTS.includes(saved.sort) ? saved.sort : DEFAULT_SETTINGS.sort,
      resultsCount: saved.resultsCount || DEFAULT_SETTINGS.resultsCount,
      exactMatch: Boolean(saved.exactMatch),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function getActiveSettings() {
  const form = document.querySelector("#settings-form");
  if (!form) return readSettings();

  return {
    scope: form.querySelector("#scope").value,
    sort: form.querySelector("#sort").value,
    resultsCount: form.querySelector("#results-count").value,
    exactMatch: form.querySelector("#exact-match").checked,
  };
}

function describeSettings(settings) {
  const sortLabels = {
    rating: "Highest rated",
    az: "A–Z",
    newest: "Newest first",
  };
  const scopeLabel = settings.scope === "All" ? "All gun types" : settings.scope;
  const match = settings.exactMatch ? "exact match" : "related terms";
  return `${scopeLabel} · ${sortLabels[settings.sort] || "Highest rated"} · ${match}`;
}

function updateAuthUI() {
  const authBtn = document.querySelector("#auth-btn");
  const myBuildsBtn = document.querySelector("#my-builds-btn");
  const pageTitle = document.querySelector("#page-title");

  if (!currentUser) {
    myBuildsOnly = false;
  }

  if (authBtn) {
    authBtn.textContent = currentUser
      ? `${currentUser.username}#${currentUser.tag} · Logout`
      : "Login";
  }

  if (myBuildsBtn) {
    myBuildsBtn.classList.toggle("is-active", Boolean(currentUser && myBuildsOnly));
  }

  if (pageTitle) {
    pageTitle.textContent = myBuildsOnly ? "My loadouts" : "Find your next skill";
  }
}

function openAuthModal(notice = "") {
  const modal = document.querySelector("#auth-modal");
  const noticeEl = document.querySelector("#auth-notice");
  const errorEl = document.querySelector("#auth-error");
  if (!modal) return;

  if (noticeEl) noticeEl.textContent = notice;
  if (errorEl) errorEl.textContent = "";
  modal.hidden = false;
  document.querySelector("#auth-username")?.focus();
}

function closeAuthModal() {
  const modal = document.querySelector("#auth-modal");
  if (modal) modal.hidden = true;
}

async function checkAuthStatus() {
  try {
    const res = await fetch("./auth.php");
    const data = await res.json();
    currentUser = data.logged_in ? data.user : null;
  } catch {
    currentUser = null;
  }
  updateAuthUI();
}

function setupAuth() {
  const authBtn = document.querySelector("#auth-btn");
  const myBuildsBtn = document.querySelector("#my-builds-btn");
  const closeBtn = document.querySelector("#auth-close");
  const backdrop = document.querySelector("#auth-backdrop");
  const form = document.querySelector("#auth-form");
  const toggleBtn = document.querySelector("#auth-toggle-mode");
  const titleEl = document.querySelector("#auth-modal-title");
  const submitBtn = document.querySelector("#auth-submit-btn");
  const errorEl = document.querySelector("#auth-error");

  if (authBtn) {
    authBtn.addEventListener("click", async () => {
      if (currentUser) {
        const body = new URLSearchParams({ action: "logout" });
        await fetch("./auth.php", { method: "POST", body });
        currentUser = null;
        myBuildsOnly = false;
        updateAuthUI();
        loadBuildsPage(1);
      } else {
        pendingMyBuilds = false;
        openAuthModal("");
      }
    });
  }

  if (myBuildsBtn) {
    myBuildsBtn.addEventListener("click", () => {
      if (!currentUser) {
        pendingMyBuilds = true;
        openAuthModal("Log in to see your saved build cards.");
        return;
      }
      myBuildsOnly = !myBuildsOnly;
      updateAuthUI();
      loadBuildsPage(1);
    });
  }

  closeBtn?.addEventListener("click", () => {
    pendingMyBuilds = false;
    closeAuthModal();
  });

  backdrop?.addEventListener("click", () => {
    pendingMyBuilds = false;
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

      if (pendingMyBuilds) {
        myBuildsOnly = true;
        pendingMyBuilds = false;
      }
      updateAuthUI();
      loadBuildsPage(1);
    } catch {
      if (errorEl) errorEl.textContent = "Could not connect to auth.php.";
    }
  });
}

async function loadBuildsPage(page = 1) {
  const results = document.querySelector("#results");
  const prevBtn = document.querySelector("#prev-page");
  const nextBtn = document.querySelector("#next-page");
  const pageInput = document.querySelector("#page-input");
  const totalLabel = document.querySelector("#total-pages-label");
  const summary = document.querySelector("#search-summary");

  if (!results) return;
  results.innerHTML = "<p>Loading builds...</p>";

  const settings = getActiveSettings();
  const params = new URLSearchParams({
    page: String(page),
    gun_type: settings.scope,
    sort: settings.sort,
    exact: settings.exactMatch ? "1" : "0",
    mine: myBuildsOnly ? "1" : "0",
  });
  if (currentQuery) params.set("q", currentQuery);

  try {
    const response = await fetch(`./filter.php?${params.toString()}`);
    const data = await response.json();

    if (response.status === 401 && data.auth_required) {
      currentUser = null;
      myBuildsOnly = false;
      pendingMyBuilds = true;
      updateAuthUI();
      openAuthModal("Your session expired. Log in to view your builds.");
      return;
    }

    if (!response.ok) {
      results.innerHTML = `<p>${data.error || "Failed to load builds."}</p>`;
      return;
    }

    currentPage = data.page;
    totalPages = data.total_pages;

    results.innerHTML = data.builds.length
      ? data.builds
          .map(
            (build) => `
            <article class="feature-card" data-build-id="${build.build_id}">
              <h2 class="card-title">${build.title}</h2>
              <p class="card-gun">${build.gun_name} (${build.gun_type}) · By ${build.creator_name}</p>
              <span class="card-rating">${build.avg_rating !== null ? `★ ${build.avg_rating}` : "No ratings"}</span>
            </article>
          `
          )
          .join("")
      : `<p>${myBuildsOnly ? "You haven't created any builds yet." : "No matching builds found."}</p>`;

    if (summary) {
      const scopeNote = myBuildsOnly ? "Your builds · " : "";
      const queryPrefix = currentQuery ? `Results for “${currentQuery}”: ` : "";
      summary.textContent = `${scopeNote}${queryPrefix}${data.total_items} build(s) · ${describeSettings(settings)}.`;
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

function setupSearch() {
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

function setupSettings() {
  const form = document.querySelector("#settings-form");
  if (!form) return;

  const searchInput = form.querySelector("#search-input");
  const scope = form.querySelector("#scope");
  const sort = form.querySelector("#sort");
  const resultsCount = form.querySelector("#results-count");
  const exactMatch = form.querySelector("#exact-match");
  const resetButton = form.querySelector("#reset-settings");

  function populate(settings) {
    scope.value = settings.scope;
    sort.value = settings.sort;
    resultsCount.value = settings.resultsCount;
    exactMatch.checked = settings.exactMatch;
  }

  populate(readSettings());

  [scope, sort, exactMatch].forEach((el) => {
    el.addEventListener("change", () => loadBuildsPage(1));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (searchInput) currentQuery = searchInput.value.trim();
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

function setupPagination() {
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
checkAuthStatus().then(() => loadBuildsPage(1));