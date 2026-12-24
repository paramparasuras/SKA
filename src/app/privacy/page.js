export default function PrivacyPage() {
  return (
    <div className="wrap"><div className="prose">
      <div className="eyebrow">Legal</div>
      <h1 style={{ color: 'var(--primary)' }}>Privacy Policy</h1>
      <p>Passwords are salted and hashed server-side using Node.js <code>crypto.scrypt</code>. Sessions use HMAC-SHA256 signed HttpOnly cookies. Full card numbers and CVVs are never stored.</p>
    </div></div>
  );
}
