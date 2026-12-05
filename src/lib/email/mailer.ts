import fs from "node:fs";
import path from "node:path";

export interface PasswordResetMailResult {
  delivered: boolean;
  mode: "resend" | "dev-preview" | "suppressed";
}

export async function sendPasswordResetEmail(params: {
  toEmail: string;
  resetUrl: string;
  expiresMinutes: number;
}): Promise<PasswordResetMailResult> {
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const emailFrom = process.env.EMAIL_FROM?.trim();

  if (resendApiKey && emailFrom) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [params.toEmail],
        subject: "Reset your CAPABL password",
        text: `Use this link within ${params.expiresMinutes} minutes to reset your CAPABL password: ${params.resetUrl}`,
        html: `<p>Use this single-use link within <strong>${params.expiresMinutes} minutes</strong> to reset your CAPABL password:</p><p><a href="${params.resetUrl}">Reset Password</a></p>`,
      }),
    });

    if (!response.ok) {
      throw new Error(`Transactional mailer failed with HTTP ${response.status}`);
    }

    return { delivered: true, mode: "resend" };
  }

  if (process.env.NODE_ENV === "development") {
    const line = `[${new Date().toISOString()}] DEV RESET PREVIEW to=${params.toEmail} expires=${params.expiresMinutes}m url=${params.resetUrl}\n`;
    try {
      const previewPath = path.join(
        process.cwd(),
        ".next",
        "dev-mail-preview.log"
      );
      fs.mkdirSync(path.dirname(previewPath), { recursive: true });
      fs.appendFileSync(previewPath, line, "utf8");
    } catch {
      // Non-fatal in read-only dev directories; still log to dev console below
    }
    console.info(`[CAPABL DEV MAIL PREVIEW] ${line.trim()}`);
    return { delivered: true, mode: "dev-preview" };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "RESEND_API_KEY and EMAIL_FROM must be configured in production for password reset emails."
    );
  }

  return { delivered: false, mode: "suppressed" };
}
