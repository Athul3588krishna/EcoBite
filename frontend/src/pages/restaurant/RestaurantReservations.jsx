import { useState, useEffect, useRef, useCallback } from 'react';
import { ClipboardCheck, Phone, X, ShieldCheck, Ticket, QrCode, Camera, Bell } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { io } from 'socket.io-client';
import api, { SERVER_URL } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import AlertBanner from '../../components/AlertBanner';

const STATUS_BADGES = {
  reserved: { className: 'badge-warning', label: 'Reserved (Paid)' },
  collected: { className: 'badge-success', label: 'Collected' },
  cancelled: { className: 'badge-danger', label: 'Cancelled' }
};

const RestaurantReservations = () => {
  const { user } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [liveAlert, setLiveAlert] = useState(null);

  // OTP Verification Modal
  const [verifyingOrder, setVerifyingOrder] = useState(null);
  const [tokenInput, setTokenInput] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);

  // QR Scanner Modal
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualQrInput, setManualQrInput] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState('');
  const html5QrCodeRef = useRef(null);

  const fetchReservations = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await api.get('/restaurant/reservations');
      setReservations(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch reservations list');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  useEffect(() => {
    const profileId = user?.restaurantProfile?._id;
    const socket = io(SERVER_URL);
    if (profileId) socket.emit('join_room', `restaurant_${profileId}`);

    socket.on('new_reservation', (data) => {
      setLiveAlert(`🔔 New Order from ${data.customerName} for ${data.quantity}x ${data.itemName}! OTP Token: ${data.token}`);
      fetchReservations();
    });

    return () => socket.disconnect();
  }, [user?.restaurantProfile?._id, fetchReservations]);

  const stopScanner = async () => {
    if (html5QrCodeRef.current?.isScanning) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (e) {
        console.error('Stop scanner error:', e);
      }
    }
  };

  const handleVerifyQRData = useCallback(async (qrDataString) => {
    const trimmed = qrDataString?.trim();
    if (!trimmed) return;

    setScanLoading(true);
    setScanError('');
    setScanResult(null);
    try {
      const { data } = await api.post('/restaurant/reservations/scan-qr', { qrData: trimmed });
      setScanResult(data.order);
      fetchReservations();
    } catch (err) {
      setScanError(err.response?.data?.message || 'Failed to verify QR Code.');
    } finally {
      setScanLoading(false);
    }
  }, [fetchReservations]);

  useEffect(() => {
    if (!scannerOpen || scanResult) return;

    const qrCode = new Html5Qrcode('qr-reader-container');
    html5QrCodeRef.current = qrCode;

    qrCode
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await stopScanner();
          handleVerifyQRData(decodedText);
        },
        () => {}
      )
      .then(() => setScanError(''))
      .catch(() => {
        setScanError('Camera not accessible. You can manually enter/paste the QR payload or OTP code below.');
      });

    return () => {
      stopScanner();
    };
  }, [scannerOpen, scanResult, handleVerifyQRData]);

  const closeScannerModal = async () => {
    await stopScanner();
    setScannerOpen(false);
    setScanResult(null);
    setScanError('');
    setManualQrInput('');
  };

  const handleVerifyTokenSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanToken = tokenInput.replace(/\s/g, '');
    if (!/^\d{6}$/.test(cleanToken)) {
      return setErrorMsg('Please enter a valid 6-digit collection OTP code');
    }

    setVerifyLoading(true);
    try {
      await api.post(`/restaurant/reservations/${verifyingOrder._id}/verify`, { token: cleanToken });
      setVerifySuccess(true);
      setTimeout(() => {
        setVerifyingOrder(null);
        fetchReservations();
      }, 1500);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Verification failed. Please verify the code.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleCancelOrder = async (reservationId) => {
    if (!window.confirm('Cancel this reservation and release the items back to inventory?')) return;
    setErrorMsg('');
    try {
      await api.put(`/restaurant/reservations/${reservationId}`, { status: 'cancelled' });
      fetchReservations();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Status update failed');
    }
  };

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
      <header style={{ marginBottom: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>Customer Reservations</h1>
          <p className="text-secondary">Scan customer QR codes, verify OTP collection tokens, and complete food pickups.</p>
        </div>

        <button onClick={() => { setScanResult(null); setScanError(''); setScannerOpen(true); }} className="btn btn-primary">
          <QrCode size={20} /> Scan Customer QR
        </button>
      </header>

      {liveAlert && (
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
            <span>{liveAlert}</span>
          </div>
          <button className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }} onClick={() => setLiveAlert(null)}>
            Dismiss
          </button>
        </div>
      )}

      {!verifyingOrder && !scannerOpen && <AlertBanner message={errorMsg} />}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>Retrieving active bookings...</div>
      ) : reservations.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <ClipboardCheck size={40} style={{ margin: '0 auto 1rem auto', opacity: 0.3 }} />
          <p>No reservations recorded yet.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Receipt / Date</th>
                <th>Customer Contact</th>
                <th>Surplus Item</th>
                <th>Quantity</th>
                <th>Price Paid</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((res) => {
                const badge = STATUS_BADGES[res.status] || { className: '', label: res.status };
                return (
                  <tr key={res._id}>
                    <td>
                      <div style={{ fontWeight: 600 }} className="text-indigo">
                        #{res.paymentDetails?.transactionId || res._id.slice(-8).toUpperCase()}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                        {new Date(res.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{res.customer?.name || 'Unknown User'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Phone size={10} /> {res.customer?.phoneNumber || 'No phone'}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 500 }}>{res.foodItem?.name || 'Deleted Listing'}</span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                        Window: {res.foodItem?.pickupStartTime} - {res.foodItem?.pickupEndTime}
                      </div>
                    </td>
                    <td>{res.quantity}</td>
                    <td style={{ fontWeight: 600 }} className="text-emerald">${res.totalPrice.toFixed(2)}</td>
                    <td><span className={`badge ${badge.className}`}>{badge.label}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      {res.status === 'reserved' ? (
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => { setVerifyingOrder(res); setTokenInput(''); setVerifySuccess(false); setErrorMsg(''); }}
                            className="btn btn-primary btn-sm"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                          >
                            <Ticket size={12} /> Claim Food
                          </button>
                          <button
                            onClick={() => handleCancelOrder(res._id)}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.35rem 0.5rem', color: 'var(--color-danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                            title="Cancel Booking & Refund"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Processed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* QR Scanner Modal */}
      {scannerOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '440px' }}>
            <button className="modal-close" onClick={closeScannerModal}>×</button>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Camera className="text-emerald" size={22} /> Scan Customer QR Code
            </h3>
            <p className="text-secondary" style={{ fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              Align the customer's QR code within the camera frame to complete pickup.
            </p>

            {scanResult ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                  <ShieldCheck className="text-emerald" size={32} />
                </div>
                <h4 className="text-emerald" style={{ marginBottom: '0.25rem', fontSize: '1.2rem' }}>Order Verified & Completed!</h4>
                <div className="glass-panel" style={{ padding: '1rem', margin: '1rem 0', textAlign: 'left', fontSize: '0.9rem' }}>
                  <p><strong>Item:</strong> {scanResult.foodItem?.name || 'Surplus Item'}</p>
                  <p><strong>Customer:</strong> {scanResult.customer?.name || 'Customer'}</p>
                  <p><strong>Quantity:</strong> {scanResult.quantity} | <strong>Paid:</strong> ${scanResult.totalPrice?.toFixed(2)}</p>
                  <p style={{ marginTop: '0.4rem' }}><span className="badge badge-success">COLLECTED</span></p>
                </div>
                <button className="btn btn-primary btn-block" onClick={() => setScanResult(null)}>Scan Another Code</button>
              </div>
            ) : (
              <div>
                <div id="qr-reader-container" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden', background: '#000', minHeight: '250px', border: '2px solid var(--color-primary)' }} />

                {scanLoading && <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--color-primary)', fontWeight: 600 }}>Verifying scanned QR code...</div>}
                <AlertBanner message={scanError} style={{ marginTop: '1rem', marginBottom: 0 }} />

                <form onSubmit={(e) => { e.preventDefault(); handleVerifyQRData(manualQrInput); }} style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--glass-border)' }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Manual Code / Scanned Text Entry</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input type="text" className="form-control" placeholder="Paste QR payload or OTP token" value={manualQrInput} onChange={(e) => setManualQrInput(e.target.value)} />
                    <button type="submit" className="btn btn-secondary btn-sm" disabled={scanLoading || !manualQrInput.trim()}>Submit</button>
                  </div>
                </form>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={closeScannerModal}>Close Scanner</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* OTP Verification Modal */}
      {verifyingOrder && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <button className="modal-close" onClick={() => setVerifyingOrder(null)}>×</button>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Ticket className="text-emerald" /> Claim Food Order
            </h3>

            {verifySuccess ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                <div style={{ width: '55px', height: '55px', borderRadius: '50%', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                  <ShieldCheck className="text-emerald" size={28} />
                </div>
                <h4 className="text-emerald" style={{ marginBottom: '0.5rem' }}>Token Verified!</h4>
                <p className="text-secondary" style={{ fontSize: '0.9rem' }}>The food order has been marked as collected.</p>
              </div>
            ) : (
              <form onSubmit={handleVerifyTokenSubmit}>
                <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                  <p><strong>Item:</strong> {verifyingOrder.foodItem?.name}</p>
                  <p><strong>Qty:</strong> {verifyingOrder.quantity} | <strong>Amount:</strong> ${verifyingOrder.totalPrice.toFixed(2)}</p>
                  <p className="text-secondary" style={{ fontSize: '0.8rem', marginTop: '0.4rem' }}><strong>Customer:</strong> {verifyingOrder.customer?.name}</p>
                </div>

                <AlertBanner message={errorMsg} />

                <div className="form-group">
                  <label className="form-label" style={{ textAlign: 'center', display: 'block' }}>Enter Customer Collection OTP</label>
                  <input
                    type="text"
                    maxLength="6"
                    required
                    placeholder="000 000"
                    className="form-control"
                    style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '4px', fontWeight: 'bold' }}
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value.replace(/\D/g, ''))}
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setVerifyingOrder(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={verifyLoading}>
                    {verifyLoading ? 'Verifying...' : 'Verify OTP'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantReservations;
