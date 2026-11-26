import { expect, test } from "@playwright/test";

test("the homepage has only Knowledge and Games", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");

  const destinations = page.getByRole("navigation").getByRole("link");
  await expect(destinations).toHaveCount(2);
  await expect(destinations.first()).toHaveAttribute("href", "/knowledge");
  await expect(destinations.last()).toHaveAttribute("href", "/games");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("iRIDE");
  for (const text of [
    "A SPACE FOR YOUR RIDES",
    "YOUR GARAGE. YOUR WORLD.",
    "พื้นที่ของคุณ",
    "คลิกโมเดลเพื่อสำรวจ",
    "เปิด Garage",
  ]) {
    await expect(page.getByText(text, { exact: false })).toHaveCount(0);
  }

  await expect(page.locator("canvas")).toBeVisible();
  expect(
    await page.evaluate(() => ({
      x: document.documentElement.scrollWidth <= innerWidth,
      y: document.documentElement.scrollHeight <= innerHeight,
    })),
  ).toEqual({ x: true, y: true });
  await page.screenshot({
    path: "output/playwright/hub-" + info.project.name + ".png",
  });

  await destinations.first().click();
  await expect(page).toHaveURL(/\/knowledge$/);
  await expect(
    page.getByRole("link", { name: /เปิด Engine Simulator/ }),
  ).toBeVisible();
  await expect(page.getByRole("navigation").getByRole("link")).toHaveCount(2);
  expect(errors).toEqual([]);
});

test("retired pages and API routes respond with 404", async ({ request }) => {
  for (const path of [
    "/garage",
    "/privacy",
    "/terms",
    "/api/garage/vehicles",
    "/api/health",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
  }

  const optimizer = await request.get(
    "/_next/image?url=%2Fhome%2Fgame-road.png&w=640&q=75",
  );
  expect(optimizer.ok()).toBe(false);

  const redirect = await request.get("/learning/engine-simulator", {
    maxRedirects: 0,
  });
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toBe("/knowledge/engine-simulator");
});

test("game and engine simulator run with local resources", async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  const unexpectedRequests: string[] = [];
  page.on("request", (request) => {
    const address = new URL(request.url());
    if (
      (address.protocol === "http:" || address.protocol === "https:") &&
      (address.origin !== origin ||
        address.pathname.startsWith("/api/") ||
        address.pathname === "/_next/image")
    ) {
      unexpectedRequests.push(address.href);
    }
  });

  await page.goto("/");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.goto("/games");
  const roadImage = page.getByRole("img", {
    name: "ถนนในเกม Traffic Endless Ride",
  });
  await expect
    .poll(() =>
      roadImage.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.getByRole("link", { name: /เริ่มเล่น/ }).click();
  await expect(
    page.getByRole("heading", { name: /TRAFFIC\s+RIDE/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "เริ่มเกม", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /TRAFFIC\s+RIDE/ }),
  ).not.toBeVisible();
  await page.keyboard.press("ArrowLeft");

  await page.goto("/knowledge");
  await page.getByRole("link", { name: /เปิด Engine Simulator/ }).click();
  await expect(
    page.getByRole("heading", { name: "Engine Simulator 3D", exact: true }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  await page
    .getByRole("button", { name: "บิดกุญแจสตาร์ท", exact: true })
    .click();
  const stop = page.getByRole("button", { name: "ดับเครื่อง", exact: true });
  await expect(stop).toBeVisible({ timeout: 10000 });
  await stop.click();
  expect(unexpectedRequests).toEqual([]);
});

test("card navigation works with WebGL unavailable and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type.includes("webgl")) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });

  await page.goto("/");
  await expect(
    page.locator("main > div[aria-hidden=true][hidden]"),
  ).toHaveCount(1);
  const destination = page.getByRole("link", { name: /Games/ });
  await destination.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/games$/);
});

test("English preference persists across navigation and refresh", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("en", { exact: true }).click();
  await expect(
    page.getByText("Get under the hood. Explore the engine."),
  ).toBeVisible();
  await page.getByRole("link", { name: /Knowledge/ }).click();
  await expect(page).toHaveURL(/\/knowledge$/);
  const launch = page.getByRole("link", { name: /Launch engine simulator/ });
  await expect(launch).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(launch).toBeVisible();
});

test("each 3D model above its card opens its section by mouse or touch", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(120000);
  for (const section of ["knowledge", "games"]) {
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error("The 3D hub canvas has no bounds");
    const link = page
      .locator("nav a")
      .filter({ hasText: new RegExp(section, "i") });
    const card = await link.boundingBox();
    if (!card) throw new Error("The section card has no bounds");
    const x = card.x + card.width / 2;
    let hitY: number | undefined;
    for (let row = 4; row <= 16; row++) {
      const y = bounds.y + (bounds.height * row) / 20;
      await page.mouse.move(x, y);
      if ((await link.getAttribute("data-active")) === "true") {
        hitY = y;
        break;
      }
    }
    if (hitY === undefined)
      throw new Error("No 3D model above the " + section + " card");
    if (isMobile) await page.touchscreen.tap(x, hitY);
    else await page.mouse.click(x, hitY);
    await expect(page).toHaveURL(new RegExp("/" + section + "$"));
  }
});
