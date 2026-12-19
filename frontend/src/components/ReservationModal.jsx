import { useState } from 'react';
import { CreditCard, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { generateReceiptPDF } from '../utils/receiptGenerator';
import { isValidCardNumber, isValidCardExpiry, isValidCvv } from '../utils/validators';
import AlertBanner from './AlertBanner';

const formatCardNumber = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
};

const formatExpiry = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length >= 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

const ReservationModal = ({ item, user, onClose, onSuccess }) => {
  const [step, setStep] = useState('details'); // details | payment | success
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [orderResult, setOrderResult] = useState(null);

  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const unitPrice = Math.max(0, item.discountedPrice || 0);
  const totalCost = Math.max(0, unitPrice * Math.max(1, qty)).toFixed(2);

  const handleProceedToPayment = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (item.quantity <= 0) {
      setErrorMsg('This surplus food item is currently sold out');
      return;
    }
    if (qty < 1 || qty > item.quantity) {
      setErrorMsg(`Please select a valid quantity (1 to ${item.quantity}).`);
      return;
    }

    setStep('payment');
  };

  const handleReserveSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (cardName.trim().length < 2) {
      setErrorMsg('Please enter cardholder name (at least 2 characters)');
      return;
    }
    if (!isValidCardNumber(cardNumber)) {
      setErrorMsg('Please enter a valid 16-digit card number');
      return;
    }
    if (!isValidCardExpiry(cardExpiry)) {
      setErrorMsg('Please enter a valid expiry date (MM/YY) that is not expired');
      return;
    }
    if (!isValidCvv(cardCvv)) {
      setErrorMsg('Please enter a valid 3-digit CVV / security code');
      return;
    }

    setLoading(true);
    try {
      const last4 = cardNumber.replace(/\s/g, '').slice(-4) || '4242';
      const { data } = await api.post('/customer/reservations', {
        foodItemId: item._id,
        quantity: Number(qty),
        cardLast4: last4
      });

      setOrderResult(data);
      setStep('success');
      onSuccess();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Reservation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!orderResult || !user) return;
    generateReceiptPDF(
      {
        ...orderResult,
        customer: { name: user.name, phoneNumber: user.phoneNumber },
        restaurant: { restaurantName: item.restaurant.restaurantName, address: item.restaurant.address },
        foodItem: { name: item.name, pickupStartTime: item.pickupStartTime, pickupEndTime: item.pickupEndTime }
      },
      user.name
    );
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '480px' }}>
        <button className="modal-close" onClick={onClose}>×</button>

        {step === 'details' && (
          <form onSubmit={handleProceedToPayment}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '1.25rem' }}>Reserve Surplus Food</h3>
            <AlertBanner message={errorMsg} />

            <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '1.05rem', wordBreak: 'break-word' }}>{item.name}</h4>
              <p className="text-emerald" style={{ fontWeight: 600, fontSize: '0.9rem', margin: '0.25rem 0' }}>{item.restaurant.restaurantName}</p>
              <p className="text-muted" style={{ fontSize: '0.8rem' }}>Pickup: {item.pickupStartTime} - {item.pickupEndTime}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', fontSize: '0.9rem', fontWeight: 600 }}>
                <span>Price per item:</span>
                <span className="text-emerald">${unitPrice.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.3rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <span>Available stock:</span>
                <span style={{ fontWeight: 600 }}>{Math.max(0, item.quantity)} items</span>
              </div>
            </div>

            {item.quantity <= 0 ? (
              <AlertBanner message="Sorry, this surplus food item is currently sold out." />
            ) : (
              <div className="form-group">
                <label className="form-label">Select Quantity</label>
                <select className="form-control" value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}>
                  {Array.from({ length: Math.min(50, item.quantity) }, (_, i) => i + 1).map((q) => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', gap: '0.5rem' }}>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Subtotal:</p>
                <p style={{ fontSize: '1.4rem', fontWeight: 800 }}>${totalCost}</p>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={item.quantity <= 0}>
                Proceed to Payment
              </button>
            </div>
          </form>
        )}

        {step === 'payment' && (
          <form onSubmit={handleReserveSubmit}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CreditCard className="text-emerald" /> Simulated Checkout
            </h3>
            <AlertBanner message={errorMsg} />

            <div style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #311042 100%)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem', color: '#fff' }}>
              <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)', letterSpacing: '0.05em' }}>MOCK CARD SIMULATION</p>
              <div style={{ fontSize: '1.25rem', letterSpacing: '2px', fontWeight: 'bold', margin: '1rem 0' }}>
                {cardNumber || '•••• •••• •••• ••••'}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)' }}>
                <span>{cardName ? cardName.toUpperCase() : 'CARDHOLDER NAME'}</span>
                <span>{cardExpiry || 'MM/YY'}</span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Cardholder Name</label>
              <input type="text" required placeholder="e.g. John Doe" className="form-control" value={cardName} onChange={(e) => setCardName(e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label">Card Number</label>
              <input type="text" required maxLength="19" placeholder="4242 4242 4242 4242" className="form-control" value={cardNumber} onChange={(e) => setCardNumber(formatCardNumber(e.target.value))} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Expiry (MM/YY)</label>
                <input type="text" required maxLength="5" placeholder="12/29" className="form-control" value={cardExpiry} onChange={(e) => setCardExpiry(formatExpiry(e.target.value))} />
              </div>
              <div className="form-group">
                <label className="form-label">CVV / CVN</label>
                <input type="password" required maxLength="3" placeholder="•••" className="form-control" value={cardCvv} onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', gap: '0.5rem' }}>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Cost:</p>
                <p style={{ fontSize: '1.4rem', fontWeight: 800 }}>${totalCost}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStep('details')}>Back</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                  {loading ? 'Simulating...' : 'Simulate Pay'}
                </button>
              </div>
            </div>
          </form>
        )}

        {step === 'success' && (
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
              <ShieldCheck className="text-emerald" size={32} />
            </div>
            <h3 className="text-emerald" style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Simulated Payment Approved!</h3>
            <p className="text-secondary" style={{ fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Your reservation is confirmed. Give this OTP token to the hotel to collect your food:
            </p>

            <div style={{ margin: '1.5rem 0', padding: '1rem 0', background: 'rgba(16, 185, 129, 0.1)', border: '1px dashed var(--color-primary)', borderRadius: '12px' }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', letterSpacing: '1px', marginBottom: '0.25rem' }}>COLLECTION TOKEN (OTP)</p>
              <span style={{ fontSize: '2.5rem', fontWeight: 800, letterSpacing: '4px' }}>
                {orderResult?.token ? `${orderResult.token.slice(0, 3)} ${orderResult.token.slice(3, 6)}` : '000 000'}
              </span>
            </div>

            <AlertBanner type="success" message="Collection OTP printed in server terminal!" />

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn-secondary btn-block" onClick={handleDownloadReceipt}>Download Receipt</button>
              <button type="button" className="btn btn-primary btn-block" onClick={onClose}>Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReservationModal;
