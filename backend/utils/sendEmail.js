const nodemailer = require("nodemailer");

function brevoKey() {
  // Dashboard values can include the assignment or quotes copied from a .env file.
  return process.env.BREVO_API_KEY?.trim()
    .replace(/^BREVO_API_KEY\s*=\s*/, "")
    .replace(/^(["'])(.*)\1$/, "$2").trim();
}

async function brevoErrorCode(response) {
  if (response.status === 401 || response.status === 403) {
    // Never log the raw response, which can include account or network details.
    const { message, code } = await response.json().catch(() => ({}));
    if (/access denied for resource|permission|scope/i.test(message)) return "BREVO_PERMISSION_DENIED";
    if (/\bip\b|ip address/i.test(message)) return "BREVO_IP_BLOCKED";
    if (/key not found|invalid api key|missing authentication|api key is invalid|key is not enabled/i.test(message)) {
      return "BREVO_KEY_REJECTED";
    }
    if (code === "unauthorized") return "BREVO_UNAUTHORIZED";
    if (code === "permission_denied") return "BREVO_PERMISSION_DENIED";
  }
  return `BREVO_HTTP_${response.status}`;
}

async function verifyBrevo() {
  const key = brevoKey();
  if (!key || !process.env.EMAIL_FROM?.trim()) return;
  try {
    // Validate only the sending permission. Brevo drops this request without delivery.
    await sendWithBrevo(key, {
      to: [{ email: "check@example.invalid" }],
      subject: "Sync Engine configuration check",
      textContent: "Configuration check",
      headers: { "X-Sib-Sandbox": "drop" },
    });
    console.log("Brevo sandbox check: OK");
  } catch (error) {
    console.error("Brevo sandbox check:", error.code || error.name);
  }
}

async function sendWithBrevo(key, message) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { name: "Sync Engine", email: process.env.EMAIL_FROM.trim() },
      ...message,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    throw Object.assign(new Error("Email delivery rejected"), { code: await brevoErrorCode(response) });
  }
}

function checkMailConfig() {
  const brevo = brevoKey();
  if (brevo && process.env.EMAIL_FROM?.trim()) return;
  if (!brevo && process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD) return;
  throw Object.assign(new Error("Missing reset email settings"), { code: "MAIL_NOT_CONFIGURED" });
}

async function sendResetEmail(to, resetLink) {
  const subject = "Reset your Sync Engine password";
  const html = `
    <p>Someone requested a password reset for this account.</p>
    <p><a href="${resetLink}">Click here to set a new password</a></p>
    <p>This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
  `;
  const key = brevoKey();

  if (key) {
    return sendWithBrevo(key, { to: [{ email: to }], subject, htmlContent: html });
  }

  // Local development and hosts that support outbound SMTP.
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_APP_PASSWORD },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  await transporter.sendMail({ from: process.env.EMAIL_USER, to, subject, html });
}

module.exports = { checkMailConfig, sendResetEmail, verifyBrevo };
