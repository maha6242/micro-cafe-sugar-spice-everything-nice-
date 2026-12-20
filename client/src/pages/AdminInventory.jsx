import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

const emptyIngredientForm = {
  name: '',
  unit: 'g',
  packQty: '',
  packPrice: '',
  stockQty: '',
  lowStockThreshold: ''
};

export default function AdminInventory() {
  const [ingredients, setIngredients] = useState([]);
  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [ingForm, setIngForm] = useState(emptyIngredientForm);
  const [editingId, setEditingId] = useState('');
  const [savingIng, setSavingIng] = useState(false);

  const [batchForm, setBatchForm] = useState({
    product: '',
    bakedQty: '',
    wasteQty: '0',
    miscOverhead: '0',
    sessionDate: '',
    note: ''
  });
  const [savingBatch, setSavingBatch] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [ingData, prodData, batchData] = await Promise.all([
        apiRequest('/api/admin/ingredients'),
        apiRequest('/api/admin/products'),
        apiRequest('/api/admin/batches')
      ]);
      const ingList = Array.isArray(ingData) ? ingData : [];
      const prodList = Array.isArray(prodData) ? prodData : [];
      const batchList = Array.isArray(batchData) ? batchData : [];

      setIngredients(ingList);
      setProducts(prodList);
      setBatches(batchList);

      if (prodList.length > 0) {
        setBatchForm((prev) => ({
          ...prev,
          product: prev.product || prodList[0]._id
        }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleIngSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingIng(true);

    const payload = {
      name: ingForm.name,
      unit: ingForm.unit,
      packQty: Number(ingForm.packQty),
      packPrice: Number(ingForm.packPrice),
      stockQty: Number(ingForm.stockQty || 0),
      lowStockThreshold: Number(ingForm.lowStockThreshold || 0)
    };

    try {
      if (editingId) {
        await apiRequest(`/api/admin/ingredients/${editingId}`, {
          method: 'PUT',
          body: payload
        });
        setMessage('Ingredient updated');
      } else {
        await apiRequest('/api/admin/ingredients', {
          method: 'POST',
          body: payload
        });
        setMessage('Ingredient added');
      }
      setIngForm(emptyIngredientForm);
      setEditingId('');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to save ingredient');
    } finally {
      setSavingIng(false);
    }
  };

  const handleEditIngredient = (ing) => {
    setEditingId(ing._id);
    setIngForm({
      name: ing.name || '',
      unit: ing.unit || 'g',
      packQty: String(ing.packQty ?? ''),
      packPrice: String(ing.packPrice ?? ''),
      stockQty: String(ing.stockQty ?? 0),
      lowStockThreshold: String(ing.lowStockThreshold ?? 0)
    });
  };

  const handleDeleteIngredient = async (id) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/ingredients/${id}`, { method: 'DELETE' });
      setMessage('Ingredient deleted');
      if (editingId === id) {
        setEditingId('');
        setIngForm(emptyIngredientForm);
      }
      await loadAll();
    } catch (err) {
      setError(err.message || 'Cannot delete ingredient');
    }
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingBatch(true);

    try {
      const payload = {
        product: batchForm.product,
        bakedQty: Number(batchForm.bakedQty),
        wasteQty: Number(batchForm.wasteQty || 0),
        miscOverhead: Number(batchForm.miscOverhead || 0),
        note: batchForm.note
      };
      if (batchForm.sessionDate) {
        payload.sessionDate = batchForm.sessionDate;
      }

      await apiRequest('/api/admin/batches', {
        method: 'POST',
        body: payload
      });
      setMessage('Batch logged and stock updated');
      setBatchForm((prev) => ({
        ...prev,
        bakedQty: '',
        wasteQty: '0',
        miscOverhead: '0',
        note: ''
      }));
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to log batch');
    } finally {
      setSavingBatch(false);
    }
  };

  if (loading) {
    return <p className="text-burgundy">Loading inventory...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-burgundy">Inventory &amp; Batches</h2>
        <p className="text-sm text-burgundy/75">
          Manage raw ingredients, log baked batches, and check live menu stock.
        </p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleIngSubmit}
          className="bg-white border border-blush rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-burgundy">
              {editingId ? 'Edit Ingredient' : 'Add Ingredient'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId('');
                  setIngForm(emptyIngredientForm);
                }}
                className="text-xs text-rose hover:underline"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Name (e.g. Dark Chocolate)"
              value={ingForm.name}
              onChange={(e) => setIngForm((p) => ({ ...p, name: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
            <select
              value={ingForm.unit}
              onChange={(e) => setIngForm((p) => ({ ...p, unit: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            >
              <option value="g">g</option>
              <option value="ml">ml</option>
              <option value="pcs">pcs</option>
            </select>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              placeholder="Pack qty (e.g. 1000)"
              value={ingForm.packQty}
              onChange={(e) => setIngForm((p) => ({ ...p, packQty: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
            <input
              type="number"
              step="any"
              min="0"
              required
              placeholder="Pack price Rs"
              value={ingForm.packPrice}
              onChange={(e) => setIngForm((p) => ({ ...p, packPrice: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
            <input
              type="number"
              step="any"
              min="0"
              placeholder="Current stock"
              value={ingForm.stockQty}
              onChange={(e) => setIngForm((p) => ({ ...p, stockQty: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
            <input
              type="number"
              step="any"
              min="0"
              placeholder="Low stock threshold"
              value={ingForm.lowStockThreshold}
              onChange={(e) => setIngForm((p) => ({ ...p, lowStockThreshold: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <button
            type="submit"
            disabled={savingIng}
            className="px-4 py-2 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:opacity-60"
          >
            {savingIng ? 'Saving...' : editingId ? 'Update Ingredient' : 'Add Ingredient'}
          </button>
        </form>

        <form
          onSubmit={handleBatchSubmit}
          className="bg-white border border-blush rounded-2xl p-5 space-y-3"
        >
          <h3 className="text-lg font-bold text-burgundy">Log Baked Batch</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={batchForm.product}
              onChange={(e) => setBatchForm((p) => ({ ...p, product: e.target.value }))}
              className="sm:col-span-2 rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            >
              {products.map((prod) => (
                <option key={prod._id} value={prod._id}>
                  {prod.name} (Stock: {prod.availableStock})
                </option>
              ))}
            </select>

            <input
              type="number"
              min="1"
              required
              placeholder="Baked qty"
              value={batchForm.bakedQty}
              onChange={(e) => setBatchForm((p) => ({ ...p, bakedQty: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
            <input
              type="number"
              min="0"
              placeholder="Waste qty"
              value={batchForm.wasteQty}
              onChange={(e) => setBatchForm((p) => ({ ...p, wasteQty: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
            <input
              type="number"
              step="any"
              min="0"
              placeholder="Misc overhead Rs"
              value={batchForm.miscOverhead}
              onChange={(e) => setBatchForm((p) => ({ ...p, miscOverhead: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
            <input
              type="date"
              value={batchForm.sessionDate}
              onChange={(e) => setBatchForm((p) => ({ ...p, sessionDate: e.target.value }))}
              className="rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
            <input
              type="text"
              placeholder="Note (optional)"
              value={batchForm.note}
              onChange={(e) => setBatchForm((p) => ({ ...p, note: e.target.value }))}
              className="sm:col-span-2 rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <button
            type="submit"
            disabled={savingBatch || products.length === 0}
            className="px-4 py-2 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:opacity-60"
          >
            {savingBatch ? 'Logging...' : 'Log Batch'}
          </button>
        </form>
      </div>

      <div className="bg-white border border-blush rounded-2xl p-5 space-y-3">
        <h3 className="text-lg font-bold text-burgundy">Menu Stock Overview</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {products.map((prod) => (
            <div key={prod._id} className="border border-blush rounded-xl p-3 bg-cream/60">
              <p className="font-semibold text-burgundy text-sm">{prod.name}</p>
              <p className="text-xs text-burgundy/75 mt-1">
                Stock: <strong>{prod.availableStock}</strong> • Price: Rs {prod.sellingPrice}
              </p>
              {prod.costing && (
                <p className="text-xs text-rose mt-0.5">
                  Unit cost: Rs {prod.costing.unitCostEffective} ({prod.costing.marginPct}% margin)
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-blush rounded-2xl p-5 overflow-x-auto">
        <h3 className="text-lg font-bold text-burgundy mb-3">Ingredients</h3>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-blush text-burgundy/75">
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Stock</th>
              <th className="py-2 pr-3">Pack</th>
              <th className="py-2 pr-3">Unit Cost</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {ingredients.map((ing) => (
              <tr key={ing._id} className="border-b border-blush/50">
                <td className="py-2.5 pr-3 font-medium text-burgundy">{ing.name}</td>
                <td className="py-2.5 pr-3">
                  {ing.stockQty} {ing.unit}
                </td>
                <td className="py-2.5 pr-3">
                  {ing.packQty} {ing.unit} for Rs {ing.packPrice}
                </td>
                <td className="py-2.5 pr-3">Rs {ing.unitCost}</td>
                <td className="py-2.5 pr-3">
                  {ing.isLowStock ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-rose/20 text-rose-dark font-semibold">
                      Low stock
                    </span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                      OK
                    </span>
                  )}
                </td>
                <td className="py-2.5 space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleEditIngredient(ing)}
                    className="text-xs text-rose hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteIngredient(ing._id)}
                    className="text-xs text-burgundy/70 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-blush rounded-2xl p-5 overflow-x-auto">
        <h3 className="text-lg font-bold text-burgundy mb-3">Recent Batches</h3>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-blush text-burgundy/75">
              <th className="py-2 pr-3">Product</th>
              <th className="py-2 pr-3">Baked</th>
              <th className="py-2 pr-3">Waste</th>
              <th className="py-2 pr-3">Unit Cost</th>
              <th className="py-2">Note</th>
            </tr>
          </thead>
          <tbody>
            {batches.slice(0, 10).map((b) => (
              <tr key={b._id} className="border-b border-blush/50">
                <td className="py-2.5 pr-3 font-medium text-burgundy">
                  {b.product?.name || 'Item'}
                </td>
                <td className="py-2.5 pr-3">{b.bakedQty}</td>
                <td className="py-2.5 pr-3">{b.wasteQty}</td>
                <td className="py-2.5 pr-3">Rs {b.unitCostEffective}</td>
                <td className="py-2.5 text-burgundy/75">{b.note || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}