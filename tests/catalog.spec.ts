import { expect, test } from "@playwright/test";
import { site } from "../src/config";
import { tools } from "../src/data/tools";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("renders the complete catalog and safe external links", async ({ page }) => {
  await expect(page).toHaveTitle(site.title);
  await expect(page.locator("[data-tool-card]")).toHaveCount(tools.length);
  await expect(page.locator("h1")).toContainText(site.heroLineOne);

  const links = page.locator("[data-external-link]");
  await expect(links).toHaveCount(tools.length);
  const invalidLinks = await links.evaluateAll((elements) =>
    elements.filter((element) => {
      const link = element as HTMLAnchorElement;
      return link.target !== "_blank" || !link.rel.includes("noopener") || !link.href.startsWith("https://");
    }).length,
  );
  expect(invalidLinks).toBe(0);
});

test("connects the Goclever websites in the footer", async ({ page }) => {
  const footerLinks = page.getByRole("navigation", { name: "Goclever websites" });
  await expect(footerLinks.getByRole("link", { name: "Goclever.in" })).toHaveAttribute("href", site.mainSiteUrl);
  await expect(footerLinks.getByRole("link", { name: site.otherSiteName })).toHaveAttribute("href", site.otherSiteUrl);
});

test("searches names, descriptions and keywords", async ({ page }) => {
  const search = page.getByRole("searchbox", { name: "Search the tool catalog" });
  const term = site.id === "devtools" ? "passphrase" : "timezone";
  const expected = site.id === "devtools" ? "Bitwarden Password Generator" : "World Time Buddy";
  await search.fill(term);
  await expect(page.locator("[data-tool-card]:visible")).toHaveCount(1);
  await expect(page.locator("[data-tool-card]:visible h3")).toHaveText(expected);

  await search.fill("definitely-not-a-real-tool-12345");
  await expect(page.locator("[data-empty-state]")).toBeVisible();
  await expect(page.locator("[data-tool-card]:visible")).toHaveCount(0);
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page.locator("[data-tool-card]:visible")).toHaveCount(tools.length);
});

test("filters by category and combines filters with search", async ({ page }) => {
  const category = tools[0].category;
  const categoryCount = tools.filter((tool) => tool.category === category).length;
  await page.locator(`[data-category-filter="${category}"]`).click();
  await expect(page.locator("[data-tool-card]:visible")).toHaveCount(categoryCount);
  await expect(page.locator(`[data-category-filter="${category}"]`)).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("searchbox").fill("definitely-not-a-real-tool-12345");
  await expect(page.locator("[data-empty-state]")).toBeVisible();
  await page.locator("[data-clear-filters]").click();
  await expect(page.locator("[data-tool-card]:visible")).toHaveCount(tools.length);
});

test("persists favorites and filters the saved tools", async ({ page }) => {
  const id = tools[0].id;
  const favorite = page.locator(`[data-favorite][data-tool-id="${id}"]`);
  await favorite.click();
  await expect(favorite).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-favorites-count]")).toHaveText("1");

  await page.reload();
  await expect(page.locator(`[data-favorite][data-tool-id="${id}"]`)).toHaveAttribute("aria-pressed", "true");
  await page.locator("[data-favorites-filter]").click();
  await expect(page.locator("[data-tool-card]:visible")).toHaveCount(1);
  await expect(page.locator("[data-tool-card]:visible")).toHaveAttribute("data-tool-id", id);

  await page.locator(`[data-favorite][data-tool-id="${id}"]`).click();
  await expect(page.locator("[data-empty-title]")).toHaveText("No favorites yet");
});

test("supports the keyboard search shortcut", async ({ page }) => {
  await page.keyboard.press("/");
  await expect(page.getByRole("searchbox")).toBeFocused();
});

test("has no horizontal page overflow on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dimensions = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width);
});

test("devtools stays dark in every system color scheme", async ({ page }) => {
  test.skip(site.id !== "devtools", "Devtools-only theme behavior");
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#theme-toggle")).toHaveCount(0);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("tools follows the system until a theme is explicitly saved", async ({ page }) => {
  test.skip(site.id !== "tools", "Everyday-tools-only theme behavior");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme-choice", "system");

  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.locator("#theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme-choice", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("#theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
