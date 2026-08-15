import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, Hotel, Bus, Search, Calendar, User, ArrowLeftRight } from 'lucide-react';

export const UnifiedSearch = ({ initialTab = 'flights' }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(initialTab);

  // Form states
  // 1. Flights
  const [flightFrom, setFlightFrom] = useState('');
  const [flightTo, setFlightTo] = useState('');
  const [flightDepDate, setFlightDepDate] = useState('');
  const [flightRetDate, setFlightRetDate] = useState('');
  const [flightClass, setFlightClass] = useState('Economy');
  const [flightPass, setFlightPass] = useState(1);
  const [tripType, setTripType] = useState('oneway'); // oneway or roundtrip

  // 2. Hotels
  const [hotelLocation, setHotelLocation] = useState('');
  const [hotelCheckIn, setHotelCheckIn] = useState('');
  const [hotelCheckOut, setHotelCheckOut] = useState('');
  const [hotelGuests, setHotelGuests] = useState(1);
  const [hotelRooms, setHotelRooms] = useState(1);

  // 3. Buses
  const [busFrom, setBusFrom] = useState('');
  const [busTo, setBusTo] = useState('');
  const [busDepDate, setBusDepDate] = useState('');
  const [busPass, setBusPass] = useState(1);

  // Handle Search submissions
  const handleFlightSearch = (e) => {
    e.preventDefault();
    if (!flightFrom || !flightTo || !flightDepDate) {
      alert('Please fill in source, destination, and departure date');
      return;
    }
    let query = `?from=${encodeURIComponent(flightFrom)}&to=${encodeURIComponent(flightTo)}&departureDate=${flightDepDate}&classType=${flightClass}&passengers=${flightPass}&tripType=${tripType}`;
    if (tripType === 'roundtrip' && flightRetDate) {
      query += `&returnDate=${flightRetDate}`;
    }
    navigate(`/flights${query}`);
  };

  const handleHotelSearch = (e) => {
    e.preventDefault();
    if (!hotelLocation || !hotelCheckIn || !hotelCheckOut) {
      alert('Please fill in location, check-in, and check-out dates');
      return;
    }
    const query = `?location=${encodeURIComponent(hotelLocation)}&checkIn=${hotelCheckIn}&checkOut=${hotelCheckOut}&guests=${hotelGuests}&rooms=${hotelRooms}`;
    navigate(`/hotels${query}`);
  };

  const handleBusSearch = (e) => {
    e.preventDefault();
    if (!busFrom || !busTo || !busDepDate) {
      alert('Please fill in boarding point, dropping point, and travel date');
      return;
    }
    const query = `?from=${encodeURIComponent(busFrom)}&to=${encodeURIComponent(busTo)}&departureDate=${busDepDate}&passengers=${busPass}`;
    navigate(`/buses${query}`);
  };

  // Autocomplete helpers (Pre-seeded city shortcuts for simplicity)
  const popularCities = ['Delhi', 'Mumbai', 'Bangalore', 'Goa', 'Jaipur', 'Pune', 'Agra'];

  return (
    <div className="glass-card" style={{
      width: '100%',
      maxWidth: '1000px',
      margin: '0 auto',
      padding: '32px',
      boxShadow: '0 20px 50px rgba(0,0,0,0.1)'
    }}>
      {/* Search Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', marginBottom: '24px', gap: '8px' }}>
        <button
          onClick={() => setActiveTab('flights')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'flights' ? '3px solid var(--primary)' : '3px solid transparent',
            color: activeTab === 'flights' ? 'var(--primary)' : 'var(--text-secondary)',
            fontWeight: 700,
            fontSize: '15px',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <Plane size={18} /> Flights
        </button>
        <button
          onClick={() => setActiveTab('hotels')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'hotels' ? '3px solid var(--primary)' : '3px solid transparent',
            color: activeTab === 'hotels' ? 'var(--primary)' : 'var(--text-secondary)',
            fontWeight: 700,
            fontSize: '15px',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <Hotel size={18} /> Hotels
        </button>
        <button
          onClick={() => setActiveTab('buses')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'buses' ? '3px solid var(--primary)' : '3px solid transparent',
            color: activeTab === 'buses' ? 'var(--primary)' : 'var(--text-secondary)',
            fontWeight: 700,
            fontSize: '15px',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <Bus size={18} /> Buses
        </button>
      </div>

      {/* Tab Panels */}
      {/* 1. FLIGHTS PANEL */}
      {activeTab === 'flights' && (
        <form onSubmit={handleFlightSearch}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input type="radio" checked={tripType === 'oneway'} onChange={() => setTripType('oneway')} />
              One-way
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input type="radio" checked={tripType === 'roundtrip'} onChange={() => setTripType('roundtrip')} />
              Round-trip
            </label>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '16px',
            alignItems: 'end'
          }}>
            {/* From */}
            <div>
              <label className="form-label">From</label>
              <select value={flightFrom} onChange={(e) => setFlightFrom(e.target.value)} className="form-select">
                <option value="">Select Origin</option>
                <option value="Delhi (DEL)">Delhi (DEL)</option>
                <option value="Mumbai (BOM)">Mumbai (BOM)</option>
                <option value="Bangalore (BLR)">Bangalore (BLR)</option>
                <option value="Goa (GOI)">Goa (GOI)</option>
              </select>
            </div>

            {/* Swap Button Icon */}
            <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: '10px' }} className="swap-btn-container">
              <button type="button" onClick={() => { const temp = flightFrom; setFlightFrom(flightTo); setFlightTo(temp); }} style={{
                background: 'var(--primary-light)',
                border: 'none',
                color: 'var(--primary)',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <ArrowLeftRight size={16} />
              </button>
            </div>

            {/* To */}
            <div>
              <label className="form-label">To</label>
              <select value={flightTo} onChange={(e) => setFlightTo(e.target.value)} className="form-select">
                <option value="">Select Destination</option>
                <option value="Delhi (DEL)">Delhi (DEL)</option>
                <option value="Mumbai (BOM)">Mumbai (BOM)</option>
                <option value="Bangalore (BLR)">Bangalore (BLR)</option>
                <option value="Goa (GOI)">Goa (GOI)</option>
              </select>
            </div>

            {/* Departure Date */}
            <div>
              <label className="form-label">Departure</label>
              <input type="date" value={flightDepDate} min={new Date().toISOString().split('T')[0]} onChange={(e) => setFlightDepDate(e.target.value)} className="form-input" />
            </div>

            {/* Return Date */}
            {tripType === 'roundtrip' && (
              <div>
                <label className="form-label">Return</label>
                <input type="date" value={flightRetDate} min={flightDepDate || new Date().toISOString().split('T')[0]} onChange={(e) => setFlightRetDate(e.target.value)} className="form-input" />
              </div>
            )}

            {/* Class */}
            <div>
              <label className="form-label">Class</label>
              <select value={flightClass} onChange={(e) => setFlightClass(e.target.value)} className="form-select">
                <option value="Economy">Economy</option>
                <option value="Business">Business</option>
              </select>
            </div>

            {/* Passengers */}
            <div>
              <label className="form-label">Passengers</label>
              <input type="number" min={1} max={10} value={flightPass} onChange={(e) => setFlightPass(parseInt(e.target.value))} className="form-input" />
            </div>

            {/* Search Button */}
            <div style={{ gridColumn: 'span 1' }}>
              <button type="submit" className="search-btn flex-center">
                <Search size={18} style={{ marginRight: '6px' }} /> Search
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 2. HOTELS PANEL */}
      {activeTab === 'hotels' && (
        <form onSubmit={handleHotelSearch}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '16px',
            alignItems: 'end'
          }}>
            {/* City */}
            <div>
              <label className="form-label">Where to?</label>
              <select value={hotelLocation} onChange={(e) => setHotelLocation(e.target.value)} className="form-select">
                <option value="">Select City</option>
                <option value="Delhi">Delhi</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Jaipur">Jaipur</option>
                <option value="Goa">Goa</option>
              </select>
            </div>

            {/* Check-in */}
            <div>
              <label className="form-label">Check-in</label>
              <input type="date" value={hotelCheckIn} min={new Date().toISOString().split('T')[0]} onChange={(e) => setHotelCheckIn(e.target.value)} className="form-input" />
            </div>

            {/* Check-out */}
            <div>
              <label className="form-label">Check-out</label>
              <input type="date" value={hotelCheckOut} min={hotelCheckIn || new Date().toISOString().split('T')[0]} onChange={(e) => setHotelCheckOut(e.target.value)} className="form-input" />
            </div>

            {/* Guests */}
            <div>
              <label className="form-label">Guests</label>
              <input type="number" min={1} value={hotelGuests} onChange={(e) => setHotelGuests(parseInt(e.target.value))} className="form-input" />
            </div>

            {/* Rooms */}
            <div>
              <label className="form-label">Rooms</label>
              <input type="number" min={1} value={hotelRooms} onChange={(e) => setHotelRooms(parseInt(e.target.value))} className="form-input" />
            </div>

            {/* Search Button */}
            <div>
              <button type="submit" className="search-btn flex-center">
                <Search size={18} style={{ marginRight: '6px' }} /> Search
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 3. BUSES PANEL */}
      {activeTab === 'buses' && (
        <form onSubmit={handleBusSearch}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '16px',
            alignItems: 'end'
          }}>
            {/* From */}
            <div>
              <label className="form-label">From</label>
              <select value={busFrom} onChange={(e) => setBusFrom(e.target.value)} className="form-select">
                <option value="">Select Origin</option>
                <option value="Delhi">Delhi</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Jaipur">Jaipur</option>
                <option value="Pune">Pune</option>
                <option value="Agra">Agra</option>
              </select>
            </div>

            {/* Swap Button */}
            <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: '10px' }} className="swap-btn-container">
              <button type="button" onClick={() => { const temp = busFrom; setBusFrom(busTo); setBusTo(temp); }} style={{
                background: 'var(--primary-light)',
                border: 'none',
                color: 'var(--primary)',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <ArrowLeftRight size={16} />
              </button>
            </div>

            {/* To */}
            <div>
              <label className="form-label">To</label>
              <select value={busTo} onChange={(e) => setBusTo(e.target.value)} className="form-select">
                <option value="">Select Destination</option>
                <option value="Delhi">Delhi</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Jaipur">Jaipur</option>
                <option value="Pune">Pune</option>
                <option value="Agra">Agra</option>
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="form-label">Date</label>
              <input type="date" value={busDepDate} min={new Date().toISOString().split('T')[0]} onChange={(e) => setBusDepDate(e.target.value)} className="form-input" />
            </div>

            {/* Passengers */}
            <div>
              <label className="form-label">Passengers</label>
              <input type="number" min={1} value={busPass} onChange={(e) => setBusPass(parseInt(e.target.value))} className="form-input" />
            </div>

            {/* Search Button */}
            <div>
              <button type="submit" className="search-btn flex-center">
                <Search size={18} style={{ marginRight: '6px' }} /> Search
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Local Styles for Forms */}
      <style>{`
        .form-label {
          display: block;
          font-size: 12px;
          font-weight: 700;
          color: var(--text-secondary);
          margin-bottom: 6px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .form-input, .form-select {
          width: 100%;
          padding: 12px 16px;
          background-color: var(--bg-primary);
          border: 1px solid var(--border-color);
          border-radius: var(--btn-radius);
          color: var(--text-primary);
          font-size: 14px;
          font-weight: 600;
          transition: all 0.2s;
        }
        .form-input:focus, .form-select:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 3px var(--primary-light);
        }
        .search-btn {
          width: 100%;
          padding: 12px 24px;
          background-color: var(--primary);
          color: #FFFFFF;
          border: none;
          border-radius: var(--btn-radius);
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(79, 70, 229, 0.25);
          transition: all 0.2s;
        }
        .search-btn:hover {
          background-color: var(--primary-hover);
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(79, 70, 229, 0.35);
        }
        @media (max-width: 768px) {
          .swap-btn-container {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};
export default UnifiedSearch;
