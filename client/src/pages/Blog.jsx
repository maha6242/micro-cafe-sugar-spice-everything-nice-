import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';

const TABS = ['All', "What's New", 'Hi!', 'About Me'];

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/posts')
      .then((data) => setPosts(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message || 'Could not load Mail Club'))
      .finally(() => setLoading(false));
  }, []);

  const visiblePosts =
    activeTab === 'All'
      ? posts
      : posts.filter((p) => (p.category || "What's New") === activeTab);

  if (loading) {
    return <p className="text-center font-serif text-burgundy py-10">Opening Mail Club...</p>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <section className="text-center py-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose">
          From the Hostel Kitchen
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-burgundy mt-1">
          The Mail Club
        </h1>
        <p className="font-script text-xl text-rose-dark mt-1">
          click any envelope to open the full letter
        </p>
        <hr className="bakery-divider max-w-xs mx-auto mt-4" />
      </section>

      <div className="flex flex-wrap justify-center gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={
              activeTab === tab
                ? 'px-4 py-1.5 rounded-full bg-burgundy text-cream text-xs font-semibold tracking-wide'
                : 'px-4 py-1.5 rounded-full bg-white border border-blush text-burgundy text-xs font-semibold hover:bg-blush/50'
            }
          >
            {tab}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-white border border-rose/40 rounded-2xl p-4 text-sm text-burgundy">
          {error}
        </div>
      )}

      {visiblePosts.length === 0 ? (
        <div className="bg-white border border-blush rounded-3xl p-8 text-center space-y-2 shadow-sm">
          <p className="font-serif text-xl text-burgundy">No letters here yet</p>
          <p className="text-sm text-burgundy/70">
            Check back soon for fresh notes from the kitchen.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePosts.map((post) => {
            const text = post.content || post.body || '';
            const cat = post.category || "What's New";

            return (
              <Link
                key={post._id}
                to={`/blog/${post._id}`}
                className="group bg-white border-2 border-blush rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-1.5 hover:shadow-md hover:border-rose/50"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-warm border border-blush text-[10px] font-bold uppercase tracking-widest text-rose-dark">
                      {cat}
                    </span>
                    <span className="text-[11px] text-burgundy/60">
                      {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : ''}
                    </span>
                  </div>

                  <h2 className="font-serif text-xl font-bold text-burgundy leading-snug group-hover:text-rose-dark transition-colors">
                    {post.title}
                  </h2>

                  <p className="text-xs text-burgundy/75 line-clamp-2 leading-relaxed">
                    {text}
                  </p>
                </div>

                <div className="pt-2 border-t border-dashed border-blush flex items-center justify-between text-xs font-semibold text-rose-dark">
                  <span>Open letter</span>
                  <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}