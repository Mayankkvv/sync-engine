const nodemailer = require("nodemailer");

function checkMailConfig() {
  const brevo = process.env.BREVO_API_KEY?.trim();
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
  const key = process.env.BREVO_API_KEY?.trim();

  if (key) {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { name: "Sync Engine", email: process.env.EMAIL_FROM.trim() },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      throw Object.assign(new Error("Email delivery rejected"), { code: `BREVO_HTTP_${response.status}` });
    }
    return;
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

module.exports = { checkMailConfig, sendResetEmail };
