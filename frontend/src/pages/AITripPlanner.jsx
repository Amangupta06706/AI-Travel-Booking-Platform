import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Common/Loader';
import Toast from '../components/Common/Toast';
import { Sparkles, Calendar, Compass, Star, MapPin, Download, Send, Globe, DollarSign } from 'lucide-react';

export const AITripPlanner = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  // Form states
  const [destination, setDestination] = useState(searchParams.get('destination') || 'Goa');
  const [budget, setBudget] = useState('15000');
  const [days, setDays] = useState('3');
  const [startDate, setStartDate] = useState(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]); // Tomorrow
  const [travelers, setTravelers] = useState('1');
  const [preferences, setPreferences] = useState('Budget');

  // Generated Plan State
  const [tripPlan, setTripPlan] = useState(null);
  const [loading, setLoading] = useState(false);

  // UI Toast states
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
  };

  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    if (!destination || !days || !budget) {
      showToast('Please fill in destination, budget, and days count', 'error');
      return;
    }

    if (!user) {
      showToast('Please login to create an AI trip plan', 'error');
      return;
    }

    setLoading(true);
    setTripPlan(null);

    try {
      const res = await api.post('/ai/trip-plan', {
        destination,
        budget: parseInt(budget),
        days: parseInt(days),
        startDate,
        travelers: parseInt(travelers),
        preferences
      });

      if (res.success) {
        setTripPlan(res.data);
        showToast('AI Itinerary generated successfully!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Error generating AI itinerary', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1280px', margin: '40px auto', padding: '0 24px', minHeight: '80vh' }}>
      
      {/* Page header */}
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: 'var(--primary-light)',
          color: 'var(--primary)',
          padding: '6px 16px',
          borderRadius: '20px',
          fontSize: '13px',
          fontWeight: 700,
          marginBottom: '16px'
        }}>
          <Sparkles size={14} /> TravelEase AI Engine
        </span>
        <h1 style={{ fontSize: '36px', fontFamily: 'var(--font-heading)', fontWeight: 800 }}>AI Trip Planner</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '15px', maxWidth: '500px', margin: '6px auto 0' }}>
          Instantly generate a complete dynamic itinerary with recommended transits, hotel stays, and daily sightseeing schedules.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }} className="trip-planner-layout">
        
        {/* Left Column: Input Form */}
        <div style={{ height: 'fit-content' }}>
          <form onSubmit={handleGeneratePlan} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Configure Your Trip</h3>
            
            {/* Destination */}
            <div>
              <label className="form-label">Destination</label>
              <select value={destination} onChange={(e) => setDestination(e.target.value)} className="form-select">
                <option value="Goa">Goa</option>
                <option value="Jaipur">Jaipur</option>
                <option value="Delhi">Delhi</option>
                <option value="Mumbai">Mumbai</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {/* Budget Limit */}
              <div>
                <label className="form-label">Budget (INR)</label>
                <input type="number" min={2000} value={budget} onChange={(e) => setBudget(e.target.value)} className="form-input" />
              </div>

              {/* Number of Days */}
              <div>
                <label className="form-label">Days (1 - 10)</label>
                <input type="number" min={1} max={10} value={days} onChange={(e) => setDays(e.target.value)} className="form-input" />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {/* Start Date */}
              <div>
                <label className="form-label">Start Date</label>
                <input type="date" value={startDate} min={new Date().toISOString().split('T')[0]} onChange={(e) => setStartDate(e.target.value)} className="form-input" />
              </div>

              {/* Travelers */}
              <div>
                <label className="form-label">Travelers</label>
                <input type="number" min={1} max={10} value={travelers} onChange={(e) => setTravelers(e.target.value)} className="form-input" />
              </div>
            </div>

            {/* Travel Preferences */}
            <div>
              <label className="form-label">Travel Style</label>
              <select value={preferences} onChange={(e) => setPreferences(e.target.value)} className="form-select">
                <option value="Budget">Budget Friendly</option>
                <option value="Moderate">Moderate / Balanced</option>
                <option value="Luxury">Luxury Level</option>
                <option value="Adventure">Adventure & Sports</option>
                <option value="Family">Family Friendly</option>
                <option value="Solo">Solo Explorer</option>
              </select>
            </div>

            <button type="submit" disabled={loading} style={{
              width: '100%',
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
              gap: '6px',
              boxShadow: '0 6px 16px rgba(79, 70, 229, 0.25)',
              marginTop: '12px'
            }}>
              <Sparkles size={16} fill="#FFFFFF" /> {loading ? 'Generating Plan...' : 'Generate Itinerary'}
            </button>
          </form>
        </div>

        {/* Right Column: Display Generated Plan Itinerary */}
        <div>
          {loading && <Loader />}

          {!loading && !tripPlan && (
            <div className="glass-card flex-center" style={{ padding: '80px', flexDirection: 'column', gap: '16px', textAlign: 'center' }}>
              <Globe size={48} style={{ color: 'var(--text-muted)' }} />
              <h3 style={{ color: 'var(--text-secondary)' }}>No Itinerary Generated Yet</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', maxWidth: '320px' }}>
                Fill in your destination details on the left and let TravelEase plan your daily schedules.
              </p>
            </div>
          )}

          {/* Generated Plan Content */}
          {!loading && tripPlan && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              {/* Cost & Transit Recommendations Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="trip-planner-widgets">
                {/* Total Cost card */}
                <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                    <DollarSign size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Estimated Cost</span>
                    <h3 style={{ fontSize: '20px', color: 'var(--text-primary)' }}>₹{tripPlan.totalEstimatedCost}</h3>
                    <span style={{ fontSize: '10px', color: 'var(--success)', fontWeight: 700 }}>✔ {tripPlan.budgetStatus}</span>
                  </div>
                </div>

                {/* Transit recommendation */}
                <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)' }}>
                    <Compass size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Accomodation Tip</span>
                    <h4 style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 700, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '180px' }}>
                      {tripPlan.recommendedTravel.hotel}
                    </h4>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Matched to budget criteria</span>
                  </div>
                </div>
              </div>

              {/* Transit links shortcuts */}
              <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 700 }}>Ready to lock in these recommendations?</h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Book recommended flights and hotels immediately on our live search pages.</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => navigate(`/flights?from=Delhi (DEL)&to=${destination}&departureDate=${startDate}&passengers=${travelers}&classType=Economy`)} style={{ padding: '8px 16px', backgroundColor: 'var(--primary)', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                    Book Flights
                  </button>
                  <button onClick={() => navigate(`/hotels?location=${destination}&checkIn=${startDate}&checkOut=${new Date(new Date(startDate).getTime() + Number(days) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}&guests=${travelers}`)} style={{ padding: '8px 16px', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', backgroundColor: 'var(--bg-secondary)' }}>
                    Book Hotel
                  </button>
                </div>
              </div>

              {/* Itinerary Daily Schedule list */}
              <div>
                <h3 style={{ fontSize: '20px', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>Day-by-Day Activity Itinerary</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {tripPlan.itinerary.map(day => (
                    <div key={day.day} className="glass-card" style={{ padding: '24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', marginBottom: '16px' }}>
                        <h4 style={{ fontSize: '16px', color: 'var(--primary)', fontWeight: 800 }}>Day {day.day}: {day.title}</h4>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>📅 Day {day.day} schedule</span>
                      </div>

                      {/* Activities */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                        {day.activities.map((act, aIdx) => (
                          <div key={aIdx} style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', gap: '16px', fontSize: '13px', borderBottom: aIdx < day.activities.length - 1 ? '1px dashed var(--border-color)' : 'none', paddingBottom: '8px' }}>
                            <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>{act.time}</span>
                            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{act.activity}</span>
                            <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>₹{act.cost}</span>
                          </div>
                        ))}
                      </div>

                      {/* Food recommendations */}
                      {day.foodRecommendations && day.foodRecommendations.length > 0 && (
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', backgroundColor: 'var(--bg-primary)', padding: '10px 16px', borderRadius: '10px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', flexShrink: 0 }}>🍔 Food Tips:</span>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{day.foodRecommendations.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Travel Tips Card */}
              <div className="glass-card" style={{ padding: '24px', backgroundColor: 'var(--bg-secondary)' }}>
                <h3 style={{ fontSize: '16px', marginBottom: '12px', color: 'var(--text-primary)' }}>💡 Travel Tips for {destination}</h3>
                <ul style={{ paddingLeft: '20px', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-secondary)' }}>
                  {tripPlan.travelTips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>

            </div>
          )}
        </div>

      </div>

      <style>{`
        .form-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          color: var(--text-secondary);
          margin-bottom: 6px;
          text-transform: uppercase;
        }
        .form-input, .form-select {
          width: 100%;
          padding: 10px 14px;
          background-color: var(--bg-primary);
          border: 1px solid var(--border-color);
          border-radius: var(--btn-radius);
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 600;
        }
        @media (max-width: 768px) {
          .trip-planner-layout, .trip-planner-widgets {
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
export default AITripPlanner;
