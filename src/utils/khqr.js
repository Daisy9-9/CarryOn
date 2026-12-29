// ---- KHQR (ABA / Bakong) payment ----
//
// The checkout shows the shop's own static KHQR picture (src/assets/images/payment_qr.png).
// The buyer types the amount in their banking app and keeps the order reference in the
// transfer note; the seller checks the uploaded payment screenshot by hand.

/** Name on the ABA account behind the KHQR picture (shown to the buyer as the merchant). */
export const KHQR_MERCHANT_NAME = 'BORN THAVIN';

/** File name of the KHQR picture in src/assets/images (loaded with img()). */
export const KHQR_IMAGE = 'payment_qr.png';

/** Random order reference such as CO-7K2QX9 (same shape as the server's). */
export const makeOrderRef = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `CO-${Array.from(bytes, (b) => chars[b % chars.length]).join('')}`;
};
