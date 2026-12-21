import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { apiRequest } from './api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AdminLayout from './components/AdminLayout';
import Home from './pages/Home';
import Cart from './pages/Cart';
import TrackOrder from './pages/TrackOrder';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AdminOrders from './pages/AdminOrders';
import AdminInventory from './pages/AdminInventory';
import AdminBlog from './pages/AdminBlog';

function StorefrontLayout({ settings, settingsError, cartCount }) {
  return (
    <div className="min-h-screen bg-cream text-burgundy flex flex-col">
      <Navbar settings={settings} settingsError={settingsError} cartCount={cartCount} />
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">
        <Outlet />
      </main>
      <Footer settings={settings} />
    </div>
  );
}

export default function App() {
  const [settings, setSettings] = useState(null);
  const [settingsError, setSettingsError] = useState('');
  const [cart, setCart] = useState([]);

  const loadSettings = useCallback(() => {
    apiRequest('/api/settings')
      .then((data) => {
        setSettings(data);
        setSettingsError('');
      })
      .catch(() => {
        setSettingsError('Could not load cafe status');
        setSettings({ isOpen: false });
      });
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleAddToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product === product._id);
      if (existing) {
        if (existing.qty >= product.availableStock) return prev;
        return prev.map((item) =>
          item.product === product._id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          product: product._id,
          name: product.name,
          sellingPrice: Number(product.sellingPrice),
          prepTimeMins: Number(product.prepTimeMins) || 10,
          imageUrl: product.imageUrl || '',
          availableStock: product.availableStock,
          qty: 1
        }
      ];
    });
  };

  const handleUpdateQty = (productId, nextQty) => {
    if (nextQty < 1) {
      setCart((prev) => prev.filter((item) => item.product !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product === productId
          ? { ...item, qty: Math.min(nextQty, item.availableStock) }
          : item
      )
    );
  };

  const handleRemoveItem = (productId) => {
    setCart((prev) => prev.filter((item) => item.product !== productId));
  };

  const handleClearCart = () => setCart([]);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <StorefrontLayout
              settings={settings}
              settingsError={settingsError}
              cartCount={cartCount}
            />
          }
        >
          <Route
            path="/"
            element={<Home settings={settings} cart={cart} onAddToCart={handleAddToCart} />}
          />
          <Route
            path="/cart"
            element={
              <Cart
                settings={settings}
                cart={cart}
                onUpdateQty={handleUpdateQty}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
                onOrderPlaced={loadSettings}
              />
            }
          />
          <Route path="/track" element={<TrackOrder />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:id" element={<BlogPost />} />
        </Route>

        <Route path="/admin/login" element={<AdminLogin />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="blog" element={<AdminBlog />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}