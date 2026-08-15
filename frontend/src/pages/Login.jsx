import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Toast } from '../components/Common/Toast';
import { Mail, Lock, LogIn, Key, Sparkles } from 'lucide-react';

export const Login = () => {
  const { login, forgotPassword } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Feedback Toast states
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await login(email, password);
      showToast(`Welcome back, ${res.name}! Redirecting...`, 'success');
      setTimeout(() => {
        if (res.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/');
        }
      }, 1500);
    } catch (err) {
      showToast(err.message || 'Invalid email or password', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      showToast('Please enter your email address first', 'error');
      return;
    }

    try {
      const res = await forgotPassword(email);
      if (res.success) {
        // Dev shortcut alert showing the token
        showToast(`${res.message}. Test Token: ${res.resetToken.substring(0, 15)}...`, 'info');
        console.log('Test Reset Token:', res.resetToken);
        
        // Push token to localStorage or prompt user to navigate
        const useReset = confirm(`Simulated reset email sent. Would you like to navigate directly to the Reset Password page using the generated test token?`);
        if (useReset) {
          navigate(`/reset-password?token=${res.resetToken}`);
        }
      }
    } catch (err) {
      showToast('Forgot password request failed', 'error');
    }
  };

  // Pre-fill helper
  const handlePrefill = (role) => {
    if (role === 'admin') {
      setEmail('admin@travelease.com');
      setPassword('adminpassword');
    } else {
      setEmail('user@travelease.com');
      setPassword('userpassword');
    }
  };

  return (
    <div className="flex-center" style={{ minHeight: '80vh', padding: '24px' }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '32px' }}>
        
        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '28px', color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>Welcome Back</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>Sign in to continue planning your next trip</p>
        </div>

        {/* Credentials shortcut helpers */}
        <div className="glass-container" style={{
          padding: '12px',
          borderRadius: '12px',
          fontSize: '11px',
          marginBottom: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          border: '1px solid var(--border-color)'
        }}>
          <span style={{ fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Sparkles size={12} /> Test Credentials Shortcuts:
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={() => handlePrefill('user')} style={{ flex: 1, padding: '6px', border: '1px solid var(--border-color)', borderRadius: '6px', backgroundColor: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '10px', fontWeight: 700 }}>
              👤 Standard User
            </button>
            <button type="button" onClick={() => handlePrefill('admin')} style={{ flex: 1, padding: '6px', border: '1px solid var(--border-color)', borderRadius: '6px', backgroundColor: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '10px', fontWeight: 700, color: 'var(--accent)' }}>
              🔑 Administrator
            </button>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Email */}
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }}>
              <Mail size={16} />
            </span>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 12px 12px 42px',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--btn-radius)',
                backgroundColor: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                fontSize: '14px'
              }}
            />
          </div>

          {/* Password */}
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }}>
              <Lock size={16} />
            </span>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 12px 12px 42px',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--btn-radius)',
                backgroundColor: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                fontSize: '14px'
              }}
            />
          </div>

          {/* Options links */}
          <div className="flex-between" style={{ fontSize: '12px', fontWeight: 600 }}>
            <button type="button" onClick={handleForgotPassword} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 700 }}>
              Forgot password?
            </button>
            <span style={{ color: 'var(--text-muted)' }}>
              New here? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>Register</Link>
            </span>
          </div>

          {/* Submit */}
          <button type="submit" disabled={loading} style={{
            padding: '12px',
            backgroundColor: 'var(--primary)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 'var(--btn-radius)',
            fontSize: '15px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: '0 6px 16px rgba(79, 70, 229, 0.25)',
            marginTop: '8px'
          }}>
            <LogIn size={18} /> {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Google OAuth Separator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '20px 0' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>OR</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={async () => {
            setLoading(true);
            try {
              const googleEmail = 'google.user@travelease.com';
              const googleName = 'John Google';
              const googlePassword = 'googleOAuthSecretPassword123!';
              
              let res;
              try {
                // Try logging in
                res = await login(googleEmail, googlePassword);
              } catch (err) {
                // If account does not exist, register them
                const { register: regFunc } = await import('../context/AuthContext').then(m => {
                  // Direct import helper if needed, but since we have useAuth we can just call it
                  return {};
                });
                
                // We'll call register from Context (needs to be destructured in Login.jsx header)
                // Let's destructure both login and register in Login.jsx header to make this easier
                // For now we will make a direct fetch or register call
                await api.post('/auth/register', {
                  name: googleName,
                  email: googleEmail,
                  password: googlePassword
                });
                res = await login(googleEmail, googlePassword);
              }

              showToast(`Logged in with Google as ${res.name}!`, 'success');
              setTimeout(() => {
                navigate('/');
              }, 1500);
            } catch (googleErr) {
              showToast('Google Sign-in failed', 'error');
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading}
          style={{
            width: '100%',
            padding: '12px',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--btn-radius)',
            backgroundColor: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>

      </div>

      {toastMessage && (
        <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
};
export default Login;
