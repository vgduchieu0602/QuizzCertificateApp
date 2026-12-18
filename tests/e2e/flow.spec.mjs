import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
process.loadEnvFile(".env.local");
const url = "http://127.0.0.1:3133";
test("QuizLab student and admin", async ({ page }) => {
  assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, "http://127.0.0.1:54321");
  const api = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
  );
  const id = "check-" + Date.now(),
    users = [];
  const errors = [];
  const { data: settings, error: settingsError } = await api
    .from("quiz_settings")
    .select("page_size")
    .single();
  if (settingsError) throw settingsError;
  let changedSize = false;
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  try {
    for (const role of ["admin", "student"]) {
      const email = role + "-" + id + "@example.com",
        password = randomUUID();
      const { data, error } = await api.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (error) throw error;
      users.push({ email, password, id: data.user.id });
      const result = await api
        .from("memberships")
        .insert({ email, admin: role === "admin" });
      if (result.error) throw result.error;
    }
    const [admin, learner] = users;
    async function progress() {
      const { data, error } = await api
        .from("question_progress")
        .select("ok")
        .eq("owner", learner.id)
        .eq("course", "SAAC03");
      if (error) throw error;
      return data.map((row) => row.ok);
    }
    const el = (s) => page.locator(s).first();
    const btn = (label) =>
      page.getByRole("button", { name: label, exact: true }).first();
    const click = (s) => el(s).click();
    const hit = (label) => btn(label).click();
    const snap = async (name) =>
      page.screenshot({ path: ".quizlab/" + name + ".png", fullPage: true });
    const sign = async (user) => {
      await page.fill("[name=email]", user.email);
      await page.fill("[name=password]", user.password);
      await hit("Đăng nhập");
      await el(".dashboard").waitFor();
    };
    const logout = async () => {
      await hit("Tài khoản");
      await hit("Đăng xuất");
      await el(".signin").waitFor();
    };
    const size = async (width) => {
      await page.setViewportSize({ width, height: 844 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + width,
      );
    };
    const stable = async () =>
      await page.waitForFunction(
        () => !document.querySelector("nav button:disabled"),
      );

    await page.goto(url);
    await el(".signin").waitFor();
    await snap("login");
    await sign(learner);
    await snap("main");
    await page.fill(".search input", "lorem-not-found");
    await page.getByText(/Không tìm thấy chứng chỉ/).waitFor();
    await page.fill(".search input", "SAA-C03");
    await hit("Solutions Architect");
    await hit("Amazon");
    await click('a[href="/certificates/SAAC03"]');
    await el(".hero").waitFor();
    await snap("modes");
    await size(360);
    await snap("setup-mobile");
    await size(1366);
    assert.equal(await page.locator("nav a[href='/admin']").count(), 0);
    await click(".mode.random");
    await page.fill('[aria-label="Số câu"]', "2");
    await click(".mode.range");
    await page.fill('[aria-label="Đến câu"]', "2");
    page.on("dialog", (d) => d.accept());
    await hit("Bắt đầu luyện tập");
    await el(".stem").waitFor();
    await hit("Tô sáng");
    const stroke = async (selector) => {
      const box = await el(selector).boundingBox();
      await page.mouse.move(box.x + 3, box.y + 9);
      await page.mouse.down();
      await page.mouse.move(box.x + 121, box.y + 9, { steps: 12 });
      await page.mouse.up();
      await el(selector + " .ink").waitFor();
      await stable();
    };
    await stroke(".stem .prose");
    await stroke(".option .prose");
    await hit("Xong");
    assert.equal(
      await el(".option button").getAttribute("aria-pressed"),
      "false",
    );
    await hit("Đánh dấu");
    await page.waitForSelector(
      '.toolbar [aria-label="Đánh dấu"][aria-pressed=true]',
    );
    await hit("Ghi chú");
    await page.fill("textarea", "Ghi chú của học viên");
    await hit("Lưu ghi chú");
    await el(".note").waitFor();
    await hit("Đáp án B");
    await hit("Xác nhận");
    await el(".verdict").waitFor();
    await page.setViewportSize({ width: 1366, height: 1350 });
    await snap("practice");
    await page.reload();
    await el(".note").waitFor();
    assert.equal(await page.locator(".ink").count(), 2);
    await size(390);
    await snap("phone");
    await hit("Câu tiếp");
    await el(".stem").waitFor();
    await stable();
    await hit("Bỏ qua");
    await hit("Xem kết quả");
    await page.waitForURL("**/result");
    await el(".scores").waitFor();
    await snap("results-mobile");
    await page.getByRole("button", { name: /Câu 2 · Bỏ qua/ }).click();
    await el(".verdict.skipped").waitFor();
    await el(".reason").waitFor();
    await click("nav a[href='/notebook']");
    await page.selectOption(".courseSelect", "SAAC03");
    await page.getByText("Ghi chú của học viên").first().waitFor();
    await click("nav a[href='/history']");
    await page.getByRole("heading", { name: "Lịch sử luyện tập" }).waitFor();
    await expect(page.locator(".courseSelect")).toHaveValue("SAAC03");
    await page.getByText(/1 sai/).first().waitFor();
    await snap("history-mobile");
    await size(1280);
    await page.goto(url + "/certificates/SAAC03");
    await click(".mode.deferred");
    await click(".mode.range");
    await page.fill('[aria-label="Đến câu"]', "25");
    await hit("Bắt đầu luyện tập");
    await hit("Cắm cờ");
    await btn("Bỏ cờ").waitFor();
    await hit("Đáp án B");
    await hit("Xác nhận");
    await page.getByText("Câu 2/25", { exact: true }).waitFor();
    await page.reload();
    await page.locator(".numbers .completed").waitFor();
    assert.deepEqual(await progress(), [false]);
    await snap("continuous");
    await hit("SAA-C03");
    await expect(page.locator(".resume")).toContainText("Sau khi nộp bài");
    await hit("Tiếp tục");
    await page.locator(".numbers .completed").waitFor();
    await hit("Xem cờ (1)");
    assert.equal(await page.locator(".numbers button").count(), 1);
    await click(".numbers button");
    await page.getByText("Câu 1/25", { exact: true }).waitFor();
    assert.equal(await page.locator(".verdict,.reason").count(), 0);
    await hit("Đáp án A");
    await hit("Xác nhận");
    await page.getByText("Câu 2/25", { exact: true }).waitFor();
    await hit("Tất cả câu");
    await hit("Trang sau");
    await btn("Trang trước").click();
    await size(390);
    await snap("continuous-mobile");
    await hit("Nộp bài");
    await page.getByRole("dialog").waitFor();
    await snap("submit-mobile");
    await hit("Quay lại");
    await expect(page.locator(".verdict,.reason")).toHaveCount(0);
    await hit("Nộp bài");
    await hit("Xác nhận nộp bài");
    await page.waitForURL("**/result");
    await el(".scores").waitFor();
    await snap("deferred-results");
    assert.deepEqual(await progress(), [true]);
    await hit("Xem cờ (1)");
    await click(".numbers button");
    await el(".verdict").waitFor();
    await click("nav a[href='/history']");
    await page.selectOption(".courseSelect", "SAAC03");
    await page.locator(".history-row .negative").first().click();
    await page.waitForFunction(
      () => document.querySelectorAll(".history-row").length === 1,
    );
    assert.deepEqual(await progress(), [false]);
    await page.getByText(/1 sai/).first().waitFor();
    await hit("Xóa lịch sử chứng chỉ này");
    await page.getByText(/Chưa có phiên học/).waitFor();
    assert.deepEqual(await progress(), []);
    await page.reload();
    await page.selectOption(".courseSelect", "SAAC03");
    await page.getByText(/Chưa có phiên học/).waitFor();
    await click("nav a[href='/notebook']");
    await page.selectOption(".courseSelect", "SAAC03");
    await page.getByText("Ghi chú của học viên").first().waitFor();
    await hit("Chế độ tối");
    await click("nav a");
    await el(".dashboard").waitFor();
    await snap("homephone");
    assert.equal(
      await page
        .locator(".dashboard h2")
        .evaluate((e) => getComputedStyle(e).color),
      "rgb(244, 243, 255)",
    );
    await logout();
    await size(1280);
    await sign(admin);
    await click("nav a[href='/notebook']");
    await page.getByText(/Chưa có mục/).waitFor();
    console.log(
      "Auth, practice, highlight, answer, note, mark, reload, history, privacy OK",
    );
    await click("nav a[href='/admin']");
    await el(".page-settings").waitFor();
    await size(320);
    await snap("admin-mobile");
    await size(1280);
    await page.fill('[name="pageSize"]', "1");
    changedSize = true;
    await hit("Lưu phân trang");
    await page.getByText(/Đã lưu · 1 mục/).waitFor();
    await page.reload();
    assert.equal(await page.inputValue('[name="pageSize"]'), "1");
    await page.getByRole("link", { name: "Thành viên", exact: true }).click();
    await page.getByRole("heading", { name: "Thành viên" }).waitFor();
    await expect(page.locator(".tile")).toHaveCount(1);
    await hit("Trang sau");
    await btn("Trang trước").click();
    await click("nav a[href='/admin']");
    await page.getByRole("searchbox", { name: "Tìm chứng chỉ" }).fill("SAAC03");
    await expect(page.locator(".manager .tile")).toHaveCount(1);
    await page
      .locator(".manager .tile")
      .filter({ hasText: "AWS Certified Solutions Architect – Associate" })
      .click();
    await btn("Sửa câu 1").waitFor();
    await hit("Trang sau");
    await btn("Sửa câu 2").waitFor();
    await page.fill(".manager .search input", "#387");
    await btn("Sửa câu 387").waitFor();
    await expect(page.locator(".pagination")).toHaveCount(0);
    await hit("Danh sách");
    await page.fill('[name="pageSize"]', "20");
    await hit("Lưu phân trang");
    await page.getByText(/Đã lưu · 20 mục/).waitFor();
    await page.locator(".manager button.primary").click();

    await el(".manager form.edit").waitFor();
    await snap("create");
    await page.fill(
      '[placeholder="AWS Certified Solutions Architect – Associate"]',
      "Bộ kiểm thử",
    );
    await page.fill("[placeholder=SAAC03]", id);
    await page.fill("[placeholder=SAA-C03]", id);
    await page.locator(".manager form button.primary").click();
    await page.getByText("Thêm câu", { exact: true }).waitFor();
    const dl = page.waitForEvent("download");
    await hit("Tải JSON mẫu");
    const template = JSON.parse(readFileSync(await (await dl).path(), "utf8"));
    assert.equal(template.certificate.id, id);
    await page.getByRole("link", { name: "Nhập JSON" }).click();
    await page.waitForURL("**/import");
    await page.getByText("Thêm câu", { exact: true }).waitFor();
    await page.setInputFiles("input[type=file]", {
      name: "import.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(template)),
    });
    await btn("Xác nhận nhập").waitFor();
    await snap("preview");
    await hit("Xác nhận nhập");
    await hit("Sửa câu 1");
    await page
      .locator(".edit textarea")
      .first()
      .fill("Các số nào chia hết cho 3?");
    await page.locator(".edit input[type=checkbox]").first().check();
    await hit("Lưu câu hỏi");
    await btn("Sửa câu 1").waitFor();
    await click("nav a");
    await page.locator("article").filter({ hasText: id }).locator("a").click();
    await click("button.full");
    await el(".stem").waitFor();
    assert.equal(await page.locator(".clue").count(), 0);
    await hit("Đáp án A");
    await hit("Đáp án B");
    await click(".bottom .primary");
    await el(".verdict").waitFor();
    assert.equal(await page.locator(".clue").count(), 1);
    assert.equal(await page.locator(".correct").count(), 2);
    assert.equal(await page.locator(".incorrect").count(), 1);
    await click("nav a[href='/admin']");
    await page.locator(".manager .tile").filter({ hasText: id }).click();
    await el(".logo-picker").waitFor();
    await snap("manage");
    await page.setInputFiles(".logo-picker input", {
      name: "example.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await hit("Lưu ảnh");
    await page.getByText(/1 câu · Phiên bản 4/).waitFor();
    await page.reload();
    await el(".logo-picker img").waitFor();
    assert.equal(await page.getByLabel("Khôi phục từ phiên bản").count(), 0);
    assert.equal(await btn("Chuyển về bản nháp").count(), 0);
    await click("nav a");
    await page
      .locator("article")
      .filter({ hasText: id })
      .locator("img")
      .waitFor();
    await page.goto(url + "/admin/certificates/" + id);
    await hit("Xóa câu 1");
    await page.getByText(/0 câu · Phiên bản/).waitFor();
    await click("nav a");
    await el(".dashboard").waitFor();
    assert.equal(
      await page.locator("article").filter({ hasText: id }).count(),
      0,
    );
    console.log(
      "Create, template, import, edit, multi answer, keyword reveal, deletion OK",
    );
    assert.deepEqual(errors, []);
  } finally {
    if (changedSize)
      await api.from("quiz_settings").update(settings).eq("singleton", true);
    for (const u of users) {
      await api.from("memberships").delete().eq("email", u.email);
      await api.auth.admin.deleteUser(u.id);
    }
    const { data } = await api
      .from("certificate_versions")
      .select("path")
      .eq("id", id);
    if (data?.length) {
      await api.storage.from("certificates").remove(data.map((r) => r.path));
      await api.from("certificate_versions").delete().eq("id", id);
      await api.from("certificates").delete().eq("id", id);
      await api
        .from("audit_logs")
        .delete()
        .like("target", id + "/%");
    }
  }
});
