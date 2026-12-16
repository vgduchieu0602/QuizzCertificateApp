import { test } from "@playwright/test";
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
    await page.fill(".search input", "ACE");
    await hit("Cloud Engineer");
    await hit("Google Cloud");
    await click(".course-link");
    await el(".hero").waitFor();
    await snap("modes");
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
    await page.waitForURL("**/result");
    await click("nav a[href='/notebook']");
    await page.getByText("Ghi chú của học viên").first().waitFor();
    await click("nav a[href='/history']");
    await page.getByText(/1 sai/).first().waitFor();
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
    await page.locator(".manager button.primary").click();

    await el(".manager form").waitFor();
    await snap("create");
    await page.fill('[placeholder="Associate Cloud Engineer"]', "Bộ kiểm thử");
    await page.fill("[placeholder=ace]", id);
    await page.fill("[placeholder=ACE]", id);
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
    await snap("manage");
    await hit("Xóa câu 1");
    await page.getByText(/0 câu · Phiên bản/).waitFor();
    await page.getByLabel("Khôi phục từ phiên bản").selectOption("2");
    await hit("Xác nhận nhập");
    await page.getByText(/1 câu · Phiên bản 5/).waitFor();
    await hit("Chuyển về bản nháp");
    await btn("Phát hành").waitFor();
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
