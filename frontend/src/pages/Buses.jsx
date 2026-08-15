import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { loadRazorpayScript } from '../services/razorpay';
import SeatGrid from '../components/SeatSelector/SeatGrid';
import Loader from '../components/Common/Loader';
import Toast from '../components/Common/Toast';
import { Bus, Calendar, User, ArrowRight, ShieldCheck, Ticket, Download, ArrowLeft, Star, MapPin } from 'lucide-react';

export const Buses = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Search parameters
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const departureDate = searchParams.get('departureDate') || '';
  const passengers = parseInt(searchParams.get('passengers') || '1');

  // States
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBus, setSelectedBus] = useState(null);

  // Filters
  const [sortBy, setSortBy] = useState('departureTime');
  const [selectedOperator, setSelectedOperator] = useState('');
  const [selectedAcType, setSelectedAcType] = useState('');
  const [selectedSeatingType, setSelectedSeatingType] = useState('');

  // Booking steps: results -> seat_select -> details -> review -> payment -> success
  const [bookingStep, setBookingStep] = useState('results');
  
  // Boarding & Dropping choices
  const [boardingPoint, setBoardingPoint] = useState('');
  const [droppingPoint, setDroppingPoint] = useState('');

  // Selected seats layout map
  const [selectedSeats, setSelectedSeats] = useState([]);

  // Passenger names inputs
  const [passengerDetails, setPassengerDetails] = useState([]);

  // Created MongoDB booking document reference
  const [createdBooking, setCreatedBooking] = useState(null);

  // UI Toast states
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
  };

  // Fetch buses
  const fetchBuses = useCallback(async () => {
    setLoading(true);
    try {
      let query = `/buses/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&departureDate=${departureDate}&passengers=${passengers}&sortBy=${sortBy}`;
      if (selectedOperator) query += `&operator=${encodeURIComponent(selectedOperator)}`;
      if (selectedAcType) query += `&acType=${selectedAcType}`;
      if (selectedSeatingType) query += `&seatingType=${selectedSeatingType}`;

      const res = await api.get(query);
      if (res.success) {
        setBuses(res.data);
      }
    } catch (err) {
      showToast('Error searching buses', 'error');
    } finally {
      setLoading(false);
    }
  }, [from, to, departureDate, passengers, sortBy, selectedOperator, selectedAcType, selectedSeatingType]);

  useEffect(() => {
    if (from && to) {
      fetchBuses();
    } else {
      setLoading(false);
    }
  }, [fetchBuses, from, to]);

  const handleSeatToggle = (seatId) => {
    setSelectedSeats(prev => {
      if (prev.includes(seatId)) {
        return prev.filter(s => s !== seatId);
      } else {
        if (prev.length >= passengers) {
          showToast(`You can only select up to ${passengers} seat(s)`, 'error');
          return prev;
        }
        return [...prev, seatId];
      }
    });
  };

  const proceedToSeatSelection = (bus) => {
    setSelectedBus(bus);
    setBoardingPoint(bus.boardingPoints[0] || '');
    setDroppingPoint(bus.droppingPoints[0] || '');
    setSelectedSeats([]);
    setBookingStep('seat_select');
  };

  const proceedToPassengerDetails = () => {
    if (!user) {
      showToast('Please login to continue booking', 'error');
      navigate('/login');
      return;
    }
    if (selectedSeats.length !== passengers) {
      showToast(`Please select exactly ${passengers} seat(s) on the layout grid`, 'error');
      return;
    }
    if (!boardingPoint || !droppingPoint) {
      showToast('Please choose boarding and dropping locations', 'error');
      return;
    }

    // Initialize passenger details array with seat ids pre-assigned
    const initialPassengers = selectedSeats.map(seatId => ({
      name: '',
      age: '',
      gender: 'Male',
      seatNo: seatId
    }));
    setPassengerDetails(initialPassengers);
    setBookingStep('details');
  };

  const handlePassengerChange = (index, field, value) => {
    setPassengerDetails(prev =>
      prev.map((p, idx) => (idx === index ? { ...p, [field]: value } : p))
    );
  };

  const proceedToReview = () => {
    const isInvalid = passengerDetails.some(p => !p.name || !p.age);
    if (isInvalid) {
      showToast('Please fill in name and age for all passengers', 'error');
      return;
    }
    setBookingStep('review');
  };

  const proceedToPaymentOrder = async () => {
    setLoading(true);
    try {
      const res = await api.post('/bookings', {
        bookingType: 'BUS',
        itemId: selectedBus._id,
        passengerDetails: passengerDetails,
        seatDetails: selectedSeats,
        totalAmount: selectedBus.price * passengers,
        travelDetails: {
          from: `${selectedBus.from} (${boardingPoint})`,
          to: `${selectedBus.to} (${droppingPoint})`,
          departureTime: selectedBus.departureTime,
          arrivalTime: selectedBus.arrivalTime,
          carrier: selectedBus.operator,
          number: selectedBus.busType
        }
      });

      if (res.success) {
        setCreatedBooking(res.data);
        setBookingStep('payment');
        showToast('Booking order generated. Ready for payment.', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Failed to create booking order', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentCheckout = async () => {
    if (!createdBooking) return;
    setLoading(true);

    try {
      const scriptLoaded = await loadRazorpayScript();
      
      const orderRes = await api.post('/payments/create-order', {
        amount: createdBooking.totalAmount,
        bookingId: createdBooking._id
      });

      const orderData = orderRes.data;

      // Handle Mock verification helper
      if (!scriptLoaded || orderData.is_mock) {
        showToast('Using TravelEase Secure Test Checkout...', 'info');
        
        setTimeout(async () => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id: orderData.id,
              razorpay_payment_id: `pay_mock_${Math.random().toString(36).substr(2, 9)}`,
              razorpay_signature: 'simulated_signature_hash',
              bookingId: createdBooking._id
            });

            if (verifyRes.success) {
              setCreatedBooking(verifyRes.data);
              setBookingStep('success');
              showToast('Payment successful! E-Ticket generated.', 'success');
            }
          } catch (verifyErr) {
            showToast('Verification failed', 'error');
          } finally {
            setLoading(false);
          }
        }, 1500);
        return;
      }

      // Open Razorpay Popup checkout
      const options = {
        key: orderRes.key || 'rzp_test_mockKeyId123',
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'TravelEase',
        description: `Bus Booking PNR: ${createdBooking.bookingId}`,
        order_id: orderData.id,
        handler: async (response) => {
          setLoading(true);
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId: createdBooking._id
            });

            if (verifyRes.success) {
              setCreatedBooking(verifyRes.data);
              setBookingStep('success');
              showToast('E-Ticket confirmed successfully!', 'success');
            }
          } catch (err) {
            showToast('Payment verification failed', 'error');
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: user ? user.name : '',
          email: user ? user.email : ''
        },
        theme: {
          color: '#D97706'
        }
      };

      const rzp1 = new window.Razorpay(options);
      rzp1.open();
    } catch (err) {
      showToast(err.message || 'Payment startup failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const downloadTicket = () => {
    if (!createdBooking) return;
    window.open(`http://localhost:5000/api/bookings/${createdBooking._id}/ticket?Authorization=Bearer ${localStorage.getItem('token')}`, '_blank');
    showToast('Bus ticket PDF download started!', 'success');
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading && bookingStep === 'results') return <Loader />;

  return (
    <div style={{ maxWidth: '1280px', margin: '40px auto', padding: '0 24px', minHeight: '80vh' }}>
      {loading && <Loader fullPage={true} />}

      {/* ==================== 1. BUS RESULTS LIST STEP ==================== */}
      {bookingStep === 'results' && (
        <div>
          {/* Header Search Info */}
          <div className="glass-card" style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, color: 'var(--primary)' }}>Bus Search Results</span>
              <h2 style={{ fontSize: '24px', fontFamily: 'var(--font-heading)', marginTop: '4px' }}>
                Buses from {from} to {to}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', display: 'flex', gap: '12px', marginTop: '6px' }}>
                <span>📅 {formatDate(departureDate)}</span>
                <span>👤 {passengers} Passenger(s)</span>
              </p>
            </div>
            <button onClick={() => navigate('/')} style={{ padding: '8px 16px', border: '1px solid var(--border-color)', borderRadius: '10px', backgroundColor: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}>
              Modify Search
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '32px' }} className="bus-grid-layout">
            
            {/* Sidebar Filters */}
            <div className="glass-card" style={{ height: 'fit-content', padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <h3 style={{ fontSize: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Filters & Sort</h3>
              
              {/* Sort By */}
              <div>
                <label className="filter-label">Sort by</label>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="filter-select">
                  <option value="departureTime">Departure Time (Earliest)</option>
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                  <option value="rating">Rating</option>
                </select>
              </div>

              {/* Operator */}
              <div>
                <label className="filter-label">Bus Operator</label>
                <select value={selectedOperator} onChange={(e) => setSelectedOperator(e.target.value)} className="filter-select">
                  <option value="">All Operators</option>
                  <option value="Zingbus">Zingbus</option>
                  <option value="IntrCity SmartBus">IntrCity SmartBus</option>
                  <option value="VRL Travels">VRL Travels</option>
                  <option value="Neeta Tours">Neeta Tours</option>
                  <option value="RS Yadav Travels">RS Yadav Travels</option>
                </select>
              </div>

              {/* AC Type */}
              <div>
                <label className="filter-label">A/C Type</label>
                <select value={selectedAcType} onChange={(e) => setSelectedAcType(e.target.value)} className="filter-select">
                  <option value="">All Buses</option>
                  <option value="ac">A/C</option>
                  <option value="nonac">Non-A/C</option>
                </select>
              </div>

              {/* Seating Type */}
              <div>
                <label className="filter-label">Sleeper / Seater</label>
                <select value={selectedSeatingType} onChange={(e) => setSelectedSeatingType(e.target.value)} className="filter-select">
                  <option value="">All Types</option>
                  <option value="sleeper">Sleeper</option>
                  <option value="seater">Seater</option>
                </select>
              </div>
            </div>

            {/* Buses List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {buses.length === 0 ? (
                <div className="glass-card flex-center" style={{ padding: '60px', flexDirection: 'column', gap: '12px' }}>
                  <Bus size={36} style={{ color: 'var(--text-muted)' }} />
                  <h3 style={{ color: 'var(--text-secondary)' }}>No buses found</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Try adjusting your filters or search options.</p>
                </div>
              ) : (
                buses.map(bus => (
                  <div key={bus._id} className="glass-card bus-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px', alignItems: 'center' }}>
                    {/* Operator */}
                    <div>
                      <h4 style={{ fontSize: '16px', color: 'var(--text-primary)' }}>{bus.operator}</h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{bus.busType}</span>
                    </div>

                    {/* Timings & Route */}
                    <div>
                      <span style={{ fontSize: '15px', fontWeight: 800 }}>{formatTime(bus.departureTime)} &rarr; {formatTime(bus.arrivalTime)}</span>
                      <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>Duration: {bus.duration}</span>
                    </div>

                    {/* Seats */}
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>{bus.availableSeats} Seats left</span>
                      <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>Total Layout: 30</span>
                    </div>

                    {/* Rating */}
                    <div>
                      <span className="flex-center" style={{ gap: '4px', fontSize: '13px', fontWeight: 700, color: 'var(--accent)', justifyContent: 'start' }}>
                        <Star size={14} fill="var(--accent)" color="var(--accent)" /> {bus.rating}
                      </span>
                    </div>

                    {/* Price & Action */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'end', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Per passenger</span>
                        <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)' }}>₹{bus.price}</span>
                      </div>
                      <button
                        onClick={() => proceedToSeatSelection(bus)}
                        style={{
                          padding: '10px 20px',
                          backgroundColor: 'var(--primary)',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        Select Seats
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      )}

      {/* ==================== 2. SEAT SELECTION LAYOUT STEP ==================== */}
      {bookingStep === 'seat_select' && selectedBus && (
        <div style={{ maxWidth: '720px', margin: '0 auto' }}>
          <button onClick={() => setBookingStep('results')} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', marginBottom: '20px' }}>
            <ArrowLeft size={16} /> Back to results
          </button>

          <div className="glass-card" style={{ padding: '32px', display: 'flex', gap: '40px', flexWrap: 'wrap', justifyContent: 'center' }}>
            
            {/* Interactive seat grid */}
            <div>
              <h3 style={{ fontSize: '18px', textAlign: 'center', marginBottom: '24px' }}>Select Bus Seats</h3>
              <SeatGrid seatLayout={selectedBus.seatLayout} selectedSeats={selectedSeats} onSeatToggle={handleSeatToggle} />
            </div>

            {/* Boarding/Dropping selection & summary */}
            <div style={{ minWidth: '240px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '10px 0' }}>
              <div>
                <h4 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Trip Summary</h4>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '13px' }}>
                  {/* Boarding Point */}
                  <div>
                    <label className="form-label">Boarding Point</label>
                    <select value={boardingPoint} onChange={(e) => setBoardingPoint(e.target.value)} className="form-select">
                      {selectedBus.boardingPoints.map(bp => (
                        <option key={bp} value={bp}>{bp}</option>
                      ))}
                    </select>
                  </div>

                  {/* Dropping Point */}
                  <div>
                    <label className="form-label">Dropping Point</label>
                    <select value={droppingPoint} onChange={(e) => setDroppingPoint(e.target.value)} className="form-select">
                      {selectedBus.droppingPoints.map(dp => (
                        <option key={dp} value={dp}>{dp}</option>
                      ))}
                    </select>
                  </div>

                  <p><strong>Selected Seats:</strong> {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}</p>
                  <p><strong>Total Fare:</strong> <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)' }}>₹{selectedBus.price * selectedSeats.length}</span></p>
                </div>
              </div>

              <button onClick={proceedToPassengerDetails} style={{
                marginTop: '32px',
                width: '100%',
                padding: '12px',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 'var(--btn-radius)',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'center'
              }}>
                Enter Passenger Details
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==================== 3. PASSENGER DETAILS FORM STEP ==================== */}
      {bookingStep === 'details' && selectedBus && (
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <button onClick={() => setBookingStep('seat_select')} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', marginBottom: '20px' }}>
            <ArrowLeft size={16} /> Back to seat selection
          </button>

          <div className="glass-card" style={{ padding: '32px' }}>
            <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-heading)', marginBottom: '24px' }}>Passenger Details</h2>
            
            <form onSubmit={(e) => { e.preventDefault(); proceedToReview(); }} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {passengerDetails.map((passenger, index) => (
                <div key={index} style={{ borderBottom: index < passengerDetails.length - 1 ? '1px solid var(--border-color)' : 'none', paddingBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <h4 style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: 700 }}>Seat {passenger.seatNo} Passenger</h4>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                    {/* Name */}
                    <div>
                      <label className="form-label">Full Name</label>
                      <input
                        type="text"
                        required
                        value={passenger.name}
                        placeholder="As in Identity Card"
                        onChange={(e) => handlePassengerChange(index, 'name', e.target.value)}
                        className="form-input"
                      />
                    </div>

                    {/* Age */}
                    <div>
                      <label className="form-label">Age</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={passenger.age}
                        placeholder="Age"
                        onChange={(e) => handlePassengerChange(index, 'age', parseInt(e.target.value))}
                        className="form-input"
                      />
                    </div>

                    {/* Gender */}
                    <div>
                      <label className="form-label">Gender</label>
                      <select value={passenger.gender} onChange={(e) => handlePassengerChange(index, 'gender', e.target.value)} className="form-select">
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              <button type="submit" style={{
                padding: '12px',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 'var(--btn-radius)',
                fontSize: '15px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'center'
              }}>
                Review Booking &rarr;
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 4. BOOKING REVIEW SUMMARY STEP ==================== */}
      {bookingStep === 'review' && selectedBus && (
        <div style={{ maxWidth: '500px', margin: '0 auto' }}>
          <button onClick={() => setBookingStep('details')} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', marginBottom: '20px' }}>
            <ArrowLeft size={16} /> Back to passenger details
          </button>

          <div className="glass-card" style={{ padding: '32px' }}>
            <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-heading)', marginBottom: '16px' }}>Review Summary</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Confirm your route and boarding choices.</p>

            <div className="glass-container" style={{ padding: '20px', borderRadius: '16px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Bus Operator:</span><strong>{selectedBus.operator}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Route:</span><strong>{selectedBus.from} &rarr; {selectedBus.to}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Boarding Point:</span><strong>{boardingPoint}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Dropping Point:</span><strong>{droppingPoint}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Seats Selected:</span><strong>{selectedSeats.join(', ')}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border-color)', paddingTop: '10px', marginTop: '10px' }}>
                <span style={{ fontWeight: 700 }}>Total Price:</span>
                <strong style={{ fontSize: '18px', color: 'var(--primary)' }}>₹{selectedBus.price * passengers}</strong>
              </div>
            </div>

            <button onClick={proceedToPaymentOrder} style={{
              width: '100%',
              padding: '12px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 'var(--btn-radius)',
              fontSize: '15px',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'center'
            }}>
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}

      {/* ==================== 5. SECURE CHECKOUT PAY STEP ==================== */}
      {bookingStep === 'payment' && createdBooking && (
        <div style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
            <span style={{ color: 'var(--primary)', display: 'inline-flex', padding: '16px', backgroundColor: 'var(--primary-light)', borderRadius: '50%', marginBottom: '20px' }}>
              <ShieldCheck size={36} />
            </span>
            <h2 style={{ fontSize: '24px', fontFamily: 'var(--font-heading)', marginBottom: '8px' }}>Bus Checkout</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>Secure checkout page</p>

            <div className="glass-container" style={{ textAlign: 'left', padding: '20px', borderRadius: '16px', marginBottom: '24px', border: '1px solid var(--border-color)', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Booking ID / Ticket:</span>
                <strong>{createdBooking.bookingId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Bus Operator:</span>
                <strong>{createdBooking.travelDetails.carrier}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Seat Numbers:</span>
                <strong>{createdBooking.seatDetails.join(', ')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border-color)', paddingTop: '10px', marginTop: '10px' }}>
                <span style={{ fontWeight: 700 }}>Total amount:</span>
                <strong style={{ fontSize: '16px', color: 'var(--primary)' }}>₹{createdBooking.totalAmount}</strong>
              </div>
            </div>

            <button onClick={handlePaymentCheckout} style={{
              width: '100%',
              padding: '12px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 'var(--btn-radius)',
              fontSize: '15px',
              fontWeight: 700,
              cursor: 'pointer'
            }}>
              Pay Now (Test Mode)
            </button>
          </div>
        </div>
      )}

      {/* ==================== 6. SUCCESS E-TICKET CONFIRMED STEP ==================== */}
      {bookingStep === 'success' && createdBooking && (
        <div style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
            <span style={{ color: 'var(--success)', display: 'inline-flex', padding: '16px', backgroundColor: 'var(--success-light)', borderRadius: '50%', marginBottom: '20px' }}>
              <Ticket size={36} />
            </span>
            <h2 style={{ fontSize: '26px', fontFamily: 'var(--font-heading)', color: 'var(--success)', marginBottom: '8px' }}>Booking Confirmed!</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>Your bus e-ticket has been generated successfully.</p>

            <div className="glass-container" style={{ textAlign: 'left', padding: '20px', borderRadius: '16px', marginBottom: '24px', border: '1px solid var(--border-color)', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Booking ID / Ticket:</span>
                <strong>{createdBooking.bookingId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Bus Operator:</span>
                <strong>{createdBooking.travelDetails.carrier}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Seat Numbers:</span>
                <strong>{createdBooking.seatDetails.join(', ')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Boarding & Dropping:</span>
                <strong>{createdBooking.travelDetails.from.split('(').slice(-1)[0].replace(')', '')} &rarr; {createdBooking.travelDetails.to.split('(').slice(-1)[0].replace(')', '')}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={downloadTicket} style={{
                flex: 1,
                padding: '12px',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 'var(--btn-radius)',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}>
                <Download size={16} /> Download Ticket
              </button>
              <button onClick={() => navigate('/dashboard')} style={{
                flex: 1,
                padding: '12px',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--btn-radius)',
                backgroundColor: 'var(--bg-secondary)',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer'
              }}>
                View Trips
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .filter-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          color: var(--text-secondary);
          margin-bottom: 6px;
          text-transform: uppercase;
        }
        .filter-select {
          width: 100%;
          padding: 8px 12px;
          background-color: var(--bg-primary);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 600;
        }
        .bus-card {
          padding: 20px 24px !important;
          transition: all 0.2s;
        }
        .bus-card:hover {
          transform: translateY(-2px);
          border-color: var(--primary);
        }
        @media (max-width: 768px) {
          .bus-grid-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {toastMessage && (
        <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
};
export default Buses;
