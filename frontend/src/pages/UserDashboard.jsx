import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Common/Loader';
import Toast from '../components/Common/Toast';
import { Grid, Calendar, CreditCard, Clock, Plane, Hotel, Bus, FileText, XCircle, User, Settings, ArrowRight } from 'lucide-react';

export const UserDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // States
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // all, flight, hotel, bus

  // Metric totals
  const [stats, setStats] = useState({
    upcomingTrips: 0,
    totalBookings: 0,
    totalSpent: 0,
    activeBookings: 0
  });

  // UI Toast states
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
  };

  // Fetch bookings
  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings');
      if (res.success) {
        setBookings(res.data);
        calculateStats(res.data);
      }
    } catch (err) {
      showToast('Failed to load bookings', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchBookings();
    } else {
      setLoading(false);
    }
  }, [fetchBookings, user]);

  const calculateStats = (data) => {
    const totalBookings = data.length;
    const paidBookings = data.filter(b => b.paymentStatus === 'PAID' && b.bookingStatus === 'CONFIRMED');
    const totalSpent = paidBookings.reduce((sum, b) => sum + b.totalAmount, 0);

    const upcoming = paidBookings.filter(b => {
      const depDate = b.travelDetails && b.travelDetails.departureTime;
      return depDate ? new Date(depDate) > new Date() : false;
    }).length;

    const activeBookings = paidBookings.length;

    setStats({
      upcomingTrips: upcoming,
      totalBookings,
      totalSpent,
      activeBookings
    });
  };

  const handleCancelBooking = async (id, bookingId) => {
    const confirmCancel = confirm(`Are you sure you want to cancel booking ${bookingId}? An automatic refund check will be processed (10% cancellation charges apply).`);
    if (!confirmCancel) return;

    setLoading(true);
    try {
      const res = await api.post(`/bookings/${id}/cancel`, {});
      if (res.success) {
        showToast(`Booking ${bookingId} cancelled. Refund request initiated!`, 'success');
        fetchBookings(); // Reload list
      }
    } catch (err) {
      showToast(err.message || 'Cancellation failed', 'error');
      setLoading(false);
    }
  };

  const handleDownloadTicket = (id, bookingId) => {
    window.open(`http://localhost:5000/api/bookings/${id}/ticket?Authorization=Bearer ${localStorage.getItem('token')}`, '_blank');
    showToast(`Downloading ticket ${bookingId}...`, 'success');
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Filter list based on type tab
  const filteredBookings = bookings.filter(b => {
    if (activeTab === 'all') return true;
    return b.bookingType.toLowerCase() === activeTab;
  });

  if (loading && bookings.length === 0) return <Loader />;

  return (
    <div style={{ maxWidth: '1280px', margin: '40px auto', padding: '0 24px', minHeight: '80vh' }}>
      
      {/* Welcome header */}
      <div style={{ marginBottom: '40px' }}>
        <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--primary)', fontWeight: 700 }}>User Workspace</span>
        <h1 style={{ fontSize: '32px', fontFamily: 'var(--font-heading)', marginTop: '4px' }}>Welcome, {user ? user.name : 'Traveler'}</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Manage your flight tickets, hotel vouchers, and bus seats.</p>
      </div>

      {/* Metrics Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '24px',
        marginBottom: '48px'
      }}>
        {/* Card 1 */}
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
            <Calendar size={24} />
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Upcoming Trips</span>
            <h3 style={{ fontSize: '24px', color: 'var(--text-primary)', marginTop: '2px' }}>{stats.upcomingTrips}</h3>
          </div>
        </div>

        {/* Card 2 */}
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)' }}>
            <Grid size={24} />
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Bookings</span>
            <h3 style={{ fontSize: '24px', color: 'var(--text-primary)', marginTop: '2px' }}>{stats.totalBookings}</h3>
          </div>
        </div>

        {/* Card 3 */}
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--success-light)', color: 'var(--success)' }}>
            <CreditCard size={24} />
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Spent</span>
            <h3 style={{ fontSize: '24px', color: 'var(--text-primary)', marginTop: '2px' }}>₹{stats.totalSpent.toLocaleString()}</h3>
          </div>
        </div>

        {/* Card 4 */}
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'rgba(6, 182, 212, 0.1)', color: 'var(--info)' }}>
            <Clock size={24} />
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Active Bookings</span>
            <h3 style={{ fontSize: '24px', color: 'var(--text-primary)', marginTop: '2px' }}>{stats.activeBookings}</h3>
          </div>
        </div>
      </div>

      {/* Bookings Section */}
      <div>
        {/* Tabs switcher */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', gap: '16px', marginBottom: '24px' }}>
          {['all', 'flight', 'hotel', 'bus'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                background: 'none',
                border: 'none',
                padding: '12px 16px',
                fontSize: '14px',
                fontWeight: 700,
                color: activeTab === tab ? 'var(--primary)' : 'var(--text-secondary)',
                borderBottom: activeTab === tab ? '3px solid var(--primary)' : '3px solid transparent',
                cursor: 'pointer',
                textTransform: 'capitalize',
                transition: 'all 0.2s'
              }}
            >
              {tab === 'all' ? 'All Bookings' : `${tab}s`}
            </button>
          ))}
        </div>

        {/* List of bookings cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {filteredBookings.length === 0 ? (
            <div className="glass-card flex-center" style={{ padding: '60px', flexDirection: 'column', gap: '12px' }}>
              <Grid size={36} style={{ color: 'var(--text-muted)' }} />
              <h3 style={{ color: 'var(--text-secondary)' }}>No bookings found</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>You haven't purchased any tickets under this category yet.</p>
            </div>
          ) : (
            filteredBookings.map(booking => (
              <div key={booking._id} className="glass-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px', alignItems: 'center' }}>
                
                {/* Details Column */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, color: 'var(--primary)' }}>
                    {booking.bookingType === 'FLIGHT' ? <Plane size={12} /> : booking.bookingType === 'HOTEL' ? <Hotel size={12} /> : <Bus size={12} />}
                    {booking.bookingType}
                  </div>
                  <h4 style={{ fontSize: '16px', color: 'var(--text-primary)', marginTop: '4px' }}>{booking.travelDetails.carrier}</h4>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>ID: {booking.bookingId}</span>
                </div>

                {/* Date & Time Column */}
                <div>
                  <span style={{ fontSize: '14px', fontWeight: 700, display: 'block' }}>
                    {booking.bookingType === 'HOTEL' ? 'Check-in Date:' : 'Departure:'}
                  </span>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {formatDate(booking.travelDetails.departureTime)}
                  </span>
                  {booking.bookingType !== 'HOTEL' && (
                    <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
                      🕒 {formatTime(booking.travelDetails.departureTime)}
                    </span>
                  )}
                </div>

                {/* Summary Route Column */}
                <div>
                  {booking.bookingType === 'HOTEL' ? (
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: 600 }}>Rooms: {booking.hotelDetails.rooms}</span>
                      <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)' }}>{booking.hotelDetails.roomType}</span>
                    </div>
                  ) : (
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: 700, display: 'block' }}>Route:</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {booking.travelDetails.from.split('(')[0]} &rarr; {booking.travelDetails.to.split('(')[0]}
                      </span>
                    </div>
                  )}
                </div>

                {/* Price & Status Column */}
                <div>
                  <span style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', display: 'block' }}>
                    ₹{booking.totalAmount.toLocaleString()}
                  </span>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: booking.bookingStatus === 'CONFIRMED' ? 'var(--success-light)' : 'var(--danger-light)',
                    color: booking.bookingStatus === 'CONFIRMED' ? 'var(--success)' : 'var(--danger)'
                  }}>
                    {booking.bookingStatus}
                  </span>
                </div>

                {/* Actions column */}
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'end' }}>
                  {booking.bookingStatus === 'CONFIRMED' && (
                    <>
                      <button
                        onClick={() => handleDownloadTicket(booking._id, booking.bookingId)}
                        title="Download E-Ticket / Voucher"
                        style={{
                          padding: '8px',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <FileText size={16} />
                      </button>
                      <button
                        onClick={() => handleCancelBooking(booking._id, booking.bookingId)}
                        title="Cancel Booking"
                        style={{
                          padding: '8px',
                          border: '1px solid var(--danger-light)',
                          borderRadius: '8px',
                          backgroundColor: 'var(--danger-light)',
                          color: 'var(--danger)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <XCircle size={16} />
                      </button>
                    </>
                  )}
                  {booking.bookingStatus === 'CANCELLED' && (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                      Refund Requested
                    </span>
                  )}
                </div>

              </div>
            ))
          )}
        </div>
      </div>

      {toastMessage && (
        <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
};
export default UserDashboard;
