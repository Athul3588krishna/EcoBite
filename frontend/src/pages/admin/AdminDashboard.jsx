import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Users, Store, HeartHandshake, BadgeDollarSign, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import api from '../../services/api';
import AlertBanner from '../../components/AlertBanner';

const ROLE_BADGES = {
  admin: 'badge-danger',
  restaurant: 'badge-info',
  customer: 'badge-success'
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [cleanupResult, setCleanupResult] = useState('');
  const [cleanupLoading, setCleanupLoading] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users')
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch administrator data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleCleanupExpired = async () => {
    if (!window.confirm('Scan database and delete all expired listings?')) return;

    setCleanupLoading(true);
    setCleanupResult('');
    try {
      const { data } = await api.delete('/admin/listings/expired');
      setCleanupResult(`Success: Deleted ${data.deletedCount} expired food items.`);
      fetchDashboardData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Housekeeping failed');
    } finally {
      setCleanupLoading(false);
    }
  };

  const statCards = stats
    ? [
        { label: 'Total Saved Sales', value: `$${Math.max(0, stats.totalSales || 0).toFixed(2)}`, bg: 'var(--color-primary-glow)', icon: <BadgeDollarSign className="text-emerald" size={22} /> },
        { label: 'Meals Rescued', value: Math.max(0, stats.totalMealsSaved || 0), bg: 'rgba(99, 102, 241, 0.1)', icon: <HeartHandshake className="text-indigo" size={22} /> },
        { label: 'Customers', value: Math.max(0, stats.totalCustomers || 0), bg: 'rgba(255, 255, 255, 0.05)', icon: <Users className="text-secondary" size={22} /> },
        {
          label: 'Verified Stores',
          value: (
            <>
              {stats.verifiedRestaurants} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>({stats.pendingRestaurants} pending)</span>
            </>
          ),
          bg: 'rgba(245, 158, 11, 0.1)',
          icon: <Store className="text-amber" size={22} />
        }
      ]
    : [];

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield className="text-indigo" /> Admin Panel
          </h1>
          <p className="text-secondary">Verify restaurants, monitor food posts, and track system metrics.</p>
        </div>

        <button onClick={handleCleanupExpired} className="btn btn-danger btn-sm" disabled={cleanupLoading}>
          <Trash2 size={14} /> {cleanupLoading ? 'Cleaning...' : 'Clear Expired Listings'}
        </button>
      </header>

      <AlertBanner message={cleanupResult} type="success" icon={<Sparkles size={16} />} />
      <AlertBanner message={errorMsg} />

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>Loading system database stats...</div>
      ) : (
        <>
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

          {stats && stats.pendingRestaurants > 0 && (
            <div className="glass-panel" style={{ padding: '1.25rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid rgba(245, 158, 11, 0.3)', background: 'rgba(245, 158, 11, 0.02)', marginBottom: '3rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <ShieldAlert className="text-amber" size={24} />
                <div>
                  <h4 style={{ fontSize: '1rem' }}>Pending Restaurant Verifications</h4>
                  <p className="text-secondary" style={{ fontSize: '0.85rem' }}>There are {stats.pendingRestaurants} store profile audits awaiting admin validation.</p>
                </div>
              </div>
              <Link to="/admin/verifications" className="btn btn-indigo btn-sm">Verify Profiles</Link>
            </div>
          )}

          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>User Registry</h2>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Registration Date</th>
                    <th>User Name</th>
                    <th>Email Address</th>
                    <th>Phone</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td style={{ fontWeight: 600 }}>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.phoneNumber || 'N/A'}</td>
                      <td>
                        <span className={`badge ${ROLE_BADGES[u.role] || 'badge-success'}`} style={{ fontSize: '0.65rem' }}>
                          {u.role}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <style>{`
        @media (max-width: 900px) { .analytics-grid { grid-template-columns: 1fr 1fr !important; } }
        @media (max-width: 480px) { .analytics-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
};

export default AdminDashboard;
