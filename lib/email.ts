import "server-only";

export const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** Sends through Resend when configured. Otherwise logs in development, and reports failure in production. */
export async function sendEmail({ to, subject, text }: { to: string; subject: string; text: string }): Promise<boolean> {
  const { RESEND_API_KEY: key, EMAIL_FROM: from } = process.env;
  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[email not configured] To: ${to}\n${subject}\n${text}`);
      return true;
    }
    console.error("Email is not configured: set RESEND_API_KEY and EMAIL_FROM");
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text }),
  });
  if (!res.ok) console.error("Email failed", res.status);
  return res.ok;
}
