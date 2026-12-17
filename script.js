const SETTINGS_KEY = "course-search-settings";
const DEFAULT_SETTINGS = {
  scope: "Everything",
  sort: "Relevance",
  resultsCount: "12",
  exactMatch: false,
};

function readSettings() {
  try {
    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function describeSettings(settings) {
  const match = settings.exactMatch ? "exact phrases" : "related terms";
  return `${settings.scope} · ${settings.sort} · ${match}`;
}

function setupSearch() {
  const form = document.querySelector("#search-form");
  const input = document.querySelector("#search-input");
  const summary = document.querySelector("#search-summary");
  const cards = [...document.querySelectorAll(".feature-card")];

  if (!form || !input || !summary) return;

  const settings = readSettings();
  if (cards.length) {
    summary.textContent = `Searching ${describeSettings(settings).toLowerCase()}.`;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = input.value.trim().toLowerCase();

    if (!cards.length) {
      summary.textContent = query
        ? `“${input.value.trim()}” will use ${describeSettings(settings).toLowerCase()}.`
        : "Enter a phrase to preview your saved search settings.";
      return;
    }

    let visibleCount = 0;
    cards.forEach((card) => {
      const searchableText = `${card.dataset.search} ${card.textContent}`.toLowerCase();
      const isVisible = !query || searchableText.includes(query);
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    summary.textContent = query
      ? `${visibleCount} ${visibleCount === 1 ? "category" : "categories"} found for “${input.value.trim()}” · ${describeSettings(settings)}.`
      : `Showing all categories · ${describeSettings(settings)}.`;
  });
}

function setupSettings() {
  const form = document.querySelector("#settings-form");
  if (!form) return;

  const scope = form.querySelector("#scope");
  const sort = form.querySelector("#sort");
  const resultsCount = form.querySelector("#results-count");
  const exactMatch = form.querySelector("#exact-match");
  const resetButton = form.querySelector("#reset-settings");
  const message = form.querySelector("#save-message");

  function populate(settings) {
    scope.value = settings.scope;
    sort.value = settings.sort;
    resultsCount.value = settings.resultsCount;
    exactMatch.checked = settings.exactMatch;
  }

  populate(readSettings());

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const settings = {
      scope: scope.value,
      sort: sort.value,
      resultsCount: resultsCount.value,
      exactMatch: exactMatch.checked,
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    message.textContent = "Your search settings have been saved.";
  });

  resetButton.addEventListener("click", () => {
    localStorage.removeItem(SETTINGS_KEY);
    populate(DEFAULT_SETTINGS);
    message.textContent = "Settings reset to their defaults.";
  });
}

setupSearch();
setupSettings();

let currentPage = 1;
let totalPages = 1;

async function loadBuildsPage(page = 1) {
  const results = document.querySelector("#results");
  const prevBtn = document.querySelector("#prev-page");
  const nextBtn = document.querySelector("#next-page");
  const pageInput = document.querySelector("#page-input");
  const totalLabel = document.querySelector("#total-pages-label");

  if (!results) return;
  results.innerHTML = "<p>Loading builds...</p>";

  try {
    const response = await fetch(`./build.php?page=${page}`);
    const data = await response.json();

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
            <article class="feature-card" data-build-id="${build.build_id}" data-search="${build.title} ${build.gun_name} ${build.gun_type}">
              <h2 class="card-title">${build.title}</h2>
              <p class="card-gun">${build.gun_name} (${build.gun_type}) · By ${build.creator_name}</p>
              <span class="card-rating">${build.avg_rating !== null ? `★ ${build.avg_rating}` : "No ratings"}</span>
            </article>
          `
          )
          .join("")
      : "<p>No builds found.</p>";

    pageInput.value = currentPage;
    pageInput.max = totalPages;
    totalLabel.textContent = `of ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
  } catch (err) {
    console.error("Error loading builds:", err);
    results.innerHTML = "<p>Failed to load builds.</p>";
  }
}

function setupPagination() {
  const prevBtn = document.querySelector("#prev-page");
  const nextBtn = document.querySelector("#next-page");
  const jumpForm = document.querySelector("#page-jump-form");
  const pageInput = document.querySelector("#page-input");

  if (!prevBtn || !nextBtn || !jumpForm) return;

  prevBtn.addEventListener("click", () => {
    if (currentPage > 1) loadBuildsPage(currentPage - 1);
  });

  nextBtn.addEventListener("click", () => {
    if (currentPage < totalPages) loadBuildsPage(currentPage + 1);
  });

  jumpForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const target = parseInt(pageInput.value, 10);
    if (!Number.isNaN(target)) {
      loadBuildsPage(Math.min(Math.max(1, target), totalPages));
    }
  });

  loadBuildsPage(1);
}

setupPagination();