import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api';

const STEPS = [
  { key: 'pending', label: 'Order Received' },
  { key: 'preparing', label: 'Prepping' },
  { key: 'ready', label: 'Ready for Pickup' },
  { key: 'completed', label: 'Picked Up' }
];

const formatTimer = (totalSec) => {
  const safe = Math.max(0, totalSec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function TrackOrder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [codeInput, setCodeInput] = useState(initialCode);
  const [order, setOrder] = useState(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());
  const [dismissedCodes, setDismissedCodes] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = useCallback(async (rawCode, silent = false) => {
    const clean = String(rawCode || '').trim().toUpperCase();
    if (!clean) return;
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const data = await apiRequest(`/api/orders/track/${encodeURIComponent(clean)}`);
      setOrder(data);
      if (data?.serverNow) {
        setClockOffsetMs(Date.now() - new Date(data.serverNow).getTime());
      }
      setError('');
    } catch (err) {
      if (!silent) {
        setOrder(null);
        setError(err.message || 'Order not found');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      fetchOrder(initialCode);
    }
  }, [initialCode, fetchOrder]);

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!order?.orderCode) return;
    if (order.orderStatus === 'completed' || order.orderStatus === 'cancelled') return;
    const poll = setInterval(() => fetchOrder(order.orderCode, true), 10000);
    return () => clearInterval(poll);
  }, [order?.orderCode, order?.orderStatus, fetchOrder]);

  const handleSearch = (e) => {
    e.preventDefault();
    const clean = codeInput.trim().toUpperCase();
    if (!clean) return;
    setSearchParams({ code: clean });
    fetchOrder(clean);
  };

  let remainingSecs = null;
  if (order?.pickupDeadline) {
    const adjustedNow = nowMs - clockOffsetMs;
    remainingSecs = Math.max(
      0,
      Math.floor((new Date(order.pickupDeadline).getTime() - adjustedNow) / 1000)
    );
  }

  const isTimeUp =
    order &&
    (order.orderStatus === 'ready' ||
      (order.orderStatus === 'preparing' && remainingSecs !== null && remainingSecs <= 0));

  const showPopup = Boolean(isTimeUp && !dismissedCodes[order.orderCode]);
  const currentStepIdx = order ? STEPS.findIndex((s) => s.key === order.orderStatus) : -1;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-10">
      <section className="text-center py-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose">
          Live Kitchen Tracker
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-burgundy mt-1">
          Track Your Order
        </h1>
        <p className="text-sm text-burgundy/75 mt-1">
          Enter your order code to see live prep status and remaining pickup time.
        </p>
      </section>

      <form
        onSubmit={handleSearch}
        className="bg-white border border-blush rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          placeholder="EXAMPLE SS1A2B3C"
          className="flex-1 rounded-xl border border-blush bg-cream px-4 py-2.5 text-sm text-burgundy uppercase tracking-wider focus:outline-none focus:border-rose"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-xl bg-rose-dark hover:bg-burgundy text-white text-sm font-semibold disabled:opacity-60"
        >
          {loading ? 'Checking...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div className="bg-white border border-rose/40 rounded-2xl p-4 text-sm text-burgundy text-center">
          {error}
        </div>
      )}

      {order && (
        <section className="bg-white border-2 border-blush rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-blush pb-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-rose font-semibold">
                Order Code
              </p>
              <h2 className="font-serif text-2xl font-bold text-burgundy">{order.orderCode}</h2>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-widest text-burgundy/60">Total</p>
              <p className="text-lg font-bold text-rose-dark">Rs {order.totalAmount}</p>
            </div>
          </div>

          {order.orderStatus === 'cancelled' ? (
            <div className="bg-blush/50 border border-rose/40 rounded-2xl p-5 text-center space-y-2">
              <p className="font-serif text-xl font-bold text-burgundy">
                Order Could Not Be Accepted
              </p>
              <p className="text-sm text-burgundy/85">
                {order.rejectionReason || 'This order was cancelled by the kitchen.'}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STEPS.map((step, idx) => {
                  const done = idx <= currentStepIdx;
                  return (
                    <div
                      key={step.key}
                      className={`rounded-xl px-3 py-2 text-center text-xs font-semibold border ${
                        done
                          ? 'bg-burgundy text-cream border-burgundy'
                          : 'bg-cream text-burgundy/55 border-blush'
                      }`}
                    >
                      {step.label}
                    </div>
                  );
                })}
              </div>

              {order.orderStatus === 'pending' && (
                <div className="bg-warm border border-blush rounded-2xl p-5 text-center space-y-1">
                  <p className="font-serif text-lg font-bold text-burgundy">
                    Waiting for kitchen confirmation
                  </p>
                  <p className="text-xs text-burgundy/75">
                    Your pickup countdown will start here as soon as we accept your order.
                  </p>
                </div>
              )}

              {order.orderStatus === 'preparing' && (
                <div className="bg-warm border border-blush rounded-2xl p-6 text-center space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-rose">
                    Remaining Time
                  </p>
                  <p className="font-serif text-4xl sm:text-5xl font-bold text-burgundy tracking-wider">
                    {remainingSecs !== null
                      ? formatTimer(remainingSecs)
                      : `${order.estimatedMinutes || 15}:00`}
                  </p>
                  {order.pickupTime && (
                    <p className="text-xs text-burgundy/75">
                      Estimated pickup: <strong>{order.pickupTime}</strong>
                    </p>
                  )}
                </div>
              )}

              {order.delayReason &&
                (order.orderStatus === 'preparing' || order.orderStatus === 'ready') && (
                  <div className="bg-blush/50 border border-rose/35 rounded-2xl px-4 py-3 text-center text-xs sm:text-sm text-burgundy">
                    <strong className="text-rose-dark">Kitchen update:</strong> Pickup time was
                    extended — {order.delayReason}.
                  </div>
                )}

              {order.orderStatus === 'ready' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center space-y-1">
                  <p className="font-serif text-xl font-bold text-emerald-900">
                    Your order is ready for pickup!
                  </p>
                  <p className="text-xs text-emerald-800">
                    Come collect your freshly made treats.
                  </p>
                </div>
              )}

              {order.orderStatus === 'completed' && (
                <div className="bg-warm border border-blush rounded-2xl p-5 text-center space-y-1">
                  <p className="font-serif text-xl font-bold text-burgundy">
                    Done and Sprinkled!
                  </p>
                  <p className="text-xs text-burgundy/75">
                    Thank you for ordering from Sugar, Spice &amp; Everything Nice.
                  </p>
                </div>
              )}
            </>
          )}

          <div className="space-y-2 text-sm border-t border-dashed border-blush pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-burgundy/65">
              Items Ordered
            </p>
            {(order.items || []).map((item, idx) => (
              <div key={idx} className="flex justify-between text-burgundy">
                <span>
                  {item.qty} × {item.name}
                </span>
                <span className="font-medium">Rs {item.unitPriceSnapshot * item.qty}</span>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <Link to="/" className="text-xs font-semibold text-rose-dark hover:underline">
              &larr; Back to Menu
            </Link>
          </div>
        </section>
      )}

      <p className="text-center text-xs text-burgundy/65 italic px-4">
        * Expect delay of a few minutes in a long queue or microwave in use.
      </p>

      {showPopup && (
        <div className="fixed inset-0 z-50 bg-cocoa/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] border-2 border-blush rounded-3xl max-w-sm w-full p-7 text-center shadow-xl space-y-4">
            <img
              src="/logo.png"
              alt="Sugar Spice and Everything Nice"
              className="h-16 w-16 rounded-full object-cover border-2 border-blush mx-auto"
            />
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose">
              Order {order.orderCode}
            </p>
            <h3 className="font-serif text-2xl font-bold text-burgundy leading-snug">
              Your order awaits to see you!
            </h3>
            <p className="font-script text-xl text-rose-dark">
              freshly prepped &amp; waiting for pickup
            </p>
            <button
              type="button"
              onClick={() =>
                setDismissedCodes((prev) => ({ ...prev, [order.orderCode]: true }))
              }
              className="w-full py-2.5 rounded-full bg-rose-dark hover:bg-burgundy text-white text-sm font-semibold transition-colors"
            >
              Ok sweet!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}