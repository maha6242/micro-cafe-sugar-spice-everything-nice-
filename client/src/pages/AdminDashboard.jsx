import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';

const emptySettings = {
  isOpen: false,
  statusNote: '',
  nextOpenAt: '',
  bankName: '',
  accountTitle: '',
  accountNumber: '',
  whatsappNumber: '',
  whatsappChannelUrl: ''
};

export default function AdminDashboard() {
  const [settings, setSettings] = useState(emptySettings);
  const [summary, setSummary] = useState(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadSummary = async (from = '', to = '') => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const query = params.toString() ? `?${params.toString()}` : '';
    const data = await apiRequest(`/api/admin/summary${query}`);
    setSummary(data);
  };

  useEffect(() => {
    Promise.all([
      apiRequest('/api/admin/settings'),
      apiRequest('/api/admin/summary')
    ])
      .then(([settingsData, summaryData]) => {
        setSettings({ ...emptySettings, ...settingsData });
        setSummary(summaryData);
      })
      .catch((err) => setError(err.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const handleToggleOpen = async () => {
    setError('');
    setMessage('');
    setToggling(true);
    try {
      const updated = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: { isOpen: !settings.isOpen }
      });
      setSettings((prev) => ({ ...prev, ...updated }));
      setMessage(updated.isOpen ? 'Cafe is now open for orders' : 'Cafe is now closed');
    } catch (err) {
      setError(err.message || 'Failed to update cafe status');
    } finally {
      setToggling(false);
    }
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const updated = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: {
          isOpen: settings.isOpen,
          statusNote: settings.statusNote,
          nextOpenAt: settings.nextOpenAt,
          bankName: settings.bankName,
          accountTitle: settings.accountTitle,
          accountNumber: settings.accountNumber,
          whatsappNumber: settings.whatsappNumber,
          whatsappChannelUrl: settings.whatsappChannelUrl
        }
      });
      setSettings((prev) => ({ ...prev, ...updated }));
      setMessage('Settings saved');
    } catch (err) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleFilterSummary = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await loadSummary(fromDate, toDate);
    } catch (err) {
      setError(err.message || 'Failed to filter summary');
    }
  };

  const handleClearFilter = async () => {
    setFromDate('');
    setToDate('');
    setError('');
    try {
      await loadSummary('', '');
    } catch (err) {
      setError(err.message || 'Failed to reload summary');
    }
  };

  if (loading) {
    return <p className="text-burgundy">Loading dashboard...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-burgundy">Overview</h2>
          <p className="text-sm text-burgundy/75">
            Control live status, track revenue and profit, and update payment details.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white border border-blush rounded-2xl px-4 py-3">
          <span
            className={`inline-block h-3 w-3 rounded-full ${
              settings.isOpen ? 'bg-emerald-600' : 'bg-rose-dark'
            }`}
          />
          <span className="text-sm font-semibold text-burgundy">
            {settings.isOpen ? 'Cafe Open' : 'Cafe Closed'}
          </span>
          <button
            type="button"
            onClick={handleToggleOpen}
            disabled={toggling}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium text-white disabled:opacity-60 ${
              settings.isOpen
                ? 'bg-burgundy hover:bg-rose-dark'
                : 'bg-emerald-700 hover:bg-emerald-800'
            }`}
          >
            {toggling ? 'Updating...' : settings.isOpen ? 'Close Cafe' : 'Open Cafe'}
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

      <form
        onSubmit={handleFilterSummary}
        className="bg-white border border-blush rounded-2xl p-4 flex flex-wrap items-end gap-3"
      >
        <div>
          <label className="block text-xs font-medium text-burgundy/75 mb-1">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-blush px-3 py-1.5 text-sm text-burgundy"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-burgundy/75 mb-1">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-blush px-3 py-1.5 text-sm text-burgundy"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-1.5 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium"
        >
          Apply Filter
        </button>
        {(fromDate || toDate) && (
          <button
            type="button"
            onClick={handleClearFilter}
            className="px-3 py-1.5 rounded-lg bg-blush text-burgundy text-sm font-medium"
          >
            Reset
          </button>
        )}
      </form>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-blush rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-rose font-semibold">Paid Revenue</p>
            <p className="text-2xl font-bold text-burgundy mt-1">Rs {summary.revenue}</p>
            <p className="text-xs text-burgundy/70 mt-1">{summary.paidOrderCount} paid orders</p>
          </div>

          <div className="bg-white border border-blush rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-rose font-semibold">Profit on Sold</p>
            <p className="text-2xl font-bold text-burgundy mt-1">Rs {summary.profitOnSold}</p>
            <p className="text-xs text-burgundy/70 mt-1">COGS Rs {summary.cogs}</p>
          </div>

          <div className="bg-white border border-blush rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-rose font-semibold">Cash Balance</p>
            <p className="text-2xl font-bold text-burgundy mt-1">Rs {summary.cashBalance}</p>
            <p className="text-xs text-burgundy/70 mt-1">Batch spend Rs {summary.batchSpend}</p>
          </div>

          <div className="bg-white border border-blush rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-rose font-semibold">Pending Payments</p>
            <p className="text-2xl font-bold text-burgundy mt-1">Rs {summary.pendingPaymentTotal}</p>
            <p className="text-xs text-burgundy/70 mt-1">
              {summary.pendingOrderCount} active orders
            </p>
          </div>

          <div className="bg-white border border-blush rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-rose font-semibold">Completed Orders</p>
            <p className="text-2xl font-bold text-burgundy mt-1">{summary.completedOrderCount}</p>
            <Link to="/admin/orders" className="text-xs text-rose hover:underline mt-1 inline-block">
              Manage orders
            </Link>
          </div>

          <div className="bg-white border border-blush rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-rose font-semibold">Overhead Total</p>
            <p className="text-2xl font-bold text-burgundy mt-1">Rs {summary.overheadTotal}</p>
            <p className="text-xs text-burgundy/70 mt-1">Misc batch costs</p>
          </div>

          <div className="bg-white border border-blush rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-rose font-semibold">Waste Cost</p>
            <p className="text-2xl font-bold text-burgundy mt-1">Rs {summary.wasteCost}</p>
            <p className="text-xs text-burgundy/70 mt-1">Logged batch waste</p>
          </div>

          <div className="bg-white border border-blush rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-rose font-semibold">Low Stock Alerts</p>
            <p className="text-2xl font-bold text-burgundy mt-1">{summary.lowStockCount}</p>
            <Link to="/admin/inventory" className="text-xs text-rose hover:underline mt-1 inline-block">
              View inventory
            </Link>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-blush rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <h3 className="text-lg font-bold text-burgundy">Cafe Status, Bank &amp; WhatsApp Settings</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-burgundy mb-1">Status Banner Note</label>
            <input
              type="text"
              name="statusNote"
              value={settings.statusNote}
              onChange={handleFieldChange}
              placeholder="Fresh batch available tonight until stock runs out"
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-burgundy mb-1">Next Open Time</label>
            <input
              type="text"
              name="nextOpenAt"
              value={settings.nextOpenAt}
              onChange={handleFieldChange}
              placeholder="Tomorrow 8 PM"
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-burgundy mb-1">Bank / Wallet Name</label>
            <input
              type="text"
              name="bankName"
              value={settings.bankName}
              onChange={handleFieldChange}
              placeholder="Nayapay or SadaPay"
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-burgundy mb-1">Account Title</label>
            <input
              type="text"
              name="accountTitle"
              value={settings.accountTitle}
              onChange={handleFieldChange}
              placeholder="Sugar Spice Hostel Cafe"
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-burgundy mb-1">Account Number</label>
            <input
              type="text"
              name="accountNumber"
              value={settings.accountNumber}
              onChange={handleFieldChange}
              placeholder="03000000000"
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-burgundy mb-1">WhatsApp Number</label>
            <input
              type="text"
              name="whatsappNumber"
              value={settings.whatsappNumber}
              onChange={handleFieldChange}
              placeholder="923000000000"
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-burgundy mb-1">
              WhatsApp Channel URL (optional)
            </label>
            <input
              type="url"
              name="whatsappChannelUrl"
              value={settings.whatsappChannelUrl}
              onChange={handleFieldChange}
              placeholder="https://whatsapp.com/channel/..."
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy focus:outline-none focus:border-rose"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}