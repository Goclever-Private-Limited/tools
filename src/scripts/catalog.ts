const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-tool-card]"));
const searchInput = document.querySelector<HTMLInputElement>("[data-tool-search]");
const categoryButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-category-filter]"));
const favoriteButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-favorite]"));
const favoritesFilter = document.querySelector<HTMLButtonElement>("[data-favorites-filter]");
const favoritesCount = document.querySelector<HTMLElement>("[data-favorites-count]");
const resultsStatus = document.querySelector<HTMLElement>("[data-results-status]");
const clearButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-clear-filters], [data-empty-clear]"));
const clearFiltersButton = document.querySelector<HTMLButtonElement>("[data-clear-filters]");
const emptyState = document.querySelector<HTMLElement>("[data-empty-state]");
const emptyTitle = document.querySelector<HTMLElement>("[data-empty-title]");
const emptyDescription = document.querySelector<HTMLElement>("[data-empty-description]");

const storagePrefix = document.body.dataset.storagePrefix ?? "goclever-catalog:v1";
const favoritesKey = `${storagePrefix}:favorites`;
const validIds = new Set(cards.map((card) => card.dataset.toolId ?? ""));
let activeCategory = "all";
let favoritesOnly = false;
let favorites = new Set<string>();

try {
  const saved = JSON.parse(localStorage.getItem(favoritesKey) ?? "[]") as unknown;
  if (Array.isArray(saved)) {
    favorites = new Set(saved.filter((id): id is string => typeof id === "string" && validIds.has(id)));
  }
} catch {}

const saveFavorites = () => {
  try {
    localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));
  } catch {}
};

const updateFavoriteButtons = () => {
  for (const button of favoriteButtons) {
    const id = button.dataset.toolId ?? "";
    const card = cards.find((item) => item.dataset.toolId === id);
    const name = card?.querySelector("h3")?.textContent ?? "tool";
    const saved = favorites.has(id);
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", `${saved ? "Remove" : "Save"} ${name} ${saved ? "from" : "to"} favorites`);
    button.title = saved ? "Remove from favorites" : "Save to favorites";
  }
  if (favoritesCount) favoritesCount.textContent = String(favorites.size);
};

const applyFilters = () => {
  const query = searchInput?.value.trim().toLowerCase() ?? "";
  const terms = query.split(/\s+/).filter(Boolean);
  let visibleCount = 0;

  for (const card of cards) {
    const matchesQuery = terms.every((term) => card.dataset.search?.includes(term));
    const matchesCategory = activeCategory === "all" || card.dataset.category === activeCategory;
    const matchesFavorites = !favoritesOnly || favorites.has(card.dataset.toolId ?? "");
    const visible = matchesQuery && matchesCategory && matchesFavorites;
    card.hidden = !visible;
    if (visible) visibleCount += 1;
  }

  if (resultsStatus) {
    resultsStatus.textContent = visibleCount === cards.length && !query && activeCategory === "all" && !favoritesOnly
      ? `Showing all ${cards.length} tools`
      : `Showing ${visibleCount} of ${cards.length} tools`;
  }

  const filtersActive = Boolean(query) || activeCategory !== "all" || favoritesOnly;
  if (clearFiltersButton) clearFiltersButton.hidden = !filtersActive;
  if (emptyState) emptyState.hidden = visibleCount !== 0;

  if (favoritesOnly && favorites.size === 0) {
    if (emptyTitle) emptyTitle.textContent = "No favorites yet";
    if (emptyDescription) emptyDescription.textContent = "Select the star on any tool to keep it here.";
  } else {
    if (emptyTitle) emptyTitle.textContent = "No tools found";
    if (emptyDescription) emptyDescription.textContent = "Try a broader search or clear the current filters.";
  }
};

const clearFilters = () => {
  if (searchInput) searchInput.value = "";
  activeCategory = "all";
  favoritesOnly = false;
  favoritesFilter?.setAttribute("aria-pressed", "false");
  for (const button of categoryButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.categoryFilter === "all"));
  }
  applyFilters();
};

searchInput?.addEventListener("input", applyFilters);

for (const button of categoryButtons) {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.categoryFilter ?? "all";
    for (const item of categoryButtons) item.setAttribute("aria-pressed", String(item === button));
    applyFilters();
  });
}

favoritesFilter?.addEventListener("click", () => {
  favoritesOnly = !favoritesOnly;
  favoritesFilter.setAttribute("aria-pressed", String(favoritesOnly));
  applyFilters();
});

for (const button of favoriteButtons) {
  button.addEventListener("click", () => {
    const id = button.dataset.toolId ?? "";
    if (!id) return;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    saveFavorites();
    updateFavoriteButtons();
    applyFilters();
  });
}

for (const button of clearButtons) button.addEventListener("click", clearFilters);

document.addEventListener("keydown", (event) => {
  const target = event.target as HTMLElement | null;
  const isTyping = target?.matches("input, textarea, select, [contenteditable='true']");
  if (event.key === "/" && !isTyping && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    searchInput?.focus();
  }
  if (event.key === "Escape" && document.activeElement === searchInput && searchInput?.value) {
    searchInput.value = "";
    applyFilters();
  }
});

updateFavoriteButtons();
applyFilters();
