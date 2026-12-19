import { useState, useEffect, useCallback } from 'react';
import { ClipboardList, Clock, Star, Check, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { generateReceiptPDF } from '../../utils/receiptGenerator';
import AlertBanner from '../../components/AlertBanner';

const CustomerOrders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Review modal state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // QR modal state
  const [qrModalOrder, setQrModalOrder] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await api.get('/customer/orders');
      setOrders(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch reservation history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this reservation? The payment status will be updated.')) return;
    setErrorMsg('');
    try {
      await api.put(`/customer/reservations/${orderId}/cancel`);
      fetchOrders();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to cancel reservation');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const ratingNum = parseInt(rating, 10);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) return setErrorMsg('Please select a star rating between 1 and 5');
    if (comment.trim().length > 500) return setErrorMsg('Review comment cannot exceed 500 characters');

    setReviewLoading(true);
    try {
      await api.post('/customer/rate', { orderId: selectedOrder._id, rating: ratingNum, comment: comment.trim() });
      setReviewSuccess(true);
      setTimeout(() => {
        setSelectedOrder(null);
        fetchOrders();
      }, 1500);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setReviewLoading(false);
    }
  };

  const activeReservations = orders.filter((o) => o.status === 'reserved');
  const pastOrders = orders.filter((o) => o.status === 'collected' || o.status === 'cancelled');

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
      <header style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>My Reservations</h1>
        <p className="text-secondary">Track your active bookings, view pickup locations, and see your collection history.</p>
      </header>

      {!selectedOrder && !qrModalOrder && <AlertBanner message={errorMsg} />}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>Loading your reservation history...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem' }} className="orders-grid">
          {/* Active Reservations */}
          <div>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock className="text-emerald" size={20} /> Active Reservations
            </h2>

            {activeReservations.length === 0 ? (
              <div className="glass-panel" style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <ClipboardList size={32} style={{ margin: '0 auto 1rem auto', opacity: 0.3 }} />
                <p>No active reservations.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {activeReservations.map((order) => {
                  const qrPayload = JSON.stringify({ orderId: order._id, token: order.token });
                  const receiptId = order.paymentDetails?.transactionId || order._id.slice(-8).toUpperCase();

                  return (
                    <div key={order._id} className="glass-panel" style={{ padding: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <span className="badge badge-success" style={{ marginBottom: '0.5rem' }}>PAID & RESERVED</span>
                          <h3 style={{ fontSize: '1.15rem' }}>{order.foodItem.name}</h3>
                          <p className="text-emerald" style={{ fontWeight: 600, fontSize: '0.9rem', margin: '0.25rem 0' }}>{order.restaurant.restaurantName}</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <p style={{ fontSize: '1.25rem', fontWeight: 800 }}>${order.totalPrice.toFixed(2)}</p>
                          <p className="text-muted" style={{ fontSize: '0.8rem' }}>Qty: {order.quantity}</p>
                        </div>
                      </div>

                      <div style={{ margin: '1rem 0', padding: '1rem', background: 'rgba(16, 185, 129, 0.06)', border: '1px dashed rgba(16, 185, 129, 0.4)', borderRadius: 'var(--border-radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', letterSpacing: '0.05em', fontWeight: 600 }}>COLLECTION TOKEN (OTP)</p>
                          <p style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '3px', margin: '0.1rem 0 0.5rem 0' }}>
                            {order.token ? `${order.token.slice(0, 3)} ${order.token.slice(3, 6)}` : '000 000'}
                          </p>
                          <button onClick={() => setQrModalOrder(order)} className="btn btn-primary btn-sm" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}>
                            <QrCode size={14} /> Full Screen QR
                          </button>
                        </div>

                        <div
                          onClick={() => setQrModalOrder(order)}
                          style={{ background: '#fff', padding: '8px', borderRadius: '8px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                          title="Click to expand QR Code"
                        >
                          <QRCodeSVG value={qrPayload} size={72} level="H" />
                          <span style={{ fontSize: '0.6rem', color: '#1f2937', fontWeight: 700, marginTop: '2px' }}>TAP TO EXPAND</span>
                        </div>
                      </div>

                      <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--glass-border)', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
                        <p className="text-secondary" style={{ marginBottom: '0.4rem' }}>
                          <strong>Pickup Window:</strong> {order.foodItem.pickupStartTime} - {order.foodItem.pickupEndTime}
                        </p>
                        <p className="text-secondary">
                          <strong>Store Address:</strong> {order.restaurant.address}
                        </p>
                        <p className="text-muted" style={{ marginTop: '0.4rem' }}>
                          <strong>Receipt ID:</strong> {receiptId}
                        </p>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <p style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }} className="text-emerald">
                          <Check size={14} /> Paid via card (last 4: {order.paymentDetails?.cardLast4 || '4242'}).
                        </p>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => generateReceiptPDF(order, user?.name)} className="btn btn-secondary btn-sm" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                            Download PDF
                          </button>
                          <button onClick={() => handleCancelOrder(order._id)} className="btn btn-danger btn-sm" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Past Orders */}
          <div>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ClipboardList className="text-secondary" size={20} /> Past Activity
            </h2>

            {pastOrders.length === 0 ? (
              <div className="glass-panel" style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <p>No historical transactions found.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {pastOrders.map((order) => {
                  const isCollected = order.status === 'collected';
                  return (
                    <div key={order._id} className="glass-panel" style={{ padding: '1.25rem', borderLeft: isCollected ? '3px solid var(--color-primary)' : '3px solid var(--color-danger)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <p style={{ fontSize: '0.85rem', fontWeight: 600 }}>{order.foodItem?.name || 'Surplus Item'}</p>
                          <p className="text-muted" style={{ fontSize: '0.75rem' }}>{order.restaurant?.restaurantName || 'Partner Restaurant'}</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span className={`badge ${isCollected ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.65rem' }}>{order.status}</span>
                          <p style={{ fontSize: '0.9rem', fontWeight: 700, marginTop: '0.2rem' }}>${order.totalPrice.toFixed(2)}</p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.75rem', borderTop: '1px solid var(--glass-border)', paddingTop: '0.75rem' }}>
                        <button onClick={() => generateReceiptPDF(order, user?.name)} className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem', background: 'transparent' }}>
                          Receipt PDF
                        </button>
                        {isCollected && (order.isRated ? (
                          <span className="badge badge-info" style={{ fontSize: '0.65rem', gap: '0.25rem' }}>
                            <Star size={10} fill="currentColor" /> Reviewed
                          </span>
                        ) : (
                          <button
                            onClick={() => { setSelectedOrder(order); setRating(5); setComment(''); setReviewSuccess(false); setErrorMsg(''); }}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                          >
                            Leave Review
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {qrModalOrder && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '420px', textAlign: 'center' }}>
            <button className="modal-close" onClick={() => setQrModalOrder(null)}>×</button>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '0.25rem' }}>Order Collection QR</h3>
            <p className="text-secondary" style={{ fontSize: '0.85rem', marginBottom: '1.25rem' }}>Show this QR code to the restaurant staff to claim your order.</p>

            <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '16px', display: 'inline-block', marginBottom: '1rem' }}>
              <QRCodeSVG value={JSON.stringify({ orderId: qrModalOrder._id, token: qrModalOrder.token })} size={220} level="H" includeMargin />
            </div>

            <div className="glass-panel" style={{ padding: '0.85rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
              <p style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--color-primary)' }}>{qrModalOrder.foodItem?.name}</p>
              <p className="text-secondary" style={{ fontSize: '0.85rem' }}>{qrModalOrder.restaurant?.restaurantName}</p>
              <div style={{ marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-around' }}>
                <div>
                  <span className="text-muted" style={{ fontSize: '0.7rem', display: 'block' }}>OTP CODE</span>
                  <span style={{ fontWeight: 800, fontSize: '1.2rem', letterSpacing: '2px' }}>{qrModalOrder.token}</span>
                </div>
                <div>
                  <span className="text-muted" style={{ fontSize: '0.7rem', display: 'block' }}>PICKUP WINDOW</span>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{qrModalOrder.foodItem?.pickupStartTime} - {qrModalOrder.foodItem?.pickupEndTime}</span>
                </div>
              </div>
            </div>

            <button className="btn btn-secondary btn-block btn-sm" onClick={() => setQrModalOrder(null)}>Close QR Code</button>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {selectedOrder && (
        <div className="modal-overlay">
          <div className="modal-content">
            <button className="modal-close" onClick={() => setSelectedOrder(null)}>×</button>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '1.25rem' }}>Rate Restaurant</h3>

            {reviewSuccess ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                  <Check className="text-emerald" size={28} />
                </div>
                <h4 className="text-emerald" style={{ marginBottom: '0.5rem' }}>Thank You!</h4>
                <p className="text-secondary" style={{ fontSize: '0.9rem' }}>Your feedback has been saved and shared.</p>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit}>
                <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
                  <h4 style={{ fontSize: '1rem' }}>{selectedOrder.foodItem?.name}</h4>
                  <p className="text-emerald" style={{ fontWeight: 600, fontSize: '0.85rem' }}>{selectedOrder.restaurant?.restaurantName}</p>
                </div>

                <AlertBanner message={errorMsg} />

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Rating Score</span>
                    <span className="text-amber" style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      <Star size={14} fill="currentColor" /> {rating} / 5
                    </span>
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', margin: '0.5rem 0' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: star <= rating ? 'var(--color-accent)' : 'var(--text-muted)' }}
                        onClick={() => setRating(star)}
                      >
                        <Star size={28} fill={star <= rating ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Review Comment (Optional)</label>
                  <textarea placeholder="Share your experience..." className="form-control" rows="3" style={{ resize: 'none' }} value={comment} onChange={(e) => setComment(e.target.value)} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedOrder(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={reviewLoading}>
                    {reviewLoading ? 'Submitting...' : 'Submit'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .orders-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default CustomerOrders;
