import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

const BAND_STYLES = [
  'bg-blush/75 border border-blush',
  'bg-warm border border-blush',
  'bg-rose/15 border border-rose/25'
];

export default function Home({ settings, cart = [], onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/menu')
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message || 'Could not load menu'))
      .finally(() => setLoading(false));
  }, []);

  const isOpen = Boolean(settings?.isOpen);
  const queueWaitMins = Number(settings?.queueWaitMins || 0);
  const cooldownMins = Number(settings?.cooldownMins || 5);

  const categoryMap = new Map();
  for (const product of products) {
    const category = (product.category || 'Treats').trim();
    if (!categoryMap.has(category)) {
      categoryMap.set(category, []);
    }
    categoryMap.get(category).push(product);
  }
  const categoryGroups = Array.from(categoryMap.entries());

  if (loading) {
    return <p className="text-center text-burgundy py-10 font-serif text-lg">Loading fresh menu...</p>;
  }

  if (error) {
    return (
      <div className="bg-white border border-blush rounded-2xl p-6 text-center text-burgundy">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <section className="text-center py-4 sm:py-6 px-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose mb-1.5">
          Sugar, Spice &amp; Everything Nice
        </p>
        <h1 className="font-serif text-2xl sm:text-4xl text-burgundy leading-tight max-w-2xl mx-auto">
          Simple, indulgent bakes that{' '}
          <span className="font-script text-rose-dark text-4xl sm:text-5xl font-bold inline-block leading-none">
            feel like home
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-burgundy/75 mt-2 max-w-lg mx-auto">
          Small batch treats crafted fresh and brought to the hostel on open nights.
        </p>
        {isOpen && (
          <p className="inline-block mt-3 px-4 py-1 rounded-full bg-white border border-blush text-xs font-semibold text-burgundy">
            {queueWaitMins > 0
              ? `Current kitchen queue: ~${queueWaitMins} mins ahead of new orders`
              : 'Kitchen is clear · Quick pickup available right now'}
          </p>
        )}
        <hr className="bakery-divider max-w-sm mx-auto mt-4" />
      </section>

      {categoryGroups.length === 0 ? (
        <section className="bg-blush/60 border border-blush rounded-3xl p-8 text-center space-y-2">
          <h2 className="font-serif text-2xl font-bold text-burgundy">Fresh Menu Coming Soon</h2>
          <p className="text-sm text-burgundy/75">
            No items are live right now. Check back when the next batch is ready.
          </p>
        </section>
      ) : (
        <div className="space-y-7">
          {categoryGroups.map(([category, items], groupIndex) => {
            const bandStyle = BAND_STYLES[groupIndex % BAND_STYLES.length];
            const totalStock = items.reduce((sum, p) => sum + (p.availableStock || 0), 0);

            return (
              <section
                key={category}
                className={`${bandStyle} rounded-3xl p-4 sm:p-6 shadow-sm`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-burgundy">
                    {category}
                  </h2>
                  <span className="px-3.5 py-1 rounded-full bg-rose-dark text-white text-[11px] font-bold uppercase tracking-wider">
                    {totalStock > 0
                      ? `${items.length} ${items.length === 1 ? 'ITEM' : 'ITEMS'} · ${totalStock} LEFT`
                      : 'SOLD OUT'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {items.map((product) => {
                    const cartItem = cart.find((c) => c.product === product._id);
                    const inCartQty = cartItem ? cartItem.qty : 0;
                    const outOfStock = product.availableStock < 1;
                    const maxedOut = inCartQty >= product.availableStock;
                    const disabled = !isOpen || outOfStock || maxedOut;
                    const itemPrep = Number(product.prepTimeMins) > 0 ? Number(product.prepTimeMins) : 10;
                    const estPickupMins = queueWaitMins + itemPrep + cooldownMins;

                    let buttonLabel = 'Add to Cart';
                    if (!isOpen) buttonLabel = 'Cafe closed';
                    else if (outOfStock) buttonLabel = 'Out of stock';
                    else if (maxedOut) buttonLabel = `Max in cart (${inCartQty})`;
                    else if (inCartQty > 0) buttonLabel = `Add another (${inCartQty})`;

                    return (
                      <article
                        key={product._id}
                        className="h-full bg-white rounded-2xl p-3 border border-blush/80 shadow-sm flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div className="w-full h-36 sm:h-40 rounded-xl overflow-hidden bg-warm flex items-center justify-center">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="w-full h-full object-cover object-center"
                            />
                          ) : (
                            <span className="font-serif text-sm text-burgundy/40">
                              {category}
                            </span>
                          )}
                        </div>

                        <div className="flex-1 flex flex-col items-center text-center pt-3 px-1 pb-0.5">
                          <h3 className="font-serif text-base font-bold text-burgundy leading-snug">
                            {product.name}
                          </h3>
                          <p className="text-xs font-bold text-rose-dark mt-0.5">
                            Rs {product.sellingPrice}
                          </p>

                          {product.description && (
                            <p className="text-xs text-burgundy/75 mt-1.5 line-clamp-2">
                              {product.description}
                            </p>
                          )}

                          {Array.isArray(product.allergens) && product.allergens.length > 0 && (
                            <div className="flex flex-wrap justify-center gap-1 mt-2">
                              {product.allergens.map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[10px] px-2 py-0.5 rounded-full border border-blush bg-cream text-burgundy/80"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="w-full mt-auto pt-3 space-y-1.5">
                            <p className="text-[11px] font-medium text-burgundy/70">
                              {outOfStock
                                ? 'Out of stock'
                                : `${product.availableStock} left · Est. ~${estPickupMins} mins`}
                            </p>
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => onAddToCart && onAddToCart(product)}
                              className="w-full py-2 rounded-xl bg-rose-dark hover:bg-burgundy text-white text-xs font-semibold transition-colors disabled:bg-blush disabled:text-burgundy/60 disabled:cursor-not-allowed"
                            >
                              {buttonLabel}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}