import React, { useEffect, useState } from 'react';
import travelCardBg from '/assets/bg-travel.jpg';

const UserBookings = ({ token, userId }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- Payment Modal States ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!token || !userId) return;

    fetch(`http://localhost:8000/api/user/${userId}/bookings/`, {
      headers: {
        Authorization: `Token ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('Failed to fetch bookings');
        }
        return res.json();
      })
      .then((data) => {
        console.log('Bookings Data:', data);
        setBookings(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message);
        setLoading(false);
      });
  }, [token, userId]);

  // Handle Cancelling a Ticket
  const handleCancelBooking = (bookingId) => {
    const confirmCancel = window.confirm("Are you sure you want to cancel this bus ticket?");
    if (!confirmCancel) return;

    fetch(`http://localhost:8000/api/booking/${bookingId}/`, {
      method: 'DELETE',
      headers: {
        Authorization: `Token ${token}`,
        'Content-Type': 'application/json'
      },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('Failed to cancel the ticket. It might already be processed.');
        }
        return res.json();
      })
      .then((data) => {
        alert('Ticket cancelled successfully! This seat is now free for others.');
        setBookings((prevBookings) => prevBookings.filter((b) => b.id !== bookingId));
      })
      .catch((err) => {
        console.error(err);
        alert(err.message);
      });
  };

  // Open Gateway Overlay with Context Info
  const handleProceedToPayment = (booking) => {
    setSelectedBooking(booking);
    setIsModalOpen(true);
  };

  // Handle Live Secure Form Submission to Django Server API
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);

    const paymentPayload = {
      booking_id: selectedBooking.id,
      payment_method: paymentMethod,
      amount: selectedBooking.price || selectedBooking.bus?.price || 1250,
      upi_id: paymentMethod === 'UPI' ? upiId : null,
      card_number: paymentMethod === 'Card' ? cardNumber : null,
      expiry: paymentMethod === 'Card' ? expiry : null,
      cvv: paymentMethod === 'Card' ? cvv : null,
    };

    try {
      const response = await fetch('http://localhost:8000/api/payments/process/', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentPayload),
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.error || 'Payment validation failed on server.');
      }

      alert(`Payment of ₹${paymentPayload.amount} verified successfully via ${paymentMethod}!`);
      
      // Update local state list so the ticket instantly reflects changes if needed
      setBookings((prevBookings) =>
        prevBookings.map((b) =>
          b.id === selectedBooking.id ? { ...b, is_paid: true } : b
        )
      );

      // Reset and close modal
      setIsModalOpen(false);
      setUpiId('');
      setCardNumber('');
      setExpiry('');
      setCvv('');
      setSelectedBooking(null);

    } catch (err) {
      console.error('Payment Gateway Error:', err);
      alert(`Payment Failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 max-w-4xl mx-auto">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl">
          <strong className="font-bold">Error: </strong>
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl min-h-screen relative">
      <h1 className="text-3xl font-black text-slate-900 mb-8 tracking-tight">Your Bookings</h1>

      {bookings.length === 0 ? (
        <div className="bg-white/80 border p-8 rounded-2xl text-center shadow-sm">
          <p className="text-slate-600 font-medium mb-4">You have no active trip bookings at the moment.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              style={{
                backgroundImage: `url(${travelCardBg})`,
                backgroundSize: '100% 100%',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
              }}
              className="rounded-2xl shadow-xl overflow-hidden border border-blue-200"
            >
              <div className="p-6 sm:p-8 bg-white/50 backdrop-blur-[1px] flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 mb-1">
                    {booking.bus ? booking.bus.bus_name : 'Express Bus'} 
                    {booking.bus?.number && ` (${booking.bus.number})`}
                  </h2>
                  
                  <p className="text-xs font-bold text-slate-500 mb-3 tracking-wide">
                    Booked at: {booking.booking_time ? new Date(booking.booking_time).toLocaleString('en-US') : 'N/A'}
                  </p>
                  
                  <div className="space-y-1.5 text-slate-900 font-bold text-sm">
                    <p className="flex items-center">
                      <span className="text-slate-600 font-medium mr-1.5">Route:</span> 
                      {booking.bus ? `${booking.bus.origin} → ${booking.bus.destination}` : `${booking.origin || 'N/A'} → ${booking.destination || 'N/A'}`}
                    </p>
                    <p className="flex items-center">
                      <span className="text-slate-600 font-medium mr-1.5">Travel Date:</span>
                      <span className="text-blue-700">{booking.travel_date || 'N/A'}</span>
                    </p>
                    <p className="flex items-center">
                      <span className="text-slate-600 font-medium mr-1.5">Total Ticket Price:</span> 
                      ₹{booking.price || booking.bus?.price || 'N/A'}
                    </p>
                    <p className="flex items-center">
                      <span className="text-slate-600 font-medium mr-1.5">Assigned Seat Number:</span> 
                      <span className="bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-md text-xs font-black border border-blue-300 ml-1">
                        {booking.seat ? booking.seat.seat_number : 'N/A'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="w-full md:w-auto flex flex-col sm:flex-row md:flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => handleCancelBooking(booking.id)}
                    className="w-full md:w-auto px-5 py-3 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transition transform active:scale-95 cursor-pointer text-sm tracking-wide"
                  >
                    Cancel Your Ticket
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => handleProceedToPayment(booking)} 
                    className="w-full md:w-auto px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transition transform active:scale-95 cursor-pointer text-sm tracking-wide"
                  >
                    Proceed to Payment
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* --- PAYMENT MODAL SYSTEM OVERLAY AREA --- */}
      {isModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]"
            onClick={() => setIsModalOpen(false)}
          ></div>

          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full z-10 overflow-hidden transform transition-all p-6 relative">
            <button 
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition text-lg font-bold"
            >
              ✕
            </button>

            <div className="mb-4">
              <h3 className="text-xl font-black text-slate-900">Secure Payment Gateway</h3>
              <p className="text-xs font-bold text-slate-500 mt-0.5">
                {selectedBooking.bus?.bus_name || 'Express Bus'} • Seat {selectedBooking.seat?.seat_number || 'N/A'}
              </p>
              <p className="text-xl font-black text-blue-600 mt-2">
                Amount: ₹{selectedBooking.price || selectedBooking.bus?.price || 'N/A'}
              </p>
            </div>

            <div className="flex gap-2 mb-4">
              {['UPI', 'Card'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`flex-1 py-2 rounded-xl text-xs font-black tracking-wide transition ${paymentMethod === method ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                >
                  {method === 'UPI' ? '📱 UPI Options' : '💳 Credit/Debit Card'}
                </button>
              ))}
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              {paymentMethod === 'UPI' ? (
                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">Enter UPI ID</label>
                  <input 
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="example@upi"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-sm text-slate-800"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">Card Number</label>
                    <input 
                      type="text"
                      required
                      maxLength="16"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="1234 5678 9876 5432"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-sm text-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">Expiry</label>
                      <input 
                        type="text"
                        required
                        maxLength="5"
                        placeholder="MM/YY"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-sm text-slate-800 text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">CVV</label>
                      <input 
                        type="password"
                        required
                        maxLength="3"
                        placeholder="•••"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-sm text-slate-800 text-center"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <button 
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-black rounded-xl shadow-md transition transform active:scale-95 text-sm tracking-wide text-center"
                >
                  {isProcessing ? 'Verifying Gateway...' : `Pay ₹${selectedBooking.price || selectedBooking.bus?.price || 'N/A'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserBookings;