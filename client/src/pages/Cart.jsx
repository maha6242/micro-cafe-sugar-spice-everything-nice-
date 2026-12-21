import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';

const PICKUP_WINDOWS = [
  'As soon as ready',
  '8:00 PM to 8:30 PM',
  '8:30 PM to 9:00 PM',
  '9:00 PM to 9:30 PM',
  '9:30 PM to 10:00 PM',
  '10:00 PM to 10:30 PM'
];

const formatPaymentStatus = (status) => {
  if (status === 'pending_verification') return 'Pending verification';
  if (status === 'paid') return 'Paid';
  if (status === 'rejected') return 'Rejected';
  return 'Unpaid';
};

const formatPaymentMethod = (method) => {
  return method === 'bank_transfer' ? 'Bank transfer' : 'Cash on pickup';
};

export default function Cart({
  settings,
  cart = [],
  onUpdateQty,
  onRemoveItem,
  onClearCart
}) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredWindow, setPreferredWindow] = useState(PICKUP_WINDOWS[0]);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const total = cart.reduce((sum, item) => sum + item.sellingPrice * item.qty, 0);
  const isClosed = !settings?.isOpen;

  const uploadReceipt = async (file) => {
    const sign = await apiRequest('/api/receipts/sign', { method: 'POST' });
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sign.apiKey);
    formData.append('timestamp', String(sign.timestamp));
    formData.append('signature', sign.signature);
    formData.append('folder', sign.folder);
    formData.append('type', sign.type);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`,
      { method: 'POST', body: formData }
    );
    const data = await response.json();
    if (!response.ok || !data.public_id) {
      throw new Error(data.error?.message || 'Receipt upload failed');
    }
    return data.public_id;
  };

  const handlePaymentChange = (method) => {
    setPaymentMethod(method);
    if (method !== 'bank_transfer') {
      setReceiptFile(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isClosed) {
      setError('Cafe is currently closed');
      return;
    }
    if (cart.length === 0) {
      setError('Your cart is empty');
      return;
    }
    if (!customerName.trim() || !phone.trim()) {
      setError('Name and phone number are required');
      return;
    }

    setSubmitting(true);
    try {
      let receiptPublicId = '';
      if (paymentMethod === 'bank_transfer' && receiptFile) {
        receiptPublicId = await uploadReceipt(receiptFile);
      }

      const data = await apiRequest('/api/orders', {
        method: 'POST',
        body: {
          customerName: customerName.trim(),
          phone: phone.trim(),
          preferredWindow,
          notes: notes.trim(),
          paymentMethod,
          receiptPublicId,
          items: cart.map((item) => ({
            product: item.product,
            qty: item.qty
          }))
        }
      });

      setConfirmation(data);
      if (onClearCart) onClearCart();
    } catch (err) {
      setError(err.message || 'Could not place order right now');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation?.order) {
    const { order, whatsappUrl } = confirmation;
    const needsScreenshot =
      order.paymentMethod === 'bank_transfer' && order.paymentStatus === 'unpaid';

    return (
      <section className="max-w-xl mx-auto bg-white rounded-2xl border border-blush p-6 sm:p-8 shadow-sm space-y-5">
        <div>
          <p className="text-sm font-semibold text-rose uppercase tracking-wide">
            Order placed
          </p>
          <h1 className="text-2xl font-bold text-burgundy mt-1">
            Thank you for ordering
          </h1>
          <p className="text-sm text-burgundy/80 mt-2">
            Save your order code to check your status and confirmed pickup time.
          </p>
        </div>

        <div className="bg-blush/60 rounded-xl p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-burgundy/70">Order Code</p>
          <p className="text-3xl font-bold text-burgundy tracking-wider mt-1">
            {order.orderCode}
          </p>
        </div>

        <div className="text-sm space-y-2 border-t border-b border-blush py-4">
          <div className="flex justify-between">
            <span className="text-burgundy/70">Total</span>
            <span className="font-semibold">Rs {order.totalAmount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-burgundy/70">Payment Method</span>
            <span className="font-medium">{formatPaymentMethod(order.paymentMethod)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-burgundy/70">Payment Status</span>
            <span className="font-medium">{formatPaymentStatus(order.paymentStatus)}</span>
          </div>
          {order.preferredWindow && (
            <div className="flex justify-between">
              <span className="text-burgundy/70">Preferred Window</span>
              <span className="font-medium">{order.preferredWindow}</span>
            </div>
          )}
        </div>

        {needsScreenshot && (
          <p className="text-sm bg-cream border border-blush rounded-xl p-3 text-burgundy">
            No screenshot was attached. Please send your bank transfer screenshot on WhatsApp so your payment can be verified.
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to={`/track?code=${order.orderCode}`}
            className="flex-1 text-center py-2.5 px-4 rounded-xl bg-rose-dark text-white text-sm font-medium"
          >
            Track Order
          </Link>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="flex-1 text-center py-2.5 px-4 rounded-xl bg-burgundy text-cream text-sm font-medium"
            >
              Send on WhatsApp
            </a>
          )}
        </div>

        <div className="text-center">
          <Link to="/" className="text-sm font-medium text-rose hover:underline">
            Back to Menu
          </Link>
        </div>
      </section>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="max-w-lg mx-auto bg-white rounded-2xl border border-blush p-8 text-center shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-burgundy">Your Cart</h1>
        <p className="text-sm text-burgundy/80">Your cart is empty right now.</p>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 rounded-xl bg-rose-dark text-white text-sm font-medium"
        >
          Browse Menu
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-burgundy">Your Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        <section className="lg:col-span-3 bg-white rounded-2xl border border-blush p-5 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-burgundy">Order Summary</h2>

          <div className="divide-y divide-blush">
            {cart.map((item) => (
              <div key={item.product} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-20 h-20 rounded-xl object-contain bg-cream border border-blush p-1 shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-blush/70 flex items-center justify-center shrink-0">
                    <span className="text-xs font-semibold text-burgundy/60">Treat</span>
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-burgundy leading-snug">{item.name}</h3>
                    <span className="font-semibold text-rose text-sm whitespace-nowrap">
                      Rs {item.sellingPrice * item.qty}
                    </span>
                  </div>
                  <p className="text-xs text-burgundy/70 mt-0.5">
                    Rs {item.sellingPrice} each
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                    <div className="inline-flex items-center border border-blush rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onUpdateQty && onUpdateQty(item.product, item.qty - 1)}
                        className="px-3 py-1 bg-cream text-burgundy font-bold hover:bg-blush"
                      >
                        -
                      </button>
                      <span className="px-3 py-1 text-sm font-semibold">{item.qty}</span>
                      <button
                        type="button"
                        disabled={item.qty >= item.availableStock}
                        onClick={() => onUpdateQty && onUpdateQty(item.product, item.qty + 1)}
                        className="px-3 py-1 bg-cream text-burgundy font-bold hover:bg-blush disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem && onRemoveItem(item.product)}
                      className="text-xs font-medium text-rose-dark hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-blush pt-4 flex items-center justify-between">
            <span className="font-semibold text-burgundy">Total</span>
            <span className="text-xl font-bold text-burgundy">Rs {total}</span>
          </div>
        </section>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white rounded-2xl border border-blush p-5 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-burgundy">Customer Details</h2>

          {isClosed && (
            <p className="text-sm bg-blush/70 text-burgundy rounded-xl p-3">
              The cafe is currently closed, so new orders are paused right now.
            </p>
          )}

          {error && (
            <p className="text-sm bg-cream border border-rose/50 text-burgundy rounded-xl p-3">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="customerName" className="block text-sm font-medium mb-1">
              Full Name
            </label>
            <input
              id="customerName"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter your name"
              className="w-full rounded-xl border border-blush bg-cream px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium mb-1">
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03001234567"
              className="w-full rounded-xl border border-blush bg-cream px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label htmlFor="preferredWindow" className="block text-sm font-medium mb-1">
              Preferred Pickup Window
            </label>
            <select
              id="preferredWindow"
              value={preferredWindow}
              onChange={(e) => setPreferredWindow(e.target.value)}
              className="w-full rounded-xl border border-blush bg-cream px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            >
              {PICKUP_WINDOWS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium mb-1">
              Order Notes
            </label>
            <textarea
              id="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Heating, sweetness, or hostel room note"
              className="w-full rounded-xl border border-blush bg-cream px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Payment Method</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handlePaymentChange('cash')}
                className={
                  paymentMethod === 'cash'
                    ? 'py-2 px-3 rounded-xl bg-burgundy text-cream text-sm font-medium'
                    : 'py-2 px-3 rounded-xl bg-cream border border-blush text-burgundy text-sm font-medium'
                }
              >
                Cash on Pickup
              </button>
              <button
                type="button"
                onClick={() => handlePaymentChange('bank_transfer')}
                className={
                  paymentMethod === 'bank_transfer'
                    ? 'py-2 px-3 rounded-xl bg-burgundy text-cream text-sm font-medium'
                    : 'py-2 px-3 rounded-xl bg-cream border border-blush text-burgundy text-sm font-medium'
                }
              >
                Bank Transfer
              </button>
            </div>
          </div>

          {paymentMethod === 'bank_transfer' && (
            <div className="bg-cream border border-blush rounded-xl p-3.5 space-y-3 text-sm">
              <div className="space-y-1">
                <p className="font-semibold text-burgundy">Transfer Details</p>
                {settings?.bankName && <p>Bank: {settings.bankName}</p>}
                {settings?.accountTitle && <p>Title: {settings.accountTitle}</p>}
                {settings?.accountNumber && <p>Account: {settings.accountNumber}</p>}
              </div>

              <div>
                <label htmlFor="receiptFile" className="block text-xs font-medium mb-1">
                  Optional payment screenshot
                </label>
                <input
                  id="receiptFile"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-burgundy file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blush file:text-burgundy file:font-medium"
                />
                {receiptFile && (
                  <p className="text-xs text-burgundy/70 mt-1">
                    Selected: {receiptFile.name}
                  </p>
                )}
                <p className="text-xs text-burgundy/70 mt-1">
                  If receipt upload is not configured yet, leave this empty and send your screenshot on WhatsApp after ordering.
                </p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isClosed || submitting}
            className="w-full py-2.5 rounded-xl bg-rose-dark text-white text-sm font-medium disabled:bg-blush disabled:text-burgundy/60 disabled:cursor-not-allowed"
          >
            {isClosed ? 'Cafe closed' : submitting ? 'Placing order...' : `Place Order Rs ${total}`}
          </button>
        </form>
      </div>
    </div>
  );
}