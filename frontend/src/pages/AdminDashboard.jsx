import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Common/Loader';
import Toast from '../components/Common/Toast';
import { ShieldAlert, Users, TrendingUp, DollarSign, RefreshCw, AlertCircle, FileText, CheckCircle, ShieldCheck } from 'lucide-react';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Redirect standard users
  useEffect(() => {
    if (user && user.role !== 'admin') {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // States
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tab: overview, bookings, refunds
  const [activeTab, setActiveTab] = useState('overview');

  // UI Toast states
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
  };

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Fetch metrics & charts
      const statsRes = await api.get('/admin/stats');
      if (statsRes.success) {
        setStats(statsRes.stats);
        setCharts(statsRes.charts);
      }

      // 2. Fetch all bookings
      const bookingsRes = await api.get('/admin/bookings');
      if (bookingsRes.success) {
        setBookings(bookingsRes.data);
      }

      // 3. Fetch all refund requests
      const refundsRes = await api.get('/admin/refunds');
      if (refundsRes.success) {
        setRefunds(refundsRes.data);
      }
    } catch (err) {
      showToast('Error loading admin details', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchAdminData();
    }
  }, [fetchAdminData, user]);

  const handleApproveRefund = async (refundId, bookingId) => {
    const confirmApprove = confirm(`Approve refund request for booking ${bookingId}?`);
    if (!confirmApprove) return;

    setLoading(true);
    try {
      const res = await api.post(`/admin/refunds/${refundId}/approve`, {});
      if (res.success) {
        showToast(`Refund approved and payment reversed. Notification dispatched.`, 'success');
        fetchAdminData(); // Refresh all datasets
      }
    } catch (err) {
      showToast(err.message || 'Refund approval failed', 'error');
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString([], { day: 'numeric', month: 'short' });
  };

  if (loading && !stats) return <Loader />;

  return (
    <div style={{ maxWidth: '1280px', margin: '40px auto', padding: '0 24px', minHeight: '80vh' }}>
      {loading && <Loader fullPage={true} />}

      {/* Admin Title Banner */}
      <div style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <ShieldAlert size={12} /> Administrator Workspace
          </span>
          <h1 style={{ fontSize: '32px', fontFamily: 'var(--font-heading)', marginTop: '4px' }}>Admin Control Center</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Real-time bookings monitoring, financial audits, and refund authorization.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => setActiveTab('overview')} style={{ padding: '8px 16px', borderRadius: '10px', backgroundColor: activeTab === 'overview' ? 'var(--primary)' : 'var(--bg-secondary)', color: activeTab === 'overview' ? '#FFFFFF' : 'var(--text-secondary)', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}>Overview</button>
          <button onClick={() => setActiveTab('bookings')} style={{ padding: '8px 16px', borderRadius: '10px', backgroundColor: activeTab === 'bookings' ? 'var(--primary)' : 'var(--bg-secondary)', color: activeTab === 'bookings' ? '#FFFFFF' : 'var(--text-secondary)', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}>Bookings</button>
          <button onClick={() => setActiveTab('refunds')} style={{ padding: '8px 16px', borderRadius: '10px', backgroundColor: activeTab === 'refunds' ? 'var(--primary)' : 'var(--bg-secondary)', color: activeTab === 'refunds' ? '#FFFFFF' : 'var(--text-secondary)', border: '1px solid var(--border-color)', cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}>Refunds</button>
        </div>
      </div>

      {/* ==================== 1. OVERVIEW SCREEN (STAT CARDS & SVG CHARTS) ==================== */}
      {activeTab === 'overview' && stats && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}>
          
          {/* Admin Stats Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '24px'
          }}>
            {/* Metric 1 */}
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                <Users size={24} />
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Users</span>
                <h3 style={{ fontSize: '24px', color: 'var(--text-primary)' }}>{stats.totalUsers}</h3>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--success-light)', color: 'var(--success)' }}>
                <DollarSign size={24} />
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Revenue</span>
                <h3 style={{ fontSize: '24px', color: 'var(--text-primary)' }}>₹{stats.totalRevenue.toLocaleString()}</h3>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)' }}>
                <TrendingUp size={24} />
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Bookings Vol</span>
                <h3 style={{ fontSize: '24px', color: 'var(--text-primary)' }}>{stats.totalBookings}</h3>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>F:{stats.flightBookings} | H:{stats.hotelBookings} | B:{stats.busBookings}</span>
              </div>
            </div>

            {/* Metric 4 */}
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)' }}>
                <RefreshCw size={24} />
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Pending Refunds</span>
                <h3 style={{ fontSize: '24px', color: 'var(--text-primary)' }}>{stats.pendingRefunds}</h3>
              </div>
            </div>
          </div>

          {/* SVG Graphs Row */}
          {charts && (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }} className="admin-charts-grid">
              
              {/* Revenue by Month bar chart */}
              <div className="glass-card">
                <h3 style={{ fontSize: '18px', marginBottom: '24px', fontFamily: 'var(--font-heading)' }}>Revenue by Month (2026)</h3>
                
                {/* SVG render */}
                <div style={{ width: '100%', overflowX: 'auto' }}>
                  <svg viewBox="0 0 600 240" style={{ width: '100%', minWidth: '500px', height: 'auto' }}>
                    {/* Grid lines */}
                    <line x1="40" y1="20" x2="560" y2="20" stroke="var(--border-color)" strokeWidth="0.5" />
                    <line x1="40" y1="70" x2="560" y2="70" stroke="var(--border-color)" strokeWidth="0.5" />
                    <line x1="40" y1="120" x2="560" y2="120" stroke="var(--border-color)" strokeWidth="0.5" />
                    <line x1="40" y1="170" x2="560" y2="170" stroke="var(--border-color)" strokeWidth="0.5" />
                    <line x1="40" y1="200" x2="560" y2="200" stroke="var(--text-secondary)" strokeWidth="1" />
                    
                    {/* Y Axis Labels */}
                    <text x="30" y="25" fontSize="9" fill="var(--text-muted)" textAnchor="end">Max</text>
                    <text x="30" y="115" fontSize="9" fill="var(--text-muted)" textAnchor="end">Mid</text>
                    <text x="30" y="205" fontSize="9" fill="var(--text-muted)" textAnchor="end">0</text>

                    {/* Bars */}
                    {charts.monthlyRevenue.map((item, idx) => {
                      const maxVal = Math.max(...charts.monthlyRevenue.map(m => m.revenue)) || 10000;
                      // Height scaling mapping to svg boundary
                      const height = maxVal > 0 ? (item.revenue / maxVal) * 160 : 0;
                      const yPos = 200 - height;
                      const xPos = 40 + idx * 42 + 10;
                      
                      return (
                        <g key={idx}>
                          {/* Hover tooltip hint */}
                          <title>{item.month}: ₹{item.revenue}</title>
                          {/* SVG Rectangle */}
                          <rect
                            x={xPos}
                            y={yPos}
                            width="24"
                            height={height}
                            fill="url(#indigoGrad)"
                            rx="4"
                            style={{ transition: 'all 0.3s', cursor: 'pointer' }}
                          />
                          {/* Label */}
                          <text x={xPos + 12} y="220" fontSize="9" fill="var(--text-secondary)" textAnchor="middle" fontWeight="600">
                            {item.month}
                          </text>
                        </g>
                      );
                    })}

                    <defs>
                      <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" />
                        <stop offset="100%" stopColor="var(--primary-hover)" stopOpacity="0.3" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>

              {/* Popular destinations list */}
              <div className="glass-card">
                <h3 style={{ fontSize: '18px', marginBottom: '20px', fontFamily: 'var(--font-heading)' }}>Popular Destinations</h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {charts.popularDestinations.length === 0 ? (
                    <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                      No destination search statistics.
                    </div>
                  ) : (
                    charts.popularDestinations.map((dest, idx) => (
                      <div key={idx}>
                        <div className="flex-between" style={{ fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
                          <span>{idx + 1}. {dest.name}</span>
                          <span style={{ color: 'var(--primary)' }}>{dest.value} Bookings</span>
                        </div>
                        {/* Custom visual progress bar */}
                        <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{
                            width: `${(dest.value / (Math.max(...charts.popularDestinations.map(d => d.value)) || 1)) * 100}%`,
                            height: '100%',
                            backgroundColor: idx === 0 ? 'var(--primary)' : idx === 1 ? 'var(--accent)' : 'var(--success)',
                            borderRadius: '4px'
                          }} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          )}

        </div>
      )}

      {/* ==================== 2. BOOKINGS AUDIT TABLE SCREEN ==================== */}
      {activeTab === 'bookings' && (
        <div className="glass-card" style={{ padding: '24px', overflowX: 'auto' }}>
          <h3 style={{ fontSize: '18px', marginBottom: '20px', fontFamily: 'var(--font-heading)' }}>All Customer Bookings</h3>
          
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '700px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                <th style={{ padding: '12px 8px' }}>Booking ID</th>
                <th style={{ padding: '12px 8px' }}>User Email</th>
                <th style={{ padding: '12px 8px' }}>Type</th>
                <th style={{ padding: '12px 8px' }}>Date</th>
                <th style={{ padding: '12px 8px' }}>Amount</th>
                <th style={{ padding: '12px 8px' }}>Payment</th>
                <th style={{ padding: '12px 8px' }}>Booking Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No bookings found in database.
                  </td>
                </tr>
              ) : (
                bookings.map(b => (
                  <tr key={b._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px 8px', fontWeight: 700 }}>{b.bookingId}</td>
                    <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{b.userId ? b.userId.email : 'Deleted User'}</td>
                    <td style={{ padding: '12px 8px', fontWeight: 600 }}>{b.bookingType}</td>
                    <td style={{ padding: '12px 8px' }}>{formatDate(b.createdAt)}</td>
                    <td style={{ padding: '12px 8px', fontWeight: 700 }}>₹{b.totalAmount.toLocaleString()}</td>
                    <td style={{ padding: '12px 8px' }}>
                      <span style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '10px',
                        backgroundColor: b.paymentStatus === 'PAID' ? 'var(--success-light)' : 'var(--danger-light)',
                        color: b.paymentStatus === 'PAID' ? 'var(--success)' : 'var(--danger)'
                      }}>{b.paymentStatus}</span>
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      <span style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '10px',
                        backgroundColor: b.bookingStatus === 'CONFIRMED' ? 'var(--success-light)' : 'var(--danger-light)',
                        color: b.bookingStatus === 'CONFIRMED' ? 'var(--success)' : 'var(--danger)'
                      }}>{b.bookingStatus}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== 3. REFUNDS CLAIMS AUTHORIZATION SCREEN ==================== */}
      {activeTab === 'refunds' && (
        <div className="glass-card" style={{ padding: '24px', overflowX: 'auto' }}>
          <h3 style={{ fontSize: '18px', marginBottom: '20px', fontFamily: 'var(--font-heading)' }}>Pending & Historic Refunds</h3>
          
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '700px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                <th style={{ padding: '12px 8px' }}>PNR/Booking ID</th>
                <th style={{ padding: '12px 8px' }}>User Email</th>
                <th style={{ padding: '12px 8px' }}>Amount</th>
                <th style={{ padding: '12px 8px' }}>Cancellation Fee</th>
                <th style={{ padding: '12px 8px' }}>Refund Status</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Authorization</th>
              </tr>
            </thead>
            <tbody>
              {refunds.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No refund requests pending.
                  </td>
                </tr>
              ) : (
                refunds.map(r => (
                  <tr key={r._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px 8px', fontWeight: 700 }}>{r.bookingId ? r.bookingId.bookingId : 'N/A'}</td>
                    <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{r.userId ? r.userId.email : 'Deleted User'}</td>
                    <td style={{ padding: '12px 8px', fontWeight: 700, color: 'var(--success)' }}>₹{r.amount.toLocaleString()}</td>
                    <td style={{ padding: '12px 8px', color: 'var(--danger)' }}>₹{r.cancellationCharges.toLocaleString()}</td>
                    <td style={{ padding: '12px 8px' }}>
                      <span style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '10px',
                        backgroundColor: r.status === 'APPROVED' ? 'var(--success-light)' : 'var(--accent-light)',
                        color: r.status === 'APPROVED' ? 'var(--success)' : 'var(--accent)'
                      }}>{r.status}</span>
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                      {r.status === 'PENDING' ? (
                        <button
                          onClick={() => handleApproveRefund(r._id, r.bookingId.bookingId)}
                          style={{
                            padding: '6px 12px',
                            backgroundColor: 'var(--success)',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '11px',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <CheckCircle size={12} /> Approve Refund
                        </button>
                      ) : (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                          Processed &check;
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {toastMessage && (
        <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
};
export default AdminDashboard;
