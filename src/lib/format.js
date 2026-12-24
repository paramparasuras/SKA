export const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
export const stars = r => '★★★★★'.slice(0, Math.round(r || 0)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r || 0));
export const shortName = n => String(n || '').replace(/\s*[-–—]\s*.*$/, '').replace(/,.*$/, '');
export const CAT_CLASS = {
  ghee: 'pk-ghee', oil: 'pk-oil', atta: 'pk-atta', sweetener: 'pk-sweetener',
  immunity: 'pk-immunity', rice: 'pk-rice', breakfast: 'pk-breakfast',
  grains: 'pk-grains', spices: 'pk-spices'
};
export const PAY_LABEL = {
  upi: 'UPI Direct',
  card: 'Card (Sandbox)',
  netbanking: 'Netbanking (Sandbox)',
  wallet: 'Wallet (Sandbox)',
  razorpay: 'Razorpay Verified',
  cod: 'Cash on Delivery'
};
