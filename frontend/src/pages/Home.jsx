import React from 'react';
import { Link } from 'react-router-dom';
import UnifiedSearch from '../components/Search/UnifiedSearch';
import { Sparkles, Compass, MapPin, Star, ArrowRight, Heart } from 'lucide-react';

export const Home = () => {
  const trendingDestinations = [
    {
      name: 'Goa',
      description: 'Sunkissed beaches and vibrant nightlife.',
      rating: 4.8,
      price: '₹5,500',
      image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80'
    },
    {
      name: 'Jaipur',
      description: 'Explore the pink city palaces and fortresses.',
      rating: 4.9,
      price: '₹4,800',
      image: 'https://images.unsplash.com/photo-1598977123418-45f04b615e0e?auto=format&fit=crop&w=400&q=80'
    },
    {
      name: 'Mumbai',
      description: 'The City of Dreams by the Arabian Sea.',
      rating: 4.6,
      price: '₹7,200',
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=400&q=80'
    },
    {
      name: 'Agra',
      description: 'Home to the iconic symbol of love, the Taj Mahal.',
      rating: 4.7,
      price: '₹3,500',
      image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=400&q=80'
    }
  ];

  const recommendations = [
    {
      title: 'The Taj Mahal Palace',
      type: 'Hotel',
      location: 'Colaba, Mumbai',
      rating: 4.9,
      price: '₹12,000/night',
      tag: 'Best Value',
      image: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=400&q=80'
    },
    {
      title: 'Indigo DEL &rarr; BOM',
      type: 'Flight',
      location: 'Morning Flight (Economy)',
      rating: 4.7,
      price: '₹4,500',
      tag: 'Budget Friendly',
      image: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=400&q=80'
    },
    {
      title: 'Zingbus A/C Sleeper',
      type: 'Bus',
      location: 'Delhi &rarr; Jaipur',
      rating: 4.4,
      price: '₹850',
      tag: 'Top Rated',
      image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=400&q=80'
    }
  ];

  return (
    <div style={{ minHeight: '100vh' }}>
      
      {/* Hero Section */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.08) 0%, rgba(245, 158, 11, 0.05) 100%)',
        padding: '80px 24px 120px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Glow Spheres */}
        <div style={{ position: 'absolute', width: '300px', height: '300px', borderRadius: '50%', background: 'var(--primary)', filter: 'blur(100px)', opacity: 0.12, top: '-50px', left: '-50px', zIndex: 0 }} />
        <div style={{ position: 'absolute', width: '300px', height: '300px', borderRadius: '50%', background: 'var(--accent)', filter: 'blur(100px)', opacity: 0.08, bottom: '-50px', right: '-50px', zIndex: 0 }} />

        <div style={{ position: 'relative', zIndex: 1, maxWidth: '800px', margin: '0 auto' }}>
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
            marginBottom: '20px'
          }}>
            <Sparkles size={14} /> AI-Powered Travel Booking
          </span>
          <h1 style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '48px',
            fontWeight: 800,
            lineHeight: 1.15,
            letterSpacing: '-1.5px',
            color: 'var(--text-primary)',
            marginBottom: '24px'
          }}>
            Discover Your Next Adventure <br />
            With <span style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>TravelEase</span>
          </h1>
          <p style={{
            fontSize: '16px',
            color: 'var(--text-secondary)',
            fontWeight: 500,
            maxWidth: '560px',
            margin: '0 auto 40px'
          }}>
            Search hundreds of flights, hotels, and buses in seconds, customize detailed itineraries, and book with automated verification checks.
          </p>
        </div>
      </div>

      {/* Search Cards Overlay Container */}
      <div style={{ marginTop: '-80px', padding: '0 24px', position: 'relative', zIndex: 10 }}>
        <UnifiedSearch />
      </div>

      {/* Trending Destinations */}
      <div style={{ maxWidth: '1280px', margin: '80px auto 0', padding: '0 24px' }}>
        <div className="flex-between" style={{ marginBottom: '32px' }}>
          <div>
            <h2 style={{ fontSize: '26px', color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>Trending Destinations</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>Most loved destinations this month</p>
          </div>
          <Link to="/trip-planner" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', color: 'var(--primary)', fontWeight: 700 }}>
            Plan a Trip <ArrowRight size={16} />
          </Link>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '24px'
        }}>
          {trendingDestinations.map((dest, idx) => (
            <div key={idx} className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ height: '180px', overflow: 'hidden', position: 'relative' }}>
                <img src={dest.image} alt={dest.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s' }} className="destination-img" />
                <span className="flex-center" style={{ position: 'absolute', top: '12px', right: '12px', padding: '4px 8px', borderRadius: '8px', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, gap: '4px' }}>
                  <Star size={12} fill="#FFD700" color="#FFD700" /> {dest.rating}
                </span>
              </div>
              <div style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '6px' }}>{dest.name}</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', minHeight: '40px' }}>{dest.description}</p>
                <div className="flex-between" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', fontWeight: 700 }}>Starting from</span>
                    <span style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>{dest.price}</span>
                  </div>
                  <button onClick={() => navigate(`/trip-planner?destination=${dest.name}`)} style={{
                    padding: '8px 16px',
                    backgroundColor: 'var(--primary-light)',
                    color: 'var(--primary)',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}>
                    Plan Trip
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Planner Banner */}
      <div style={{ maxWidth: '1280px', margin: '80px auto 0', padding: '0 24px' }}>
        <div className="glass-card" style={{
          background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
          padding: '48px',
          borderRadius: '24px',
          color: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '32px',
          boxShadow: '0 16px 40px rgba(79, 70, 229, 0.2)'
        }}>
          <div style={{ maxWidth: '540px' }}>
            <span style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: '4px 12px', borderRadius: '12px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>
              Free Trip Planning Tool
            </span>
            <h2 style={{ fontSize: '32px', fontWeight: 800, margin: '16px 0 12px', fontFamily: 'var(--font-heading)', color: '#FFFFFF' }}>Plan Your Entire Itinerary With Generative AI</h2>
            <p style={{ fontSize: '14px', opacity: 0.9, lineHeight: '1.6' }}>
              Enter your budget, destination, and number of days. Our AI planner will automatically recommend flights, local transports, hotels, and detail a day-by-day activity guide.
            </p>
          </div>
          <Link to="/trip-planner" style={{
            backgroundColor: '#FFFFFF',
            color: 'var(--primary)',
            padding: '14px 28px',
            borderRadius: 'var(--btn-radius)',
            fontSize: '15px',
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            transition: 'transform 0.2s'
          }} className="ai-banner-btn">
            Create AI Itinerary <Sparkles size={16} fill="var(--primary)" />
          </Link>
        </div>
      </div>

      {/* Personalized Recommendations Section */}
      <div style={{ maxWidth: '1280px', margin: '80px auto 40px', padding: '0 24px' }}>
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '26px', color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>Recommended for You</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>Personalized recommendations based on your preferences</p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '24px'
        }}>
          {recommendations.map((rec, idx) => (
            <div key={idx} className="glass-card" style={{ display: 'flex', gap: '16px', padding: '16px' }}>
              <div style={{ width: '100px', height: '100px', borderRadius: '12px', overflow: 'hidden', flexShrink: 0 }}>
                <img src={rec.image} alt={rec.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>{rec.type}</span>
                    <span style={{
                      fontSize: '9px',
                      fontWeight: 800,
                      backgroundColor: rec.tag === 'Best Value' ? 'var(--success-light)' : rec.tag === 'Budget Friendly' ? 'var(--primary-light)' : 'var(--accent-light)',
                      color: rec.tag === 'Best Value' ? 'var(--success)' : rec.tag === 'Budget Friendly' ? 'var(--primary)' : 'var(--accent)',
                      padding: '2px 8px',
                      borderRadius: '12px'
                    }}>{rec.tag}</span>
                  </div>
                  <h4 style={{ fontSize: '15px', color: 'var(--text-primary)', marginTop: '4px', fontWeight: 700 }}>{rec.title}</h4>
                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '2px', marginTop: '2px' }}>
                    <MapPin size={10} /> {rec.location}
                  </p>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>{rec.price}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '11px', fontWeight: 700, color: 'var(--accent)' }}>
                    <Star size={10} fill="var(--accent)" /> {rec.rating}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .destination-img:hover {
          transform: scale(1.08);
        }
        .ai-banner-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(255,255,255,0.25);
        }
      `}</style>
    </div>
  );
};
export default Home;
