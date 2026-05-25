<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; background:#FBF6EA; color:#1F2C25; padding:24px;">
  <div style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:28px; box-shadow:0 1px 3px rgba(0,0,0,0.08);">
    <h2 style="margin:0 0 4px; font-family:Georgia, serif;">New contact form message</h2>
    <p style="margin:0 0 20px; color:#6b7a72; font-size:13px;">Topic: <strong>{{ $topic }}</strong></p>

    <table cellpadding="6" style="font-size:14px;">
      <tr><td style="color:#6b7a72;">From</td><td><strong>{{ $name }}</strong></td></tr>
      <tr><td style="color:#6b7a72;">Email</td><td>{{ $fromEmail }}</td></tr>
    </table>

    <div style="margin-top:18px; padding:14px 16px; background:#FBF6EA; border-radius:12px; white-space:pre-wrap; line-height:1.55;">{{ $messageBody }}</div>

    <p style="margin-top:22px; font-size:12px; color:#9ca5a0;">
      Reply directly to this email — it'll go to {{ $fromEmail }}.
    </p>
  </div>
</body>
</html>
