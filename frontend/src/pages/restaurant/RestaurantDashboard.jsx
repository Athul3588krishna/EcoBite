import { useState, useEffect, useCallback } from 'react';
import { Plus, BarChart3, Star, BadgeDollarSign, HeartHandshake, Utensils, Trash2, Edit2, Bell, ShoppingBag } from 'lucide-react';
import { io } from 'socket.io-client';
import api, { SERVER_URL } from '../../services/api';
import ExpiryTimer from '../../components/ExpiryTimer';
import AlertBanner from '../../components/AlertBanner';
import FoodTags from '../../components/FoodTags';
import FoodItemModal from '../../components/FoodItemModal';

const RestaurantDashboard = () => {
  const [listings, setListings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [liveNotification, setLiveNotification] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [listingsRes, analyticsRes] = await Promise.all([
        api.get('/restaurant/listings'),
        api.get('/restaurant/analytics')
      ]);
      setListings(listingsRes.data);
      setAnalytics(analyticsRes.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Single Socket.io listener & room subscription
  useEffect(() => {
    if (!analytics?.profileId) return;

    const socket = io(SERVER_URL);
    socket.emit('join_room', `restaurant_${analytics.profileId}`);

    socket.on('new_reservation', (data) => {
      setLiveNotification(`🔔 LIVE RESERVATION: ${data.customerName} reserved ${data.quantity}x ${data.itemName} ($${data.totalPrice.toFixed(2)})! Token: ${data.token}`);
      fetchData();
    });

    socket.on('listings_updated', fetchData);

    return () => socket.disconnect();
  }, [analytics?.profileId, fetchData]);

  const handleDeleteListing = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this listing permanently?')) return;
    setErrorMsg('');
    try {
      await api.delete(`/restaurant/listings/${itemId}`);
      fetchData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Deletion failed');
    }
  };

  const statCards = analytics
    ? [
        { label: 'Total Revenue', value: `$${Math.max(0, analytics.totalRevenue || 0).toFixed(2)}`, bg: 'var(--color-primary-glow)', icon: <BadgeDollarSign className="text-emerald" size={24} /> },
        { label: 'Available Stock', value: `${Math.max(0, analytics.totalStockAvailable ?? 0)} bags`, bg: 'rgba(16, 185, 129, 0.12)', icon: <ShoppingBag className="text-emerald" size={24} /> },
        { label: 'Meals Rescued', value: Math.max(0, analytics.mealsSaved || 0), bg: 'rgba(99, 102, 241, 0.1)', icon: <HeartHandshake className="text-indigo" size={24} /> },
        { label: 'Rating Average', value: `${analytics.rating ? Number(analytics.rating).toFixed(1) : '5.0'} / 5`, bg: 'rgba(245, 158, 11, 0.1)', icon: <Star className="text-amber" size={24} fill="currentColor" /> },
        { label: 'Bookings Queue', value: `${Math.max(0, analytics.activeReservationsCount || 0)} active`, bg: 'rgba(255, 255, 255, 0.05)', icon: <BarChart3 className="text-secondary" size={24} /> }
      ]
    : [];

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '0.25rem' }}>Business Hub</h1>
          <p className="text-secondary">Track customer collections, list surplus items, and analyze impact.</p>
        </div>

        {analytics?.isVerified ? (
          <button onClick={() => { setEditingItem(null); setShowModal(true); }} className="btn btn-primary">
            <Plus size={18} /> Add Surplus Item
          </button>
        ) : (
          <span className="badge badge-warning" style={{ padding: '0.75rem 1.25rem' }}>
            Awaiting Admin Verification
          </span>
        )}
      </header>

      {liveNotification && (
        <div
          className="animate-fade-in"
          style={{
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(59, 130, 246, 0.15))',
            border: '1px solid var(--color-primary)',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 600 }}>
            <Bell size={20} className="text-emerald" />
            <span>{liveNotification}</span>
          </div>
          <button className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }} onClick={() => setLiveNotification(null)}>
            Dismiss
          </button>
        </div>
      )}

      <AlertBanner message={errorMsg} />

      {statCards.length > 0 && (
        <section className="analytics-grid">
          {statCards.map((card) => (
            <div key={card.label} className="glass-panel analytics-widget">
              <div className="analytics-widget-icon" style={{ background: card.bg }}>{card.icon}</div>
              <div className="analytics-widget-content">
                <p className="analytics-widget-label">{card.label}</p>
                <h3 className="analytics-widget-value">{card.value}</h3>
              </div>
            </div>
          ))}
        </section>
      )}

      {analytics && !analytics.isVerified && (
        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', marginBottom: '3rem', border: '1px solid rgba(245, 158, 11, 0.3)', background: 'rgba(245, 158, 11, 0.02)' }}>
          <Star size={32} className="text-amber" style={{ marginBottom: '1rem' }} />
          <h3>Profile verification is pending</h3>
          <p className="text-secondary" style={{ maxWidth: '600px', margin: '0.5rem auto 0 auto', fontSize: '0.95rem' }}>
            Our administrators are currently auditing your restaurant credentials. Once verified, you can list items and accept reservations.
          </p>
        </div>
      )}

      <div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Surplus Inventory</h2>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>Retrieving inventory...</div>
        ) : listings.length === 0 ? (
          <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Utensils size={40} style={{ margin: '0 auto 1rem auto', opacity: 0.3 }} />
            <p>No surplus listings found. Get started by clicking "Add Surplus Item".</p>
          </div>
        ) : (
          <div className="grid-cols-3">
            {listings.map((item) => (
              <div key={item._id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                {item.imagePath ? (
                  <img src={`${SERVER_URL}${item.imagePath}`} alt={item.name} className="card-img" />
                ) : (
                  <div className="card-img-placeholder"><Utensils size={32} /></div>
                )}

                <div style={{ flexGrow: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem' }}>
                    <h3 style={{ fontSize: '1.15rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }} title={item.name}>
                      {item.name}
                    </h3>
                    <span className={`badge ${item.status === 'available' && item.quantity > 0 ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.65rem', flexShrink: 0 }}>
                      {item.status === 'available' && item.quantity > 0 ? `${item.quantity} in stock` : 'Sold out'}
                    </span>
                  </div>

                  <p className="text-secondary" style={{ fontSize: '0.85rem', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {item.description || 'No description provided.'}
                  </p>

                  <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                    <p><strong>Original Price:</strong> ${Math.max(0, item.originalPrice || 0).toFixed(2)}</p>
                    <p><strong>Offer Price:</strong> <span className="text-emerald" style={{ fontWeight: 600 }}>${Math.max(0, item.discountedPrice || 0).toFixed(2)}</span></p>
                    <p>
                      <strong>In Stock:</strong>{' '}
                      <span className={item.quantity > 0 ? 'text-emerald' : 'text-rose'} style={{ fontWeight: 600 }}>
                        {Math.max(0, item.quantity)} {item.quantity === 1 ? 'bag' : 'bags'} {item.quantity <= 0 ? '(Sold Out)' : ''}
                      </span>
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.2rem' }}>
                      <p style={{ margin: 0, fontSize: '0.78rem' }}><strong>Pickup:</strong> {item.pickupStartTime} - {item.pickupEndTime}</p>
                      <ExpiryTimer expiryDate={item.expiryDate} pickupEndTime={item.pickupEndTime} />
                    </div>
                    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                      <FoodTags item={item} />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', marginTop: 'auto' }}>
                  <button onClick={() => { setEditingItem(item); setShowModal(true); }} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                    <Edit2 size={12} /> Edit
                  </button>
                  <button onClick={() => handleDeleteListing(item._id)} className="btn btn-danger btn-sm" style={{ flex: '0 0 40px' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <FoodItemModal
          editingItem={editingItem}
          onClose={() => setShowModal(false)}
          onSaved={fetchData}
        />
      )}

      <style>{`
        @media (max-width: 520px) {
          .form-price-qty-row {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default RestaurantDashboard;
