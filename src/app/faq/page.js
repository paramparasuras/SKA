export default function FaqPage() {
  return (
    <div className="wrap"><div className="prose">
      <div className="eyebrow">Help</div>
      <h1 style={{ color: 'var(--primary)' }}>Frequently Asked Questions</h1>
      <details className="faq"><summary>How do admins sign in?</summary><p>Admins and customers use the exact same Sign In page (/account). Server-side role checks automatically unlock /admin for admin users.</p></details>
      <details className="faq"><summary>Which payment methods are supported?</summary><p>Live Razorpay Checkout (when configured in .env.local), UPI Direct QR + UTR verification, sandbox Card/Netbanking/Wallets, and Cash on Delivery.</p></details>
      <details className="faq"><summary>How are shipping charges and delivery times calculated?</summary><p>Shipping cost, estimated delivery window, and package email are set individually for each product and displayed on every product page, basket, checkout, and invoice.</p></details>
    </div></div>
  );
}
