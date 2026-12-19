import { useState, useEffect, useCallback } from 'react';
import { Search, MapPin, Clock, ShoppingBag, Utensils, Star } from 'lucide-react';
import api, { SERVER_URL } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ExpiryTimer from '../../components/ExpiryTimer';
import AlertBanner from '../../components/AlertBanner';
import FoodTags from '../../components/FoodTags';
import ReservationModal from '../../components/ReservationModal';

const CUISINES = ['Bakeries', 'Café & Coffee', 'Fast Food', 'Indian', 'Italian', 'Chinese', 'Sushi', 'Desserts'];
const DIET_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'veg', label: '🟢 Veg' },
  { id: 'non-veg', label: '🔴 Non-Veg' },
  { id: 'vegan', label: '🌱 Vegan' }
];
const ALLERGEN_FILTERS = ['all', 'Gluten-Free', 'Dairy-Free', 'Nut-Free', 'Halal'];

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [dietaryType, setDietaryType] = useState('all');
  const [selectedAllergen, setSelectedAllergen] = useState('all');
  const [isSurpriseBagOnly, setIsSurpriseBagOnly] = useState(false);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (search) params.search = search;
      if (cuisine) params.cuisine = cuisine;
      if (maxPrice) params.maxPrice = maxPrice;
      if (dietaryType !== 'all') params.dietaryType = dietaryType;
      if (selectedAllergen !== 'all') params.allergen = selectedAllergen;
      if (isSurpriseBagOnly) params.isSurpriseBag = true;

      const { data } = await api.get('/customer/listings', { params });
      setListings(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to retrieve food listings');
    } finally {
      setLoading(false);
    }
  }, [search, cuisine, maxPrice, dietaryType, selectedAllergen, isSurpriseBagOnly]);

  useEffect(() => {
    const timer = setTimeout(fetchListings, 400);
    return () => clearTimeout(timer);
  }, [fetchListings]);

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>Rescue Surplus Near You</h1>
        <p className="text-secondary">Save delicious meals from going to waste at 50% to 80% off original prices.</p>
      </header>

      {/* Search & Filters */}
      <section className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2.5rem' }}>
        <div className="filters-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search food items (e.g. Sourdough, Box, Croissant)..."
              className="form-control"
              style={{ paddingLeft: '2.75rem' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="form-control form-select" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
            <option value="">All Cuisines</option>
            {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <input
            type="number"
            placeholder="Max Price ($)"
            className="form-control"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            min="0"
          />
        </div>

        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600, marginRight: '0.2rem' }}>Diet:</span>
            {DIET_FILTERS.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => setDietaryType(type.id)}
                className={`btn btn-sm ${dietaryType === type.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
              >
                {type.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setIsSurpriseBagOnly(!isSurpriseBagOnly)}
              className={`btn btn-sm ${isSurpriseBagOnly ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                fontSize: '0.75rem',
                padding: '0.25rem 0.75rem',
                background: isSurpriseBagOnly ? 'linear-gradient(135deg, #ec4899, #8b5cf6)' : 'rgba(236, 72, 153, 0.1)',
                color: isSurpriseBagOnly ? '#fff' : '#f472b6',
                border: '1px solid rgba(236, 72, 153, 0.3)',
                fontWeight: 600
              }}
            >
              🎁 Surprise Bags Only
            </button>

            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600, marginRight: '0.2rem' }}>Allergen:</span>
              {ALLERGEN_FILTERS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedAllergen(tag)}
                  className={`btn btn-sm ${selectedAllergen === tag ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
                >
                  {tag === 'all' ? 'Any' : tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <AlertBanner message={errorMsg} />

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
          Finding delicious options...
        </div>
      ) : listings.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <ShoppingBag size={48} style={{ margin: '0 auto 1rem auto', opacity: 0.4 }} className="text-muted" />
          <h3>No Surplus Food Found</h3>
          <p className="text-muted" style={{ marginTop: '0.5rem' }}>Try adjusting your search terms or filters.</p>
        </div>
      ) : (
        <div className="grid-cols-3">
          {listings.map((item) => {
            const origPrice = Math.max(0.01, item.originalPrice || 0);
            const discPrice = Math.max(0, item.discountedPrice || 0);
            const savingsPercent = Math.min(100, Math.max(0, Math.round(((origPrice - discPrice) / origPrice) * 100)));
            const inStockQty = Math.max(0, item.quantity || 0);

            return (
              <div
                key={item._id}
                className="glass-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  border: item.isSurpriseBag ? '1px solid rgba(236, 72, 153, 0.4)' : '1px solid var(--glass-border)',
                  boxShadow: item.isSurpriseBag ? '0 4px 20px rgba(236, 72, 153, 0.12)' : 'none'
                }}
              >
                {item.imagePath ? (
                  <img src={`${SERVER_URL}${item.imagePath}`} alt={item.name} className="card-img" />
                ) : (
                  <div className="card-img-placeholder" style={{ background: item.isSurpriseBag ? 'linear-gradient(135deg, rgba(236, 72, 153, 0.15), rgba(139, 92, 246, 0.15))' : '' }}>
                    <Utensils size={32} />
                  </div>
                )}

                <div style={{ flexGrow: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', gap: '0.5rem' }}>
                    <h3 style={{ fontSize: '1.2rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }} title={item.name}>
                      {item.name}
                    </h3>
                    <span className="badge badge-danger" style={{ flexShrink: 0 }}>{savingsPercent}% OFF</span>
                  </div>

                  <p className="text-emerald" style={{ fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.75rem' }}>
                    <Star size={14} fill="currentColor" /> {item.restaurant.rating} ({item.restaurant.ratingCount} ratings)
                  </p>

                  <p className="text-secondary" style={{ fontSize: '0.9rem', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {item.description || 'No description provided.'}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', borderTop: '1px solid var(--glass-border)', paddingTop: '0.75rem', marginBottom: '1rem' }}>
                    <p style={{ fontSize: '0.85rem', fontWeight: 600 }} className="text-emerald">{item.restaurant.restaurantName}</p>
                    <p style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }} className="text-secondary">
                      <MapPin size={12} /> {item.restaurant.address}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <p style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem', margin: 0 }} className="text-secondary">
                        <Clock size={12} /> Pickup: {item.pickupStartTime} - {item.pickupEndTime}
                      </p>
                      <ExpiryTimer expiryDate={item.expiryDate} pickupEndTime={item.pickupEndTime} />
                    </div>
                    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.4rem', alignItems: 'center' }}>
                      <span className={`badge ${inStockQty > 0 ? 'badge-secondary' : 'badge-danger'}`} style={{ fontSize: '0.65rem' }}>
                        📦 {inStockQty > 0 ? `${inStockQty} in stock` : 'Sold out'}
                      </span>
                      <FoodTags item={item} />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', marginTop: 'auto', gap: '0.5rem' }}>
                  <div>
                    <span style={{ fontSize: '1.4rem', fontWeight: 800 }}>${discPrice.toFixed(2)}</span>
                    <span style={{ textDecoration: 'line-through', fontSize: '0.85rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                      ${Math.max(0, item.estimatedValue || origPrice).toFixed(2)}
                    </span>
                  </div>

                  <button
                    onClick={() => setSelectedItem(item)}
                    className={`btn btn-sm ${inStockQty > 0 ? 'btn-primary' : 'btn-secondary'}`}
                    disabled={inStockQty <= 0}
                    style={inStockQty <= 0 ? { opacity: 0.6, cursor: 'not-allowed' } : {}}
                  >
                    {inStockQty > 0 ? `Reserve (${inStockQty})` : 'Sold Out'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedItem && (
        <ReservationModal
          item={selectedItem}
          user={user}
          onClose={() => setSelectedItem(null)}
          onSuccess={fetchListings}
        />
      )}

      <style>{`
        @media (max-width: 768px) {
          .filters-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default CustomerDashboard;
