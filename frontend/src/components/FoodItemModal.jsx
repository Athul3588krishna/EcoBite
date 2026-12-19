import { useState } from 'react';
import { Image } from 'lucide-react';
import api from '../services/api';
import AlertBanner from './AlertBanner';

const ALLERGEN_OPTIONS = ['Gluten-Free', 'Dairy-Free', 'Nut-Free', 'Halal'];

const getInitialForm = (item) => ({
  name: item?.name || '',
  description: item?.description || '',
  originalPrice: item?.originalPrice ?? '',
  discountedPrice: item?.discountedPrice ?? '',
  quantity: item?.quantity ?? '',
  pickupStartTime: item?.pickupStartTime || '18:00',
  pickupEndTime: item?.pickupEndTime || '21:00',
  dietaryType: item?.dietaryType || 'veg',
  allergens: item?.allergens || [],
  isSurpriseBag: item?.isSurpriseBag || false,
  estimatedValue: item?.estimatedValue || item?.originalPrice || ''
});

const sanitizeDecimal = (val) => val.replace(/[^0-9.]/g, '');

const FoodItemModal = ({ editingItem, onClose, onSaved }) => {
  const [form, setForm] = useState(() => getInitialForm(editingItem));
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSurpriseBagToggle = (checked) => {
    setForm((prev) => ({
      ...prev,
      isSurpriseBag: checked,
      name: checked && !prev.name ? 'Daily Surplus Mystery Bag 🎁' : prev.name,
      description: checked && !prev.description ? 'A surprise assortment of delicious daily surplus items valued at $15 for just $4.99!' : prev.description,
      originalPrice: checked && !prev.originalPrice ? '15.00' : prev.originalPrice,
      discountedPrice: checked && !prev.discountedPrice ? '4.99' : prev.discountedPrice,
      estimatedValue: checked && !prev.estimatedValue ? '15.00' : prev.estimatedValue
    }));
  };

  const toggleAllergen = (tag) => {
    const exists = form.allergens.includes(tag);
    updateField('allergens', exists ? form.allergens.filter((t) => t !== tag) : [...form.allergens, tag]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = form.name.trim();
    const origPrice = parseFloat(form.originalPrice);
    const discPrice = parseFloat(form.discountedPrice);
    const qty = parseInt(form.quantity, 10);
    const minQty = editingItem ? 0 : 1;

    if (trimmedName.length < 2) return setErrorMsg('Please enter a valid title (at least 2 characters)');
    if (isNaN(origPrice) || origPrice <= 0) return setErrorMsg('Original price must be greater than $0');
    if (isNaN(discPrice) || discPrice < 0) return setErrorMsg('Offer price cannot be negative');
    if (discPrice > origPrice) return setErrorMsg(`Discounted price ($${discPrice.toFixed(2)}) cannot exceed original price ($${origPrice.toFixed(2)})`);
    if (isNaN(qty) || qty < minQty) return setErrorMsg(editingItem ? 'Stock quantity cannot be negative' : 'Stock quantity must be at least 1 item');
    if (!form.pickupStartTime || !form.pickupEndTime) return setErrorMsg('Both pickup start time and end time are required');

    setLoading(true);
    const formData = new FormData();
    formData.append('name', trimmedName);
    formData.append('description', form.description.trim());
    formData.append('originalPrice', origPrice);
    formData.append('discountedPrice', discPrice);
    formData.append('quantity', qty);
    formData.append('pickupStartTime', form.pickupStartTime);
    formData.append('pickupEndTime', form.pickupEndTime);
    formData.append('dietaryType', form.dietaryType);
    formData.append('allergens', JSON.stringify(form.allergens));
    formData.append('isSurpriseBag', form.isSurpriseBag);
    formData.append('estimatedValue', form.estimatedValue ? parseFloat(form.estimatedValue) : origPrice);
    if (imageFile) formData.append('image', imageFile);

    try {
      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      if (editingItem) {
        await api.put(`/restaurant/listings/${editingItem._id}`, formData, config);
      } else {
        await api.post('/restaurant/listings', formData, config);
      }
      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Action failed. Check fields and file size.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto' }}>
        <button className="modal-close" onClick={onClose}>×</button>
        <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>
          {editingItem ? 'Edit Surplus Offer' : 'Create Surplus Offer'}
        </h3>

        <AlertBanner message={errorMsg} />

        <form onSubmit={handleSubmit}>
          <div style={{ background: 'rgba(236, 72, 153, 0.08)', borderLeft: '4px solid #ec4899', padding: '0.85rem 1rem', marginBottom: '1.25rem', borderRadius: '8px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', color: '#f472b6' }}>
              <input type="checkbox" checked={form.isSurpriseBag} onChange={(e) => handleSurpriseBagToggle(e.target.checked)} style={{ width: '16px', height: '16px', accentColor: '#ec4899' }} />
              🎁 Mark as Surprise Bag / Mystery Box
            </label>
            <p className="text-secondary" style={{ fontSize: '0.78rem', margin: '0.25rem 0 0 1.6rem' }}>
              Select if exact contents are unknown ahead of time.
            </p>
          </div>

          <div className="form-group">
            <label className="form-label">{form.isSurpriseBag ? 'Surprise Bag Title' : 'Food Title / Name'}</label>
            <input type="text" required placeholder={form.isSurpriseBag ? 'e.g. Evening Bakery Surprise Bag 🎁' : 'e.g. Sourdough Loaf Mix'} className="form-control" value={form.name} onChange={(e) => updateField('name', e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label">Description / Contents</label>
            <textarea placeholder="Describe the items included..." className="form-control" rows="2" style={{ resize: 'none' }} value={form.description} onChange={(e) => updateField('description', e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label">Dietary Preference</label>
            <div style={{ display: 'flex', gap: '1rem' }}>
              {[
                { value: 'veg', label: '🟢 Vegetarian' },
                { value: 'non-veg', label: '🔴 Non-Veg' },
                { value: 'vegan', label: '🌱 Vegan' }
              ].map((opt) => (
                <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                  <input type="radio" name="dietaryType" value={opt.value} checked={form.dietaryType === opt.value} onChange={(e) => updateField('dietaryType', e.target.value)} />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Allergen & Dietary Tags</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {ALLERGEN_OPTIONS.map((tag) => {
                const selected = form.allergens.includes(tag);
                return (
                  <button key={tag} type="button" onClick={() => toggleAllergen(tag)} className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-secondary'}`} style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}>
                    {selected ? '✓ ' : '+ '} {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-price-qty-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label">Original ($)</label>
              <input type="number" required min="0.01" step="0.01" placeholder="12.50" className="form-control" value={form.originalPrice} onChange={(e) => updateField('originalPrice', sanitizeDecimal(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">Discount ($)</label>
              <input type="number" required min="0" step="0.01" placeholder="4.00" className="form-control" value={form.discountedPrice} onChange={(e) => updateField('discountedPrice', sanitizeDecimal(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">Stock Qty</label>
              <input type="number" required min={editingItem ? '0' : '1'} step="1" placeholder="5" className="form-control" value={form.quantity} onChange={(e) => updateField('quantity', e.target.value.replace(/\D/g, ''))} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label">Pickup Start Time</label>
              <input type="time" required className="form-control" value={form.pickupStartTime} onChange={(e) => updateField('pickupStartTime', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Pickup End Time</label>
              <input type="time" required className="form-control" value={form.pickupEndTime} onChange={(e) => updateField('pickupEndTime', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Upload Food Photo (Optional)</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px dashed var(--glass-border)', padding: '0.75rem 1.25rem', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer', fontSize: '0.85rem' }}>
              <Image size={16} className="text-emerald" />
              <span>{imageFile ? imageFile.name : 'Select file (JPEG, PNG, WebP)...'}</span>
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setImageFile(e.target.files[0])} />
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '2rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
              {loading ? 'Saving...' : editingItem ? 'Save Updates' : 'Publish Offer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FoodItemModal;
