import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { loadRazorpayScript } from '../services/razorpay';
import Loader from '../components/Common/Loader';
import Toast from '../components/Common/Toast';
import { Plane, Calendar, User, ArrowRight, ShieldCheck, Ticket, Download, ArrowLeft, Armchair, HelpCircle } from 'lucide-react';

export const Flights = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Search parameters
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const departureDate = searchParams.get('departureDate') || '';
  const classType = searchParams.get('classType') || 'Economy';
  const passengers = parseInt(searchParams.get('passengers') || '1');

  // State
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFlight, setSelectedFlight] = useState(null);
  
  // Filtering & Sorting states
  const [sortBy, setSortBy] = useState('price_low');
  const [selectedAirline, setSelectedAirline] = useState('');
  const [selectedStops, setSelectedStops] = useState('');
  const [depTimeRange, setDepTimeRange] = useState('');

  // Booking Flow states
  const [bookingStep, setBookingStep] = useState('results'); // results -> details -> seat_select -> payment -> success
  const [passengerDetails, setPassengerDetails] = useState(
    Array(passengers).fill(0).map(() => ({ name: '', age: '', gender: 'Male', seatNo: '' }))
  );
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [createdBooking, setCreatedBooking] = useState(null);

  // UI Toast states
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
  };

  // Fetch flights based on criteria, sorting, and filters
  const fetchFlights = useCallback(async () => {
    setLoading(true);
    try {
      let query = `/flights/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&departureDate=${departureDate}&classType=${classType}&passengers=${passengers}&sortBy=${sortBy}`;
      if (selectedAirline) query += `&airline=${encodeURIComponent(selectedAirline)}`;
      if (selectedStops !== '') query += `&stops=${selectedStops}`;
      if (depTimeRange) query += `&departureTimeRange=${depTimeRange}`;

      const res = await api.get(query);
      if (res.success) {
        setFlights(res.data);
      }
    } catch (err) {
      showToast('Error searching flights', 'error');
    } finally {
      setLoading(false);
    }
  }, [from, to, departureDate, classType, passengers, sortBy, selectedAirline, selectedStops, depTimeRange]);

  useEffect(() => {
    if (from && to) {
      fetchFlights();
    } else {
      setLoading(false);
    }
  }, [fetchFlights, from, to]);

  // Handle passenger information changes
  const handlePassengerChange = (index, field, value) => {
    setPassengerDetails(prev =>
      prev.map((p, idx) => (idx === index ? { ...p, [field]: value } : p))
    );
  };

  // Toggle seat selections
  const handleSeatToggle = (seatId) => {
    setSelectedSeats(prev => {
      if (prev.includes(seatId)) {
        return prev.filter(s => s !== seatId);
      } else {
        if (prev.length >= passengers) {
          showToast(`You can only select up to ${passengers} seats`, 'error');
          return prev;
        }
        return [...prev, seatId];
      }
    });
  };

  // Step transitions
  const proceedToPassengerDetails = () => {
    if (!user) {
      showToast('Please login to continue booking', 'error');
      navigate('/login');
      return;
    }
    setBookingStep('details');
  };

  const proceedToSeatSelection = () => {
    // Validate passengers input
    const isInvalid = passengerDetails.some(p => !p.name || !p.age);
    if (isInvalid) {
      showToast('Please fill in name and age for all passengers', 'error');
      return;
    }
    setBookingStep('seat_select');
  };

  const proceedToPayment = async () => {
    if (selectedSeats.length !== passengers) {
      showToast(`Please select exactly ${passengers} seats on the layout`, 'error');
      return;
    }

    // Map selected seats to passenger details
    const updatedPassengers = passengerDetails.map((p, idx) => ({
      ...p,
      seatNo: selectedSeats[idx]
    }));

    setLoading(true);
    try {
      // 1. Create PENDING booking in MongoDB
      const res = await api.post('/bookings', {
        bookingType: 'FLIGHT',
        itemId: selectedFlight._id,
        passengerDetails: updatedPassengers,
        seatDetails: selectedSeats,
        totalAmount: selectedFlight.price * passengers,
        travelDetails: {
          from: selectedFlight.from,
          to: selectedFlight.to,
          departureTime: selectedFlight.departureTime,
          arrivalTime: selectedFlight.arrivalTime,
          carrier: selectedFlight.airline,
          number: selectedFlight.flightNumber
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

  // Launch Payment Gateway
  const handlePaymentCheckout = async () => {
    if (!createdBooking) return;
    setLoading(true);

    try {
      // Load Razorpay script
      const scriptLoaded = await loadRazorpayScript();
      
      // 1. Create order ID from Express backend
      const orderRes = await api.post('/payments/create-order', {
        amount: createdBooking.totalAmount,
        bookingId: createdBooking._id
      });

      const orderData = orderRes.data;

      // Handle Mock verification helper if offline/script fails
      if (!scriptLoaded || orderData.is_mock) {
        showToast('Using TravelEase Secure Test Checkout...', 'info');
        
        // Simulate signature verification response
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

      // 2. Open official Razorpay checkout popup window
      const options = {
        key: orderRes.key || 'rzp_test_mockKeyId123',
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'TravelEase',
        description: `Flight Booking PNR: ${createdBooking.bookingId}`,
        order_id: orderData.id,
        handler: async (response) => {
          setLoading(true);
          try {
            // Verify payment
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId: createdBooking._id
            });

            if (verifyRes.success) {
              setCreatedBooking(verifyRes.data);
              setBookingStep('success');
              showToast('E-Ticket confirmed and generated successfully!', 'success');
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
          color: '#4F46E5'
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

  // Download PDF ticket
  const downloadTicket = async () => {
    if (!createdBooking) return;
    try {
      window.open(`http://localhost:5000/api/bookings/${createdBooking._id}/ticket?Authorization=Bearer ${localStorage.getItem('token')}`, '_blank');
      showToast('E-Ticket PDF download started!', 'success');
    } catch (err) {
      showToast('Failed to download PDF ticket', 'error');
    }
  };

  // Clean format helper
  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading && bookingStep === 'results') return <Loader />;

  return (
    <div style={{ maxWidth: '1280px', margin: '40px auto', padding: '0 24px', minHeight: '80vh' }}>
      {loading && <Loader fullPage={true} />}

      {/* ==================== 1. FLIGHT RESULTS LIST STEP ==================== */}
      {bookingStep === 'results' && (
        <div>
          {/* Header Search Info */}
          <div className="glass-card" style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, color: 'var(--primary)' }}>Flight Search Results</span>
              <h2 style={{ fontSize: '24px', fontFamily: 'var(--font-heading)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {from} <ArrowRight size={18} /> {to}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', display: 'flex', gap: '12px', marginTop: '6px' }}>
                <span>📅 {formatDate(departureDate)}</span>
                <span>👤 {passengers} Passenger(s)</span>
                <span>💼 {classType}</span>
              </p>
            </div>
            <button onClick={() => navigate('/')} style={{ padding: '8px 16px', border: '1px solid var(--border-color)', borderRadius: '10px', backgroundColor: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}>
              Modify Search
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '32px' }} className="flight-grid-layout">
            
            {/* Sidebar Filters */}
            <div className="glass-card" style={{ height: 'fit-content', padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <h3 style={{ fontSize: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Filters & Sort</h3>
              
              {/* Sort By */}
              <div>
                <label className="filter-label">Sort by</label>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="filter-select">
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                  <option value="duration">Duration</option>
                </select>
              </div>

              {/* Airline */}
              <div>
                <label className="filter-label">Airline</label>
                <select value={selectedAirline} onChange={(e) => setSelectedAirline(e.target.value)} className="filter-select">
                  <option value="">All Airlines</option>
                  <option value="Indigo">Indigo</option>
                  <option value="Air India">Air India</option>
                  <option value="Vistara">Vistara</option>
                  <option value="SpiceJet">SpiceJet</option>
                </select>
              </div>

              {/* Stops */}
              <div>
                <label className="filter-label">Stops</label>
                <select value={selectedStops} onChange={(e) => setSelectedStops(e.target.value)} className="filter-select">
                  <option value="">All Stops</option>
                  <option value="0">Non-stop</option>
                  <option value="1">1 Stop</option>
                </select>
              </div>

              {/* Departure Time */}
              <div>
                <label className="filter-label">Departure Time</label>
                <select value={depTimeRange} onChange={(e) => setDepTimeRange(e.target.value)} className="filter-select">
                  <option value="">Any Time</option>
                  <option value="morning">Morning (6 AM - 12 PM)</option>
                  <option value="afternoon">Afternoon (12 PM - 5 PM)</option>
                  <option value="evening">Evening (5 PM - 9 PM)</option>
                  <option value="night">Night (9 PM - 6 AM)</option>
                </select>
              </div>
            </div>

            {/* Flights List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {flights.length === 0 ? (
                <div className="glass-card flex-center" style={{ padding: '60px', flexDirection: 'column', gap: '12px' }}>
                  <Plane size={36} style={{ color: 'var(--text-muted)' }} />
                  <h3 style={{ color: 'var(--text-secondary)' }}>No flights found</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Try adjusting your filters or search options.</p>
                </div>
              ) : (
                flights.map(flight => (
                  <div key={flight._id} className="glass-card flight-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px', alignItems: 'center' }}>
                    {/* Airline & Name */}
                    <div>
                      <h4 style={{ fontSize: '16px', color: 'var(--text-primary)' }}>{flight.airline}</h4>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{flight.flightNumber}</span>
                      <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>🧳 {flight.baggage}</span>
                    </div>

                    {/* Departure info */}
                    <div>
                      <span style={{ fontSize: '16px', fontWeight: 800 }}>{formatTime(flight.departureTime)}</span>
                      <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)' }}>{flight.from.split(' ').slice(-1)[0]}</span>
                    </div>

                    {/* Stops & Duration */}
                    <div style={{ textAlign: 'center' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>{flight.duration}</span>
                      <div style={{ width: '80px', height: '2px', backgroundColor: 'var(--border-color)', margin: '4px auto', position: 'relative' }}>
                        <div style={{ position: 'absolute', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--primary)', top: '-2px', left: flight.stops > 0 ? '50%' : '100%', transform: 'translateX(-50%)' }} />
                      </div>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{flight.stops === 0 ? 'Non-stop' : `${flight.stops} Stop`}</span>
                      <span style={{ display: 'block', fontSize: '11px', color: 'var(--accent)', fontWeight: 700, marginTop: '4px' }}>{flight.availableSeats} Seats Left</span>
                    </div>

                    {/* Arrival info */}
                    <div>
                      <span style={{ fontSize: '16px', fontWeight: 800 }}>{formatTime(flight.arrivalTime)}</span>
                      <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)' }}>{flight.to.split(' ').slice(-1)[0]}</span>
                    </div>

                    {/* Price & Action */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'end', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Per passenger</span>
                        <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)' }}>₹{flight.price}</span>
                      </div>
                      <button
                        onClick={() => { setSelectedFlight(flight); proceedToPassengerDetails(); }}
                        style={{
                          padding: '10px 20px',
                          backgroundColor: 'var(--primary)',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer'
                        }}
                      >
                        Select
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      )}

      {/* ==================== 2. PASSENGER DETAILS FORM STEP ==================== */}
      {bookingStep === 'details' && selectedFlight && (
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <button onClick={() => setBookingStep('results')} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', marginBottom: '20px' }}>
            <ArrowLeft size={16} /> Back to results
          </button>

          <div className="glass-card" style={{ padding: '32px' }}>
            <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-heading)', marginBottom: '24px' }}>Passenger Information</h2>
            
            <form onSubmit={(e) => { e.preventDefault(); proceedToSeatSelection(); }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {passengerDetails.map((passenger, index) => (
                <div key={index} style={{ borderBottom: index < passengers - 1 ? '1px solid var(--border-color)' : 'none', paddingBottom: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h4 style={{ fontSize: '14px', color: 'var(--primary)', fontWeight: 700 }}>Passenger #{index + 1}</h4>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                    {/* Name */}
                    <div>
                      <label className="form-label">Full Name</label>
                      <input
                        type="text"
                        required
                        value={passenger.name}
                        placeholder="As in passport/ID"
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
                        max={120}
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
                textAlign: 'center',
                boxShadow: '0 6px 16px rgba(79, 70, 229, 0.25)'
              }}>
                Choose Seat(s) &rarr;
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 3. SEAT SELECTION LAYOUT STEP ==================== */}
      {bookingStep === 'seat_select' && selectedFlight && (
        <div style={{ maxWidth: '700px', margin: '0 auto' }}>
          <button onClick={() => setBookingStep('details')} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', marginBottom: '20px' }}>
            <ArrowLeft size={16} /> Back to passengers
          </button>

          <div className="glass-card" style={{ padding: '32px', display: 'flex', gap: '40px', flexWrap: 'wrap', justifyContent: 'center' }}>
            
            {/* Interactive Flight Seats layout */}
            <div>
              <h3 style={{ fontSize: '18px', textAlign: 'center', marginBottom: '24px' }}>Flight Cabin Seat Map</h3>
              
              {/* Interactive grid */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '16px', fontSize: '12px', fontWeight: 600, marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '16px', height: '16px', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }} />
                    Available ({selectedFlight.seatMap.filter(s => !s.isBooked && !selectedSeats.includes(s.seatId)).length})
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '16px', height: '16px', borderRadius: '4px', backgroundColor: 'var(--primary)' }} />
                    Selected ({selectedSeats.length})
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '16px', height: '16px', borderRadius: '4px', backgroundColor: 'var(--bg-tertiary)' }} />
                    Booked ({selectedFlight.seatMap.filter(s => s.isBooked).length})
                  </div>
                </div>

                <div className="glass-card" style={{ padding: '24px', borderRadius: '16px', minWidth: '280px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Rows mapping from flight.seatMap */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 40px)', gap: '10px', justifyContent: 'center' }}>
                    {selectedFlight.seatMap.map((seat, index) => {
                      const isBooked = seat.isBooked;
                      const isSelected = selectedSeats.includes(seat.seatId);
                      return (
                        <button
                          key={index}
                          type="button"
                          disabled={isBooked}
                          onClick={() => handleSeatToggle(seat.seatId)}
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '8px',
                            border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                            backgroundColor: isBooked ? 'var(--bg-tertiary)' : isSelected ? 'var(--primary)' : 'var(--bg-secondary)',
                            color: isBooked ? 'var(--text-muted)' : isSelected ? '#FFFFFF' : 'var(--text-primary)',
                            opacity: isBooked ? 0.4 : 1,
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: isBooked ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'column'
                          }}
                        >
                          <Armchair size={12} style={{ color: isBooked ? 'var(--text-muted)' : isSelected ? '#FFFFFF' : 'var(--primary)' }} />
                          {seat.seatId}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Selection info sidebar */}
            <div style={{ minWidth: '220px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '12px 0' }}>
              <div>
                <h4 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Seating Details</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                  <p><strong>Passengers:</strong> {passengers}</p>
                  <p><strong>Selected Seats:</strong> {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}</p>
                  <p><strong>Total Fare:</strong> <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)' }}>₹{selectedFlight.price * passengers}</span></p>
                </div>
              </div>

              <button onClick={proceedToPayment} style={{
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
                Confirm Seats & Pay
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==================== 4. PAYMENT REVIEW STEP ==================== */}
      {bookingStep === 'payment' && createdBooking && (
        <div style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
            <span style={{ color: 'var(--primary)', display: 'inline-flex', padding: '16px', backgroundColor: 'var(--primary-light)', borderRadius: '50%', marginBottom: '20px' }}>
              <ShieldCheck size={36} />
            </span>
            <h2 style={{ fontSize: '24px', fontFamily: 'var(--font-heading)', marginBottom: '8px' }}>Review & Payment</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>Secure checkout checkout page</p>

            <div className="glass-container" style={{ textAlign: 'left', padding: '20px', borderRadius: '16px', marginBottom: '24px', border: '1px solid var(--border-color)', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>PNR Reference:</span>
                <strong>{createdBooking.bookingId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Flight Carrier:</span>
                <strong>{createdBooking.travelDetails.carrier}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Route:</span>
                <strong>{createdBooking.travelDetails.from.split(' ').slice(-1)[0]} &rarr; {createdBooking.travelDetails.to.split(' ').slice(-1)[0]}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Seat(s):</span>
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

      {/* ==================== 5. SUCCESS CONFIRMATION STEP ==================== */}
      {bookingStep === 'success' && createdBooking && (
        <div style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
            <span style={{ color: 'var(--success)', display: 'inline-flex', padding: '16px', backgroundColor: 'var(--success-light)', borderRadius: '50%', marginBottom: '20px' }}>
              <Ticket size={36} />
            </span>
            <h2 style={{ fontSize: '26px', fontFamily: 'var(--font-heading)', color: 'var(--success)', marginBottom: '8px' }}>Booking Confirmed!</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>Your flight e-ticket has been generated successfully.</p>

            <div className="glass-container" style={{ textAlign: 'left', padding: '20px', borderRadius: '16px', marginBottom: '24px', border: '1px solid var(--border-color)', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Booking ID / PNR:</span>
                <strong>{createdBooking.bookingId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Flight Carrier:</span>
                <strong>{createdBooking.travelDetails.carrier}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Seat Numbers:</span>
                <strong>{createdBooking.seatDetails.join(', ')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Total amount:</span>
                <strong>₹{createdBooking.totalAmount}</strong>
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
                <Download size={16} /> Download Ticket PDF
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

      {/* Local filters styles */}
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
        .flight-card {
          padding: 20px 24px !important;
          transition: all 0.2s;
        }
        .flight-card:hover {
          transform: translateY(-2px);
          border-color: var(--primary);
        }
        @media (max-width: 768px) {
          .flight-grid-layout {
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
export default Flights;
