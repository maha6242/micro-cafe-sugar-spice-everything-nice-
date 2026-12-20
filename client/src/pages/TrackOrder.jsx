import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api';

const ORDER_STEPS = ['pending', 'preparing', 'ready', 'completed'];

const formatOrderStatus = (status) => {
  if (status === 'preparing') return 'Preparing';
  if (status === 'ready') return 'Ready for pickup';
  if (status === 'completed') return 'Completed';
  if (status === 'cancelled') return 'Cancelled';
  return 'Pending';
};

const formatPaymentStatus = (status) => {
  if (status === 'pending_verification') return 'Pending verification';
  if (status === 'paid') return 'Paid';
  if (status === 'rejected') return 'Rejected';
  return 'Unpaid';
};

const formatPaymentMethod = (method) => {
  return method === 'bank_transfer' ? 'Bank transfer' : 'Cash on pickup';
};

export default function TrackOrder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryCode = (searchParams.get('code') || '').trim().toUpperCase();

  const [codeInput, setCodeInput] = useState(queryCode);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    setCodeInput(queryCode);
    if (!queryCode) {
      setOrder(null);
      setError('');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');

    apiRequest(`/api/orders/track/${encodeURIComponent(queryCode)}`)
      .then((data) => {
        if (active) setOrder(data);
      })
      .catch((err) => {
        if (active) {
          setOrder(null);
          setError(err.message || 'Order not found');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [queryCode, refreshCount]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) {
      setError('Please enter your order code');
      setOrder(null);
      return;
    }
    if (cleaned === queryCode) {
      setRefreshCount((count) => count + 1);
    } else {
      setSearchParams({ code: cleaned });
    }
  };

  const currentStepIndex = order ? ORDER_STEPS.indexOf(order.orderStatus) : -1;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-burgundy">Track Your Order</h1>
        <p className="text-sm text-burgundy/80 mt-1">
          Enter your order code to see payment approval, order progress, and your confirmed pickup time.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-blush p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          placeholder="Example SS1A2B3C"
          className="flex-1 rounded-xl border border-blush bg-cream px-3 py-2.5 text-sm text-burgundy uppercase tracking-wider focus:outline-none focus:border-rose"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-xl bg-rose-dark text-white text-sm font-medium disabled:opacity-60"
        >
          {loading ? 'Checking...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div className="bg-white rounded-xl border border-rose/50 p-4 text-sm text-burgundy">
          {error}
        </div>
      )}

      {order && (
        <section className="bg-white rounded-2xl border border-blush p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-burgundy/70">Order Code</p>
              <h2 className="text-2xl font-bold text-burgundy tracking-wider">
                {order.orderCode}
              </h2>
              {order.createdAt && (
                <p className="text-xs text-burgundy/70 mt-1">
                  Placed {new Date(order.createdAt).toLocaleString()}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setRefreshCount((count) => count + 1)}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg bg-blush text-burgundy text-xs font-semibold hover:bg-rose/20 disabled:opacity-60"
            >
              {loading ? 'Refreshing...' : 'Refresh Status'}
            </button>
          </div>

          <div className="bg-blush/60 rounded-xl p-4 space-y-1">
            <p className="text-xs uppercase tracking-wide text-burgundy/70">Confirmed Pickup Time</p>
            <p className="text-lg font-bold text-burgundy">
              {order.pickupTime || 'Waiting for owner confirmation'}
            </p>
            {order.preferredWindow && (
              <p className="text-xs text-burgundy/80">
                Your preferred window: {order.preferredWindow}
              </p>
            )}
          </div>

          {order.orderStatus === 'cancelled' ? (
            <div className="rounded-xl border border-rose/50 bg-cream p-4 text-sm text-burgundy">
              This order was cancelled. If you have questions, please contact the cafe on WhatsApp.
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-burgundy">
                Status: {formatOrderStatus(order.orderStatus)}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ORDER_STEPS.map((step, index) => {
                  const done = currentStepIndex >= index;
                  return (
                    <div
                      key={step}
                      className={
                        done
                          ? 'rounded-xl px-3 py-2 text-center text-xs font-semibold bg-burgundy text-cream'
                          : 'rounded-xl px-3 py-2 text-center text-xs font-medium bg-cream border border-blush text-burgundy/60'
                      }
                    >
                      {formatOrderStatus(step)}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm border-t border-b border-blush py-4">
            <div>
              <p className="text-xs text-burgundy/70">Payment Method</p>
              <p className="font-semibold text-burgundy">
                {formatPaymentMethod(order.paymentMethod)}
              </p>
            </div>
            <div>
              <p className="text-xs text-burgundy/70">Payment Status</p>
              <p className="font-semibold text-burgundy">
                {formatPaymentStatus(order.paymentStatus)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-burgundy">Items</h3>
            <ul className="divide-y divide-blush text-sm">
              {(order.items || []).map((item, idx) => (
                <li
                  key={`${item.product || item.name}-${idx}`}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <span>
                    {item.qty} x {item.name}
                  </span>
                  <span className="font-semibold whitespace-nowrap">
                    Rs {item.unitPriceSnapshot * item.qty}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-blush pt-3 flex items-center justify-between">
              <span className="font-semibold text-burgundy">Total</span>
              <span className="text-lg font-bold text-burgundy">Rs {order.totalAmount}</span>
            </div>
          </div>

          <div className="pt-1">
            <Link to="/" className="text-sm font-medium text-rose hover:underline">
              Back to Menu
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}