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
      .catch(() => setError('Could not load menu right now'))
      .finally(() => setLoading(false));
  }, []);

  const categories = ['All', ...new Set(products.map((item) => item.category).filter(Boolean))];

  const visibleProducts =
    selectedCategory === 'All'
      ? products
      : products.filter((item) => item.category === selectedCategory);

  const getCartQty = (productId) => {
    const found = cart.find((item) => item.product === productId);
    return found ? found.qty : 0;
  };

  return (
    <div className="space-y-6">
      <section className="bg-blush rounded-2xl p-6 sm:p-8 border border-burgundy/10">
        <p className="text-sm font-semibold text-rose uppercase tracking-wide">
          Hostel Micro Cafe
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-burgundy mt-1">
          Fresh home baked treats, ready on open nights
        </h1>
        <p className="text-sm sm:text-base text-burgundy/80 mt-2 max-w-2xl">
          Browse what is in stock right now, add your favorites to the cart, and choose a pickup slot.
          {!settings?.isOpen && settings?.nextOpenAt
            ? ` Next open: ${settings.nextOpenAt}.`
            : ''}
        </p>
        {settings?.whatsappChannelUrl && (
          <a
            href={settings.whatsappChannelUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block mt-4 px-4 py-2 rounded-lg bg-burgundy text-cream text-sm font-medium"
          >
            Join WhatsApp Updates
          </a>
        )}
      </section>

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={
                selectedCategory === category
                  ? 'px-4 py-1.5 rounded-full bg-burgundy text-cream text-sm font-medium'
                  : 'px-4 py-1.5 rounded-full bg-white text-burgundy border border-blush text-sm font-medium hover:bg-blush'
              }
            >
              {category}
            </button>
          ))}
        </div>
      )}

      {loading && <p className="text-burgundy/70">Loading menu...</p>}

      {error && (
        <div className="bg-white border border-rose/40 text-burgundy rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {!loading && !error && visibleProducts.length === 0 && (
        <div className="bg-white border border-blush rounded-xl p-6 text-center text-burgundy/80">
          No menu items available right now.
        </div>
      )}

      {!loading && !error && visibleProducts.length > 0 && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleProducts.map((product) => {
            const qtyInCart = getCartQty(product._id);
            const isOutOfStock = product.availableStock < 1;
            const reachedMax = qtyInCart >= product.availableStock;
            const isClosed = !settings?.isOpen;
            const buttonDisabled = isClosed || isOutOfStock || reachedMax;

            let buttonLabel = 'Add to Cart';
            if (isClosed) buttonLabel = 'Cafe closed';
            else if (isOutOfStock) buttonLabel = 'Sold out';
            else if (reachedMax) buttonLabel = 'Max in cart';

            return (
              <article
                key={product._id}
                className="bg-white rounded-2xl border border-blush overflow-hidden flex flex-col shadow-sm"
              >
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-44 w-full object-cover"
                  />
                ) : (
                  <div className="h-44 w-full bg-blush/70 flex items-center justify-center">
                    <span className="text-burgundy/60 font-semibold text-sm">
                      {product.category || 'Cafe Treat'}
                    </span>
                  </div>
                )}

                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-burgundy leading-snug">
                      {product.name}
                    </h2>
                    <span className="text-sm font-bold text-rose whitespace-nowrap">
                      Rs {product.sellingPrice}
                    </span>
                  </div>

                  <p className="text-sm text-burgundy/80 mt-2 flex-1">
                    {product.description}
                  </p>

                  {Array.isArray(product.allergens) && product.allergens.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {product.allergens.map((allergen) => (
                        <span
                          key={allergen}
                          className="text-xs px-2 py-0.5 rounded-full bg-cream border border-blush text-burgundy/80"
                        >
                          {allergen}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs mt-4 mb-3">
                    <span className={isOutOfStock ? 'text-rose-dark font-semibold' : 'text-burgundy/70'}>
                      {isOutOfStock ? 'Out of stock' : `${product.availableStock} left`}
                    </span>
                    {qtyInCart > 0 && (
                      <span className="font-semibold text-burgundy">
                        In cart: {qtyInCart}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={buttonDisabled}
                    onClick={() => onAddToCart && onAddToCart(product)}
                    className="w-full py-2.5 rounded-xl bg-rose-dark text-white text-sm font-medium disabled:bg-blush disabled:text-burgundy/60 disabled:cursor-not-allowed"
                  >
                    {buttonLabel}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}