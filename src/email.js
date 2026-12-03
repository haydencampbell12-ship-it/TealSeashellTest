// Optional email notifications through Resend (free tier: 3,000 emails/month).
// If RESEND_API_KEY or FROM_EMAIL is missing, emails are skipped and
// everything is still visible in the owner dashboard.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function sendEmail(env, to, subject, lines, opts = {}) {
  if (!env.RESEND_API_KEY || !env.FROM_EMAIL || !to) return { skipped: true };
  if (env.ENVIRONMENT === "staging") subject = `[TEST] ${subject}`;
  // Real links in the HTML version; spam filters distrust bare URLs
  const linkify = (t) => t.replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" style="color:#0f6e6e">${u}</a>`);
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#ffffff"><div style="max-width:560px;font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#12363a">${lines.map((l) => `<p>${linkify(esc(l)).replace(/\n/g, "<br>")}</p>`).join("")}</div></body></html>`;
  // Replies go to a real inbox (the owner), not the sending address
  const replyTo = opts.replyTo || env.OWNER_EMAIL;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.FROM_EMAIL, to: [to], subject, html, text: lines.join("\n\n"), ...(replyTo ? { reply_to: replyTo } : {}) })
    });
    return { ok: res.ok };
  } catch (e) {
    return { ok: false };
  }
}

export const money = (c) => "$" + (c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
