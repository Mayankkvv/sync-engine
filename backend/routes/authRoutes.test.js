const request = require("supertest");
const crypto = require("crypto");
const express = require("express");
const User = require("../models/User");
const nodemailer = require("nodemailer");
const auth = require("./authRoutes");

jest.mock("../models/User", () => ({ findOne: jest.fn(), updateOne: jest.fn() }));
jest.mock("nodemailer", () => ({ createTransport: jest.fn() }));

const app = express();
app.use(express.json());
app.use("/auth", auth);
const reset = () => request(app).post("/auth/forgot-password").send({ email: "user@example.com" });
const originalEnv = process.env;
const originalFetch = global.fetch;
let user;

beforeEach(() => {
  process.env = {
    FRONTEND_URL: "https://app.example.com",
    BREVO_API_KEY: "test-key",
    EMAIL_FROM: "sender@example.com",
  };
  global.fetch = jest.fn();
  jest.spyOn(console, "error").mockImplementation(() => {});
  user = { _id: "123", email: "user@example.com", save: jest.fn(), resetPasswordTokenHash: "old" };
  User.findOne.mockResolvedValue(user);
});

afterEach(() => {
  process.env = originalEnv;
  global.fetch = originalFetch;
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("sends a working link over HTTPS and stores only the token hash", async () => {
  fetch.mockResolvedValue({ ok: true, status: 201 });
  const result = await reset().expect(200);
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe("https://api.brevo.com/v3/smtp/email");
  expect(options.headers["api-key"]).toBe("test-key");
  const mail = JSON.parse(options.body);
  expect(mail.headers).toBeUndefined();
  expect(mail.sender.email).toBe("sender@example.com");
  expect(mail.to).toEqual([{ email: user.email }]);
  const link = new URL(mail.htmlContent.match(/href="([^"]+)"/)[1]);
  expect(link.origin).toBe(process.env.FRONTEND_URL);
  const token = link.searchParams.get("resetToken");
  expect(token).toMatch(/^[a-f0-9]{64}$/);
  expect(user.resetPasswordTokenHash).toBe(crypto.createHash("sha256").update(token).digest("hex"));
  expect(user.resetPasswordExpires.getTime()).toBeGreaterThan(Date.now());
  expect(result.text).not.toContain(token);
  expect(nodemailer.createTransport).not.toHaveBeenCalled();
  User.findOne.mockResolvedValueOnce(null);
  const unknown = await reset().expect(200);
  expect(unknown.body).toEqual(result.body);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("missing sender fails before changing a token", async () => {
  delete process.env.EMAIL_FROM;
  await reset().expect(503);
  expect(User.findOne).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

test("provider rejection restores the previous link only if the failed token is current", async () => {
  fetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({ message: "Key not found" }) });
  const result = await reset().expect(503);
  expect(result.text).not.toContain("401");
  expect(console.error).toHaveBeenCalledWith("Password reset request failed", "BREVO_KEY_REJECTED");
  expect(User.updateOne).toHaveBeenCalledWith(
    { _id: user._id, resetPasswordTokenHash: user.resetPasswordTokenHash },
    { $set: { resetPasswordTokenHash: "old", resetPasswordExpires: null } }
  );
});

test("startup check detects IP restrictions without sending email or logging raw responses", async () => {
  process.env.BREVO_API_KEY = 'BREVO_API_KEY="test-key"';
  fetch.mockResolvedValue({
    ok: false, status: 401, json: async () => ({ message: "Unrecognised IP address 192.0.2.1" }),
  });
  await require("../utils/sendEmail").verifyBrevo();
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe("https://api.brevo.com/v3/smtp/email");
  expect(options.headers["api-key"]).toBe("test-key");
  expect(JSON.parse(options.body).headers).toEqual({ "X-Sib-Sandbox": "drop" });
  expect(console.error.mock.calls).toEqual([["Brevo sandbox check:", "BREVO_IP_BLOCKED"]]);
});

test("local Gmail still works without a Brevo key", async () => {
  delete process.env.BREVO_API_KEY;
  process.env.EMAIL_USER = "sender@example.com";
  process.env.EMAIL_APP_PASSWORD = "local-test";
  const sendMail = jest.fn();
  nodemailer.createTransport.mockReturnValue({ sendMail });
  await reset().expect(200);
  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: user.email }));
  expect(fetch).not.toHaveBeenCalled();
});
