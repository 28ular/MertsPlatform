import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const baseURL = process.env.PREVIEW_URL || "http://127.0.0.1:4174";
const output = process.env.E2E_OUTPUT || "/tmp/merts-final";
await mkdir(output, { recursive: true });
const video = await readFile(process.env.E2E_VIDEO || "/home/imanchi/MertsPlatform/django_admin/admin_panel/assets/auth-background.mp4");
const portrait = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#111827"/><circle cx="150" cy="150" r="80" fill="#8b5cf6"/></svg>';
const browser = await chromium.launch({ headless: true });

async function fixture(viewport, { guest = false, tma = null, nullImages = false } = {}) {
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 768, hasTouch: viewport.width < 768 });
  await context.addInitScript(({ guest, tma }) => {
    if (!guest) localStorage.setItem("accessToken", "e2e-only");

  }, { guest, tma });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  const consoleErrors = [];
  const unknown = [];
  const requests = [];
  const purchaseCalls = [];
  const patches = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
  const user = { id: "u1", login: "student", name: "Тестовый студент", role: "STUDENT", groupNumber: "G2", currentMonth: 2,
    avatarUrl: "/api/v1/media/avatar", bannerUrl: null, avatarFrame: null, activeAvatarFrame: null,
    unlockedAvatarFrames: ["gold"], streakCount: 5, streakFreezes: 2, deadlineBoosters: 1, totalScore: 2400, tasksAcceptedCount: 12 };
  const profile = { user, availableCoins: 1000, totalEarnedPoints: 2400, spentPoints: 1400,
    streakFreezes: 2, deadlineBoosters: 1, stats: { totalScore: 2400, tasksAcceptedCount: 12, streakCount: 5 }, isTelegramConnected: false, telegramUsername: null };
  const products = [
    { id: "shirt", title: "Футболка Merts", description: "Мерч для студентов", itemType: "PHYSICAL", priceCoins: 200, stock: 4, imageUrl: "/api/v1/media/shirt", metadata: {} },
    { id: "soldout", title: "Худи", description: "Лимитированная серия", itemType: "PHYSICAL", priceCoins: 100, stock: 0, imageUrl: "", metadata: {} },
    { id: "expensive", title: "Рюкзак", description: "Для учёбы", itemType: "PHYSICAL", priceCoins: 3000, stock: 1, imageUrl: "", metadata: {} },
    { id: "shield", title: "Щит стрика", description: "Защита от пропуска", itemType: "STREAK_FREEZE", priceCoins: 100, stock: 10, imageUrl: "", metadata: {} },
    { id: "deadline", title: "Купон +24ч", description: "Продление задания", itemType: "DEADLINE_EXTEND", priceCoins: 150, stock: 10, imageUrl: "", metadata: {} },
    ...["gold", "neon", "flame", "cyber"].map((slug) => ({ id: slug, title: `Рамка ${slug}`, description: "Оформление профиля", itemType: "AVATAR_FRAME", metadata: { frameSlug: slug }, priceCoins: 100, stock: 10, imageUrl: "" })),
  ];
  const orders = [
    { id: "old", productId: "shirt", productTitle: "Старая футболка", priceCoins: 200, status: "COMPLETED", createdAt: "2026-12-01T10:00:00Z" },
    { id: "cancelled", productId: "soldout", productTitle: "Отменённое худи", priceCoins: 100, status: "CANCELLED", createdAt: "2026-12-02T10:00:00Z" },
  ];
  const completed = new Map();
  const state = { purchaseMode: "ok", leaderboardError: false, catalogError: false, profileError: false, groupEmpty: false };
  await context.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace("/api/v1", "");
    const method = request.method();
    requests.push(`${method} ${path}${url.search}`);
    const reply = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (method === "OPTIONS") return route.fulfill({ status: 204 });
    if (path === "/system/config") return reply({ platform: { authBackgroundVideoUrl: nullImages ? null : "/api/v1/media/auth-bg",
      authVignette: { login: { imageUrl: nullImages ? null : "/api/v1/media/login", quote: "Учись и создавай" }, register: { imageUrl: nullImages ? null : "/api/v1/media/register", quote: "Начни свой путь" } } } });
    if (path === "/media/auth-bg") {
      const range = request.headers().range?.match(/bytes=(\d+)-(\d*)/);
      const start = Number(range?.[1] || 0), end = range?.[2] ? Number(range[2]) : video.length - 1;
      const headers = { "accept-ranges": "bytes", "content-length": String(end - start + 1) };
      if (range) headers["content-range"] = `bytes ${start}-${end}/${video.length}`;
      return route.fulfill({ status: range ? 206 : 200, contentType: "video/mp4", headers, body: video.subarray(start, end + 1) });
    }
    if (path.startsWith("/media/")) return route.fulfill({ contentType: "image/svg+xml", body: portrait });
    if (path === "/users/me" && method === "GET") return state.profileError ? reply({ message: "Unavailable" }, 500) : reply(profile);
    if (path === "/users/me" && method === "PATCH") {
      const body = request.postDataJSON(); patches.push(body);
      assert.deepEqual(Object.keys(body), ["activeAvatarFrame"]);
      assert(body.activeAvatarFrame === null || user.unlockedAvatarFrames.includes(body.activeAvatarFrame));
      user.activeAvatarFrame = body.activeAvatarFrame; user.avatarFrame = body.activeAvatarFrame;
      return reply({ user });
    }
    if (path === "/leaderboard/groups") return state.leaderboardError ? reply({ message: "Unavailable" }, 500) : reply(state.groupEmpty ? [] : [
      { rank: 1, groupNumber: "G2", averageScore: 85.25, totalScore: 2400, studentsCount: 10, activeStudentsCount: 8, acceptedTasksCount: 12 },
      { rank: 2, groupNumber: "G0", averageScore: 0, totalScore: 0, studentsCount: 5, activeStudentsCount: 0, acceptedTasksCount: 0 },
    ]);
    if (path === "/leaderboard") {
      const page = Number(url.searchParams.get("page"));
      return reply({ leaderboard: [{ ...user, id: `rank-${page}`, rank: page, avatarFrame: "neon", tasksSentCount: 15 }], totalPages: 2, page, total: 2, limit: 1, month: 2 });
    }
    if (path === "/shop/products") {
      if (state.catalogError) return reply({ message: "Unavailable" }, 500);
      const page = Number(url.searchParams.get("page"));
      return reply({ products: products.slice((page - 1) * 3, page * 3), totalPages: 3, availableCoins: profile.availableCoins, totalEarnedPoints: profile.totalEarnedPoints, spentPoints: profile.spentPoints });
    }
    if (path === "/shop/orders/my") return reply(orders);
    if (path === "/shop/orders") {
      const body = request.postDataJSON(); purchaseCalls.push(body);
      assert.deepEqual(Object.keys(body).sort(), ["expectedPriceCoins", "productId", "requestId"]);
      assert.match(body.requestId, /^[0-9a-f-]{36}$/);
      const product = products.find((item) => item.id === body.productId);
      assert.equal(body.expectedPriceCoins, product.priceCoins);
      if (state.purchaseMode === "conflict") return reply({ detail: "Price changed" }, 409);
      if (!completed.has(body.requestId)) {
        profile.availableCoins -= product.priceCoins; profile.spentPoints += product.priceCoins; product.stock -= 1;
        if (product.itemType === "STREAK_FREEZE") user.streakFreezes = ++profile.streakFreezes;
        if (product.itemType === "DEADLINE_EXTEND") user.deadlineBoosters = ++profile.deadlineBoosters;
        if (product.itemType === "AVATAR_FRAME") user.unlockedAvatarFrames.push(product.metadata.frameSlug);
        const order = { id: `order-${orders.length}`, productId: product.id, productTitle: product.title, priceCoins: product.priceCoins,
          status: product.itemType === "PHYSICAL" ? "PENDING" : "COMPLETED", createdAt: new Date().toISOString() };
        orders.push(order);
        completed.set(body.requestId, { order, availableCoins: profile.availableCoins, totalEarnedPoints: profile.totalEarnedPoints, spentPoints: profile.spentPoints });
      }
      if (state.purchaseMode === "lost-response") { state.purchaseMode = "ok"; return route.abort("timedout"); }
      return reply(completed.get(body.requestId), 201);
    }
    if (path === "/achievements") return reply({ achievements: [] });
    if (path === "/achievements/a1") return reply({ id: "a1", title: "Первый шаг", description: "Сдайте работу", criteria: "Сдать ДЗ", isUnlocked: true,
      points: 10, unlockedCount: 4, recentAchievers: ["gold", "neon", "flame", "cyber"].map((frame) => ({ id: frame, login: frame, avatarUrl: "/api/v1/media/avatar", avatarFrame: frame, awardedAt: "2026-12-01T10:00:00Z" })) });
    if (path === "/auth/telegram-webapp") return reply(tma === "linked" ? { linked: true, accessToken: "e2e", refreshToken: "e2e-refresh", user } : { linked: false });
    if (path === "/auth/telegram-webapp/link") return reply({ accessToken: "e2e", refreshToken: "e2e-refresh", user });
    if (path === "/lessons") return reply({ lessons: [] });
    unknown.push(`${method} ${path}`);
    return reply({ message: "Unmocked request" }, 500);
  });
  async function go(path) {
    await page.goto(`${baseURL}${path}`);
    await page.mouse.move(viewport.width - 10, 5);
    await page.getByRole("heading", { level: 1 }).waitFor();
  }
  async function overflow() {
    const widths = await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth, document.body.scrollWidth]);
    assert(widths.every((w) => w <= viewport.width), JSON.stringify(widths));
  }
  async function targets(scope = page) {
    const small = await scope.locator("button, select, input:not([type=file]), a, summary").evaluateAll((elements) => elements.filter((el) => {
      const r = el.getBoundingClientRect(); const style = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none" && (r.width < 43.9 || r.height < 43.9);
    }).map((el) => ({ text: el.textContent || el.getAttribute("aria-label"), width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height })));
    assert.deepEqual(small, []);
  }
  return { context, page, go, overflow, targets, errors, consoleErrors, unknown, requests, user, profile, products, purchaseCalls, patches, state };
}

try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }, { width: 375, height: 844 }]) {
    const f = await fixture(viewport, { guest: true });
    const { page } = f;
    await f.go("/auth");
    await page.getByText("«Учись и создавай»", { exact: true }).waitFor();
    const videoNode = await page.locator("video").elementHandle();
    await page.waitForFunction(() => document.querySelector("video").currentTime > .1);
    const before = await page.locator("video").evaluate((v) => v.currentTime);
    await page.getByRole("link", { name: "Нет аккаунта? Зарегистрироваться" }).click();
    await page.waitForURL("**/register");
    await page.getByRole("heading", { name: "Регистрация" }).waitFor();
    assert.equal(await page.locator("video").evaluate((v, old) => v === old, videoNode), true);
    assert(await page.locator("video").evaluate((v) => v.currentTime) >= before);
    assert.equal(await page.locator("form input").count(), 3);
    await page.getByRole("button", { name: "Показать пароль" }).click();
    assert.equal(await page.getByLabel("Пароль", { exact: true }).getAttribute("type"), "text");
    const active = page.locator('[data-vignette="register"]');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-vignette="register"]')).opacity === "1");
    assert.equal(await active.getAttribute("aria-hidden"), "false");
    assert((await active.locator("img").getAttribute("src")).includes("sslip.io/api/v1/media/register"));
    await page.locator("aside").evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
    const positions = await page.evaluate(() => ({ form: document.querySelector("form").getBoundingClientRect().toJSON(), vignette: document.querySelector("aside").getBoundingClientRect().toJSON() }));
    if (viewport.width >= 1024) assert(positions.vignette.x < positions.form.x);
    else assert(positions.vignette.bottom <= positions.form.y);
    await f.overflow(); await f.targets();
    await page.screenshot({ path: `${output}/auth-register-${viewport.width}.png`, fullPage: true });
    await page.getByRole("link", { name: "Уже есть аккаунт? Войти" }).click();
    await page.waitForURL("**/auth");
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-vignette="login"]')).opacity === "1");
    assert.equal(await page.locator("video").evaluate((v, old) => v === old, videoNode), true);
    await f.go("/login");
    await page.getByRole("heading", { name: "Добро пожаловать" }).waitFor();
    assert.deepEqual(f.errors, []); assert.deepEqual(f.consoleErrors, []); assert.deepEqual(f.unknown, []);
    await f.context.close();
    const fallback = await fixture(viewport, { guest: true, nullImages: true });
    await fallback.go("/register");
    await fallback.page.locator('[data-vignette="register"] [aria-label="MertsPlatform"]').waitFor();
    assert.equal(await fallback.page.locator("aside img").count(), 0);
    await fallback.overflow(); await fallback.context.close();
    console.log(`PASS auth ${viewport.width}: swap/video identity/time, vignette image/null, 3 fields, 44px, overflow, console`);

    const f2 = await fixture(viewport);
    const p = f2.page;
    await f2.go("/leaderboard");
    await p.getByRole("heading", { name: "#1 · Тестовый студент" }).waitFor();
    assert.equal(await p.locator('[data-frame="neon"]').count(), 1);
    await p.getByRole("button", { name: "Далее", exact: true }).click();
    await p.getByText("Страница 2 из 2").waitFor();
    await p.getByRole("button", { name: "Битва групп", exact: true }).click();
    await p.getByRole("heading", { name: "#1 · Группа G2" }).waitFor();
    await p.getByText("85,25", { exact: false }).waitFor();
    for (const label of ["Общий опыт", "Студентов", "Активных студентов", "Принятых ДЗ"]) assert.equal(await p.getByText(label, { exact: true }).count(), 2);
    await p.getByLabel("Месяц рейтинга").selectOption("3");
    await p.waitForResponse((res) => res.url().includes("/leaderboard/groups?month=3"));
    await f2.overflow(); await f2.targets(p.locator("main")); await f2.targets(p.locator("header"));
    await p.screenshot({ path: `${output}/groups-${viewport.width}.png`, fullPage: true });
    await f2.go("/shop");
    const cards = p.locator('article[class*="card"]');
    await p.getByRole("heading", { name: "Рамка cyber", exact: true }).waitFor();
    assert.equal(await cards.count(), 9);
    const columns = await p.locator('[class*="grid"]').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    assert.equal(columns, viewport.width < 768 ? 1 : 3);
    for (const [label, count] of [["Мерч", 3], ["Бустеры", 2], ["Рамки профиля", 4], ["Все", 9]]) {
      await p.getByRole("button", { name: label, exact: true }).click();
      await p.waitForFunction((count) => document.querySelectorAll('article[class*="card"]').length === count, count);
    }
    const product = (name) => cards.filter({ has: p.getByRole("heading", { name, exact: true }) });
    assert(await product("Худи").getByRole("button", { name: "Нет в наличии" }).isDisabled());
    assert(await product("Рюкзак").getByRole("button", { name: "Не хватает баллов" }).isDisabled());
    await product("Рюкзак").getByText("Не хватает 2000 монет.").waitFor();
    assert(await product("Рамка gold").getByRole("button", { name: "Куплено" }).isDisabled());
    await f2.overflow(); await f2.targets(p.locator("main")); await f2.targets(p.locator("header"));
    await p.screenshot({ path: `${output}/shop-${viewport.width}.png`, fullPage: true });
    const shirtBuy = product("Футболка Merts").getByRole("button", { name: "Купить", exact: true });
    await shirtBuy.click();
    let dialog = p.getByRole("dialog");
    await dialog.getByText("1000 → 800", { exact: false }).waitFor();
    await dialog.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
    const rect = await dialog.boundingBox();
    if (viewport.width < 768) assert(Math.abs(rect.y + rect.height - viewport.height) < 2);
    else assert(Math.abs(rect.x + rect.width / 2 - viewport.width / 2) < 2);
    await f2.targets(dialog);
    await p.screenshot({ path: `${output}/purchase-${viewport.width}.png`, fullPage: true });
    await dialog.getByRole("button", { name: "Отмена" }).click();
    assert.equal(f2.purchaseCalls.length, 0);
    await shirtBuy.click();
    await dialog.getByRole("button", { name: "Подтвердить покупку", exact: true }).dblclick();
    await p.getByText("Покупка «Футболка Merts» выполнена").waitFor();
    assert.equal(f2.purchaseCalls.length, 1); assert.equal(f2.profile.availableCoins, 800);
    await product("Футболка Merts").getByText("Остаток: 3", { exact: true }).waitFor();
    await p.getByRole("button", { name: "Мои заказы", exact: true }).click();
    await p.getByText("Ожидает выдачи", { exact: true }).waitFor();
    await p.getByText("Выдано", { exact: true }).waitFor();
    await p.getByText("Отменено", { exact: true }).waitFor();
    assert.equal(await p.locator('article[class*="order"]').first().locator("h2").innerText(), "Футболка Merts");
    await p.getByRole("button", { name: "Бустеры", exact: true }).click();
    await product("Щит стрика").getByRole("button", { name: "Купить", exact: true }).click();
    await dialog.getByRole("button", { name: "Подтвердить покупку", exact: true }).click();
    await p.getByText("Покупка «Щит стрика» выполнена").waitFor();
    assert.equal(f2.profile.streakFreezes, 3);
    await product("Купон +24ч").getByRole("button", { name: "Купить", exact: true }).click();
    await dialog.getByRole("button", { name: "Подтвердить покупку", exact: true }).click();
    await p.getByText("Покупка «Купон +24ч» выполнена").waitFor();
    assert.equal(f2.profile.deadlineBoosters, 2);
    await p.getByRole("button", { name: "Рамки профиля", exact: true }).click();
    for (const slug of ["neon", "flame", "cyber"]) {
      await product(`Рамка ${slug}`).getByRole("button", { name: "Купить", exact: true }).click();
      await dialog.getByRole("button", { name: "Подтвердить покупку", exact: true }).click();
      await p.getByText(`Покупка «Рамка ${slug}» выполнена`).waitFor();
      await product(`Рамка ${slug}`).getByRole("button", { name: "Куплено", exact: true }).waitFor();
    }
    await f2.go("/profile");
    await p.getByRole("heading", { name: "Рамка аватара" }).waitFor();
    const frames = p.getByRole("region", { name: "Рамки аватара" });
    for (const [slug, label] of [["gold", "Золото"], ["neon", "Неон"], ["flame", "Пламя"], ["cyber", "Кибер"]]) {
      await frames.getByRole("button", { name: `Выбрать рамку ${label}`, exact: true }).click();
      assert.equal(await frames.getByRole("img", { name: "Предпросмотр рамки" }).getAttribute("data-frame"), slug);
      await frames.getByRole("button", { name: "Применить", exact: true }).click();
      await p.getByRole("img", { name: "Аватар профиля" }).and(p.locator(`[data-frame="${slug}"]`)).waitFor();
      assert.equal(f2.user.activeAvatarFrame, slug);
    }
    await p.getByLabel("Щиты стрика: 3").last().click();
    const shieldTip = p.getByText("Щит автоматически сохраняет стрик при пропуске дня. Доступно: 3.").last();
    await shieldTip.waitFor();
    const tipBox = await shieldTip.boundingBox();
    assert(tipBox.x >= 0 && tipBox.x + tipBox.width <= viewport.width);
    await f2.overflow(); await f2.targets(p.locator("main")); await f2.targets(p.locator("header"));
    await p.screenshot({ path: `${output}/profile-${viewport.width}.png`, fullPage: true });
    await frames.getByRole("button", { name: "Снять рамку", exact: true }).click();
    await p.getByRole("img", { name: "Аватар профиля" }).and(p.locator('[data-frame="none"]')).waitFor();
    assert.equal(f2.user.activeAvatarFrame, null);
    await f2.go("/achievements/a1");
    for (const slug of ["gold", "neon", "flame", "cyber"]) assert.equal(await p.getByRole("dialog").locator(`[data-frame="${slug}"]`).count(), 1);
    await f2.overflow();
    assert.deepEqual(f2.errors, []); assert.deepEqual(f2.consoleErrors, []); assert.deepEqual(f2.unknown, []);
    assert(f2.requests.some((request) => request.includes("/shop/products?") && request.includes("page=3")));
    await f2.context.close();
    console.log(`PASS app ${viewport.width}: leaderboard/month/pagination/groups, shop/3pages/filters/4states/modal/purchase/doubleclick/orders/inventory, 4frames/apply/remove/recent, shield, 44px, overflow, console`);
  }

  const retry = await fixture({ width: 390, height: 844 });
  await retry.go("/shop");
  const shield = retry.page.locator("article").filter({ has: retry.page.getByRole("heading", { name: "Щит стрика", exact: true }) });
  retry.state.purchaseMode = "lost-response";
  await shield.getByRole("button", { name: "Купить", exact: true }).click();
  await retry.page.getByRole("dialog").getByRole("button", { name: "Подтвердить покупку", exact: true }).click();
  await retry.page.getByRole("alert").filter({ hasText: "не спишет монеты дважды" }).waitFor();
  await retry.page.getByRole("dialog").getByRole("button", { name: "Отмена" }).click();
  await retry.go("/shop");
  await shield.getByRole("button", { name: "Купить", exact: true }).click();
  await retry.page.getByRole("dialog").getByRole("button", { name: "Подтвердить покупку", exact: true }).click();
  await retry.page.getByText("Покупка «Щит стрика» выполнена").waitFor();
  assert.equal(retry.purchaseCalls.length, 2);
  assert.equal(retry.purchaseCalls[0].requestId, retry.purchaseCalls[1].requestId);
  assert.equal(retry.profile.availableCoins, 900); assert.equal(retry.profile.streakFreezes, 3);
  retry.state.purchaseMode = "conflict";
  await shield.getByRole("button", { name: "Купить", exact: true }).click();
  await retry.page.getByRole("dialog").getByRole("button", { name: "Подтвердить покупку", exact: true }).click();
  await retry.page.getByRole("alert").filter({ hasText: "цена, остаток или баланс изменились" }).waitFor();
  assert.equal(retry.profile.availableCoins, 900);
  await retry.page.getByRole("dialog").getByRole("button", { name: "Отмена" }).click();
  retry.state.leaderboardError = true;
  await retry.page.goto(`${baseURL}/leaderboard?tab=groups`);
  await retry.page.getByText("Не удалось загрузить рейтинг.").waitFor();
  retry.state.leaderboardError = false;
  await retry.page.getByRole("button", { name: "Повторить", exact: true }).click();
  await retry.page.getByRole("heading", { name: "#1 · Группа G2" }).waitFor();
  retry.state.groupEmpty = true;
  await retry.go("/leaderboard?tab=groups&month=4");
  await retry.page.getByText("За этот месяц пока нет результатов.").waitFor();
  assert.deepEqual(retry.errors, []); assert.deepEqual(retry.unknown, []);
  await retry.context.close();
  console.log("PASS failures: lost purchase response/reopen/same UUID/no double spend, 409, leaderboard error/retry/empty");

  for (const tma of ["linked", "unlinked"]) {
    const f = await fixture({ width: 390, height: 844 }, { guest: true, tma });
    await f.page.goto(`${baseURL}/auth#tgWebAppData=test-only-init-data&tgWebAppVersion=8.0&tgWebAppPlatform=android`);
    if (tma === "unlinked") {
      await f.page.getByRole("heading", { name: "Привязать аккаунт" }).waitFor();
      await f.page.getByLabel("Логин", { exact: true }).fill("student");
      await f.page.getByLabel("Пароль", { exact: true }).fill("password-only-for-test");
      await f.page.getByRole("button", { name: "Привязать аккаунт", exact: true }).click();
    }
    await f.page.waitForURL("**/lessons");
    assert.deepEqual(f.errors, []); assert.deepEqual(f.unknown, []);
    await f.context.close();
  }
  console.log("PASS TMA: linked auto-login and unlinked account linking preserved");
} finally { await browser.close(); }
