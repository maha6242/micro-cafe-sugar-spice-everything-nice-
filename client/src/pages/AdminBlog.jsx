import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

const CATEGORIES = ["What's New", 'Hi!', 'About Me'];

const compressImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const maxWidth = 800;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export default function AdminBlog() {
  const [posts, setPosts] = useState([]);
  const [editingId, setEditingId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState("What's New");
  const [content, setContent] = useState('');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadPosts = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/api/admin/posts');
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load letters');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const resetForm = () => {
    setEditingId('');
    setTitle('');
    setCategory("What's New");
    setContent('');
    setImages([]);
  };

  const handleEdit = (post) => {
    setEditingId(post._id);
    setTitle(post.title || '');
    setCategory(post.category || "What's New");
    setContent(post.content || post.body || '');
    setImages(Array.isArray(post.images) ? post.images : []);
    setError('');
    setMessage(`Editing "${post.title}"`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');

    const slotsLeft = 3 - images.length;
    if (slotsLeft <= 0) {
      setError('You can attach up to 3 images per letter');
      return;
    }

    try {
      const selected = files.slice(0, slotsLeft);
      const converted = await Promise.all(selected.map(compressImage));
      setImages((prev) => [...prev, ...converted]);
    } catch (err) {
      setError(err.message || 'Failed to process image');
    } finally {
      e.target.value = '';
    }
  };

  const removeImage = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      if (editingId) {
        await apiRequest(`/api/admin/posts/${editingId}`, {
          method: 'PUT',
          body: { title, category, content, images }
        });
        setMessage('Letter updated');
      } else {
        await apiRequest('/api/admin/posts', {
          method: 'POST',
          body: { title, category, content, images }
        });
        setMessage('Letter published to Mail Club');
      }
      resetForm();
      await loadPosts();
    } catch (err) {
      setError(err.message || 'Failed to save letter');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/posts/${id}`, { method: 'DELETE' });
      if (editingId === id) resetForm();
      setMessage('Letter deleted');
      await loadPosts();
    } catch (err) {
      setError(err.message || 'Failed to delete letter');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-burgundy">Mail Club Letters</h2>
        <p className="text-sm text-burgundy/75">
          Write or edit baking updates, stories, or About Me notes with up to 3 photos.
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

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-blush rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-burgundy">
            {editingId ? 'Edit Letter' : 'Write a New Letter'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-rose hover:underline"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-burgundy/75 mb-1">
              Letter Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Late night brownie testing"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-burgundy/75 mb-1">Tab</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-burgundy/75 mb-1">
            Letter Content
          </label>
          <textarea
            rows={5}
            required
            placeholder="Write your baking story or update..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-lg border border-blush px-3 py-2 text-sm text-burgundy"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-burgundy/75 mb-1">
            Add Photos ({images.length}/3)
          </label>
          <input
            type="file"
            accept="image/*,.avif,.webp,.png,.jpg,.jpeg"
            multiple
            disabled={images.length >= 3}
            onChange={handleImageFiles}
            className="w-full rounded-lg border border-blush px-2.5 py-1.5 text-sm text-burgundy file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:bg-blush file:text-burgundy file:text-xs file:font-medium disabled:opacity-50"
          />

          {images.length > 0 && (
            <div className="flex flex-wrap gap-3 mt-3">
              {images.map((src, i) => (
                <div key={i} className="relative">
                  <img
                    src={src}
                    alt={`Upload ${i + 1}`}
                    className="h-20 w-20 object-cover rounded-xl border border-blush"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-burgundy text-white text-xs flex items-center justify-center"
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-lg bg-rose-dark hover:bg-burgundy text-white text-sm font-medium disabled:opacity-60"
        >
          {saving ? 'Saving...' : editingId ? 'Update Letter' : 'Publish Letter'}
        </button>
      </form>

      <div className="bg-white border border-blush rounded-2xl p-5 space-y-3">
        <h3 className="text-lg font-bold text-burgundy">Published Letters</h3>
        {loading ? (
          <p className="text-sm text-burgundy/70">Loading...</p>
        ) : posts.length === 0 ? (
          <p className="text-sm text-burgundy/70">No letters published yet.</p>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <div
                key={post._id}
                className="border border-blush rounded-xl p-4 flex flex-wrap items-start justify-between gap-3 bg-cream/50"
              >
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose">
                    {post.category || "What's New"}
                  </span>
                  <h4 className="font-bold text-burgundy">{post.title}</h4>
                  <p className="text-xs text-burgundy/70">
                    {(post.images || []).length} photos
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleEdit(post)}
                    className="text-xs font-medium text-burgundy hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(post._id)}
                    className="text-xs text-rose-dark hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}