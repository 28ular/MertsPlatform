import assert from "node:assert/strict";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="18" fill="#8b5cf6"/></svg>';
const media = "/api/v1/media/presets/icons/trophy.svg";
const lesson = (id, title, order, month = 2) => ({ id, title, order, month, youtubeId: id });
const task = (id, title, status, deadline, month = 2) => ({
  id, title, description: "Описание задания", topic: "JavaScript", month,
  order: Number(id.replace(/\D/g, "")), deadline,
  mySubmission: status ? { status } : null,
});
const achievement = (id, title, triggerType, threshold, isUnlocked = false) => ({
  id, title, triggerType, threshold, isUnlocked, isActive: true, iconUrl: media,
});

const activeTasks = [
  task("new1", "Ближайшая новая задача", null, "2026-12-07T10:00:00Z"),
  task("sent2", "Отправленная задача", "SENT", "2026-12-08T10:00:00Z"),
  task("accepted3", "Принятая задача", "ACCEPTED", null),
  task("old4", "Задача прошлого месяца", "REVISION", null, 1),
];
const revision = {
  ...task("revision5", "Доработка компонентов", "REVISION", "2026-12-06T10:00:00Z"),
  personalDeadline: "2026-12-09T10:00:00Z",
};
const latest = lesson("lesson-9", "Композиция хуков", 9);
const catalog = [
  achievement("a", "Первая работа", "ACCEPTED_TASKS", 1),
  achievement("b", "Первые баллы", "TOTAL_SCORE", 20),
  achievement("c", "Старт", "ON_REGISTER", null, true),
  achievement("d", "Первый рубеж", "ACCEPTED_TASKS", 5, true),
];

function mockApi(page, scenario) {
  const fresh = scenario === "new";
  const complete = scenario === "complete";
  const firstPage = fresh ? activeTasks.slice(0, 1) : activeTasks;
  const secondPage = fresh ? [] : [revision];
  const taskPages = complete ? [[activeTasks[2]]] : [firstPage, secondPage];
  const awards = fresh ? [] : [catalog[3], catalog[2]].map((item) => ({
    achievementId: item.id,
    achievement: item,
  }));
  const requests = new Set();

  return page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "telegram.org") return route.fulfill({ body: "", contentType: "text/javascript" });
    if (url.hostname === "www.youtube.com") return route.fulfill({ body: "<title>Video</title>", contentType: "text/html" });
    if (url.pathname === media) return route.fulfill({ body: svg, contentType: "image/svg+xml" });
    if (!url.pathname.startsWith("/api/v1/")) return route.continue();

    const headers = {
      "access-control-allow-origin": base,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "authorization,content-type",
      "access-control-allow-methods": "GET,OPTIONS",
    };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });

    requests.add(url.pathname);
    const pageNumber = Number(url.searchParams.get("page")) || 1;
    const responses = {
      "/api/v1/system/config": {},
      "/api/v1/users/me": {
        user: { id: "student", name: fresh ? "Новый студент" : "Алина", groupNumber: fresh ? "" : "JS 02",
          currentMonth: 2, avatarUrl: fresh ? "" : media, activeAvatarFrame: fresh ? null : "gold" },
        stats: { totalScore: fresh ? 0 : 42, tasksAcceptedCount: fresh ? 0 : 6, streakCount: fresh ? 0 : 3 },
        availableCoins: fresh ? 0 : 18,
        streakFreezes: fresh ? 0 : 2,
      },
      "/api/v1/tasks": { tasks: taskPages[pageNumber - 1], totalPages: taskPages.length },
      "/api/v1/tasks/new1": { task: activeTasks[0] },
      "/api/v1/lessons": pageNumber === 1
        ? { lessons: [lesson("lesson-1", "Введение", 1, 1), lesson("lesson-8", "Состояние", 8)], totalPages: 2 }
        : { lessons: [latest], totalPages: 2 },
      "/api/v1/leaderboard/groups": [{ groupNumber: "js02", rank: 2, totalScore: 126 }],
      "/api/v1/achievements": { achievements: fresh ? catalog.slice(0, 2) : catalog },
      "/api/v1/users/me/achievements": awards,
    };
    if (!(url.pathname in responses)) return route.fulfill({ status: 404, headers });
    return route.fulfill({ json: responses[url.pathname], headers });
  }).then(() => requests);
}

async function verifyDashboard(browser, viewport, scenario) {
  const touch = viewport.width <= 768;
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, timezoneId: "Asia/Bishkek" });
  try {
    await context.addInitScript(() => localStorage.setItem("accessToken", "fixture"));
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("response", (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    page.on("requestfailed", (request) => {
      if (request.failure()?.errorText !== "net::ERR_ABORTED") problems.push(`${request.url()} ${request.failure()?.errorText}`);
    });
    const requests = await mockApi(page, scenario);
    const response = await page.goto(base);
    assert.equal(response.status(), 200);
    const fresh = scenario === "new";
    await page.getByRole("heading", { name: fresh ? "Новый студент" : "Алина" }).waitFor();
    await page.getByRole("region", { name: "Достижения" }).getByText(fresh ? "Первая работа" : "Первый рубеж").waitFor();
    await page.getByRole("link", { name: /Урок 9.*Композиция хуков/ }).waitFor();
    if (!fresh) await page.getByText("2-е место").waitFor();

    assert.equal(await page.getByText("2-й месяц обучения").count(), 1);
    assert.deepEqual(await page.locator("main dl dd").allTextContents(), fresh
      ? ["0", "0", "0", "Без группы"] : ["42", "6", "3", "126"]);
    assert.equal(await page.getByRole("link", { name: fresh ? "Монеты 0" : "Монеты 18" }).getAttribute("href"), "/shop");
    assert.equal(await page.getByRole("link", { name: "Рейтинг", exact: true }).last().getAttribute("href"), "/leaderboard?tab=groups");

    const cards = page.getByRole("region", { name: "Актуальные задания" });
    if (scenario === "complete") {
      await cards.getByText("Все задания месяца приняты.").waitFor();
      const cta = page.getByRole("link", { name: "Продолжить урок" });
      await cta.click();
      await page.getByRole("heading", { name: latest.title }).waitFor();
      assert.equal(new URL(page.url()).searchParams.get("lesson"), latest.id);
      await page.goBack();
      await cards.waitFor();
    } else {
      const links = cards.getByRole("link").filter({ has: page.getByRole("heading", { level: 3 }) });
      await links.first().waitFor();
      assert.deepEqual(await links.locator("h3").allTextContents(), fresh
        ? ["Ближайшая новая задача"]
        : ["Доработка компонентов", "Ближайшая новая задача", "Отправленная задача"]);
      const cta = page.getByRole("link", { name: "Выполнить ДЗ" });
      assert.equal(await cta.getAttribute("href"), "/tasks/new1");
      if (!fresh) {
        assert.equal(await links.first().locator("time").getAttribute("datetime"), revision.personalDeadline);
        assert.equal(await page.locator('main [data-frame="gold"]').count(), 1);
        assert.equal(await page.getByText("2-е место").count(), 1);
      } else {
        await cta.click();
        await page.waitForURL("**/tasks/new1");
        await page.getByRole("heading", { name: "Ближайшая новая задача" }).waitFor();
        await page.goBack();
        await cards.waitFor();
      }
    }
    assert.equal(requests.has("/api/v1/leaderboard/groups"), !fresh);

    const images = page.locator("main img");
    for (const image of await images.all()) await image.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll("main img")].every((img) => img.complete));
    assert.ok(await images.count() >= 2);
    assert.deepEqual(await images.evaluateAll((items) => items.filter((img) => !img.naturalWidth).map((img) => img.src)), []);
    assert.deepEqual(await page.evaluate(() => ({
      viewport: innerWidth,
      body: document.body.scrollWidth,
      root: document.documentElement.scrollWidth,
    })), { viewport: viewport.width, body: viewport.width, root: viewport.width });
    assert.equal(await page.locator("main dl").evaluate((list) =>
      getComputedStyle(list).gridTemplateColumns.split(" ").length), touch ? 2 : 4);
    assert.deepEqual(problems, []);
    console.log(`PASS ${viewport.width}×${viewport.height}: ${scenario}`);
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch();
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    for (const scenario of ["active", "new", "complete"]) await verifyDashboard(browser, viewport, scenario);
  }
  const page = await browser.newPage();
  const requests = await mockApi(page, "new");
  await page.route("**/media/auth-bg", (route) => route.fulfill({ status: 204 }));
  await page.goto(base);
  await page.waitForURL("**/auth");
  assert.equal(requests.has("/api/v1/users/me"), false);
  console.log("PASS / перенаправляет гостя на /auth");
} finally {
  await browser.close();
}
