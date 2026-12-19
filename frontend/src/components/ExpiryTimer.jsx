import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

const getTargetTimestamp = (expiryDate, pickupEndTime) => {
  if (expiryDate) return new Date(expiryDate).getTime();
  if (!pickupEndTime) return null;

  const [hours, minutes] = pickupEndTime.split(':');
  const target = new Date();
  target.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
  if (target.getTime() < Date.now()) target.setDate(target.getDate() + 1);
  return target.getTime();
};

const formatCountdown = (diffMs) => {
  const pad = (n) => String(n).padStart(2, '0');
  const hours = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  const secs = Math.floor((diffMs % 60000) / 1000);
  return hours > 0 ? `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s` : `${pad(mins)}m ${pad(secs)}s`;
};

const ExpiryTimer = ({ expiryDate, pickupEndTime }) => {
  const [status, setStatus] = useState({ label: '', isUrgent: false, isExpired: false });

  useEffect(() => {
    const updateTimer = () => {
      const target = getTargetTimestamp(expiryDate, pickupEndTime);
      if (!target) return;

      const diff = target - Date.now();
      if (diff <= 0) {
        setStatus({ label: 'Expired', isUrgent: false, isExpired: true });
        return;
      }

      setStatus({
        label: formatCountdown(diff),
        isUrgent: diff < 30 * 60 * 1000,
        isExpired: false
      });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [expiryDate, pickupEndTime]);

  if (status.isExpired) {
    return (
      <span className="badge badge-danger" style={{ fontSize: '0.65rem', gap: '0.2rem' }}>
        🔴 Expired
      </span>
    );
  }

  return (
    <span
      className={`badge ${status.isUrgent ? 'badge-danger' : 'badge-secondary'}`}
      style={{
        fontSize: '0.65rem',
        gap: '0.25rem',
        background: status.isUrgent ? 'linear-gradient(135deg, #ef4444, #f59e0b)' : 'rgba(255,255,255,0.08)',
        color: '#fff',
        fontWeight: status.isUrgent ? 700 : 600
      }}
    >
      <Clock size={10} /> {status.isUrgent ? '🔥 Ending Soon:' : '⏳ Ends In:'} {status.label}
    </span>
  );
};

export default ExpiryTimer;
