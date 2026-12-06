// Run against vite preview; PLAYWRIGHT_MODULE may point to an existing Playwright installation.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const baseURL = process.env.PREVIEW_URL || "http://127.0.0.1:4174";
const output = process.env.E2E_OUTPUT || "/tmp/merts-stage2";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });

function wave() {
  const bytes = Buffer.alloc(44 + 8000 * 2 * 4);
  bytes.write("RIFF", 0); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8000, 24); bytes.writeUInt32LE(16000, 28);
  bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36); bytes.writeUInt32LE(bytes.length - 44, 40);
  return bytes;
}

try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const context = await browser.newContext({ viewport, isMobile: viewport.width < 768, hasTouch: viewport.width < 768 });
    await context.addInitScript(() => localStorage.setItem("accessToken", "e2e-only-token"));
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const user = { id: "u1", firstName: "Тест", lastName: "Студент", role: "STUDENT", currentMonth: 2, deadlineBoosters: 1 };
    const deadline = "2026-12-10T12:00:00Z";
    const extended = "2026-12-11T12:00:00Z";
    const statuses = [null, "REVISION", "ACCEPTED", "SENT", "IN_REVIEW", "NONE", null];
    const tasks = statuses.map((status, i) => ({
      id: `t${i + 1}`, order: i + 1, month: 2, topic: "React", title: `Задание ${i + 1}`,
      description: "Создайте интерфейс с понятными состояниями и обработкой ошибок. " + "ДлинныйТекст".repeat(15),
      isBonus: i === 1, hasScore: true, maxScore: 100, deadline: i === 5 ? null : deadline,
      personalDeadline: null, createdAt: "2026-12-01T12:00:00Z",
      mySubmission: status ? { id: `s${i + 1}`, status, score: status === "ACCEPTED" ? 90 : null,
        solutionLink: "https://github.com/student/valid" } : null,
    }));
    const oldTask = { ...tasks[0], id: "old", order: 0, month: 1, title: "Прошлый месяц" };
    let boostError = null;
    let submissionError = null;
    let historyError = false;
    let taskListError = false;
    let historyBrokenAudio = false;
    let delayedValidation;
    let posts = 0;
    let boosts = 0;
    let validations = 0;
    const unmocked = [];
    const requests = [];
    await context.route("**/api/v1/**", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.replace("/api/v1", "");
      const reply = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
      requests.push(`${request.method()} ${path}${url.search}`);
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204 });
      if (path === "/system/config") return reply({ platform: { authBackgroundVideoUrl: null } });
      if (path === "/users/me") return reply({ ...user, availableCoins: 0, streakFreezes: 0, user: { ...user, streakCount: 0, unlockedAvatarFrames: [] } });
      if (path === "/tasks") {
        if (taskListError) return reply({ message: "fail" }, 500);
        const all = url.searchParams.get("month") === "all" ? [...tasks, oldTask] : tasks;
        const page = Number(url.searchParams.get("page"));
        const shuffled = [...all].reverse();
        return reply({ tasks: shuffled.slice((page - 1) * 4, page * 4), page, totalPages: Math.ceil(all.length / 4) });
      }
      if (/^\/tasks\/[^/]+$/.test(path)) return reply(tasks.find((task) => task.id === path.split("/")[2]));
      if (path === "/submissions") {
        if (historyError) return reply({ message: "fail" }, 500);
        const taskId = url.searchParams.get("taskId");
        const submissions = taskId === "t2" ? [
          { id: "previous", version: 1, status: "REVISION", createdAt: "2026-12-01T12:00:00Z",
            solutionLink: "https://github.com/student/previous", reviewerComment: "Добавьте обработку ошибок." },
          { id: "latest", version: 2, status: "REVISION", createdAt: "2026-12-02T12:00:00Z", score: 75,
            solutionLink: "https://github.com/student/valid", comment: "Исправил ошибки",
            aiFeedback: "Код понятен. Добавьте тесты граничных случаев.\n" + "ДлиннаяСтрока".repeat(50),
            aiReviewedAt: "2026-12-02T12:10:00Z", reviewerComment: "Хорошая работа. Проверьте пустой список.",
            voiceFeedbackUrl: `/api/v1/media/${historyBrokenAudio ? "broken" : "voice.wav"}` },
        ] : [];
        const page = Number(url.searchParams.get("page"));
        return reply({ submissions: submissions.slice(page - 1, page), totalPages: Math.max(1, submissions.length) });
      }
      if (path === "/media/voice.wav") {
        const bytes = wave();
        const range = request.headers().range?.match(/bytes=(\d+)-(\d*)/);
        const start = range ? Number(range[1]) : 0;
        const end = range?.[2] ? Number(range[2]) : bytes.length - 1;
        const headers = { "accept-ranges": "bytes", "content-length": String(end - start + 1) };
        if (range) headers["content-range"] = `bytes ${start}-${end}/${bytes.length}`;
        return route.fulfill({ status: range ? 206 : 200, contentType: "audio/wav", headers, body: bytes.subarray(start, end + 1) });
      }
      if (path === "/media/broken") return route.fulfill({ status: 404, body: "missing" });
      if (path === "/submissions/validate-github") {
        validations += 1;
        const { solutionLink } = request.postDataJSON();
        if (solutionLink.endsWith("/slow")) await new Promise((resolve) => { delayedValidation = resolve; });
        const code = {
          invalid: "GITHUB_INVALID_URL", missing: "GITHUB_NOT_FOUND", private: "GITHUB_REPO_PRIVATE",
          empty: "GITHUB_REPO_EMPTY", stale: "GITHUB_NO_RECENT_COMMITS", rate: "GITHUB_RATE_LIMIT",
        }[solutionLink.split("/").at(-1)];
        if (solutionLink.endsWith("/throttle")) return reply({ detail: "throttled" }, 429);
        return code ? reply({ code }, 400) : reply({ valid: true, fullName: "student/valid" });
      }
      if (path.endsWith("/apply-deadline-boost")) {
        boosts += 1;
        if (boostError) return reply({ code: boostError }, boostError === "TASK_ALREADY_ACCEPTED" ? 409 : 400);
        user.deadlineBoosters -= 1;
        tasks.find((task) => task.id === path.split("/")[2]).personalDeadline = extended;
        return reply({ taskId: path.split("/")[2], extendedUntil: extended, deadlineBoosters: user.deadlineBoosters });
      }
      if (path.endsWith("/submissions") && request.method() === "POST") {
        posts += 1;
        assert.equal(typeof request.postDataJSON().solutionLink, "string");
        assert(Object.keys(request.postDataJSON()).every((key) => ["comment", "solutionLink"].includes(key)));
        if (submissionError) return reply({ code: submissionError }, 400);
        tasks.find((task) => task.id === path.split("/")[2]).mySubmission = { id: "sent", status: "SENT" };
        return reply({ id: "sent", status: "SENT" }, 201);
      }
      unmocked.push(path);
      return reply({ message: "Unmocked API" }, 500);
    });

    async function go(path) {
      await page.goto(`${baseURL}${path}`);
      await page.mouse.move(viewport.width - 10, 20);
      await page.getByRole("heading", { level: 1 }).waitFor();
    }
    async function noOverflow() {
      const size = await page.evaluate(() => ({ viewport: innerWidth, html: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
      assert(size.html <= viewport.width && size.body <= viewport.width, JSON.stringify(size));
    }
    const cards = page.locator('[class*="task_card"]');
    async function filter(label, count) {
      await page.getByRole("button", { name: label }).click();
      await page.waitForFunction((expected) => document.querySelectorAll('[class*="task_card"]').length === expected, count);
      assert.equal(await cards.count(), count);
    }
    await go("/tasks");
    assert.equal(await cards.count(), 7);
    assert.deepEqual(await cards.locator("h3").allTextContents(), tasks.map((task) => task.title));
    for (const [name, count] of [["Все 7", 7], ["К выполнению 3", 3], ["На проверке 2", 2], ["На доработку 1", 1], ["Принято 1", 1]]) await filter(name, count);
    await filter("Все 7", 7);
    assert.equal(await cards.filter({ hasText: "Бонусное ДЗ" }).count(), 1);
    assert.equal(await cards.nth(2).getByRole("button", { name: "Продлить дедлайн на +24ч" }).count(), 0);
    assert.equal(await cards.nth(5).getByRole("button", { name: "Продлить дедлайн на +24ч" }).count(), 0);
    assert.equal(await cards.locator("meter").count(), 7);
    await page.getByRole("textbox", { name: "Поиск по заданиям" }).fill("Задание 4");
    assert.equal(await cards.count(), 1);
    await page.getByRole("textbox", { name: "Поиск по заданиям" }).fill("");
    const filters = await page.locator('[aria-label="Статусы заданий"] button').evaluateAll((buttons) => buttons.map((b) => {
      const r = b.getBoundingClientRect(); return { top: r.top, width: r.width, height: r.height };
    }));
    assert(filters.every((b) => b.width >= 44 && b.height >= 44));
    if (viewport.width < 768) {
      assert(filters.every((b) => b.top === filters[0].top));
      assert(await page.locator('[aria-label="Статусы заданий"]').evaluate((e) => e.scrollWidth > e.clientWidth));
    }
    await noOverflow();
    await page.screenshot({ path: `${output}/tasks-${viewport.width}.png`, fullPage: true });
    await page.getByLabel("Месяц обучения", { exact: true }).selectOption("all");
    await page.getByRole("heading", { name: "Прошлый месяц" }).waitFor();
    assert.equal(await cards.count(), 8);
    await page.getByLabel("Месяц обучения", { exact: true }).selectOption("current");
    await page.getByRole("button", { name: "Все 7" }).waitFor();

    await go("/tasks/t2");
    await page.getByRole("heading", { name: "🤖 Предварительный AI-разбор кода" }).waitFor();
    const attempts = page.getByRole("region", { name: "История попыток" }).locator("details");
    assert.equal(await attempts.count(), 2);
    assert.equal(await attempts.first().getAttribute("open"), "");
    assert.equal(await attempts.last().getAttribute("open"), null);
    assert.match(await attempts.first().locator("summary").innerText(), /Попытка 2/);
    await attempts.last().locator("summary").click();
    await page.getByText("Добавьте обработку ошибок.", { exact: true }).waitFor();
    await attempts.last().locator("summary").click();
    const audio = page.getByLabel("Голосовой комментарий ментора");
    await page.waitForFunction(() => document.querySelector("audio")?.duration === 4);
    assert.equal(await audio.getAttribute("controls"), "");
    await audio.evaluate((el) => el.play());
    await page.waitForFunction(() => document.querySelector("audio").currentTime > 0);
    await audio.evaluate((el) => { el.pause(); el.currentTime = 2; });
    await page.waitForFunction(() => { const el = document.querySelector("audio"); return el.paused && !el.seeking && Math.abs(el.currentTime - 2) < .1; });
    const grid = await page.locator('[class*="detail_grid"]').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").map(parseFloat));
    assert.equal(grid.length, viewport.width < 768 ? 1 : 2);
    if (viewport.width >= 768) assert(Math.abs(grid[0] / grid[1] - 1.65) < .02);
    await noOverflow();
    await page.screenshot({ path: `${output}/detail-${viewport.width}.png`, fullPage: true });

    const input = page.getByLabel("Ссылка на GitHub-репозиторий");
    const submit = page.getByRole("button", { name: "Отправить доработку" });
    for (const [slug, message] of [["invalid", "Укажите ссылку"], ["missing", "не найден"], ["private", "приватный"], ["empty", "пустой"], ["stale", "свежих коммитов"]]) {
      const link = `https://github.com/student/${slug}`;
      await input.fill(link); await input.blur();
      await page.locator("#github-validation").filter({ hasText: message }).waitFor();
      assert.equal(await input.inputValue(), link);
      const before = posts;
      await submit.click();
      await submit.waitFor({ state: "visible" });
      await page.waitForFunction(() => !document.querySelector('button[type="submit"]').disabled);
      assert.equal(posts, before);
      assert.equal(await input.getAttribute("aria-invalid"), "true");
    }
    for (const slug of ["rate", "throttle"]) {
      await input.fill(`https://github.com/student/${slug}`); await input.blur();
      await page.locator("#github-validation").filter({ hasText: "Лимит запросов" }).waitFor();
      assert(!/приватн/i.test(await page.locator("#github-validation").innerText()));
    }
    await input.fill("https://github.com/student/slow"); await input.blur();
    await page.locator("#github-validation").filter({ hasText: "Проверяем" }).waitFor();
    await input.fill("https://github.com/student/private"); await input.blur();
    await page.locator("#github-validation").filter({ hasText: "приватный" }).waitFor();
    delayedValidation();
    await page.waitForResponse((res) => res.url().endsWith("validate-github") && res.request().postDataJSON().solutionLink.endsWith("/slow"));
    assert.match(await page.locator("#github-validation").innerText(), /приватный/);

    await input.fill("https://github.com/student/valid"); await input.blur();
    await page.locator("#github-validation").filter({ hasText: "Проверка пройдена" }).waitFor();
    submissionError = "GITHUB_REPO_PRIVATE";
    await submit.click();
    await page.locator("#github-validation").filter({ hasText: "приватный" }).waitFor();
    assert.equal(await input.inputValue(), "https://github.com/student/valid");
    submissionError = "GITHUB_RATE_LIMIT";
    await submit.click();
    await page.locator("#github-validation").filter({ hasText: "Решение не отправлено: лимит" }).waitFor();
    assert(page.url().endsWith("/tasks/t2"));
    submissionError = null;
    const beforeValidation = validations;
    await page.getByLabel("Комментарий (необязательно)").fill("Готово");
    await submit.click();
    await page.waitForURL("**/tasks");
    assert(validations > beforeValidation);
    await page.getByRole("button", { name: "На проверке 3" }).waitFor();

    await go("/tasks/t1");
    const boost = page.getByRole("button", { name: "Продлить дедлайн на +24ч" });
    await boost.click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.equal(boosts, 0);
    await page.getByRole("button", { name: "Отмена", exact: true }).click();
    assert.equal(boosts, 0);
    for (const [code, message] of [["TASK_HAS_NO_DEADLINE", "нет дедлайна"], ["TASK_ALREADY_ACCEPTED", "уже принята"], ["NO_DEADLINE_BOOSTERS", "закончились"]]) {
      boostError = code;
      await boost.click();
      await dialog.getByRole("button", { name: "Списать 1 купон" }).click();
      await dialog.getByRole("alert").filter({ hasText: message }).waitFor();
      assert.equal(user.deadlineBoosters, 1);
      await page.getByRole("button", { name: "Отмена", exact: true }).click();
    }
    boostError = null;
    await boost.click();
    await page.keyboard.press("Escape");
    assert.equal(await dialog.isVisible(), false);
    assert.equal(await boost.evaluate((el) => document.activeElement === el), true);
    await boost.click();
    await dialog.getByRole("button", { name: "Списать 1 купон" }).click();
    await page.getByText("Дедлайн продлён на +24ч. Списан 1 купон.").waitFor();
    assert.equal(user.deadlineBoosters, 0);
    await page.getByText("До 11.12.2026", { exact: true }).waitFor();
    assert.equal(await boost.count(), 0);
    await page.getByRole("button", { name: "Назад к заданиям" }).click();
    await page.getByRole("heading", { level: 1 }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Продлить дедлайн на +24ч" }).count(), 0);
    await cards.first().scrollIntoViewIfNeeded();
    assert.match(await cards.first().innerText(), /11.12.2026/);

    user.deadlineBoosters = 1;
    await go("/tasks");
    await cards.nth(3).getByRole("button", { name: "Продлить дедлайн на +24ч" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Списать 1 купон" }).click();
    await page.getByText("Дедлайн продлён на +24ч. Списан 1 купон.").waitFor();
    assert.equal(user.deadlineBoosters, 0);
    assert.match(await cards.nth(3).innerText(), /11.12.2026/);
    for (const taskId of ["t3", "t6"]) {
      user.deadlineBoosters = 1;
      await go(`/tasks/${taskId}`);
      assert.equal(await page.getByRole("button", { name: "Продлить дедлайн на +24ч" }).count(), 0);
    }
    historyBrokenAudio = true;
    await go("/tasks/t2");
    await page.getByText("Аудио недоступно. Прочитайте текстовый отзыв ниже.").waitFor();
    await page.getByText("Хорошая работа. Проверьте пустой список.").waitFor();
    historyError = true;
    await go("/tasks/t2");
    await page.getByText("Не удалось загрузить историю попыток.").waitFor();
    historyError = false;
    await page.getByRole("button", { name: "Повторить", exact: true }).click();
    await page.getByRole("heading", { name: "🤖 Предварительный AI-разбор кода" }).waitFor();
    taskListError = true;
    await page.goto(`${baseURL}/tasks`);
    await page.mouse.move(viewport.width - 10, 20);
    await page.getByText("Не удалось загрузить задания.").waitFor();
    taskListError = false;
    await page.getByRole("button", { name: "Повторить", exact: true }).click();
    await page.getByRole("heading", { level: 1 }).waitFor();
    await noOverflow();
    assert.deepEqual(unmocked, []);
    assert.deepEqual(pageErrors, []);
    assert(requests.some((r) => r.includes("/tasks?") && r.includes("page=2")));
    assert(requests.some((r) => r.includes("/submissions?") && r.includes("page=2")));
    console.log(`PASS ${viewport.width}x${viewport.height}: filters/search/month/pagination, GitHub codes/races/final400/submit, AI/history/audio, boost/errors/cache, layout/retry`);
    await context.close();
  }
} finally {
  await browser.close();
}
