import { useState, useEffect } from 'react';
import { User, Phone, KeyRound, Mail, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { isValidPhone, isValidPassword } from '../../utils/validators';
import AlertBanner from '../../components/AlertBanner';
import IconField from '../../components/IconField';

const CustomerProfile = () => {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setPhoneNumber(user.phoneNumber || '');
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedName = name.trim();
    const trimmedPhone = phoneNumber.trim();
    if (trimmedName.length < 2) return setErrorMsg('Display name must be at least 2 characters long');
    if (!isValidPhone(trimmedPhone)) return setErrorMsg('Please enter a valid phone number with at least 10 digits');

    if (password) {
      if (!isValidPassword(password)) return setErrorMsg('New password must be at least 6 characters long');
      if (password !== confirmPassword) return setErrorMsg('New password and confirmation password do not match');
    }

    setLoading(true);
    try {
      const payload = { name: trimmedName, phoneNumber: trimmedPhone };
      if (password) payload.password = password;

      const { data } = await api.put('/auth/profile', payload);
      updateProfile(data);
      setSuccessMsg('Profile updated successfully!');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update profile settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem', maxWidth: '600px' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>Account Settings</h1>
        <p className="text-secondary">Manage your personal information, contact number, and security credentials.</p>
      </header>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        <AlertBanner message={errorMsg} />
        <AlertBanner message={successMsg} type="success" icon={<CheckCircle size={16} />} />

        <form onSubmit={handleSubmit}>
          <IconField label="Email Address (Read-only)" icon={Mail} type="email" value={email} readOnly style={{ opacity: 0.6 }} />
          <IconField label="Display Name" icon={User} type="text" required value={name} onChange={(e) => setName(e.target.value)} />
          <IconField label="Phone Contact" icon={Phone} type="tel" required value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />

          <div style={{ borderTop: '1px solid var(--glass-border)', marginTop: '2rem', paddingTop: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }} className="text-secondary">Change Password</h3>
            <IconField label="New Password (Leave blank to keep current)" icon={KeyRound} type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
            <IconField label="Confirm New Password" icon={KeyRound} type="password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>

          <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: '2rem' }} disabled={loading}>
            {loading ? 'Updating settings...' : 'Save Profile Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CustomerProfile;
