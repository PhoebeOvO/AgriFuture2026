import nodemailer from "nodemailer";

/** Theme-aligned with `globals.css` (light): primary emerald, secondary sky, accent amber */
const C = {
  bgPage: "#ecfdf5",
  bgCard: "#ffffff",
  bgFooter: "#f0fdf4",
  borderSoft: "#dcfce7",
  text: "#064e3b",
  textMuted: "#047857",
  textLight: "#6ee7b7",
  gradient: "linear-gradient(135deg, #10b981 0%, #0ea5e9 55%, #34d399 100%)",
  badgeBg: "rgba(16, 185, 129, 0.12)",
  badgeBorder: "rgba(14, 165, 233, 0.35)",
  warnBg: "rgba(245, 158, 11, 0.1)",
  warnBorder: "rgba(245, 158, 11, 0.35)",
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isConfigured(): boolean {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  return Boolean(host && user && pass);
}

function buildLoginSuccessHtml(params: {
  username: string;
  email: string;
  roleLabel: string;
  timeLocal: string;
  clientIp?: string;
  lang: "zh" | "en";
}): string {
  const u = escapeHtml(params.username);
  const e = escapeHtml(params.email);
  const r = escapeHtml(params.roleLabel);
  const t = escapeHtml(params.timeLocal);
  const ip = params.clientIp ? escapeHtml(params.clientIp) : "";

  if (params.lang === "zh") {
    const ipBlock = ip
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr><td style="padding:0;font-size:14px;color:${C.text};"><strong style="color:${C.textMuted};">登录 IP</strong><br/><span style="font-family:Consolas,monospace;font-size:13px;">${ip}</span></td></tr></table>`
      : "";

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:${C.bgPage};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bgPage};padding:28px 16px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${C.bgCard};border-radius:20px;overflow:hidden;border:1px solid ${C.borderSoft};box-shadow:0 8px 32px rgba(6,78,59,0.08);">
<tr>
<td style="background:${C.gradient};padding:32px 28px;text-align:center;">
<p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${C.textLight};opacity:0.95;">AgriFuture · Web3</p>
<h1 style="margin:10px 0 0;font-size:26px;font-weight:800;color:#ffffff;font-family:Segoe UI,system-ui,-apple-system,sans-serif;letter-spacing:-0.02em;">AgriFuture</h1>
<p style="margin:8px 0 0;font-size:13px;color:rgba(255,255,255,0.92);">智慧农业 · 空地一体</p>
</td>
</tr>
<tr>
<td style="padding:32px 28px 8px;font-family:Segoe UI,system-ui,-apple-system,sans-serif;">
<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${C.text};">您好，<strong>${u}</strong>，</p>
<p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${C.text};">您已在 <strong>${t}</strong> 使用下方账号成功登录 <strong style="color:#059669;">AgriFuture</strong>。</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:${C.badgeBg};border:1px solid ${C.badgeBorder};border-radius:14px;">
<tr><td style="padding:16px 18px;">
<p style="margin:0 0 6px;font-size:12px;color:${C.textMuted};text-transform:uppercase;letter-spacing:0.06em;">账号</p>
<p style="margin:0;font-size:14px;color:${C.text};word-break:break-all;">${e}</p>
<p style="margin:14px 0 0;font-size:12px;color:${C.textMuted};text-transform:uppercase;letter-spacing:0.06em;">身份</p>
<p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#059669;">${r}</p>
</td></tr></table>
${ipBlock}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.warnBg};border:1px solid ${C.warnBorder};border-radius:12px;">
<tr><td style="padding:14px 16px;font-size:13px;line-height:1.55;color:${C.text};">
<strong style="color:#b45309;">安全提示</strong>：如非本人操作，请尽快修改密码并检查账号安全。
</td></tr></table>
</td>
</tr>
<tr>
<td style="padding:20px 28px 28px;background:${C.bgFooter};border-top:1px solid ${C.borderSoft};">
<p style="margin:0;font-size:11px;line-height:1.5;color:${C.textMuted};text-align:center;">本邮件由 AgriFuture 自动发送，请勿直接回复。</p>
</td>
</tr>
</table>
</td></tr></table>
</body></html>`;
  }

  const ipBlockEn = ip
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr><td style="padding:0;font-size:14px;color:${C.text};"><strong style="color:${C.textMuted};">Sign-in IP</strong><br/><span style="font-family:Consolas,monospace;font-size:13px;">${ip}</span></td></tr></table>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:${C.bgPage};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bgPage};padding:28px 16px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${C.bgCard};border-radius:20px;overflow:hidden;border:1px solid ${C.borderSoft};box-shadow:0 8px 32px rgba(6,78,59,0.08);">
<tr>
<td style="background:${C.gradient};padding:32px 28px;text-align:center;">
<p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${C.textLight};opacity:0.95;">AgriFuture · Web3</p>
<h1 style="margin:10px 0 0;font-size:26px;font-weight:800;color:#ffffff;font-family:Segoe UI,system-ui,-apple-system,sans-serif;">AgriFuture</h1>
<p style="margin:8px 0 0;font-size:13px;color:rgba(255,255,255,0.92);">Smart Agriculture Platform</p>
</td>
</tr>
<tr>
<td style="padding:32px 28px 8px;font-family:Segoe UI,system-ui,-apple-system,sans-serif;">
<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${C.text};">Hello <strong>${u}</strong>,</p>
<p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${C.text};">Your account signed in to <strong style="color:#059669;">AgriFuture</strong> at <strong>${t}</strong>.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:${C.badgeBg};border:1px solid ${C.badgeBorder};border-radius:14px;">
<tr><td style="padding:16px 18px;">
<p style="margin:0 0 6px;font-size:12px;color:${C.textMuted};text-transform:uppercase;letter-spacing:0.06em;">Account</p>
<p style="margin:0;font-size:14px;color:${C.text};word-break:break-all;">${e}</p>
<p style="margin:14px 0 0;font-size:12px;color:${C.textMuted};text-transform:uppercase;letter-spacing:0.06em;">Role</p>
<p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#059669;">${r}</p>
</td></tr></table>
${ipBlockEn}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.warnBg};border:1px solid ${C.warnBorder};border-radius:12px;">
<tr><td style="padding:14px 16px;font-size:13px;line-height:1.55;color:${C.text};">
<strong style="color:#b45309;">Security</strong>: If this wasn’t you, change your password immediately.
</td></tr></table>
</td>
</tr>
<tr>
<td style="padding:20px 28px 28px;background:${C.bgFooter};border-top:1px solid ${C.borderSoft};">
<p style="margin:0;font-size:11px;line-height:1.5;color:${C.textMuted};text-align:center;">This message was sent automatically by AgriFuture. Please do not reply.</p>
</td>
</tr>
</table>
</td></tr></table>
</body></html>`;
}

/**
 * Sends a login success notification to the user's email (SMTP, e.g. QQ Mail).
 * HTML body matches AgriFuture theme (emerald / sky / soft green card).
 * No-op if SMTP_* env vars are missing.
 */
export async function sendLoginSuccessEmail(params: {
  to: string;
  username: string;
  roleLabel: string;
  lang: "zh" | "en";
  clientIp?: string;
}): Promise<void> {
  if (!isConfigured()) {
    console.warn("[email] SMTP not configured; set SMTP_HOST, SMTP_USER, SMTP_PASS (see .env.example)");
    return;
  }

  const host = process.env.SMTP_HOST!.trim();
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const from = process.env.SMTP_FROM?.trim() || user;
  const port = parseInt(process.env.SMTP_PORT ?? "465", 10);
  const secure = port === 465;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  const timeLocal = new Date().toLocaleString(params.lang === "zh" ? "zh-CN" : "en-US", { hour12: false });

  const subject =
    params.lang === "zh" ? "AgriFuture 登录成功通知" : "AgriFuture – Sign-in successful";

  const ipLine =
    params.lang === "zh"
      ? params.clientIp
        ? `登录 IP：${params.clientIp}\n`
        : ""
      : params.clientIp
        ? `Sign-in IP: ${params.clientIp}\n`
        : "";

  const text =
    params.lang === "zh"
      ? `您好，${params.username}：\n\n您在 ${timeLocal} 使用账号 ${params.to} 登录 AgriFuture 成功。\n身份：${params.roleLabel}\n${ipLine}\n如非本人操作，请尽快修改密码。\n`
      : `Hello ${params.username},\n\nYour account ${params.to} signed in to AgriFuture successfully at ${timeLocal}.\nRole: ${params.roleLabel}\n${ipLine}\nIf this was not you, please change your password as soon as possible.\n`;

  const html = buildLoginSuccessHtml({
    username: params.username,
    email: params.to,
    roleLabel: params.roleLabel,
    timeLocal,
    clientIp: params.clientIp,
    lang: params.lang,
  });

  await transporter.sendMail({
    from: `"AgriFuture" <${from}>`,
    to: params.to,
    subject,
    text,
    html,
  });
}
