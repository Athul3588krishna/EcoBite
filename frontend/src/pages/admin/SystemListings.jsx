import { useState, useEffect, useCallback } from 'react';
import { ShoppingBag, Sparkles, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import AlertBanner from '../../components/AlertBanner';

const getListingStatusBadge = (item) => {
  if (new Date(item.expiryDate) < new Date()) return <span className="badge badge-danger">Expired</span>;
  if (item.quantity <= 0 || item.status === 'sold-out') return <span className="badge badge-warning">Sold Out</span>;
  return <span className="badge badge-success">Active</span>;
};

const SystemListings = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [cleanupResult, setCleanupResult] = useState('');
  const [cleanupLoading, setCleanupLoading] = useState(false);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await api.get('/admin/listings');
      setListings(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch platform listings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleCleanupExpired = async () => {
    if (!window.confirm('Delete all expired surplus food items from the platform database?')) return;

    setCleanupLoading(true);
    setCleanupResult('');
    try {
      const { data } = await api.delete('/admin/listings/expired');
      setCleanupResult(`Housekeeping complete: Cleared ${data.deletedCount} expired food items.`);
      fetchListings();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to execute database sweep');
    } finally {
      setCleanupLoading(false);
    }
  };

  const expiredCount = listings.filter((i) => new Date(i.expiryDate) < new Date()).length;

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag className="text-emerald" /> Platform Postings
          </h1>
          <p className="text-secondary">Monitor active listings, check expiration clocks, and maintain marketplace health.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={fetchListings} className="btn btn-secondary btn-sm">
            <RefreshCw size={12} /> Sync
          </button>
          <button onClick={handleCleanupExpired} className="btn btn-danger btn-sm" disabled={cleanupLoading}>
            Sweep Expired ({expiredCount})
          </button>
        </div>
      </header>

      <AlertBanner message={cleanupResult} type="success" icon={<Sparkles size={16} />} />
      <AlertBanner message={errorMsg} />

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>Retrieving all postings from database...</div>
      ) : listings.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <ShoppingBag size={40} style={{ margin: '0 auto 1rem auto', opacity: 0.3 }} />
          <p>No listings recorded on the platform yet.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Created</th>
                <th>Surplus Food Listing</th>
                <th>Restaurant Store</th>
                <th>Price (Orig / Offer)</th>
                <th>Stock Qty</th>
                <th>Expiration Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((item) => {
                const isExpired = new Date(item.expiryDate) < new Date();
                return (
                  <tr key={item._id}>
                    <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td className="text-indigo" style={{ fontWeight: 500 }}>{item.restaurant?.restaurantName || 'Unknown Store'}</td>
                    <td>
                      <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        ${Math.max(0, item.originalPrice || 0).toFixed(2)}
                      </span>
                      <span className="text-emerald" style={{ fontWeight: 600, marginLeft: '0.5rem' }}>
                        ${Math.max(0, item.discountedPrice || 0).toFixed(2)}
                      </span>
                    </td>
                    <td>
                      <span className={item.quantity > 0 ? '' : 'text-rose'} style={{ fontWeight: item.quantity > 0 ? 400 : 600 }}>
                        {Math.max(0, item.quantity)} {item.quantity === 1 ? 'item' : 'items'}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem' }} className={isExpired ? 'text-rose' : 'text-secondary'}>
                        {new Date(item.expiryDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} at {new Date(item.expiryDate).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>{getListingStatusBadge(item)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SystemListings;
