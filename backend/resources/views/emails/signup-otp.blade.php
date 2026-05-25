<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; background:#FBF6EA; color:#1F2C25; padding:32px;">
  <div style="max-width:480px; margin:0 auto; background:#fff; border-radius:20px; padding:36px 30px; text-align:center; box-shadow:0 1px 3px rgba(0,0,0,0.08);">
    <h1 style="margin:0 0 6px; font-family:Georgia, serif; font-size:24px;">Welcome, {{ $username }} 🍳</h1>
    <p style="margin:0 0 26px; color:#6b7a72; font-size:14px;">Use this code to verify your email and finish signing up:</p>

    <div style="display:inline-block; padding:18px 32px; font-size:36px; letter-spacing:8px; font-weight:600; color:#1F2C25; background:#FBF6EA; border-radius:14px; font-family:'SF Mono', Menlo, monospace;">
      {{ $code }}
    </div>

    <p style="margin:28px 0 0; font-size:12.5px; color:#9ca5a0;">
      The code expires in {{ $ttlMinutes }} minutes. If you didn't try to sign up, you can ignore this email.
    </p>
  </div>
</body>
</html>
