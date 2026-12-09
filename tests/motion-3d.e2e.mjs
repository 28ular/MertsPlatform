import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const PORT = 4176;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function startPreview() {
  return spawn(
    "npx",
    ["vite", "preview", "--port", String(PORT), "--strictPort", "--host", "127.0.0.1"],
    { cwd: process.cwd(), stdio: "ignore" },
  );
}

async function waitServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Preview server did not start in time");
}

async function attachApiMocks(page) {
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const p = u.pathname.replace(/^\/api\/v1/, "");

    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

    if (p === "/system/config") {
      return json({
        platform: {
          authVignettes: {
            login: [{ id: "v1", quote: "Учись каждый день", imageUrl: null }],
            register: [{ id: "v2", quote: "Начни путь в разработке", imageUrl: null }],
          },
        },
      });
    }
    if (p === "/users/me") {
      return json({
        user: {
          id: "u-student",
          login: "demo_student",
          name: "Айбек Студент",
          role: "STUDENT",
          baseRole: "STUDENT",
          activeRole: "STUDENT",
          availableRoles: ["STUDENT"],
          groupNumber: "py-01",
          currentMonth: 1,
          streakCount: 7,
          streakFreezes: 2,
          deadlineBoosters: 1,
          totalScore: 420,
          tasksAcceptedCount: 12,
          availableCoins: 950,
          activeAvatarFrame: "neon",
          avatarFrame: "neon",
          unlockedAvatarFrames: ["gold", "neon"],
        },
        activeRole: "STUDENT",
        baseRole: "STUDENT",
        availableRoles: ["STUDENT"],
        isTelegramConnected: true,
        telegramUsername: "aibek_tg",
        streakFreezes: 2,
        deadlineBoosters: 1,
        unreadNotificationsCount: 0,
        availableCoins: 950,
        stats: { totalScore: 420, tasksAcceptedCount: 12, streakCount: 7 },
      });
    }
    if (p === "/notifications") return json({ unreadCount: 0, notifications: [] });
    if (p === "/schedule") {
      return json({
        nextLesson: { title: "React Hooks & Motion", startsAt: new Date(Date.now() + 3600_000).toISOString() },
        lessons: [],
      });
    }
    if (p === "/geekcoin/student/current") {
      return json({ remainingTransfers: 4, transfersLimit: 4, nominalAmount: 200 });
    }
    if (p.startsWith("/lessons")) {
      return json({
        lessons: [
          { id: "l1", order: 1, month: 1, title: "Введение в React", youtubeId: "dQw4w9WgXcQ" },
          { id: "l2", order: 2, month: 1, title: "Компоненты и состояние", youtubeId: "dQw4w9WgXcQ" },
        ],
        totalPages: 1,
      });
    }
    if (p === "/tasks") {
      return json({
        tasks: [
          {
            id: "t1",
            order: 1,
            month: 1,
            title: "Сверстать лендинг",
            description: "Адаптивная вёрстка",
            topic: "Frontend",
            maxScore: 100,
            deadline: new Date(Date.now() + 86400_000).toISOString(),
            mySubmission: null,
          },
          {
            id: "t2",
            order: 2,
            month: 1,
            title: "API интеграция",
            description: "Работа с fetch",
            topic: "Backend",
            maxScore: 100,
            deadline: new Date(Date.now() + 172800_000).toISOString(),
            mySubmission: { status: "ACCEPTED", score: 95 },
          },
        ],
        totalPages: 1,
      });
    }
    if (p === "/roadmap") {
      return json({
        month: 1,
        activeMonth: 1,
        availableMonths: [1],
        branches: [
          {
            name: "Frontend",
            nodes: [
              { lessonId: "l1", title: "Введение в React", status: "COMPLETED", progress: 100, tasks: [] },
              { lessonId: "l2", title: "Компоненты", status: "ACTIVE", progress: 50, tasks: [] },
            ],
          },
        ],
      });
    }
    if (p === "/leaderboard") {
      return json({
        page: 1,
        totalPages: 1,
        leaderboard: [
          { id: "u1", rank: 1, name: "Айбек", login: "aibek", groupNumber: "py-01", totalScore: 420, tasksAcceptedCount: 12, tasksSentCount: 12, streakCount: 7, avatarFrame: "neon" },
          { id: "u2", rank: 2, name: "Алина", login: "alina", groupNumber: "py-01", totalScore: 380, tasksAcceptedCount: 10, tasksSentCount: 11, streakCount: 5, avatarFrame: "gold" },
        ],
      });
    }
    if (p === "/leaderboard/groups") {
      return json({
        groups: [
          { groupNumber: "py-01", rank: 1, averageScore: 400, totalScore: 800, studentsCount: 12, activeStudentsCount: 10, acceptedTasksCount: 22 },
        ],
      });
    }
    if (p === "/shop/products") {
      return json({
        page: 1,
        totalPages: 1,
        availableCoins: 950,
        products: [
          { id: "p1", title: "Рамка «Пламя»", description: "Огненная 3D-рамка", priceCoins: 300, stock: 10, itemType: "AVATAR_FRAME", metadata: { frameSlug: "flame" } },
          { id: "p2", title: "Худи Merts", description: "Тёплое худи", priceCoins: 800, stock: 5, itemType: "PHYSICAL", metadata: {} },
        ],
      });
    }
    if (p === "/shop/orders/my") return json({ orders: [] });
    if (p === "/achievements" || p === "/users/me/achievements") {
      return json({
        achievements: [
          { id: "a1", code: "FIRST_TASK", title: "Первое ДЗ", description: "Сдай первое задание", points: 50, isUnlocked: true },
          { id: "a2", code: "STREAK_7", title: "7 дней подряд", description: "Держи стрик неделю", points: 100, isUnlocked: false },
        ],
      });
    }
    if (p === "/hackathons") {
      return json({
        hackathons: [
          { id: "h1", title: "Merts Winter Sprint", description: "48 часов кода", status: "FINISHED", endsAt: "2026-12-01T18:00:00Z", isParticipating: false },
        ],
      });
    }
    if (p === "/hackathons/h1") {
      return json({
        id: "h1",
        title: "Merts Winter Sprint",
        description: "48 часов кода",
        caseBrief: "Создать прототип",
        status: "FINISHED",
        endsAt: "2026-12-01T18:00:00Z",
        serverTime: "2026-12-08T12:00:00Z",
        eligibleMembers: [],
        teams: [],
        podium: [
          { place: 1, prizeCoins: 500, mentorScore: 98, team: { id: "tm1", name: "Quantum", members: [{ id: "u1", name: "Айбек" }] } },
          { place: 2, prizeCoins: 300, mentorScore: 92, team: { id: "tm2", name: "Nebula", members: [{ id: "u2", name: "Алина" }] } },
          { place: 3, prizeCoins: 200, mentorScore: 87, team: { id: "tm3", name: "Pulse", members: [{ id: "u3", name: "Тимур" }] } },
        ],
      });
    }
    if (p === "/profile/documents") return json([]);
    if (p === "/feedback") return json([]);
    if (p === "/referrals") return json({ referrals: [], referralCode: "MP-DEMO", totalBonus: 0 });
    return json({});
  });
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    docScroll: document.documentElement.scrollWidth,
    bodyScroll: document.body.scrollWidth,
  }));
  assert(
    metrics.docScroll <= metrics.innerWidth && metrics.bodyScroll <= metrics.innerWidth,
    `${label}: horizontal overflow detected (${JSON.stringify(metrics)})`,
  );
}

async function runViewportSuite(browser, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const networkErrors = [];
  let scheduleRequests = 0;

  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/v1/schedule") scheduleRequests += 1;
  });
  page.on("response", (response) => {
    if (new URL(response.url()).origin === BASE_URL && response.status() >= 400) {
      networkErrors.push(`${response.status()} ${response.url()}`);
    }
  });

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    console.error("[pageerror]", err);
    pageErrors.push(String(err));
  });

  await attachApiMocks(page);

  // 1. /auth <-> /register
  await page.goto(`${BASE_URL}/auth`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");
  await assertNoHorizontalOverflow(page, `/auth ${viewport.width}`);
  await page.click('a[href="/register"]');
  await page.waitForURL("**/register");
  await assertNoHorizontalOverflow(page, `/register ${viewport.width}`);

  // Set session for protected routes
  await page.evaluate(() => {
    localStorage.setItem("accessToken", "demo-access-token");
    localStorage.setItem("refreshToken", "demo-refresh-token");
  });

  // 2. /main — check 3D Hero (canvas or fallback) + NO overlap with hero content
  await page.goto(`${BASE_URL}/main`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="hero-3d-stage"]');
  await page.waitForTimeout(700);
  await assertNoHorizontalOverflow(page, `/main ${viewport.width}`);

  const heroCheck = await page.evaluate(() => {
    const content = document.querySelector('[data-testid="hero-content"]');
    const stage = document.querySelector('[data-testid="hero-3d-stage"]');
    const hasVisual = Boolean(stage?.querySelector("canvas") || stage?.querySelector('[data-testid="hero-3d-fallback"]'));
    const c = content.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const overlaps = !(c.right <= s.left + 1 || s.right <= c.left + 1 || c.bottom <= s.top + 1 || s.bottom <= c.top + 1);
    return { hasVisual, overlaps, c, s };
  });
  assert(heroCheck.hasVisual, `/main ${viewport.width}: Hero 3D canvas or fallback missing`);
  assert(!heroCheck.overlaps, `/main ${viewport.width}: Hero text overlaps 3D stage: ${JSON.stringify(heroCheck)}`);

  const nextLesson = page.getByTestId("home-next-lesson");
  await nextLesson.getByText("React Hooks & Motion", { exact: true }).waitFor();
  await nextLesson.click();
  await page.getByRole("heading", { name: "Расписание занятий" }).waitFor();
  await page.getByText(/До начала урока «React Hooks & Motion»/).waitFor();
  await assertNoHorizontalOverflow(page, `/schedule ${viewport.width}`);
  assert.equal(scheduleRequests, 1, `${viewport.width}: /main and /schedule should share one request`);

  // 3. /lessons
  await page.goto(`${BASE_URL}/lessons`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");
  await page.waitForTimeout(300);
  await assertNoHorizontalOverflow(page, `/lessons ${viewport.width}`);

  // 4. /tasks
  await page.goto(`${BASE_URL}/tasks`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");
  await page.waitForTimeout(300);
  await assertNoHorizontalOverflow(page, `/tasks ${viewport.width}`);

  // 5. /leaderboard
  await page.goto(`${BASE_URL}/leaderboard`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#ranking-title");
  await page.waitForTimeout(300);
  await assertNoHorizontalOverflow(page, `/leaderboard ${viewport.width}`);
  await page.getByRole("button", { name: "Битва групп" }).click();
  await page.waitForTimeout(300);
  await assertNoHorizontalOverflow(page, `/leaderboard?tab=groups ${viewport.width}`);

  // 6. /shop + 3D coin + PurchaseDialog 3D frame preview
  await page.goto(`${BASE_URL}/shop`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="shop-balance-showcase"]');
  await page.waitForTimeout(600);
  await assertNoHorizontalOverflow(page, `/shop ${viewport.width}`);
  const hasCoin = await page.evaluate(() => {
    const box = document.querySelector('[data-testid="shop-balance-showcase"]');
    return Boolean(box?.querySelector("canvas") || box?.querySelector('[data-testid="coin-3d-fallback"]'));
  });
  assert(hasCoin, `/shop ${viewport.width}: 3D coin canvas or fallback missing`);
  await page.getByRole("button", { name: "Рамка «Пламя»" }).click();
  await page.waitForSelector('[data-testid="frame-3d-preview"]');
  await page.getByRole("button", { name: "Отмена" }).click();

  // 7. /achievements
  await page.goto(`${BASE_URL}/achievements`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h2");
  await page.waitForTimeout(300);
  await assertNoHorizontalOverflow(page, `/achievements ${viewport.width}`);

  // 8. /profile + 4 frames 3D preview
  await page.goto(`${BASE_URL}/profile`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");
  await page.waitForTimeout(400);
  await assertNoHorizontalOverflow(page, `/profile ${viewport.width}`);
  await page.getByRole("button", { name: "Редактировать", exact: true }).click();
  await page.waitForSelector('[data-testid="frame-3d-preview"]');
  await page.getByRole("button", { name: "Закрыть" }).click();

  // 9. /about
  await page.goto(`${BASE_URL}/about`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");
  await page.waitForTimeout(300);
  await assertNoHorizontalOverflow(page, `/about ${viewport.width}`);

  // 10. /hackathons/h1 (TOP-3 podium Tilt3DCard)
  await page.goto(`${BASE_URL}/hackathons/h1`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");
  await page.waitForTimeout(300);
  await assertNoHorizontalOverflow(page, `/hackathons/h1 ${viewport.width}`);

  await page.goto(`${BASE_URL}/roadmap`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Карта навыков" }).waitFor();
  await assertNoHorizontalOverflow(page, `/roadmap ${viewport.width}`);

  assert.equal(consoleErrors.length, 0, `${viewport.width}: console.error: ${consoleErrors.join(" | ")}`);
  assert.equal(pageErrors.length, 0, `${viewport.width}: pageerror: ${pageErrors.join(" | ")}`);
  assert.deepEqual(networkErrors, [], `${viewport.width}: failed local responses`);

  await context.close();
}

async function runReducedMotionCheck(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  await attachApiMocks(page);

  await page.goto(`${BASE_URL}/auth`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    localStorage.setItem("accessToken", "demo-access-token");
    localStorage.setItem("refreshToken", "demo-refresh-token");
  });

  await page.goto(`${BASE_URL}/main`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="hero-3d-fallback"]');
  await page.goto(`${BASE_URL}/shop`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="coin-3d-fallback"]');

  assert.equal(errors.length, 0, `reduced-motion pageerror: ${errors.join(" | ")}`);
  await context.close();
}

async function main() {
  const server = startPreview();
  try {
    await waitServer(`${BASE_URL}/`);
    const browser = await chromium.launch({ headless: true });
    try {
      await runViewportSuite(browser, { width: 1440, height: 900 });
      await runViewportSuite(browser, { width: 390, height: 844 });
      await runReducedMotionCheck(browser);
      console.log("MOTION_3D_E2E_ALL_PASSED");
    } finally {
      await browser.close();
    }
  } finally {
    server.kill("SIGTERM");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
