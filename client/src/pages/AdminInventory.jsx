import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

const emptyIng = {
  name: '',
  unit: 'g',
  stockQty: '',
  packPrice: '',
  lowStockThreshold: '0'
};

const emptyProd = {
  name: '',
  category: 'Dessert',
  sellingPrice: '',
  defaultBatchYield: '',
  packagingPerPiece: '0',
  prepTimeMins: '10',
  imageUrl: '',
  description: ''
};

const compressImageToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxWidth = 500;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export default function AdminInventory() {
  const [ingredients, setIngredients] = useState([]);
  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [ingForm, setIngForm] = useState(emptyIng);
  const [editingIngId, setEditingIngId] = useState('');
  const [savingIng, setSavingIng] = useState(false);

  const [prodForm, setProdForm] = useState(emptyProd);
  const [recipeRows, setRecipeRows] = useState([]);
  const [editingProdId, setEditingProdId] = useState('');
  const [savingProd, setSavingProd] = useState(false);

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

      setBatchForm((prev) => ({
        ...prev,
        product:
          prodList.some((p) => p._id === prev.product)
            ? prev.product
            : prodList[0]?._id || ''
      }));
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

    const qty = Number(ingForm.stockQty);
    const payload = {
      name: ingForm.name,
      unit: ingForm.unit,
      packQty: qty > 0 ? qty : 1,
      packPrice: Number(ingForm.packPrice),
      stockQty: qty >= 0 ? qty : 0,
      lowStockThreshold: Number(ingForm.lowStockThreshold || 0)
    };

    try {
      if (editingIngId) {
        await apiRequest(`/api/admin/ingredients/${editingIngId}`, {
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
      setIngForm(emptyIng);
      setEditingIngId('');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to save ingredient');
    } finally {
      setSavingIng(false);
    }
  };

  const handleEditIngredient = (ing) => {
    setEditingIngId(ing._id);
    setIngForm({
      name: ing.name || '',
      unit: ing.unit || 'g',
      stockQty: String(ing.stockQty ?? ''),
      packPrice: String(ing.packPrice ?? ''),
      lowStockThreshold: String(ing.lowStockThreshold ?? 0)
    });
  };

  const handleDeleteIngredient = async (id) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/ingredients/${id}`, { method: 'DELETE' });
      setMessage('Ingredient deleted');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Cannot delete ingredient');
    }
  };

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setProdForm((p) => ({ ...p, imageUrl: dataUrl }));
    } catch (err) {
      setError(err.message || 'Could not process image');
    }
  };

  const addRecipeRow = () => {
    if (ingredients.length === 0) return;
    setRecipeRows((prev) => [...prev, { ingredient: ingredients[0]._id, qtyPerBatch: '' }]);
  };

  const updateRecipeRow = (index, field, value) => {
    setRecipeRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const removeRecipeRow = (index) => {
    setRecipeRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleEditProduct = (prod) => {
    setEditingProdId(prod._id);
    setProdForm({
      name: prod.name || '',
      category: prod.category || 'Dessert',
      sellingPrice: String(prod.sellingPrice ?? ''),
      defaultBatchYield: String(prod.defaultBatchYield ?? ''),
      packagingPerPiece: String(prod.packagingPerPiece ?? 0),
      prepTimeMins: String(prod.prepTimeMins ?? 10),
      imageUrl: prod.imageUrl || '',
      description: prod.description || ''
    });

    const rows = (prod.recipe || [])
      .filter((r) => r.ingredient)
      .map((r) => ({
        ingredient: typeof r.ingredient === 'object' ? r.ingredient._id : r.ingredient,
        qtyPerBatch: String(r.qtyPerBatch ?? '')
      }));
    setRecipeRows(rows);
    setError('');
    setMessage(`Editing ${prod.name}`);
  };

  const handleCancelEditProduct = () => {
    setEditingProdId('');
    setProdForm(emptyProd);
    setRecipeRows([]);
  };

  const handleProdSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingProd(true);

    try {
      const cleanRecipe = recipeRows
        .filter((r) => r.ingredient && Number(r.qtyPerBatch) > 0)
        .map((r) => ({ ingredient: r.ingredient, qtyPerBatch: Number(r.qtyPerBatch) }));

      const body = {
        name: prodForm.name,
        category: prodForm.category,
        sellingPrice: Number(prodForm.sellingPrice),
        defaultBatchYield: Number(prodForm.defaultBatchYield),
        packagingPerPiece: Number(prodForm.packagingPerPiece || 0),
        prepTimeMins: Number(prodForm.prepTimeMins || 10),
        imageUrl: prodForm.imageUrl,
        description: prodForm.description,
        recipe: cleanRecipe
      };

      if (editingProdId) {
        await apiRequest(`/api/admin/products/${editingProdId}`, {
          method: 'PUT',
          body
        });
        setMessage('Menu item and ingredients updated');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: {
            ...body,
            availableStock: 0,
            isActive: true
          }
        });
        setMessage('Menu item created and added to storefront');
      }

      setEditingProdId('');
      setProdForm(emptyProd);
      setRecipeRows([]);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to save menu item');
    } finally {
      setSavingProd(false);
    }
  };

  const handleToggleProductActive = async (prod) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/products/${prod._id}`, {
        method: 'PUT',
        body: { isActive: !prod.isActive }
      });
      setMessage(prod.isActive ? 'Item hidden from menu' : 'Item shown on menu');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to update item visibility');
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
      setMessage('Batch logged and storefront stock updated');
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
        <h2 className="text-2xl font-bold text-burgundy">Inventory, Menu &amp; Production</h2>
        <p className="text-sm text-burgundy/75">
          Step 1: Add ingredients. Step 2: Create or edit menu items. Step 3: Log a batch to add live stock.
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
              {editingIngId ? 'Edit Ingredient' : '1. Add Ingredient'}
            </h3>
            {editingIngId && (
              <button
                type="button"
                onClick={() => {
                  setEditingIngId('');
                  setIngForm(emptyIng);
                }}
                className="text-xs text-rose hover:underline"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Ingredient Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Flour, Sugar, Milk"
                value={ingForm.name}
                onChange={(e) => setIngForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-burgundy/75 mb-1">Unit</label>
              <select
                value={ingForm.unit}
                onChange={(e) => setIngForm((p) => ({ ...p, unit: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              >
                <option value="g">grams (g)</option>
                <option value="ml">milliliters (ml)</option>
                <option value="pcs">pieces (pcs)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Current Stock ({ingForm.unit})
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                placeholder="e.g. 1000"
                value={ingForm.stockQty}
                onChange={(e) => setIngForm((p) => ({ ...p, stockQty: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Total Price Paid (Rs)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                placeholder="e.g. 450"
                value={ingForm.packPrice}
                onChange={(e) => setIngForm((p) => ({ ...p, packPrice: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Low Stock Alert Below ({ingForm.unit})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                placeholder="e.g. 200"
                value={ingForm.lowStockThreshold}
                onChange={(e) => setIngForm((p) => ({ ...p, lowStockThreshold: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingIng}
            className="px-4 py-2 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:opacity-60"
          >
            {savingIng ? 'Saving...' : editingIngId ? 'Update Ingredient' : 'Add Ingredient'}
          </button>
        </form>

        <form
          onSubmit={handleBatchSubmit}
          className="bg-white border border-blush rounded-2xl p-5 space-y-3"
        >
          <h3 className="text-lg font-bold text-burgundy">
            3. Log Production Batch (Baked / Made / Frozen)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-burgundy/75 mb-1">Menu Item</label>
              <select
                value={batchForm.product}
                onChange={(e) => setBatchForm((p) => ({ ...p, product: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              >
                {products.length === 0 && <option value="">Create a menu item first</option>}
                {products.map((prod) => (
                  <option key={prod._id} value={prod._id}>
                    {prod.name} (Current Stock: {prod.availableStock})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Total Made / Baked / Frozen
              </label>
              <input
                type="number"
                min="1"
                required
                placeholder="e.g. 12"
                value={batchForm.bakedQty}
                onChange={(e) => setBatchForm((p) => ({ ...p, bakedQty: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Not Selling / Waste Qty
              </label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={batchForm.wasteQty}
                onChange={(e) => setBatchForm((p) => ({ ...p, wasteQty: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Misc Overhead (Rs)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                placeholder="Gas, boxes, etc."
                value={batchForm.miscOverhead}
                onChange={(e) => setBatchForm((p) => ({ ...p, miscOverhead: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Date (optional)
              </label>
              <input
                type="date"
                value={batchForm.sessionDate}
                onChange={(e) => setBatchForm((p) => ({ ...p, sessionDate: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-burgundy/75 mb-1">
                Note (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Friday night batch"
                value={batchForm.note}
                onChange={(e) => setBatchForm((p) => ({ ...p, note: e.target.value }))}
                className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingBatch || products.length === 0}
            className="px-4 py-2 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:opacity-60"
          >
            {savingBatch ? 'Logging...' : 'Log Batch & Add Stock'}
          </button>
        </form>
      </div>

      <form
        onSubmit={handleProdSubmit}
        className="bg-white border border-blush rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-burgundy">
            {editingProdId ? '2. Edit Menu Item & Ingredients' : '2. Add New Menu Item'}
          </h3>
          {editingProdId && (
            <button
              type="button"
              onClick={handleCancelEditProduct}
              className="text-xs text-rose hover:underline"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-burgundy/75 mb-1">Item Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Choco Lava Cake"
              value={prodForm.name}
              onChange={(e) => setProdForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-burgundy/75 mb-1">Category</label>
            <input
              type="text"
              placeholder="Dessert, Drinks, Cookies"
              value={prodForm.category}
              onChange={(e) => setProdForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-burgundy/75 mb-1">
              Selling Price (Rs)
            </label>
            <input
              type="number"
              min="0"
              required
              placeholder="e.g. 300"
              value={prodForm.sellingPrice}
              onChange={(e) => setProdForm((p) => ({ ...p, sellingPrice: e.target.value }))}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-burgundy/75 mb-1">
              Standard Batch Yield (pcs)
            </label>
            <input
              type="number"
              min="1"
              required
              placeholder="e.g. 12"
              value={prodForm.defaultBatchYield}
              onChange={(e) => setProdForm((p) => ({ ...p, defaultBatchYield: e.target.value }))}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-burgundy/75 mb-1">
              Packaging Cost / Piece (Rs)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              placeholder="0"
              value={prodForm.packagingPerPiece}
              onChange={(e) => setProdForm((p) => ({ ...p, packagingPerPiece: e.target.value }))}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-burgundy/75 mb-1">
              Prep Time (mins)
            </label>
            <input
              type="number"
              min="1"
              required
              placeholder="e.g. 5 or 10"
              value={prodForm.prepTimeMins}
              onChange={(e) => setProdForm((p) => ({ ...p, prepTimeMins: e.target.value }))}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-burgundy/75 mb-1">
              Short Description
            </label>
            <input
              type="text"
              placeholder="Shown to students on the menu"
              value={prodForm.description}
              onChange={(e) => setProdForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-burgundy/75 mb-1">
              Item Photo (from computer)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="w-full rounded-lg border border-blush px-2.5 py-1.5 text-sm text-burgundy file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:bg-blush file:text-burgundy file:text-xs file:font-medium"
            />
          </div>

          {prodForm.imageUrl && (
            <div className="sm:col-span-3 flex items-center gap-3">
              <img
                src={prodForm.imageUrl}
                alt="Preview"
                className="h-20 w-20 object-cover rounded-xl border border-blush"
              />
              <button
                type="button"
                onClick={() => setProdForm((p) => ({ ...p, imageUrl: '' }))}
                className="text-xs text-rose hover:underline"
              >
                Remove photo
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-blush/70">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-burgundy">
              Ingredients Used Per Batch (optional)
            </span>
            <button
              type="button"
              onClick={addRecipeRow}
              disabled={ingredients.length === 0}
              className="text-xs px-3 py-1 rounded-lg bg-blush text-burgundy font-medium disabled:opacity-50"
            >
              + Add Ingredient
            </button>
          </div>

          {recipeRows.map((row, idx) => (
            <div key={idx} className="flex flex-wrap gap-2 items-center">
              <select
                value={row.ingredient}
                onChange={(e) => updateRecipeRow(idx, 'ingredient', e.target.value)}
                className="flex-1 min-w-44 rounded-lg border border-blush px-3 py-1.5 text-sm text-burgundy"
              >
                {ingredients.map((ing) => (
                  <option key={ing._id} value={ing._id}>
                    {ing.name} ({ing.unit})
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="any"
                min="0.01"
                placeholder="Qty used"
                value={row.qtyPerBatch}
                onChange={(e) => updateRecipeRow(idx, 'qtyPerBatch', e.target.value)}
                className="w-32 rounded-lg border border-blush px-3 py-1.5 text-sm text-burgundy"
              />
              <button
                type="button"
                onClick={() => removeRecipeRow(idx)}
                className="text-xs text-rose hover:underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={savingProd}
          className="px-5 py-2 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:opacity-60"
        >
          {savingProd ? 'Saving...' : editingProdId ? 'Update Menu Item' : 'Create Menu Item'}
        </button>
      </form>

      <div className="bg-white border border-blush rounded-2xl p-5 space-y-3">
        <h3 className="text-lg font-bold text-burgundy">Current Menu Items</h3>
        {products.length === 0 ? (
          <p className="text-sm text-burgundy/70">No menu items yet. Add one above.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {products.map((prod) => (
              <div key={prod._id} className="border border-blush rounded-xl p-3 bg-cream/60 space-y-1">
                {prod.imageUrl && (
                  <img
                    src={prod.imageUrl}
                    alt={prod.name}
                    className="h-24 w-full object-cover rounded-lg mb-2"
                  />
                )}
                <p className="font-semibold text-burgundy text-sm">{prod.name}</p>
                <p className="text-xs text-burgundy/75">
                  Stock: <strong>{prod.availableStock}</strong> · Rs {prod.sellingPrice} · {prod.prepTimeMins || 10}m
                </p>
                <p className="text-xs text-burgundy/65">
                  {(prod.recipe || []).length} ingredients in recipe
                </p>
                {prod.costing && (
                  <p className="text-xs text-rose">
                    Cost: Rs {prod.costing.unitCostEffective} ({prod.costing.marginPct}% margin)
                  </p>
                )}
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleEditProduct(prod)}
                    className="text-xs font-medium text-burgundy hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleProductActive(prod)}
                    className="text-xs text-rose hover:underline"
                  >
                    {prod.isActive ? 'Hide from menu' : 'Show on menu'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-blush rounded-2xl p-5 overflow-x-auto">
        <h3 className="text-lg font-bold text-burgundy mb-3">Ingredients Pantry</h3>
        {ingredients.length === 0 ? (
          <p className="text-sm text-burgundy/70">No ingredients yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-blush text-burgundy/75">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Stock</th>
                <th className="py-2 pr-3">Price Paid</th>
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
                  <td className="py-2.5 pr-3">Rs {ing.packPrice}</td>
                  <td className="py-2.5 pr-3">
                    Rs {ing.unitCost}/{ing.unit}
                  </td>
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
        )}
      </div>

      <div className="bg-white border border-blush rounded-2xl p-5 overflow-x-auto">
        <h3 className="text-lg font-bold text-burgundy mb-3">Recent Production Batches</h3>
        {batches.length === 0 ? (
          <p className="text-sm text-burgundy/70">No batches logged yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-blush text-burgundy/75">
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3">Made</th>
                <th className="py-2 pr-3">Not Selling</th>
                <th className="py-2 pr-3">Overhead</th>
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
                  <td className="py-2.5 pr-3">Rs {b.miscOverhead}</td>
                  <td className="py-2.5 pr-3">Rs {b.unitCostEffective}</td>
                  <td className="py-2.5 text-burgundy/75">{b.note || 'None'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}