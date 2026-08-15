import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { loadRazorpayScript } from '../services/razorpay';
import Loader from '../components/Common/Loader';
import Toast from '../components/Common/Toast';
import { Hotel, Calendar, User, ArrowRight, ShieldCheck, Ticket, Download, ArrowLeft, Star, Heart, MapPin, Coffee, Check, Landmark } from 'lucide-react';

export const Hotels = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Search parameters
  const locationParam = searchParams.get('location') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const guests = parseInt(searchParams.get('guests') || '1');
  const rooms = parseInt(searchParams.get('rooms') || '1');

  // Calculated stay duration
  const [stayNights, setStayNights] = useState(1);

  // States
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState(null);

  // Filter States
  const [sortBy, setSortBy] = useState('rating');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  // Flow step state: results -> details -> guest_info -> review -> payment -> success
  const [bookingStep, setBookingStep] = useState('results');
  const [guestDetails, setGuestDetails] = useState(
    Array(guests).fill(0).map(() => ({ name: '', age: '', gender: 'Male' }))
  );
  const [createdBooking, setCreatedBooking] = useState(null);

  // UI Toast states
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
  };

  // Calculate nights of stay
  useEffect(() => {
    if (checkIn && checkOut) {
      const d1 = new Date(checkIn);
      const d2 = new Date(checkOut);
      const diffTime = Math.abs(d2 - d1);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setStayNights(diffDays || 1);
    }
  }, [checkIn, checkOut]);

  // Fetch hotels
  const fetchHotels = useCallback(async () => {
    setLoading(true);
    try {
      let query = `/hotels/search?location=${encodeURIComponent(locationParam)}&sortBy=${sortBy}`;
      if (minPrice) query += `&minPrice=${minPrice}`;
      if (maxPrice) query += `&maxPrice=${maxPrice}`;
      if (ratingFilter) query += `&rating=${ratingFilter}`;
      if (selectedAmenities.length > 0) query += `&amenities=${selectedAmenities.join(',')}`;

      const res = await api.get(query);
      if (res.success) {
        setHotels(res.data);
      }
    } catch (err) {
      showToast('Error searching hotels', 'error');
    } finally {
      setLoading(false);
    }
  }, [locationParam, sortBy, minPrice, maxPrice, ratingFilter, selectedAmenities]);

  useEffect(() => {
    if (locationParam) {
      fetchHotels();
    } else {
      setLoading(false);
    }
  }, [fetchHotels, locationParam]);

  // Toggle Amenity filters
  const handleAmenityToggle = (amenityName) => {
    setSelectedAmenities(prev => {
      if (prev.includes(amenityName)) {
        return prev.filter(a => a !== amenityName);
      } else {
        return [...prev, amenityName];
      }
    });
  };

  const handleGuestChange = (index, field, value) => {
    setGuestDetails(prev =>
      prev.map((g, idx) => (idx === index ? { ...g, [field]: value } : g))
    );
  };

  const proceedToGuestInfo = (room) => {
    if (!user) {
      showToast('Please login to continue booking', 'error');
      navigate('/login');
      return;
    }
    setSelectedRoom(room);
    setBookingStep('guest_info');
  };

  const proceedToBookingReview = () => {
    const isInvalid = guestDetails.some(g => !g.name || !g.age);
    if (isInvalid) {
      showToast('Please fill in name and age for all guests', 'error');
      return;
    }
    setBookingStep('review');
  };

  const proceedToPaymentOrder = async () => {
    setLoading(true);
    try {
      const totalAmount = selectedRoom.pricePerNight * stayNights * rooms;

      // Create PENDING booking in MongoDB
      const res = await api.post('/bookings', {
        bookingType: 'HOTEL',
        itemId: selectedHotel._id,
        guestDetails: guestDetails,
        hotelDetails: {
          roomType: selectedRoom.name,
          checkIn: new Date(checkIn),
          checkOut: new Date(checkOut),
          rooms: rooms,
          guests: guests
        },
        totalAmount: totalAmount,
        travelDetails: {
          carrier: selectedHotel.name, // using carrier field for Hotel Name
          from: selectedHotel.location, // using from field for Address
          departureTime: new Date(checkIn),
          arrivalTime: new Date(checkOut)
        }
      });

      if (res.success) {
        setCreatedBooking(res.data);
        setBookingStep('payment');
        showToast('Reservation order generated. Ready for payment.', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Failed to generate hotel reservation', 'error');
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
              showToast('Payment successful! Voucher generated.', 'success');
            }
          } catch (verifyErr) {
            showToast('Verification failed', 'error');
          } finally {
            setLoading(false);
          }
        }, 1500);
        return;
      }

      // Live Test Checkout popup
      const options = {
        key: orderRes.key || 'rzp_test_mockKeyId123',
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'TravelEase',
        description: `Hotel Voucher PNR: ${createdBooking.bookingId}`,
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
              showToast('Voucher generated successfully!', 'success');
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
          color: '#059669'
        }
      };

      const rzp1 = new window.Razorpay(options);
      rzp1.open();
    } catch (err) {
      showToast(err.message || 'Payment checkout failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const downloadVoucher = () => {
    if (!createdBooking) return;
    window.open(`http://localhost:5000/api/bookings/${createdBooking._id}/ticket?Authorization=Bearer ${localStorage.getItem('token')}`, '_blank');
    showToast('Hotel voucher PDF download started!', 'success');
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading && bookingStep === 'results') return <Loader />;

  return (
    <div style={{ maxWidth: '1280px', margin: '40px auto', padding: '0 24px', minHeight: '80vh' }}>
      {loading && <Loader fullPage={true} />}

      {/* ==================== 1. HOTELS RESULTS LIST STEP ==================== */}
      {bookingStep === 'results' && (
        <div>
          {/* Header Search Info */}
          <div className="glass-card" style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, color: 'var(--primary)' }}>Hotel Search Results</span>
              <h2 style={{ fontSize: '24px', fontFamily: 'var(--font-heading)', marginTop: '4px' }}>
                Hotels in {locationParam}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', display: 'flex', gap: '12px', marginTop: '6px' }}>
                <span>📅 {formatDate(checkIn)} &rarr; {formatDate(checkOut)} ({stayNights} Night(s))</span>
                <span>👤 {guests} Guest(s)</span>
                <span>🏢 {rooms} Room(s)</span>
              </p>
            </div>
            <button onClick={() => navigate('/')} style={{ padding: '8px 16px', border: '1px solid var(--border-color)', borderRadius: '10px', backgroundColor: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}>
              Modify Search
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '32px' }} className="hotel-grid-layout">
            
            {/* Sidebar Filters */}
            <div className="glass-card" style={{ height: 'fit-content', padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <h3 style={{ fontSize: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Filters & Sort</h3>
              
              {/* Sort By */}
              <div>
                <label className="filter-label">Sort by</label>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="filter-select">
                  <option value="rating">Rating (Highest)</option>
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                </select>
              </div>

              {/* Price range */}
              <div>
                <label className="filter-label">Price per night</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input type="number" placeholder="Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '12px', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }} />
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>-</span>
                  <input type="number" placeholder="Max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '12px', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }} />
                </div>
              </div>

              {/* Rating */}
              <div>
                <label className="filter-label">Minimum Rating</label>
                <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className="filter-select">
                  <option value="">All Ratings</option>
                  <option value="4.5">Excellent (4.5+ ★)</option>
                  <option value="4.0">Very Good (4.0+ ★)</option>
                  <option value="3.5">Good (3.5+ ★)</option>
                </select>
              </div>

              {/* Amenities */}
              <div>
                <label className="filter-label">Amenities</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px', fontWeight: 600 }}>
                  {['Free WiFi', 'Pool', 'Spa', 'Gym', 'Bar', 'Beachfront'].map(amenity => (
                    <label key={amenity} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={selectedAmenities.includes(amenity)} onChange={() => handleAmenityToggle(amenity)} />
                      {amenity}
                    </label>
                  ))}
                </div>
              </div>

              <button onClick={fetchHotels} style={{
                width: '100%',
                padding: '8px',
                backgroundColor: 'var(--primary-light)',
                color: 'var(--primary)',
                border: 'none',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer'
              }}>
                Apply Filters
              </button>
            </div>

            {/* Hotels list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {hotels.length === 0 ? (
                <div className="glass-card flex-center" style={{ padding: '60px', flexDirection: 'column', gap: '12px' }}>
                  <Hotel size={36} style={{ color: 'var(--text-muted)' }} />
                  <h3 style={{ color: 'var(--text-secondary)' }}>No hotels found</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Try adjusting your filters or search destination.</p>
                </div>
              ) : (
                hotels.map(hotel => {
                  const minPriceRoom = Math.min(...hotel.roomTypes.map(r => r.pricePerNight));
                  const totalPrice = minPriceRoom * stayNights * rooms;

                  return (
                    <div key={hotel._id} className="glass-card hotel-card" style={{ display: 'flex', padding: 0, overflow: 'hidden', flexWrap: 'wrap' }}>
                      {/* Left: Image */}
                      <div style={{ width: '260px', height: '220px', overflow: 'hidden', flexShrink: 0 }}>
                        <img src={hotel.images[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80'} alt={hotel.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>

                      {/* Middle: Info */}
                      <div style={{ flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: '280px' }}>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ fontSize: '18px', color: 'var(--text-primary)' }}>{hotel.name}</h3>
                            <span className="flex-center" style={{ gap: '4px', fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                              <Star size={14} fill="var(--accent)" color="var(--accent)" /> {hotel.rating}
                            </span>
                          </div>
                          
                          <p style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '2px', marginTop: '4px' }}>
                            <MapPin size={12} /> {hotel.location}
                          </p>

                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '12px' }}>
                            {hotel.amenities.slice(0, 4).map(am => (
                              <span key={am} style={{ fontSize: '10px', backgroundColor: 'var(--bg-tertiary)', padding: '4px 10px', borderRadius: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>{am}</span>
                            ))}
                          </div>
                        </div>

                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                          ✔ Breakfast Included: {hotel.breakfastIncluded ? 'Yes' : 'No'} | ✔ Cancellation: Free
                        </div>
                      </div>

                      {/* Right: Booking price action */}
                      <div style={{
                        width: '200px',
                        padding: '24px',
                        backgroundColor: 'var(--bg-tertiary)',
                        borderLeft: '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        alignItems: 'end',
                        flexShrink: 0
                      }}>
                        <div>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', textAlign: 'right' }}>Per night from</span>
                          <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', display: 'block', textAlign: 'right' }}>₹{minPriceRoom}</span>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textAlign: 'right', marginTop: '4px' }}>Total (taxes incl.):<br /><strong>₹{totalPrice}</strong></span>
                        </div>

                        <button onClick={() => { setSelectedHotel(hotel); setBookingStep('details'); }} style={{
                          padding: '10px 16px',
                          backgroundColor: 'var(--primary)',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '12px',
                          cursor: 'pointer',
                          width: '100%',
                          textAlign: 'center'
                        }}>
                          View Details
                        </button>
                      </div>

                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>
      )}

      {/* ==================== 2. HOTEL DETAILS PAGE STEP ==================== */}
      {bookingStep === 'details' && selectedHotel && (
        <div>
          <button onClick={() => setBookingStep('results')} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', marginBottom: '24px' }}>
            <ArrowLeft size={16} /> Back to hotel list
          </button>

          {/* Image carousel / header grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', height: '320px', marginBottom: '32px' }} className="hotel-details-images">
            <div style={{ borderRadius: '16px', overflow: 'hidden', height: '100%' }}>
              <img src={selectedHotel.images[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80'} alt={selectedHotel.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}>
              <div style={{ borderRadius: '16px', overflow: 'hidden', flex: 1 }}>
                <img src={selectedHotel.images[1] || 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=400&q=80'} alt={selectedHotel.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ borderRadius: '16px', overflow: 'hidden', flex: 1, position: 'relative' }}>
                <img src={selectedHotel.images[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=400&q=80'} alt={selectedHotel.name} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.6)' }} />
                <span className="flex-center" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, color: '#FFFFFF', fontSize: '14px', fontWeight: 700 }}>
                  View All Images
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }} className="hotel-details-grid">
            
            {/* Left Column: Details & Room Selection */}
            <div>
              <div className="glass-card" style={{ padding: '24px', marginBottom: '32px' }}>
                <div className="flex-between">
                  <h2 style={{ fontSize: '24px', fontFamily: 'var(--font-heading)' }}>{selectedHotel.name}</h2>
                  <span className="flex-center" style={{ gap: '4px', fontSize: '15px', fontWeight: 700, color: 'var(--accent)' }}>
                    <Star size={16} fill="var(--accent)" color="var(--accent)" /> {selectedHotel.rating}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
                  <MapPin size={14} /> {selectedHotel.location}
                </p>

                <h4 style={{ fontSize: '15px', marginTop: '24px', marginBottom: '8px' }}>Description</h4>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>{selectedHotel.description}</p>

                <h4 style={{ fontSize: '15px', marginTop: '24px', marginBottom: '12px' }}>Hotel Amenities</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '12px' }}>
                  {selectedHotel.amenities.map(am => (
                    <span key={am} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      <Check size={14} style={{ color: 'var(--success)' }} /> {am}
                    </span>
                  ))}
                </div>
              </div>

              {/* Room Types Selection */}
              <h3 style={{ fontSize: '20px', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>Select Your Room</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {selectedHotel.roomTypes.map(room => (
                  <div key={room.name} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                      <h4 style={{ fontSize: '16px', color: 'var(--text-primary)' }}>{room.name}</h4>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>✔ {room.cancelPolicy}</p>
                      
                      <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                        {room.amenities.map(am => (
                          <span key={am} style={{ fontSize: '9px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>{am}</span>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>₹{room.pricePerNight}</span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>/ Night</span>
                      </div>
                      <button onClick={() => proceedToGuestInfo(room)} style={{
                        padding: '10px 20px',
                        backgroundColor: 'var(--primary)',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '10px',
                        fontWeight: 700,
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}>
                        Book Room
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Nearby attractions & summary */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              <div className="glass-card" style={{ padding: '20px' }}>
                <h4 style={{ fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
                  <Landmark size={18} /> Nearby Attractions
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px', fontWeight: 600 }}>
                  {selectedHotel.nearbyAttractions.map(att => (
                    <span key={att} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                      📍 {att}
                    </span>
                  ))}
                </div>
              </div>

              {/* Checkin checkout policies card */}
              <div className="glass-card" style={{ padding: '20px' }}>
                <h4 style={{ fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                  <Coffee size={18} /> Stay Policy
                </h4>
                <ul style={{ fontSize: '12px', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                  <li>Check-in: 14:00 (2:00 PM)</li>
                  <li>Check-out: 12:00 (12:00 PM)</li>
                  <li>Government photo ID is required for verification at check-in.</li>
                </ul>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ==================== 3. GUEST INFO STEP ==================== */}
      {bookingStep === 'guest_info' && selectedHotel && selectedRoom && (
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <button onClick={() => setBookingStep('details')} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', marginBottom: '20px' }}>
            <ArrowLeft size={16} /> Back to details
          </button>

          <div className="glass-card" style={{ padding: '32px' }}>
            <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-heading)', marginBottom: '24px' }}>Guest Information</h2>
            
            <form onSubmit={(e) => { e.preventDefault(); proceedToBookingReview(); }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {guestDetails.map((guest, index) => (
                <div key={index} style={{ borderBottom: index < guests - 1 ? '1px solid var(--border-color)' : 'none', paddingBottom: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h4 style={{ fontSize: '14px', color: 'var(--primary)', fontWeight: 700 }}>Guest #{index + 1}</h4>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                    {/* Name */}
                    <div>
                      <label className="form-label">Full Name</label>
                      <input
                        type="text"
                        required
                        value={guest.name}
                        placeholder="As in Photo ID"
                        onChange={(e) => handleGuestChange(index, 'name', e.target.value)}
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
                        value={guest.age}
                        placeholder="Age"
                        onChange={(e) => handleGuestChange(index, 'age', parseInt(e.target.value))}
                        className="form-input"
                      />
                    </div>

                    {/* Gender */}
                    <div>
                      <label className="form-label">Gender</label>
                      <select value={guest.gender} onChange={(e) => handleGuestChange(index, 'gender', e.target.value)} className="form-select">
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
                Review Booking &rarr;
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 4. REVIEW RESERVATION STEP ==================== */}
      {bookingStep === 'review' && selectedHotel && selectedRoom && (
        <div style={{ maxWidth: '540px', margin: '0 auto' }}>
          <button onClick={() => setBookingStep('guest_info')} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', marginBottom: '20px' }}>
            <ArrowLeft size={16} /> Back to guest details
          </button>

          <div className="glass-card" style={{ padding: '32px' }}>
            <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-heading)', marginBottom: '16px' }}>Review Booking Summary</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Please double-check your check-in dates and details.</p>

            <div className="glass-container" style={{ padding: '20px', borderRadius: '16px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Hotel Name:</span><strong>{selectedHotel.name}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Room Selected:</span><strong>{selectedRoom.name}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Rooms Count:</span><strong>{rooms} Room(s)</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Duration:</span><strong>{stayNights} Night(s)</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Check-in:</span><strong>{formatDate(checkIn)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Check-out:</span><strong>{formatDate(checkOut)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border-color)', paddingTop: '12px', marginTop: '12px' }}>
                <span style={{ fontWeight: 700 }}>Total Price:</span>
                <strong style={{ fontSize: '18px', color: '#059669' }}>₹{selectedRoom.pricePerNight * stayNights * rooms}</strong>
              </div>
            </div>

            <button onClick={proceedToPaymentOrder} style={{
              width: '100%',
              padding: '12px',
              backgroundColor: '#059669',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 'var(--btn-radius)',
              fontSize: '15px',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'center',
              boxShadow: '0 6px 16px rgba(5, 150, 105, 0.25)'
            }}>
              Proceed to Payment
            </button>
          </div>
        </div>
      )}

      {/* ==================== 5. SECURE CHECKOUT PAGE STEP ==================== */}
      {bookingStep === 'payment' && createdBooking && (
        <div style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
            <span style={{ color: '#059669', display: 'inline-flex', padding: '16px', backgroundColor: 'var(--success-light)', borderRadius: '50%', marginBottom: '20px' }}>
              <ShieldCheck size={36} />
            </span>
            <h2 style={{ fontSize: '24px', fontFamily: 'var(--font-heading)', marginBottom: '8px' }}>Hotel Checkout</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>Secure checkout page</p>

            <div className="glass-container" style={{ textAlign: 'left', padding: '20px', borderRadius: '16px', marginBottom: '24px', border: '1px solid var(--border-color)', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Booking ID:</span>
                <strong>{createdBooking.bookingId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Hotel Stay:</span>
                <strong>{createdBooking.travelDetails.carrier}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Room Type:</span>
                <strong>{createdBooking.hotelDetails.roomType}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border-color)', paddingTop: '10px', marginTop: '10px' }}>
                <span style={{ fontWeight: 700 }}>Total amount:</span>
                <strong style={{ fontSize: '16px', color: '#059669' }}>₹{createdBooking.totalAmount}</strong>
              </div>
            </div>

            <button onClick={handlePaymentCheckout} style={{
              width: '100%',
              padding: '12px',
              backgroundColor: '#059669',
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

      {/* ==================== 6. SUCCESS RESERVATION CONFIRMED STEP ==================== */}
      {bookingStep === 'success' && createdBooking && (
        <div style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
            <span style={{ color: 'var(--success)', display: 'inline-flex', padding: '16px', backgroundColor: 'var(--success-light)', borderRadius: '50%', marginBottom: '20px' }}>
              <Ticket size={36} />
            </span>
            <h2 style={{ fontSize: '26px', fontFamily: 'var(--font-heading)', color: 'var(--success)', marginBottom: '8px' }}>Reservation Confirmed!</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>Your hotel booking voucher is ready for download.</p>

            <div className="glass-container" style={{ textAlign: 'left', padding: '20px', borderRadius: '16px', marginBottom: '24px', border: '1px solid var(--border-color)', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Booking ID:</span>
                <strong>{createdBooking.bookingId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Hotel:</span>
                <strong>{createdBooking.travelDetails.carrier}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Room Type:</span>
                <strong>{createdBooking.hotelDetails.roomType}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Check-in:</span>
                <strong>{formatDate(createdBooking.hotelDetails.checkIn)}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={downloadVoucher} style={{
                flex: 1,
                padding: '12px',
                backgroundColor: '#059669',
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
                <Download size={16} /> Download Voucher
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
        .hotel-card {
          transition: all 0.2s;
        }
        .hotel-card:hover {
          transform: translateY(-2px);
          border-color: var(--primary);
        }
        @media (max-width: 768px) {
          .hotel-grid-layout, .hotel-details-images, .hotel-details-grid {
            grid-template-columns: 1fr !important;
            height: auto !important;
          }
        }
      `}</style>

      {toastMessage && (
        <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
};
export default Hotels;
