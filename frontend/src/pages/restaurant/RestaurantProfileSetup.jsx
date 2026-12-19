import { useState, useEffect } from 'react';
import { Store, MapPin, UtensilsCrossed, FileText, User, Phone, CheckCircle, Image } from 'lucide-react';
import api, { SERVER_URL } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { isValidPhone } from '../../utils/validators';
import AlertBanner from '../../components/AlertBanner';
import IconField from '../../components/IconField';

const RestaurantProfileSetup = () => {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [address, setAddress] = useState('');
  const [cuisineType, setCuisineType] = useState('');
  const [description, setDescription] = useState('');
  const [imagePath, setImagePath] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhoneNumber(user.phoneNumber || '');
    if (user.restaurantProfile) {
      setRestaurantName(user.restaurantProfile.restaurantName || '');
      setAddress(user.restaurantProfile.address || '');
      setCuisineType(user.restaurantProfile.cuisineType || '');
      setDescription(user.restaurantProfile.description || '');
      setImagePath(user.restaurantProfile.imagePath || '');
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (name.trim().length < 2) return setErrorMsg('Please enter a valid contact name (at least 2 characters)');
    if (!isValidPhone(phoneNumber.trim())) return setErrorMsg('Please enter a valid phone number with at least 10 digits');
    if (restaurantName.trim().length < 2) return setErrorMsg('Please enter a valid restaurant brand name (at least 2 characters)');
    if (address.trim().length < 5) return setErrorMsg('Please enter a valid store street address (at least 5 characters)');
    if (cuisineType.trim().length < 2) return setErrorMsg('Please enter a cuisine category (at least 2 characters)');

    setLoading(true);
    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('phoneNumber', phoneNumber.trim());
    formData.append('restaurantName', restaurantName.trim());
    formData.append('address', address.trim());
    formData.append('cuisineType', cuisineType.trim());
    formData.append('description', description.trim());
    if (imageFile) formData.append('image', imageFile);

    try {
      const { data } = await api.put('/auth/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      updateProfile(data);
      setSuccessMsg('Business profile settings saved successfully!');
      setImageFile(null);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save business settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem', maxWidth: '800px' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>Business Settings</h1>
        <p className="text-secondary">Update your store address, description, cuisine type, and restaurant display photos.</p>
      </header>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        <AlertBanner message={errorMsg} />
        <AlertBanner message={successMsg} type="success" icon={<CheckCircle size={16} />} />

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }} className="profile-grid">
            <div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }} className="text-emerald">Owner Account</h3>
              <IconField label="Contact Name" icon={User} type="text" required value={name} onChange={(e) => setName(e.target.value)} />
              <IconField label="Contact Phone" icon={Phone} type="tel" required value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />

              <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                <label className="form-label" style={{ textAlign: 'left', display: 'block' }}>Store Profile Banner</label>
                {imagePath ? (
                  <img
                    src={`${SERVER_URL}${imagePath}`}
                    alt="Store Logo"
                    style={{ width: '100%', height: '150px', objectFit: 'cover', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--glass-border)', marginBottom: '1rem' }}
                  />
                ) : (
                  <div className="card-img-placeholder" style={{ height: '150px', marginBottom: '1rem' }}><Store size={36} /></div>
                )}

                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.03)', border: '1px dashed var(--glass-border)', padding: '0.6rem', borderRadius: 'var(--border-radius-sm)', cursor: 'pointer', fontSize: '0.8rem' }}>
                  <Image size={14} className="text-emerald" />
                  <span>{imageFile ? imageFile.name : 'Change Profile Photo'}</span>
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setImageFile(e.target.files[0])} />
                </label>
              </div>
            </div>

            <div style={{ borderLeft: '1px solid var(--glass-border)', paddingLeft: '2rem' }} className="biz-details-pane">
              <h3 style={{ fontSize: '1.15rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }} className="text-emerald">Store Information</h3>
              <IconField label="Restaurant / Brand Name" icon={Store} type="text" required value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} />
              <IconField label="Store Street Address" icon={MapPin} type="text" required value={address} onChange={(e) => setAddress(e.target.value)} />
              <IconField label="Cuisine Category" icon={UtensilsCrossed} type="text" required value={cuisineType} onChange={(e) => setCuisineType(e.target.value)} />
              <IconField label="Description / Bio" icon={FileText} as="textarea" textareaTop rows="4" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: '2.5rem' }} disabled={loading}>
            {loading ? 'Saving settings...' : 'Save Settings'}
          </button>
        </form>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .profile-grid { grid-template-columns: 1fr !important; }
          .biz-details-pane {
            border-left: none !important;
            padding-left: 0 !important;
            margin-top: 1.5rem;
            padding-top: 1.5rem;
            border-top: 1px solid var(--glass-border);
          }
        }
      `}</style>
    </div>
  );
};

export default RestaurantProfileSetup;
