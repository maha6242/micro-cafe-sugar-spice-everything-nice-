import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api';

export default function BlogPost() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/posts')
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        const found = list.find((p) => p._id === id);
        if (!found) setError('Letter not found');
        else setPost(found);
      })
      .catch((err) => setError(err.message || 'Could not load letter'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <p className="text-center font-serif text-burgundy py-12">Opening letter...</p>;
  }

  if (error || !post) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-blush rounded-3xl p-8 text-center space-y-4">
        <p className="font-serif text-xl text-burgundy">{error || 'Letter not found'}</p>
        <Link
          to="/blog"
          className="inline-block px-5 py-2 rounded-full bg-rose-dark text-white text-xs font-semibold"
        >
          &larr; Back to Mail Club
        </Link>
      </div>
    );
  }

  const imgs = Array.isArray(post.images) ? post.images.filter(Boolean) : [];
  const cat = post.category || "What's New";

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-12">
      <Link
        to="/blog"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-dark hover:underline"
      >
        &larr; Back to Mail Club
      </Link>

      <article className="bg-[#FFFDF9] border-2 border-blush rounded-3xl p-6 sm:p-10 shadow-md space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-blush pb-4">
          <span className="px-3 py-1 rounded-full bg-warm border border-blush text-[11px] font-bold uppercase tracking-widest text-rose-dark">
            {cat}
          </span>
          <span className="text-xs text-burgundy/65 font-medium">
            {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : ''}
          </span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-burgundy leading-tight">
          {post.title}
        </h1>

        {imgs.length > 0 && (
          <div
            className={`grid gap-3 ${
              imgs.length === 1
                ? 'grid-cols-1'
                : imgs.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {imgs.map((src, i) => (
              <div key={i} className="bg-white p-2 rounded-2xl border border-blush shadow-xs">
                <img
                  src={src}
                  alt={`${post.title} photo ${i + 1}`}
                  className="w-full h-48 sm:h-52 object-cover rounded-xl"
                />
              </div>
            ))}
          </div>
        )}

        <div
          className="text-sm sm:text-base text-burgundy/90 whitespace-pre-line px-1 py-1"
          style={{
            backgroundImage:
              'repeating-linear-gradient(transparent, transparent 31px, rgba(184, 93, 111, 0.16) 31px, rgba(184, 93, 111, 0.16) 32px)',
            lineHeight: '32px'
          }}
        >
          {post.content || post.body}
        </div>

        <div className="pt-6 border-t border-dashed border-blush flex items-end justify-between gap-4">
          <div>
            <p className="font-script text-2xl sm:text-3xl text-rose-dark leading-none">
              with love,
            </p>
            <p className="font-serif text-sm font-bold text-burgundy mt-1">
              Sugar, Spice &amp; Everything Nice
            </p>
          </div>

          <img
            src="/Stamp.png"
            alt="Love you eat well stamp"
            className="h-24 sm:h-28 w-auto object-contain rotate-3 drop-shadow-xs"
          />
        </div>
      </article>
    </div>
  );
}