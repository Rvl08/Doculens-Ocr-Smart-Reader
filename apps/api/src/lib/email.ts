export async function sendVerificationEmail(
  apiKey: string,
  from: string,
  to: string,
  name: string | null,
  verifyUrl: string
): Promise<void> {
  const displayName = name || "there";

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
        <!-- Header -->
        <tr>
          <td style="padding:32px 40px 24px;border-bottom:1px solid #f1f5f9;">
            <span style="font-size:20px;font-weight:700;color:#0f172a;letter-spacing:-0.5px;">Doculens</span>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:32px 40px;">
            <h1 style="margin:0 0 12px;font-size:24px;font-weight:300;color:#0f172a;line-height:1.3;">
              Verify your email address
            </h1>
            <p style="margin:0 0 28px;font-size:15px;color:#64748b;line-height:1.6;">
              Hi ${displayName}, thanks for signing up. Click the button below to verify your email and activate your account.
              This link expires in <strong>24 hours</strong>.
            </p>
            <a href="${verifyUrl}"
               style="display:inline-block;background:#0f172a;color:#fff;padding:13px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
              Verify email address
            </a>
            <p style="margin:28px 0 0;font-size:12px;color:#94a3b8;line-height:1.6;">
              If you did not create a Doculens account, you can safely ignore this email.<br>
              Or copy this link into your browser:<br>
              <span style="color:#64748b;word-break:break-all;">${verifyUrl}</span>
            </p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="padding:20px 40px;border-top:1px solid #f1f5f9;">
            <p style="margin:0;font-size:11px;color:#cbd5e1;">
              &copy; ${new Date().getFullYear()} Doculens. All rights reserved.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: "Verify your Doculens account",
      html,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend API error (${res.status}): ${body}`);
  }
}
