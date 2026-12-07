import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require("/home/imanchi/.npm/_npx/9833c18b2d85bc59/node_modules/playwright");

const BASE_URL = "http://127.0.0.1:4173";

function startPreview() {
  const proc = spawn("npx", ["vite", "preview", "--port", "4173", "--strictPort", "--host", "127.0.0.1"], {
    cwd: process.cwd(),
    stdio: "ignore",
  });
  return proc;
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

function createApiMockState() {
  return {
    activeRole: "OWNER",
    mentorBalance: 650,
    studentRemaining: 4,
    payouts: [],
    helpRequests: [],
    assistantMessages: [],
    notifications: [
      { id: "n1", kind: "SYSTEM", title: "Добро пожаловать", body: "Новое расписание готово", isRead: false, createdAt: "2026-12-08T10:00:00Z" },
    ],
  };
}

async function attachApiMocks(page, state) {
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const p = u.pathname.replace(/^\/api\/v1/, "");
    const method = req.method().toUpperCase();

    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

    if (p === "/system/config") {
      return json({ platform: { authVignettes: { login: [], register: [] } } });
    }
    if (p === "/users/me") {
      return json({
        user: {
          id: "u-owner",
          login: "owner_demo",
          name: "Тест Руководитель",
          role: "OWNER",
          baseRole: "OWNER",
          activeRole: state.activeRole,
          availableRoles: ["OWNER", "CURATOR", "SENIOR_MENTOR", "MENTOR", "STUDENT"],
          groupNumber: "py-01",
          currentMonth: 1,
          streakCount: 5,
          streakFreezes: 1,
          deadlineBoosters: 1,
          totalScore: 70,
          tasksAcceptedCount: 7,
          availableCoins: 1200,
          referralCode: "MP-DEMO2026",
        },
        activeRole: state.activeRole,
        baseRole: "OWNER",
        availableRoles: ["OWNER", "CURATOR", "SENIOR_MENTOR", "MENTOR", "STUDENT"],
        isTelegramConnected: true,
        telegramUsername: "demo_tg",
        streakFreezes: 1,
        deadlineBoosters: 1,
        unreadNotificationsCount: state.notifications.filter((n) => !n.isRead).length,
        availableCoins: 1200,
        stats: { totalScore: 70, tasksAcceptedCount: 7, streakCount: 5 },
      });
    }
    if (p === "/auth/switch-role" && method === "POST") {
      const body = JSON.parse(req.postData() || "{}");
      state.activeRole = body.role;
      return json({
        activeRole: state.activeRole,
        availableRoles: ["OWNER", "CURATOR", "SENIOR_MENTOR", "MENTOR", "STUDENT"],
        user: { id: "u-owner", login: "owner_demo", name: "Тест Руководитель", role: "OWNER", activeRole: state.activeRole },
      });
    }
    if (p === "/notifications") {
      return json({
        unreadCount: state.notifications.filter((n) => !n.isRead).length,
        notifications: state.notifications,
      });
    }
    if (p === "/notifications/read-all" && method === "POST") {
      state.notifications.forEach((n) => (n.isRead = true));
      return json({ message: "All read" });
    }
    if (p === "/workspace/overview") {
      return json({
        activeRole: state.activeRole,
        groupsCount: 2,
        mentorsCount: 2,
        pendingSubmissionsCount: 1,
        totalMentorBalance: state.mentorBalance,
      });
    }
    if (p === "/workspace/groups") {
      return json([{ id: "g1", name: "py-01", month: 1, is_active: true, studentsCount: 12 }]);
    }
    if (p === "/workspace/mentors") {
      return json([
        { id: "m1", login: "mentor_1", name: "Ментор Айбек", role: "MENTOR", seniorMentorId: "u-owner", balance: state.mentorBalance, qrToken: "GC-MENTOR-01" },
      ]);
    }
    if (p === "/workspace/submissions") {
      return json([
        { id: "sub1", status: "SENT", solutionLink: "https://github.com/u/r1", user: { id: "s1", login: "alex", name: "Алекс", groupNumber: "py-01" }, task: { id: "t1", title: "ДЗ 1", maxScore: 10 } },
      ]);
    }
    if (p === "/geekcoin/mentor/account") {
      return json({
        account: { mentorId: "u-owner", mentorLogin: "owner_demo", mentorName: "Ментор Айбек", qrToken: "GC-OWN-QR99", balance: state.mentorBalance, totalEarned: 650, totalPaidOut: 650 - state.mentorBalance },
        transactions: state.payouts,
        subordinateAccounts: [
          { mentorId: "m1", mentorLogin: "mentor_1", mentorName: "Ментор Айбек", qrToken: "GC-MENTOR-01", balance: state.mentorBalance, totalEarned: 650, totalPaidOut: 650 - state.mentorBalance },
        ],
      });
    }
    if (p.startsWith("/geekcoin/mentor/") && p.endsWith("/payout") && method === "POST") {
      const paid = state.mentorBalance;
      state.mentorBalance = 0;
      const tx = { id: `tx-${Date.now()}`, txType: "PAYOUT", amount: paid, yearMonth: "2026-12", comment: "Выплата", createdAt: new Date().toISOString() };
      state.payouts.unshift(tx);
      return json({
        transaction: tx,
        account: { mentorId: "m1", mentorLogin: "mentor_1", mentorName: "Ментор Айбек", qrToken: "GC-MENTOR-01", balance: 0, totalEarned: 650, totalPaidOut: 650 },
      });
    }
    if (p === "/geekcoin/student/current") {
      return json({
        yearMonth: "2026-12",
        transfersLimit: 4,
        transfersUsed: 4 - state.studentRemaining,
        remainingTransfers: state.studentRemaining,
        nominalAmount: 200,
        allowedNominals: [150, 200, 250, 300, 400],
        expiresNote: "Неиспользованные GeekCoins сгорают при переходе на следующий месяц.",
      });
    }
    if (p === "/geekcoin/transfer" && method === "POST") {
      state.studentRemaining = Math.max(0, state.studentRemaining - 1);
      return json({ id: "gc1", txType: "TRANSFER_IN", amount: 200, yearMonth: "2026-12", createdAt: new Date().toISOString() }, 201);
    }
    if (p === "/tabel") {
      return json({
        studentId: "u-owner",
        months: [{
          month: 1,
          attendance: { lessons: { "1": "1", "2": "1", "3": "ONLINE", "4": "1", "5": "1", "6": "1", "7": "1", "8": "1" }, total: 8 },
          homework: { lessons: { "1": 10, "2": 10, "3": 10, "4": 10, "5": 10, "6": 10, "7": 10, "8": 8 }, total: 78, standUp: 8 },
          controlWorks: { work1: 48, comment1: "Отлично", work2: 49, comment2: "Супер", total: 97 },
          discountSom: 5000,
        }],
      });
    }
    if (p === "/discount-regulation") {
      return json([
        { id: "r1", amountSom: 5000, minHwPoint: 76, maxHwPoint: 80, minTestPoint: 95, maxTestPoint: 100, minAttendanceCount: 8, isActive: true, order: 1 },
        { id: "r2", amountSom: 4000, minHwPoint: 71, maxHwPoint: 75, minTestPoint: 80, maxTestPoint: 100, minAttendanceCount: 6, isActive: true, order: 2 },
      ]);
    }
    if (p === "/schedule") {
      return json({
        sessions: [
          { id: "sch1", groupId: "g1", title: "ViewSets в DRF", month: 1, lessonNumber: 5, startsAt: new Date(Date.now() + 7200000).toISOString(), room: "204", floor: "2", lessonType: "OFFLINE", streamUrl: "", qrToken: "SCH-TEST-01" },
        ],
        nextLesson: { id: "sch1", title: "ViewSets в DRF", startsAt: new Date(Date.now() + 7200000).toISOString() },
      });
    }
    if (p === "/schedule/qr-checkin" && method === "POST") {
      return json({ message: "Посещаемость отмечена", sessionId: "sch1", month: 1, lessonNumber: 5 });
    }
    if (p === "/help-requests") {
      if (method === "POST") {
        const b = JSON.parse(req.postData() || "{}");
        const hr = { id: `hr-${Date.now()}`, title: b.title, description: b.description, status: "OPEN", rewardAmount: b.rewardAmount || 200 };
        state.helpRequests.unshift(hr);
        return json(hr, 201);
      }
      return json(state.helpRequests);
    }
    if (p === "/tasks") {
      return json({ tasks: [{ id: "t1", title: "Задание 1", topic: "Python", month: 1, order: 1, maxScore: 10, hasScore: true }] });
    }
    if (p === "/tasks/t1") {
      return json({
        id: "t1", title: "Задание 1", topic: "Python", description: "Сделать API", month: 1, maxScore: 10, hasScore: true,
        mySubmission: { id: "sub1", status: "ACCEPTED", score: 10, aiFeedback: "Код чистый и корректный.", aiCheck: { hasFeedback: true, feedback: "Код чистый и корректный." } },
      });
    }
    if (p === "/tasks/t1/ai-check" && method === "POST") {
      return json({ taskId: "t1", hasFeedback: true, feedback: "Код чистый и корректный.", queued: false });
    }
    if (p === "/assistant/chats") {
      if (method === "POST") return json({ id: "ac1", title: "Новый диалог" }, 201);
      return json([{ id: "ac1", title: "Учёба" }]);
    }
    if (p === "/assistant/chats/ac1/messages") {
      if (method === "POST") {
        const b = JSON.parse(req.postData() || "{}");
        const reply = { id: "am2", role: "assistant", content: "Ближайший урок: ViewSets в DRF. Скидка 5000 сом.", sources: [{ type: "tabel", label: "Табель" }] };
        state.assistantMessages.push({ id: "am1", role: "user", content: b.message, sources: [] }, reply);
        return json({ userMessage: state.assistantMessages[0], assistantMessage: reply }, 201);
      }
      return json(state.assistantMessages);
    }
    if (p === "/chats") return json([{ id: "c1", name: "Группа py-01", isGroup: true }]);
    if (p === "/chats/c1/messages") return json([{ id: "cm1", senderId: "m1", content: "Всем привет!", createdAt: new Date().toISOString() }]);
    if (p === "/lessons") return json({ lessons: [{ id: "l1", title: "Урок 1", youtubeId: "dQw4w9WgXcQ", month: 1, order: 1 }] });
    if (p === "/lessons/l1/quiz") return json({ id: "q1", title: "Квиз 1", passingScore: 50, questions: [{ id: "qq1", order: 1, question: "2+2?", options: ["3", "4"] }] });
    if (p === "/lessons/l1/quiz/submit") return json({ id: "qa1", score: 100, maxScore: 100, passed: true }, 201);
    if (p === "/profile/documents") return json([{ id: "d1", docType: "CERTIFICATE", title: "Сертификат Python", fileUrl: "/api/v1/media/c1" }]);
    if (p === "/referrals") return json({ referralCode: "MP-DEMO2026", rewards: [] });
    if (p === "/feedback") return json([]);
    if (p === "/admin/users") return json({ users: [{ id: "u1", login: "stud1", name: "Студент 1", role: "STUDENT", baseRole: "STUDENT", groupNumber: "py-01" }] });
    if (p === "/roadmap") return json({ month: 1, availableMonths: [1], branches: [] });
    if (p === "/leaderboard") return json({ entries: [] });
    if (p === "/leaderboard/groups") return json({ groups: [] });
    if (p === "/hackathons") return json({ hackathons: [] });
    if (p === "/achievements" || p === "/users/me/achievements") return json({ achievements: [] });

    return json({});
  });
}

async function runViewportScenario(browser, isMobile) {
  const ctx = await browser.newContext(
    isMobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }
  );
  const page = await ctx.newPage();
  const state = createApiMockState();
  await attachApiMocks(page, state);

  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));

  await page.addInitScript(() => {
    localStorage.setItem("accessToken", "test-access-token");
    localStorage.setItem("refreshToken", "test-refresh-token");
  });

  const assertNoOverflow = async (label) => {
    const dims = await page.evaluate(() => ({
      inner: window.innerWidth,
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));
    assert.ok(dims.doc <= dims.inner && dims.body <= dims.inner, `${label} overflow (${isMobile ? "mobile" : "desktop"}): ${JSON.stringify(dims)}`);
  };

  // 1. Start as OWNER
  await page.goto(`${BASE_URL}/workspace/owner`, { waitUntil: "networkidle" });
  await assertNoOverflow("owner");

  // 2. Switch to CURATOR & test Payout
  await page.getByTestId("role-switcher").click();
  await page.getByTestId("role-option-CURATOR").click();
  await page.waitForURL("**/workspace/curator");
  await assertNoOverflow("curator");

  await page.getByTestId("payout-btn-m1").click();
  await page.getByTestId("confirm-payout-btn").click();
  await page.waitForTimeout(300);
  assert.equal(state.mentorBalance, 0, "Mentor balance must become 0 after payoutAll");

  // 3. Switch to SENIOR_MENTOR
  await page.getByTestId("role-switcher").click();
  await page.getByTestId("role-option-SENIOR_MENTOR").click();
  await page.waitForURL("**/workspace/senior");
  await assertNoOverflow("senior_mentor");

  // 4. Switch to MENTOR & open QR modal
  await page.getByTestId("role-switcher").click();
  await page.getByTestId("role-option-MENTOR").click();
  await page.waitForURL("**/workspace/mentor");
  await page.getByTestId("my-qr-btn").click();
  await page.locator('svg[role="img"]').waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await assertNoOverflow("mentor");

  // 5. Switch to STUDENT & visit all key pages
  await page.getByTestId("role-switcher").click();
  await page.getByTestId("role-option-STUDENT").click();
  await page.waitForURL("**/main");
  await page.getByTestId("home-next-lesson").waitFor({ state: "visible" });
  await assertNoOverflow("student_main");

  for (const route of ["/tabel", "/schedule", "/geekcoins", "/requests", "/assistant", "/chats", "/tasks/t1", "/lessons", "/profile"]) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
    await assertNoOverflow(`student_${route}`);
  }

  // Test GeekCoins transfer
  await page.goto(`${BASE_URL}/geekcoins`, { waitUntil: "networkidle" });
  await page.getByTestId("geekcoin-qr-input").fill("GC-MENTOR-01");
  await page.getByTestId("send-geekcoin-btn").click();
  await page.waitForTimeout(300);
  assert.equal(state.studentRemaining, 3, "Student remaining transfers should decrement to 3");

  // Test Task AI check tab
  await page.goto(`${BASE_URL}/tasks/t1`, { waitUntil: "networkidle" });
  await page.getByTestId("task-ai-tab").click();
  await page.getByTestId("task-ai-panel").waitFor({ state: "visible" });

  // Test notifications bell
  await page.getByTestId("notifications-bell").click();
  await page.waitForTimeout(200);

  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join("; ")}`);
  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join("; ")}`);
  await ctx.close();
}

const server = startPreview();
try {
  await waitServer(BASE_URL);
  const browser = await chromium.launch({ headless: true });
  await runViewportScenario(browser, false);
  await runViewportScenario(browser, true);
  await browser.close();
  console.log("WAVE2_E2E_ALL_PASSED (1440x900 & 390x844, 5 roles)");
} finally {
  server.kill("SIGTERM");
}
