import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

export default function Home({ settings, cart = [], onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/menu')
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message || 'Could not load menu'))
      .finally(() => setLoading(false));
  }, []);

  const categories = ['All', ...new Set(products.map((p) => p.category).filter(Boolean))];
  const visibleProducts =
    selectedCategory === 'All'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  const isOpen = Boolean(settings?.isOpen);

  if (loading) {
    return <p className="text-center text-burgundy py-10">Loading menu...</p>;
  }

  if (error) {
    return (
      <div className="bg-white border border-blush rounded-2xl p-6 text-center text-burgundy">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={
              selectedCategory === cat
                ? 'px-4 py-1.5 rounded-full bg-burgundy text-cream text-sm font-medium'
                : 'px-4 py-1.5 rounded-full bg-white border border-blush text-burgundy text-sm font-medium hover:bg-blush/50'
            }
          >
            {cat}
          </button>
        ))}
      </div>

      {visibleProducts.length === 0 ? (
        <div className="bg-white border border-blush rounded-2xl p-8 text-center text-burgundy/80">
          No menu items available right now. Check back soon.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProducts.map((product) => {
            const cartItem = cart.find((c) => c.product === product._id);
            const inCartQty = cartItem ? cartItem.qty : 0;
            const outOfStock = product.availableStock < 1;
            const maxedOut = inCartQty >= product.availableStock;
            const disabled = !isOpen || outOfStock || maxedOut;

            let buttonLabel = 'Add to Cart';
            if (!isOpen) buttonLabel = 'Cafe closed';
            else if (outOfStock) buttonLabel = 'Out of stock';
            else if (maxedOut) buttonLabel = `Max in cart (${inCartQty})`;
            else if (inCartQty > 0) buttonLabel = `Add another (${inCartQty} in cart)`;

            return (
              <article
                key={product._id}
                className="bg-white rounded-2xl border border-blush overflow-hidden shadow-sm flex flex-col"
              >
                <div className="h-48 w-full bg-blush/35 flex items-center justify-center p-2">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="max-h-full max-w-full object-contain rounded-lg"
                    />
                  ) : (
                    <span className="text-sm font-medium text-burgundy/60">
                      {product.category || 'Treat'}
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-lg font-bold text-burgundy leading-snug">
                        {product.name}
                      </h2>
                      <span className="font-bold text-rose whitespace-nowrap">
                        Rs {product.sellingPrice}
                      </span>
                    </div>

                    {product.description && (
                      <p className="text-sm text-burgundy/75">{product.description}</p>
                    )}

                    {Array.isArray(product.allergens) && product.allergens.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {product.allergens.map((tag) => (
                          <span
                            key={tag}
                            className="text-xs px-2.5 py-0.5 rounded-full border border-blush bg-cream text-burgundy/80"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-burgundy/70">
                      {outOfStock ? 'Out of stock' : `${product.availableStock} left`}
                    </p>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onAddToCart && onAddToCart(product)}
                      className="w-full py-2.5 rounded-xl bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:bg-blush disabled:text-burgundy/60 disabled:cursor-not-allowed"
                    >
                      {buttonLabel}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}