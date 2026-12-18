import nodemailer from "nodemailer";

type MailInput = { to: string; subject: string; text: string; html?: string };

/**
 * Sends an email through SMTP when SMTP_HOST is set.
 * In development without SMTP, the message is printed in the server terminal instead.
 */
export async function sendMail({ to, subject, text, html }: MailInput): Promise<void> {
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP_HOST is not configured");
    }
    console.log(`\n[mail:dev] To: ${to}\n[mail:dev] Subject: ${subject}\n${text}\n`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true", // true for port 465
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM ?? "no-reply@localhost",
    to,
    subject,
    text,
    html,
  });
}