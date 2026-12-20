import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [selectedTag, setSelectedTag] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/posts')
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        const sorted = [...list].sort(
          (a, b) =>
            new Date(b.publishedAt || b.createdAt || 0) -
            new Date(a.publishedAt || a.createdAt || 0)
        );
        setPosts(sorted);
      })
      .catch(() => setError('Could not load blog posts right now'))
      .finally(() => setLoading(false));
  }, []);

  const tags = [
    'All',
    ...new Set(posts.flatMap((post) => post.tags || []).filter(Boolean))
  ];

  const visiblePosts =
    selectedTag === 'All'
      ? posts
      : posts.filter((post) => (post.tags || []).includes(selectedTag));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <p className="text-sm font-semibold text-rose uppercase tracking-wide">
          Kitchen Notes
        </p>
        <h1 className="text-2xl font-bold text-burgundy mt-1">
          Baking Updates and Ingredients
        </h1>
        <p className="text-sm text-burgundy/80 mt-1">
          Read about fresh batches, ingredients we bake with, and allergen details.
        </p>
      </div>

      {tags.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={
                selectedTag === tag
                  ? 'px-4 py-1.5 rounded-full bg-burgundy text-cream text-sm font-medium capitalize'
                  : 'px-4 py-1.5 rounded-full bg-white text-burgundy border border-blush text-sm font-medium capitalize hover:bg-blush'
              }
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {loading && <p className="text-burgundy/70">Loading posts...</p>}

      {error && (
        <div className="bg-white border border-rose/40 text-burgundy rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {!loading && !error && visiblePosts.length === 0 && (
        <div className="bg-white border border-blush rounded-xl p-6 text-center text-burgundy/80">
          No blog posts available yet.
        </div>
      )}

      {!loading && !error && visiblePosts.length > 0 && (
        <div className="space-y-5">
          {visiblePosts.map((post) => {
            const displayDate = post.publishedAt || post.createdAt;
            return (
              <article
                key={post._id || post.slug}
                className="bg-white rounded-2xl border border-blush overflow-hidden shadow-sm"
              >
                {post.coverImageUrl && (
                  <img
                    src={post.coverImageUrl}
                    alt={post.title}
                    className="h-52 w-full object-cover"
                  />
                )}

                <div className="p-5 sm:p-6 space-y-3">
                  {displayDate && (
                    <p className="text-xs font-medium text-burgundy/60">
                      {new Date(displayDate).toLocaleDateString()}
                    </p>
                  )}

                  <h2 className="text-xl font-bold text-burgundy leading-snug">
                    {post.title}
                  </h2>

                  <p className="text-sm sm:text-base text-burgundy/85 leading-relaxed whitespace-pre-line">
                    {post.bodyMarkdown}
                  </p>

                  {Array.isArray(post.tags) && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-xs px-2.5 py-0.5 rounded-full bg-cream border border-blush text-burgundy/80 capitalize"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div>
        <Link to="/" className="text-sm font-medium text-rose hover:underline">
          Back to Menu
        </Link>
      </div>
    </div>
  );
}