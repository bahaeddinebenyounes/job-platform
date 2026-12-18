import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";

const TOKEN_TTL_MS = 60 * 60 * 1000; // the link is valid for 1 hour
const COOLDOWN_MS = 60 * 1000; // at most one email per minute and per account

// Only the hash is stored: a leaked database cannot be used to reset passwords.
const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

/** Creates a reset token and emails the link. Silently does nothing for unknown emails. */
export async function requestPasswordReset(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true },
  });
  if (!user) return;

  const recent = await prisma.passwordResetToken.findFirst({
    where: { userId: user.id, createdAt: { gt: new Date(Date.now() - COOLDOWN_MS) } },
    select: { id: true },
  });
  if (recent) return;

  const token = crypto.randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }), // older links stop working
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      },
    }),
  ]);

  const link = `${appUrl()}/reset-password?token=${token}`;
  await sendMail({
    to: user.email,
    subject: "Reset your password",
    text:
      `Hello ${user.name},\n\n` +
      `Use this link to choose a new password (valid for 1 hour):\n${link}\n\n` +
      `If you did not ask for this, you can ignore this email.`,
    html:
      `<p>Hello ${escapeHtml(user.name)},</p>` +
      `<p><a href="${link}">Choose a new password</a> (valid for 1 hour).</p>` +
      `<p>If you did not ask for this, you can ignore this email.</p>`,
  });
}

/** Checks the token and sets the new password. Returns false if the link is invalid or expired. */
export async function resetPassword(token: string, newPassword: string): Promise<boolean> {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!record || record.expiresAt < new Date()) return false;

  const passwordHash = await bcrypt.hash(newPassword, 12);

  return prisma.$transaction(async (tx) => {
    // Deleting by id makes the token single-use, even with two simultaneous requests.
    const claimed = await tx.passwordResetToken.deleteMany({ where: { id: record.id } });
    if (claimed.count !== 1) return false;

    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
    await tx.passwordResetToken.deleteMany({ where: { userId: record.userId } });
    return true;
  });
}