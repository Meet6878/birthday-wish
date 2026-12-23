// Signing in and staying safe: every admin page, server action and upload
// request is refused without a valid session; one message for a wrong email or
// password; the lockout; changing the password signs out other devices; and an
// expired session never loses what she typed.
import { ADMIN, control, createWish, expect, rawWish, resetData, serverState, signIn, slugOf, test, waitSaved } from "./helpers.js";

test.beforeEach(async () => {
  await resetData();
});

test("signed out: every admin page goes to the login page and shows nothing", async ({ page, context }) => {
  await signIn(page);
  const id = await createWish(page, { sample: true });
  await context.clearCookies();
  for (const path of ["/admin", `/admin/wishes/${id}`, "/admin/preview", "/admin/account"]) {
    // No cookie: the proxy redirects early. A forged cookie: the page itself refuses.
    for (const cookie of [null, "forged.value"]) {
      await context.clearCookies();
      if (cookie) await context.addCookies([{ name: "bw_admin", value: cookie, url: page.url() }]);
      // The raw answer, before any redirect is followed.
      const html = await (await page.request.get(path, { maxRedirects: 0 })).text();
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login\?next=/);
      expect(html, `${path} must not contain her name`).not.toContain("Ananya");
      expect(html).not.toContain("Kabir");
    }
  }
});

test("signed out: the upload signer and the fake upload refuse", async ({ page, request, context }) => {
  await signIn(page);
  const id = await createWish(page);
  await context.clearCookies();
  const sign = await page.request.post("/api/upload/sign", { data: { kind: "photo", wishId: id } });
  expect(sign.status()).toBe(401);
  const forged = await request.post("/api/upload/sign", { data: { kind: "photo", wishId: id }, headers: { cookie: "bw_admin=abc.def" } });
  expect(forged.status()).toBe(401);
  // An upload with a made-up signature is refused too.
  const upload = await request.post("/api/fake-media/upload", {
    multipart: { kind: "photo", wishId: id, timestamp: String(Math.floor(Date.now() / 1000)), signature: "nope", file: { name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff]) } },
  });
  expect(upload.status()).toBe(401);
});

test("signed out: every server action is refused and changes nothing", async ({ page, context }) => {
  test.setTimeout(120_000);
  const calls = [];
  page.on("request", (req) => {
    const headers = req.headers();
    if (req.method() === "POST" && headers["next-action"]) calls.push({ url: req.url(), headers, body: req.postDataBuffer() });
  });
  await signIn(page);
  const firstLogin = calls.length; // the login action itself is allowed signed out
  const id = await createWish(page, { sample: true }); // startWish
  await page.fill("#name", "Ananya Two");
  await waitSaved(page); // saveWish
  await page.getByRole("button", { name: "Publish", exact: true }).click(); // publishWish
  await expect(page.locator("#wish-link")).toBeVisible();
  const slug = await slugOf(page);
  await page.fill("#name", "Ananya Three");
  await waitSaved(page);
  await page.getByRole("button", { name: "Update live wish" }).first().click(); // updateLiveWish
  await expect(page.getByText("Live and up to date.")).toBeVisible();
  await page.getByRole("button", { name: "Unpublish" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Unpublish" }).click(); // unpublishWish
  await expect(page.getByRole("button", { name: "Publish", exact: true })).toBeVisible();
  await page.goto("/admin");
  await page.getByRole("button", { name: "Duplicate" }).click(); // duplicateWish
  await expect(page.locator("[data-wish]")).toHaveCount(2);
  await page.locator("[data-wish]").first().getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete for good" }).click(); // deleteWish
  await expect(page.locator("[data-wish]")).toHaveCount(1);
  await page.goto("/admin/account");
  await page.fill("#current", "not-the-password");
  await page.fill("#next", "another-password-1");
  await page.fill("#confirm", "another-password-1");
  await page.getByRole("button", { name: "Change password" }).click(); // changePassword
  await expect(page.locator("#current-note")).toHaveText(/isn't your current password/);
  await control("/login-attempts/clear");

  const actions = calls.slice(firstLogin);
  const ids = new Set(actions.map((c) => c.headers["next-action"]));
  expect(ids.size, "distinct actions recorded").toBeGreaterThanOrEqual(8);

  const before = await serverState();
  const wishBefore = await rawWish(slug);
  await context.clearCookies();
  for (const call of actions) {
    const headers = Object.fromEntries(Object.entries(call.headers).filter(([k]) => !["cookie", "content-length", "host"].includes(k)));
    const response = await page.request.fetch(call.url, { method: "POST", headers, data: call.body });
    const text = await response.text();
    // A refusal is either the signed-out result or a redirect to the login page (startWish).
    const toLogin = (response.headers()["x-action-redirect"] || "").startsWith("/admin/login");
    expect(toLogin || text.includes("signed-out"), `action ${call.headers["next-action"].slice(0, 8)} must refuse`).toBe(true);
  }
  expect(await serverState()).toEqual(before);
  expect(await rawWish(slug)).toEqual(wishBefore);
  expect(id).toBeTruthy();
});

test("a wrong email and a wrong password get the same message", async ({ page }) => {
  const messageFor = async (email, password) => {
    await page.goto("/admin/login");
    await page.fill("#login-email", email);
    await page.fill("#login-password", password);
    await page.click("form button[type=submit]");
    const alert = page.locator("form [role=alert]");
    await expect(alert).toBeVisible();
    return alert.textContent();
  };
  const wrongPassword = await messageFor(ADMIN.email, "definitely-not-it");
  const wrongEmail = await messageFor("someone-else@example.test", ADMIN.password);
  expect(wrongPassword).toBe("That email and password don't match.");
  expect(wrongEmail).toBe(wrongPassword);
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("five wrong passwords lock the form, even for the right password, for the rest of the window", async ({ page }) => {
  await page.goto("/admin/login");
  for (let i = 1; i <= 5; i += 1) {
    await page.fill("#login-email", ADMIN.email);
    await page.fill("#login-password", `wrong-${i}-password`);
    // Wait for each answer: React resets the form when an attempt finishes.
    await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), page.click("form button[type=submit]")]);
    await expect(page.locator("form [role=alert]")).toHaveText(i < 5 ? "That email and password don't match." : /Too many tries. Wait 1[45] minutes/);
  }
  await page.fill("#login-password", ADMIN.password);
  await page.click("form button[type=submit]");
  await expect(page.locator("form [role=alert]")).toHaveText(/Too many tries/);
  await expect(page).toHaveURL(/\/admin\/login/);
  await control("/login-attempts/clear");
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Your wishes" })).toBeVisible();
});

test("the session cookie is httpOnly, sameSite=lax and lasts 30 days; sign out ends it", async ({ page, context }) => {
  await signIn(page);
  const cookie = (await context.cookies()).find((c) => c.name === "bw_admin");
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.sameSite).toBe("Lax");
  const days = (cookie.expires * 1000 - Date.now()) / 86_400_000;
  expect(days).toBeGreaterThan(29.9);
  expect(days).toBeLessThan(30.1);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  expect((await context.cookies()).find((c) => c.name === "bw_admin")).toBeUndefined();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("changing the password signs out the other devices, not this one", async ({ page, browser }) => {
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await signIn(page);
  await signIn(otherPage);
  await page.goto("/admin/account");
  await page.fill("#current", ADMIN.password);
  await page.fill("#next", "a-brand-new-password");
  await page.fill("#confirm", "a-brand-new-password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed. Your other devices are now signed out.")).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Your wishes" })).toBeVisible();
  await otherPage.goto("/admin");
  await expect(otherPage).toHaveURL(/\/admin\/login/);
  await signIn(otherPage, { password: "a-brand-new-password" });
  await other.close();
  await resetData(); // puts the run's own password back
});

test("an expired session while editing keeps her text and saves it after signing in again", async ({ page }) => {
  await signIn(page);
  const id = await createWish(page);
  await page.fill("#name", "Meera");
  await waitSaved(page);
  await control("/sessions/expire"); // like a password change on another device
  const letter = "Typed after the session ended.\nIt must not be lost.";
  await page.fill("#letterText", letter);
  const dialog = page.getByRole("dialog", { name: "Please sign in again" });
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("[data-save-state]")).toHaveAttribute("data-save-state", "signed-out");
  await expect(page.locator("#letterText")).toHaveValue(letter);
  // Sign in again inside the dialog: the editor stays, then the save goes through.
  await dialog.locator("#login-email").fill(ADMIN.email);
  await dialog.locator("#login-password").fill(ADMIN.password);
  await dialog.getByRole("button", { name: "Sign in" }).click();
  await expect(dialog).toBeHidden();
  await waitSaved(page);
  await page.reload();
  await expect(page.locator("#letterText")).toHaveValue(letter);
  expect(page.url()).toContain(id);
});
