import React from 'react';
import { Mail, Phone, MapPin, Play } from 'lucide-react';

export const Footer = () => {
  return (
    <footer style={{
      borderTop: '1px solid var(--border-color)',
      backgroundColor: 'var(--bg-secondary)',
      padding: '48px 24px 24px',
      color: 'var(--text-secondary)',
      fontSize: '14px',
      marginTop: '64px',
      transition: 'var(--theme-transition)'
    }}>
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '32px',
        marginBottom: '40px'
      }}>
        {/* About */}
        <div>
          <h3 style={{ color: 'var(--text-primary)', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>TravelEase</h3>
          <p style={{ lineHeight: '1.6', fontSize: '13px' }}>
            TravelEase is a premium AI-powered booking platform for flights, hotels, and buses, offering personalized recommendations, custom day-to-day trip planning, and instant verification checks.
          </p>
        </div>

        {/* Contact Info */}
        <div>
          <h4 style={{ color: 'var(--text-primary)', marginBottom: '16px', fontWeight: 600 }}>Contact Info</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={14} /> +1800-T-EASE
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={14} /> support@travelease.com
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={14} /> Aerocity, New Delhi, India
            </span>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 style={{ color: 'var(--text-primary)', marginBottom: '16px', fontWeight: 600 }}>Quick Links</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <a href="/flights" style={{ hover: 'color: var(--primary)' }}>✈️ Flights Search</a>
            <a href="/hotels">🏨 Hotels Search</a>
            <a href="/buses">🚌 Buses Search</a>
            <a href="/trip-planner">🤖 AI Trip Planner</a>
          </div>
        </div>

        {/* Newsletter */}
        <div>
          <h4 style={{ color: 'var(--text-primary)', marginBottom: '16px', fontWeight: 600 }}>Newsletter</h4>
          <p style={{ fontSize: '12px', marginBottom: '12px' }}>Subscribe to get exclusive discount vouchers and trending travel guides.</p>
          <div style={{ display: 'flex', gap: '4px' }}>
            <input type="email" placeholder="Enter email" style={{
              flex: 1,
              padding: '8px 12px',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--btn-radius)',
              fontSize: '13px',
              backgroundColor: 'var(--bg-primary)',
              color: 'var(--text-primary)'
            }} />
            <button style={{
              padding: '8px 12px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 'var(--btn-radius)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center'
            }}>
              <Play size={12} fill="#FFFFFF" />
            </button>
          </div>
        </div>
      </div>

      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        borderTop: '1px solid var(--border-color)',
        paddingTop: '20px',
        textAlign: 'center',
        fontSize: '12px',
        color: 'var(--text-muted)'
      }}>
        &copy; {new Date().getFullYear()} TravelEase Inc. All rights reserved. Made with love for premium travel-tech.
      </div>
    </footer>
  );
};
export default Footer;
