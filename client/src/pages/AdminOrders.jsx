import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

const TABS = [
  { key: 'pending', label: 'Just Now' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready for Pickup' },
  { key: 'archive', label: 'Done / Rejected' }
];

const DELAY_REASONS = [
  'Microwave in use',
  'Prep needed more time',
  'Other'
];

const formatCountdown = (deadline, nowMs) => {
  if (!deadline) return '';
  const diffSec = Math.floor((new Date(deadline).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return 'Time up!';
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s left`;
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('pending');
  const [minutesDraft, setMinutesDraft] = useState({});
  const [delayMinsDraft, setDelayMinsDraft] = useState({});
  const [delayReasonType, setDelayReasonType] = useState({});
  const [delayCustomReason, setDelayCustomReason] = useState({});
  const [rejectingId, setRejectingId] = useState('');
  const [reasonDraft, setReasonDraft] = useState({});
  const [busyId, setBusyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());

  const loadOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/admin/orders');
      const list = Array.isArray(data) ? data : [];
      setOrders(list);
      setMinutesDraft((prev) => {
        const next = { ...prev };
        for (const ord of list) {
          if (next[ord._id] === undefined) {
            next[ord._id] = String(ord.estimatedMinutes || ord.suggestedMinutes || 15);
          }
        }
        return next;
      });
    } catch (err) {
      setError(err.message || 'Failed to load orders');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    const poll = setInterval(() => loadOrders(true), 15000);
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, []);

  const updateOrder = async (id, body, successText) => {
    setBusyId(id);
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        body
      });
      setMessage(successText);
      setRejectingId('');
      await loadOrders(true);
    } catch (err) {
      setError(err.message || 'Failed to update order');
    } finally {
      setBusyId('');
    }
  };

  const handleAccept = (order) => {
    const mins = Number(minutesDraft[order._id] || order.suggestedMinutes || 15);
    if (!Number.isFinite(mins) || mins < 1) {
      setError('Enter valid pickup minutes (at least 1)');
      return;
    }
    updateOrder(
      order._id,
      { orderStatus: 'preparing', estimatedMinutes: mins },
      `Order ${order.orderCode} accepted (${mins} mins)`
    );
  };

  const handleAddDelay = (order) => {
    const extra = Number(delayMinsDraft[order._id] ?? 5);
    if (!Number.isFinite(extra) || extra < 1) {
      setError('Enter valid extra minutes (at least 1)');
      return;
    }

    const selectedType = delayReasonType[order._id] || DELAY_REASONS[0];
    const finalReason =
      selectedType === 'Other'
        ? (delayCustomReason[order._id] || '').trim()
        : selectedType;

    if (selectedType === 'Other' && !finalReason) {
      setError('Please write a delay reason');
      return;
    }

    updateOrder(
      order._id,
      { addMinutes: extra, delayReason: finalReason },
      `Added ${extra} mins to ${order.orderCode} (${finalReason})`
    );
    setDelayCustomReason((prev) => ({ ...prev, [order._id]: '' }));
  };

  const handleReject = (order) => {
    const reason = (reasonDraft[order._id] || '').trim();
    if (!reason) {
      setError('Please enter a reason before rejecting');
      return;
    }
    updateOrder(
      order._id,
      { orderStatus: 'cancelled', rejectionReason: reason },
      `Order ${order.orderCode} rejected`
    );
  };

  const handleViewReceipt = async (id) => {
    setError('');
    try {
      const data = await apiRequest(`/api/admin/orders/${id}/receipt`);
      if (data?.url) window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message || 'Could not open receipt');
    }
  };

  const filterByTab = (tabKey) => {
    if (tabKey === 'archive') {
      return orders.filter((o) => o.orderStatus === 'completed' || o.orderStatus === 'cancelled');
    }
    return orders.filter((o) => o.orderStatus === tabKey);
  };

  const visibleOrders = filterByTab(activeTab);

  if (loading) {
    return <p className="text-burgundy">Loading orders...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-burgundy">Orders Queue</h2>
          <p className="text-sm text-burgundy/75">
            Accept incoming orders with pickup minutes, extend time if delayed, and mark ready for pickup.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadOrders(true)}
          className="px-4 py-2 rounded-xl bg-white border border-blush text-xs font-semibold text-burgundy hover:bg-blush/50"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-blush/60 border border-rose/40 text-sm text-burgundy">
          {error}
        </div>
      )}

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          {message}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const count = filterByTab(tab.key).length;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={
                active
                  ? 'px-4 py-2 rounded-full bg-burgundy text-cream text-xs font-semibold inline-flex items-center gap-2'
                  : 'px-4 py-2 rounded-full bg-white border border-blush text-burgundy text-xs font-semibold hover:bg-blush/50 inline-flex items-center gap-2'
              }
            >
              <span>{tab.label}</span>
              <span
                className={
                  active
                    ? 'px-2 py-0.5 rounded-full bg-rose-dark text-white text-[11px]'
                    : 'px-2 py-0.5 rounded-full bg-blush text-burgundy text-[11px]'
                }
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {visibleOrders.length === 0 ? (
        <div className="bg-white border border-blush rounded-2xl p-8 text-center text-sm text-burgundy/70">
          No orders in this tab right now.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => {
            const isBusy = busyId === order._id;
            const isRejectOpen = rejectingId === order._id;
            const currentReasonType = delayReasonType[order._id] || DELAY_REASONS[0];

            return (
              <div
                key={order._id}
                className="bg-white border border-blush rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-blush/70 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-lg text-burgundy">{order.orderCode}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-warm border border-blush font-semibold text-burgundy">
                        {order.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Cash (COD)'}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          order.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-blush/70 text-rose-dark'
                        }`}
                      >
                        {order.paymentStatus === 'paid'
                          ? 'Paid'
                          : order.paymentStatus === 'pending_verification'
                            ? 'Receipt Sent'
                            : order.paymentStatus === 'rejected'
                              ? 'Payment Rejected'
                              : 'Unpaid'}
                      </span>
                    </div>
                    <p className="text-sm text-burgundy/80 mt-1">
                      <strong>{order.customerName}</strong> · {order.phone}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-rose-dark">Rs {order.totalAmount}</p>
                    <p className="text-xs text-burgundy/60">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-sm text-burgundy">
                  {(order.items || []).map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {item.qty} × {item.name}
                      </span>
                      <span className="text-burgundy/75">
                        Rs {item.unitPriceSnapshot * item.qty}
                      </span>
                    </div>
                  ))}
                </div>

                {(order.notes || order.preferredWindow) && (
                  <div className="text-xs bg-cream border border-blush rounded-xl p-3 space-y-1 text-burgundy/85">
                    {order.preferredWindow && (
                      <p>
                        <strong>Preferred window:</strong> {order.preferredWindow}
                      </p>
                    )}
                    {order.notes && (
                      <p>
                        <strong>Customer note:</strong> {order.notes}
                      </p>
                    )}
                  </div>
                )}

                {order.orderStatus === 'preparing' && order.pickupDeadline && (
                  <div className="bg-warm border border-blush rounded-xl px-4 py-3 space-y-1.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-burgundy">
                        Pickup target: <strong>{order.pickupTime}</strong>
                      </span>
                      <span className="font-bold text-rose-dark">
                        {formatCountdown(order.pickupDeadline, nowMs)}
                      </span>
                    </div>
                    {order.delayReason && (
                      <p className="text-xs text-burgundy/80">
                        <strong>Delay note sent:</strong> {order.delayReason}
                      </p>
                    )}
                  </div>
                )}

                {order.orderStatus === 'cancelled' && order.rejectionReason && (
                  <div className="text-xs bg-blush/50 border border-rose/30 rounded-xl p-3 text-burgundy">
                    <strong>Rejection reason:</strong> {order.rejectionReason}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {order.receiptPublicId && (
                    <button
                      type="button"
                      onClick={() => handleViewReceipt(order._id)}
                      className="px-3 py-1.5 rounded-lg bg-cream border border-blush text-xs font-semibold text-burgundy hover:bg-blush/60"
                    >
                      View Receipt
                    </button>
                  )}

                  {order.orderStatus !== 'cancelled' && order.paymentStatus !== 'paid' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        updateOrder(
                          order._id,
                          { paymentStatus: 'paid' },
                          `Marked ${order.orderCode} as paid`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                    >
                      Mark Paid
                    </button>
                  )}
                </div>

                {order.orderStatus === 'pending' && (
                  <div className="pt-3 border-t border-blush/70 space-y-3">
                    <div className="flex flex-wrap items-end gap-3">
                      <div>
                        <label className="block text-xs font-medium text-burgundy/75 mb-1">
                          Pickup time in minutes (suggested: {order.suggestedMinutes || 15} mins)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={minutesDraft[order._id] ?? ''}
                          onChange={(e) =>
                            setMinutesDraft((prev) => ({ ...prev, [order._id]: e.target.value }))
                          }
                          className="w-40 rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAccept(order)}
                        className="px-4 py-2 rounded-xl bg-rose-dark hover:bg-burgundy text-white text-sm font-semibold disabled:opacity-60"
                      >
                        {isBusy ? 'Saving...' : 'Accept & Start Prep'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setRejectingId(isRejectOpen ? '' : order._id)}
                        className="px-4 py-2 rounded-xl bg-blush hover:bg-rose/30 text-burgundy text-sm font-semibold disabled:opacity-60"
                      >
                        {isRejectOpen ? 'Cancel Reject' : 'Reject'}
                      </button>
                    </div>

                    {isRejectOpen && (
                      <div className="flex flex-wrap gap-2 items-center bg-cream border border-blush rounded-xl p-3">
                        <input
                          type="text"
                          placeholder="Reason for rejecting (shown to customer)"
                          value={reasonDraft[order._id] || ''}
                          onChange={(e) =>
                            setReasonDraft((prev) => ({ ...prev, [order._id]: e.target.value }))
                          }
                          className="flex-1 min-w-52 rounded-lg border border-blush bg-white px-3 py-1.5 text-sm text-burgundy"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReject(order)}
                          className="px-4 py-1.5 rounded-lg bg-burgundy text-white text-xs font-semibold disabled:opacity-60"
                        >
                          Confirm Reject
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {order.orderStatus === 'preparing' && (
                  <div className="pt-3 border-t border-blush/70 space-y-3">
                    <div className="bg-cream border border-blush rounded-xl p-3 space-y-2.5">
                      <p className="text-xs font-semibold text-burgundy">
                        Need more time? Add minutes &amp; notify customer:
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          value={delayMinsDraft[order._id] ?? '5'}
                          onChange={(e) =>
                            setDelayMinsDraft((prev) => ({ ...prev, [order._id]: e.target.value }))
                          }
                          className="w-20 rounded-lg border border-blush bg-white px-2.5 py-1.5 text-sm text-burgundy"
                          title="Extra minutes"
                        />
                        <span className="text-xs text-burgundy/75">mins</span>

                        <select
                          value={currentReasonType}
                          onChange={(e) =>
                            setDelayReasonType((prev) => ({
                              ...prev,
                              [order._id]: e.target.value
                            }))
                          }
                          className="rounded-lg border border-blush bg-white px-3 py-1.5 text-sm text-burgundy"
                        >
                          {DELAY_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>

                        {currentReasonType === 'Other' && (
                          <input
                            type="text"
                            placeholder="Write delay reason..."
                            value={delayCustomReason[order._id] || ''}
                            onChange={(e) =>
                              setDelayCustomReason((prev) => ({
                                ...prev,
                                [order._id]: e.target.value
                              }))
                            }
                            className="flex-1 min-w-44 rounded-lg border border-blush bg-white px-3 py-1.5 text-sm text-burgundy"
                          />
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAddDelay(order)}
                          className="px-3.5 py-1.5 rounded-lg bg-burgundy hover:bg-rose-dark text-white text-xs font-semibold disabled:opacity-60"
                        >
                          + Add Time
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateOrder(
                            order._id,
                            { orderStatus: 'ready' },
                            `Order ${order.orderCode} is ready for pickup!`
                          )
                        }
                        className="px-5 py-2.5 rounded-xl bg-rose-dark hover:bg-burgundy text-white text-sm font-semibold disabled:opacity-60"
                      >
                        {isBusy ? 'Updating...' : 'Prepped!'}
                      </button>
                    </div>
                  </div>
                )}

                {order.orderStatus === 'ready' && (
                  <div className="pt-3 border-t border-blush/70 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        updateOrder(
                          order._id,
                          { orderStatus: 'completed', paymentStatus: 'paid' },
                          `Order ${order.orderCode} completed!`
                        )
                      }
                      className="px-5 py-2.5 rounded-xl bg-burgundy hover:bg-rose-dark text-white text-sm font-semibold disabled:opacity-60"
                    >
                      {isBusy ? 'Updating...' : 'Done and Sprinkled!'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}