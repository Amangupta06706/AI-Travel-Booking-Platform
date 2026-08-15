import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../hooks/useNotifications';
import { Sun, Moon, Bell, User, LogOut, Menu, X, Plane, Hotel, Bus, Calendar, Grid } from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAsRead } = useNotifications();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setProfileOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <nav className="glass-container sticky-nav" style={{
      position: 'sticky',
      top: 0,
      zIndex: 1000,
      padding: '12px 24px',
      borderBottom: '1px solid var(--border-color)',
      transition: 'var(--theme-transition)'
    }}>
      <div className="flex-between" style={{ maxWidth: '1280px', margin: '0 auto', position: 'relative' }}>
        
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => setMobileMenuOpen(false)}>
          <span style={{
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
            padding: '8px',
            borderRadius: '10px',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Plane size={20} />
          </span>
          <span style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '22px',
            fontWeight: 800,
            letterSpacing: '-0.5px',
            background: 'linear-gradient(135deg, var(--text-primary) 30%, var(--primary) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            TravelEase
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="desktop-links" style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <Link to="/flights" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <Plane size={16} /> Flights
          </Link>
          <Link to="/hotels" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <Hotel size={16} /> Hotels
          </Link>
          <Link to="/buses" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <Bus size={16} /> Buses
          </Link>
          <Link to="/trip-planner" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <Calendar size={16} /> AI Planner
          </Link>
          {user && (
            <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              <Grid size={16} /> My Trips
            </Link>
          )}
          {user && user.role === 'admin' && (
            <Link to="/admin" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 600, color: 'var(--accent)' }}>
              <Grid size={16} /> Admin Panel
            </Link>
          )}
        </div>

        {/* Right Side Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Theme Toggle */}
          <button onClick={toggleTheme} className="nav-icon-btn" aria-label="Toggle Theme" style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            padding: '6px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.2s'
          }}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {/* Notifications Dropdown Toggle */}
          {user && (
            <div style={{ position: 'relative' }}>
              <button onClick={() => { setNotificationsOpen(!notificationsOpen); setProfileOpen(false); }} className="nav-icon-btn" style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '55%',
                display: 'flex',
                alignItems: 'center',
                position: 'relative'
              }}>
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '2px',
                    right: '2px',
                    backgroundColor: 'var(--danger)',
                    color: '#FFFFFF',
                    borderRadius: '50%',
                    fontSize: '9px',
                    padding: '2px 5px',
                    fontWeight: 700
                  }}>
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Panel */}
              {notificationsOpen && (
                <div className="glass-card dropdown-panel" style={{
                  position: 'absolute',
                  right: 0,
                  top: '40px',
                  width: '320px',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  zIndex: 100,
                  padding: '16px'
                }}>
                  <h4 style={{ marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Notifications</h4>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                      No new notifications
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div key={n._id} onClick={() => markAsRead(n._id)} style={{
                        padding: '10px 8px',
                        borderBottom: '1px solid var(--border-color)',
                        cursor: 'pointer',
                        borderRadius: '6px',
                        backgroundColor: n.read ? 'transparent' : 'var(--primary-light)',
                        marginBottom: '4px',
                        fontSize: '12px'
                      }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{n.title}</div>
                        <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>{n.message}</div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Profile Dropdown */}
          {user ? (
            <div style={{ position: 'relative' }}>
              <button onClick={() => { setProfileOpen(!profileOpen); setNotificationsOpen(false); }} className="nav-profile-btn flex-center" style={{
                background: 'var(--primary-light)',
                border: '1px solid var(--border-color)',
                color: 'var(--primary)',
                cursor: 'pointer',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                fontWeight: 700,
                fontSize: '14px'
              }}>
                {user.name.charAt(0).toUpperCase()}
              </button>

              {profileOpen && (
                <div className="glass-card dropdown-panel" style={{
                  position: 'absolute',
                  right: 0,
                  top: '40px',
                  width: '200px',
                  zIndex: 100,
                  padding: '12px'
                }}>
                  <div style={{ padding: '4px 8px 8px', borderBottom: '1px solid var(--border-color)', marginBottom: '8px' }}>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>{user.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.email}</div>
                  </div>
                  <Link to="/dashboard" onClick={() => setProfileOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px', fontSize: '13px', borderRadius: '6px' }} className="profile-item">
                    <User size={14} /> My Dashboard
                  </Link>
                  <button onClick={handleLogout} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px',
                    fontSize: '13px',
                    borderRadius: '6px',
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    color: 'var(--danger)',
                    cursor: 'pointer'
                  }} className="profile-item logout-btn">
                    <LogOut size={14} /> Log Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" style={{
              background: 'var(--primary)',
              color: '#FFFFFF',
              padding: '8px 18px',
              borderRadius: 'var(--btn-radius)',
              fontSize: '13px',
              fontWeight: 700,
              boxShadow: '0 4px 12px rgba(79, 70, 229, 0.2)'
            }}>
              Sign In
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="mobile-toggle-btn" style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            padding: '4px',
            display: 'none' // Controlled in responsive CSS
          }}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Links Drawer */}
      {mobileMenuOpen && (
        <div className="glass-container mobile-drawer" style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          borderBottom: '1px solid var(--border-color)',
          padding: '16px 24px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          zIndex: 99
        }}>
          <Link to="/flights" onClick={() => setMobileMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 600 }}>
            <Plane size={18} /> Flights
          </Link>
          <Link to="/hotels" onClick={() => setMobileMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 600 }}>
            <Hotel size={18} /> Hotels
          </Link>
          <Link to="/buses" onClick={() => setMobileMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 600 }}>
            <Bus size={18} /> Buses
          </Link>
          <Link to="/trip-planner" onClick={() => setMobileMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 600 }}>
            <Calendar size={18} /> AI Planner
          </Link>
          {user && (
            <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 600 }}>
              <Grid size={18} /> My Dashboard
            </Link>
          )}
          {user && user.role === 'admin' && (
            <Link to="/admin" onClick={() => setMobileMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 600, color: 'var(--accent)' }}>
              <Grid size={18} /> Admin Dashboard
            </Link>
          )}
        </div>
      )}
      
      {/* Inject style for mobile menu visibility */}
      <style>{`
        @media (max-width: 768px) {
          .desktop-links {
            display: none !important;
          }
          .mobile-toggle-btn {
            display: block !important;
          }
        }
        .profile-item:hover {
          background-color: var(--bg-tertiary) !important;
        }
        .logout-btn:hover {
          background-color: var(--danger-light) !important;
        }
      `}</style>
    </nav>
  );
};
export default Navbar;
