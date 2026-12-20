import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'pending_verification', 'unpaid', 'paid', 'rejected'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadOrders = async (status = statusFilter, paymentStatus = paymentFilter) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (paymentStatus) params.set('paymentStatus', paymentStatus);
      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/api/admin/orders${query}`);
      const list = Array.isArray(data) ? data : [];
      setOrders(list);

      const nextDrafts = {};
      for (const order of list) {
        nextDrafts[order._id] = {
          paymentStatus: order.paymentStatus || 'pending',
          orderStatus: order.orderStatus || 'pending',
          pickupTime: order.confirmedPickupAt || order.pickupTime || '',
          notes: order.notes || ''
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders('', '');
  }, []);

  const updateDraft = (id, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  };

  const handleSaveOrder = async (orderId) => {
    const draft = drafts[orderId];
    if (!draft) return;

    setSavingId(orderId);
    setError('');
    setMessage('');

    try {
      const body = {
        paymentStatus: draft.paymentStatus,
        orderStatus: draft.orderStatus,
        confirmedPickupAt: draft.pickupTime,
        pickupTime: draft.pickupTime,
        notes: draft.notes
      };

      const updated = await apiRequest(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        body
      });

      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, ...updated } : o)));
      setMessage(`Updated order ${updated.orderCode || orderId}`);
    } catch (err) {
      setError(err.message || 'Failed to update order');
    } finally {
      setSavingId('');
    }
  };

  const handleOpenReceipt = async (order) => {
    setError('');
    try {
      const data = await apiRequest(`/api/admin/orders/${order._id}/receipt`);
      if (data?.url) {
        window.open(data.url, '_blank', 'noopener,noreferrer');
      } else {
        setError('No receipt URL returned');
      }
    } catch (err) {
      setError(err.message || 'Receipt not available');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-burgundy">Orders</h2>
          <p className="text-sm text-burgundy/75">
            Approve payments, set pickup times, check receipts, and update order progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              loadOrders(val, paymentFilter);
            }}
            className="rounded-lg border border-blush bg-white px-3 py-2 text-sm text-burgundy"
          >
            <option value="">All Order Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => {
              const val = e.target.value;
              setPaymentFilter(val);
              loadOrders(statusFilter, val);
            }}
            className="rounded-lg border border-blush bg-white px-3 py-2 text-sm text-burgundy"
          >
            <option value="">All Payment Statuses</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => loadOrders(statusFilter, paymentFilter)}
            className="px-3 py-2 rounded-lg bg-blush text-burgundy text-sm font-medium"
          >
            Refresh
          </button>
        </div>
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

      {loading ? (
        <p className="text-burgundy">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-blush rounded-2xl p-6 text-sm text-burgundy/75">
          No orders match the current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const draft = drafts[order._id] || {
              paymentStatus: order.paymentStatus,
              orderStatus: order.orderStatus,
              pickupTime: '',
              notes: ''
            };
            const phone = order.customerPhone || order.phone || '';
            const windowText = order.preferredPickup || order.preferredWindow || '';

            return (
              <div
                key={order._id}
                className="bg-white border border-blush rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-blush/70 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-burgundy">{order.orderCode}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-blush text-burgundy font-medium">
                        {order.paymentMethod}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-cream border border-blush text-burgundy">
                        {order.orderStatus}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-cream border border-blush text-burgundy">
                        {order.paymentStatus}
                      </span>
                    </div>
                    <p className="text-sm text-burgundy/80 mt-1">
                      {order.customerName}
                      {phone ? ` • ${phone}` : ''}
                      {order.roomNo ? ` • Room ${order.roomNo}` : ''}
                    </p>
                    {windowText && (
                      <p className="text-xs text-burgundy/65 mt-0.5">
                        Preferred pickup: {windowText}
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-burgundy">Rs {order.totalAmount}</p>
                    {order.receiptPublicId ? (
                      <button
                        type="button"
                        onClick={() => handleOpenReceipt(order)}
                        className="text-xs text-rose font-medium hover:underline mt-1"
                      >
                        View Receipt
                      </button>
                    ) : (
                      <span className="text-xs text-burgundy/50">No receipt</span>
                    )}
                  </div>
                </div>

                <div className="text-sm text-burgundy/90">
                  {(order.items || []).map((item, idx) => (
                    <span key={`${order._id}-${idx}`} className="inline-block mr-3">
                      {item.qty}x {item.name} (Rs {item.unitPriceSnapshot})
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-burgundy/75 mb-1">
                      Payment Status
                    </label>
                    <select
                      value={draft.paymentStatus}
                      onChange={(e) => updateDraft(order._id, 'paymentStatus', e.target.value)}
                      className="w-full rounded-lg border border-blush px-2.5 py-2 text-sm text-burgundy"
                    >
                      {PAYMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-burgundy/75 mb-1">
                      Order Status
                    </label>
                    <select
                      value={draft.orderStatus}
                      onChange={(e) => updateDraft(order._id, 'orderStatus', e.target.value)}
                      className="w-full rounded-lg border border-blush px-2.5 py-2 text-sm text-burgundy"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-burgundy/75 mb-1">
                      Pickup Time
                    </label>
                    <input
                      type="text"
                      value={draft.pickupTime}
                      onChange={(e) => updateDraft(order._id, 'pickupTime', e.target.value)}
                      placeholder="10:30 PM"
                      className="w-full rounded-lg border border-blush px-2.5 py-2 text-sm text-burgundy"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-burgundy/75 mb-1">
                      Admin Notes
                    </label>
                    <input
                      type="text"
                      value={draft.notes}
                      onChange={(e) => updateDraft(order._id, 'notes', e.target.value)}
                      placeholder="Optional note"
                      className="w-full rounded-lg border border-blush px-2.5 py-2 text-sm text-burgundy"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={savingId === order._id}
                    onClick={() => handleSaveOrder(order._id)}
                    className="w-full px-4 py-2 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:opacity-60"
                  >
                    {savingId === order._id ? 'Saving...' : 'Save Order'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}