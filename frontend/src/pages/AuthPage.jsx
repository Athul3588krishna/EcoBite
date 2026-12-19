import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { KeyRound, Mail, User as UserIcon, Phone, Store, MapPin, UtensilsCrossed, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isValidEmail, isValidPhone, isValidPassword, isValidOtp } from '../utils/validators';
import AlertBanner from '../components/AlertBanner';
import IconField from '../components/IconField';

const ROLE_REDIRECTS = {
  customer: '/customer/dashboard',
  restaurant: '/restaurant/dashboard',
  admin: '/admin/dashboard'
};

const AuthPage = () => {
  const { login, register, verifyRegisterOTP, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('customer');
  const [phoneNumber, setPhoneNumber] = useState('');

  // Restaurant fields
  const [restaurantName, setRestaurantName] = useState('');
  const [address, setAddress] = useState('');
  const [cuisineType, setCuisineType] = useState('');
  const [description, setDescription] = useState('');

  // OTP state
  const [needsOtpVerify, setNeedsOtpVerify] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [loadingMsg, setLoadingMsg] = useState(false);

  useEffect(() => {
    setIsLogin(searchParams.get('tab') !== 'register');
    setNeedsOtpVerify(false);
  }, [searchParams]);

  useEffect(() => {
    if (location.hash === '#admin') {
      setIsLogin(true);
      setEmail('admin@surplus.com');
      setPassword('admin123');
    }
  }, [location.hash]);

  useEffect(() => {
    if (user && ROLE_REDIRECTS[user.role]) {
      navigate(ROLE_REDIRECTS[user.role]);
    }
  }, [user, navigate]);

  const handleLogin = async () => {
    if (!email.trim() || !isValidEmail(email)) return setErrorMsg('Please enter a valid email address (e.g. name@example.com)');
    if (!password) return setErrorMsg('Please enter your password');

    setLoadingMsg(true);
    const res = await login(email.trim(), password);
    setLoadingMsg(false);

    if (!res.success) {
      if (res.needsVerification) {
        setOtpEmail(res.email);
        setNeedsOtpVerify(true);
      } else {
        setErrorMsg(res.message);
      }
    }
  };

  const handleRegister = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phoneNumber.trim();

    if (trimmedName.length < 2) return setErrorMsg('Please enter your full name (at least 2 characters)');
    if (!isValidEmail(trimmedEmail)) return setErrorMsg('Please enter a valid email address');
    if (!isValidPhone(trimmedPhone)) return setErrorMsg('Please enter a valid phone number with at least 10 digits');
    if (!isValidPassword(password)) return setErrorMsg('Password must be at least 6 characters long');

    const payload = { name: trimmedName, email: trimmedEmail, password, role, phoneNumber: trimmedPhone };

    if (role === 'restaurant') {
      if (restaurantName.trim().length < 2) return setErrorMsg('Please enter your restaurant/business name (at least 2 characters)');
      if (address.trim().length < 5) return setErrorMsg('Please enter a complete street address (at least 5 characters)');
      if (cuisineType.trim().length < 2) return setErrorMsg('Please specify your cuisine category (e.g. Bakery, Italian, Cafe)');

      payload.restaurantName = restaurantName.trim();
      payload.address = address.trim();
      payload.cuisineType = cuisineType.trim();
      payload.description = description.trim();
    }

    setLoadingMsg(true);
    const res = await register(payload);
    setLoadingMsg(false);

    if (res.success) {
      setOtpEmail(res.email);
      setNeedsOtpVerify(true);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (isLogin) handleLogin();
    else handleRegister();
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isValidOtp(enteredOtp)) return setErrorMsg('Please enter the complete 6-digit verification code');

    setLoadingMsg(true);
    const res = await verifyRegisterOTP(otpEmail, enteredOtp.trim());
    setLoadingMsg(false);
    if (!res.success) setErrorMsg(res.message);
  };

  const cardWidth = needsOtpVerify ? '450px' : role === 'restaurant' && !isLogin ? '650px' : '450px';

  return (
    <div className="auth-container animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 70px)', padding: '2rem 1.5rem' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: cardWidth, padding: '2.5rem', transition: 'max-width 0.3s ease' }}>
        {needsOtpVerify ? (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <Mail className="text-emerald" size={24} />
              </div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Verify OTP</h3>
              <p className="text-secondary" style={{ fontSize: '0.9rem' }}>
                Enter the 6-digit OTP shown in the server terminal for:<br />
                <strong className="text-indigo">{otpEmail}</strong>
              </p>
            </div>

            <AlertBanner message={errorMsg} />

            <form onSubmit={handleOtpSubmit}>
              <div className="form-group">
                <label className="form-label" style={{ textAlign: 'center', display: 'block' }}>Enter 6-Digit Code</label>
                <input
                  type="text"
                  maxLength="6"
                  required
                  placeholder="000000"
                  className="form-control"
                  style={{ textAlign: 'center', fontSize: '1.8rem', letterSpacing: '8px', fontWeight: 'bold', padding: '0.5rem 0' }}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: '1.5rem' }} disabled={loadingMsg}>
                {loadingMsg ? 'Verifying Code...' : 'Verify & Sign In'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-block btn-sm"
                style={{ marginTop: '0.75rem', border: 'none', background: 'transparent' }}
                onClick={() => setNeedsOtpVerify(false)}
              >
                Back to Login
              </button>
            </form>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', borderBottom: '1px solid var(--glass-border)', marginBottom: '2rem' }}>
              {[
                { label: 'Sign In', loginTab: true },
                { label: 'Create Account', loginTab: false }
              ].map((tab) => {
                const active = isLogin === tab.loginTab;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    style={{
                      flex: 1,
                      background: 'transparent',
                      border: 'none',
                      borderBottom: active ? '2px solid var(--color-primary)' : '2px solid transparent',
                      padding: '1rem',
                      color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.05rem'
                    }}
                    onClick={() => { setIsLogin(tab.loginTab); setErrorMsg(''); }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <AlertBanner message={errorMsg} />

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: role === 'restaurant' && !isLogin ? '1fr 1fr' : '1fr', gap: '1.5rem' }}>
                <div>
                  {!isLogin && (
                    <>
                      <IconField label="Full Name" icon={UserIcon} type="text" required placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} />

                      <div className="form-group">
                        <label className="form-label">Account Type</label>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                          {['customer', 'restaurant'].map((option) => (
                            <label
                              key={option}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                cursor: 'pointer',
                                flex: 1,
                                padding: '0.75rem',
                                borderRadius: 'var(--border-radius-sm)',
                                background: role === option ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.02)',
                                border: role === option ? '1px solid var(--color-primary)' : '1px solid var(--glass-border)'
                              }}
                            >
                              <input type="radio" name="role" value={option} checked={role === option} onChange={() => setRole(option)} style={{ accentColor: 'var(--color-primary)' }} />
                              <span style={{ fontSize: '0.9rem', fontWeight: 500, textTransform: 'capitalize' }}>{option}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <IconField label="Phone Number" icon={Phone} type="tel" required placeholder="555-123-4567" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
                    </>
                  )}

                  <IconField label="Email Address" icon={Mail} type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <IconField label="Password" icon={KeyRound} type="password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>

                {!isLogin && role === 'restaurant' && (
                  <div style={{ borderLeft: '1px solid var(--glass-border)', paddingLeft: '1.5rem' }} className="restaurant-details-pane">
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }} className="text-emerald">
                      Restaurant Information
                    </h4>
                    <IconField label="Business / Restaurant Name" icon={Store} type="text" required placeholder="The Green Bakery" value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} />
                    <IconField label="Street Address" icon={MapPin} type="text" required placeholder="123 Bread St, Foodtown" value={address} onChange={(e) => setAddress(e.target.value)} />
                    <IconField label="Cuisine Category" icon={UtensilsCrossed} type="text" required placeholder="Bakeries, Cafe, Italian, etc." value={cuisineType} onChange={(e) => setCuisineType(e.target.value)} />
                    <IconField label="Short Description" icon={FileText} as="textarea" textareaTop rows="2" placeholder="Tell customers about your fresh bakes..." value={description} onChange={(e) => setDescription(e.target.value)} />
                  </div>
                )}
              </div>

              <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: '2rem' }} disabled={loadingMsg}>
                {loadingMsg ? 'Authenticating...' : isLogin ? 'Sign In' : 'Register Account'}
              </button>
            </form>
          </>
        )}
      </div>

      <style>{`
        @media (max-width: 768px) {
          .auth-container .glass-panel { max-width: 100% !important; }
          .auth-container form > div { grid-template-columns: 1fr !important; }
          .restaurant-details-pane {
            border-left: none !important;
            padding-left: 0 !important;
            margin-top: 1rem;
            padding-top: 1rem;
            border-top: 1px solid var(--glass-border);
          }
        }
      `}</style>
    </div>
  );
};

export default AuthPage;
