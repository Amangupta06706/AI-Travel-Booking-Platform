import React, { useEffect } from 'react';
import { CheckCircle, AlertCircle, X } from 'lucide-react';

export const Toast = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000); // Auto close after 5 seconds
    return () => clearTimeout(timer);
  }, [onClose]);

  const colors = {
    success: { bg: 'var(--success-light)', border: 'var(--success)', text: 'var(--success)' },
    error: { bg: 'var(--danger-light)', border: 'var(--danger)', text: 'var(--danger)' },
    info: { bg: 'var(--primary-light)', border: 'var(--primary)', text: 'var(--primary)' }
  };

  const scheme = colors[type] || colors.success;

  return (
    <div className="glass-container fade-in" style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '14px 20px',
      borderRadius: 'var(--btn-radius)',
      borderLeft: `5px solid ${scheme.border}`,
      backgroundColor: 'var(--bg-secondary)',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.15)',
      minWidth: '280px',
      maxWidth: '400px'
    }}>
      <span style={{ color: scheme.text, display: 'flex', alignItems: 'center' }}>
        {type === 'error' ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
      </span>
      
      <div style={{ flex: 1, fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
        {message}
      </div>

      <button onClick={onClose} style={{
        background: 'none',
        border: 'none',
        color: 'var(--text-muted)',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        padding: '2px'
      }}>
        <X size={16} />
      </button>
    </div>
  );
};
export default Toast;
