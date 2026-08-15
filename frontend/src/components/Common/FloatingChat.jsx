import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { MessageSquare, X, Send, Bot, Sparkles, Plane, Hotel, Bus } from 'lucide-react';
import { api } from '../../services/api';

export const FloatingChat = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: `Hello ${user ? user.name : 'there'}! I am your AI Travel Assistant. Ask me anything like:\n\n✈️ "Find a cheap flight from Delhi to Mumbai"\n🏨 "Find a hotel near Mumbai airport under ₹8000"\n🚌 "Find a bus from Delhi to Jaipur tomorrow"\n\nHow can I help you travel today?`
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputValue;
    if (!text.trim()) return;

    if (!user) {
      alert('Please login to chat with the AI Travel Assistant.');
      navigate('/login');
      return;
    }

    // Add user message to state
    const newMessages = [...messages, { sender: 'user', text }];
    setMessages(newMessages);
    if (!textToSend) setInputValue('');
    setLoading(true);

    try {
      // Build history for backend AI API (limit to last 6 messages to save tokens)
      const apiHistory = messages.slice(-6).map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const res = await api.post('/ai/chat', {
        message: text,
        history: apiHistory
      });

      if (res.success) {
        // AI returns structured JSON { text, action, searchParams, recommendations }
        setMessages(prev => [
          ...prev,
          {
            sender: 'ai',
            text: res.data.text,
            action: res.data.action,
            searchParams: res.data.searchParams,
            recommendations: res.data.recommendations
          }
        ]);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setMessages(prev => [
        ...prev,
        { sender: 'ai', text: 'Sorry, I encountered an issue connecting to the AI brain. Please try again in a moment.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleActionClick = (msg) => {
    const { action, searchParams } = msg;
    if (!searchParams) return;

    let path = '';
    let query = '';

    if (action === 'SEARCH_FLIGHTS') {
      path = '/flights';
      query = `?from=${encodeURIComponent(searchParams.from || '')}&to=${encodeURIComponent(searchParams.to || '')}&departureDate=${searchParams.departureDate || ''}&passengers=1&classType=Economy&tripType=oneway`;
    } else if (action === 'SEARCH_HOTELS') {
      path = '/hotels';
      query = `?location=${encodeURIComponent(searchParams.location || '')}&checkIn=${new Date().toISOString().split('T')[0]}&checkOut=${new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]}&guests=1&rooms=1`;
    } else if (action === 'SEARCH_BUSES') {
      path = '/buses';
      query = `?from=${encodeURIComponent(searchParams.from || '')}&to=${encodeURIComponent(searchParams.to || '')}&departureDate=${searchParams.departureDate || ''}&passengers=1`;
    }

    if (path) {
      navigate(`${path}${query}`);
      setIsOpen(false); // Close chat drawer
    }
  };

  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 1000 }}>
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary)',
            color: '#FFFFFF',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(99, 102, 241, 0.4)',
            transition: 'all 0.3s ease',
            position: 'relative'
          }}
          className="chat-toggle-btn"
        >
          <MessageSquare size={26} />
          <span style={{
            position: 'absolute',
            top: '-2px',
            right: '-2px',
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: '#10b981',
            border: '2px solid #FFFFFF'
          }} />
        </button>
      )}

      {/* Chat window panel */}
      {isOpen && (
        <div className="glass-card fade-in" style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: '380px',
          height: '520px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 12px 48px rgba(0, 0, 0, 0.25)',
          padding: 0,
          overflow: 'hidden',
          borderRadius: '20px'
        }}>
          {/* Header */}
          <div style={{
            padding: '16px 20px',
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Bot size={20} />
              </div>
              <div>
                <h4 style={{ fontSize: '15px', fontWeight: 700 }}>AI Travel Assistant</h4>
                <span style={{ fontSize: '10px', display: 'flex', alignItems: 'center', gap: '4px', opacity: 0.9 }}>
                  <Sparkles size={8} /> Online & Ready
                </span>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: '#FFFFFF', cursor: 'pointer' }}>
              <X size={20} />
            </button>
          </div>

          {/* Messages Body */}
          <div className="chat-messages-body" style={{
            flex: 1,
            padding: '20px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            backgroundColor: 'var(--bg-primary)'
          }}>
            {messages.map((msg, idx) => (
              <div key={idx} style={{
                alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start'
              }}>
                <div style={{
                  padding: '12px 16px',
                  borderRadius: msg.sender === 'user' ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
                  backgroundColor: msg.sender === 'user' ? 'var(--primary)' : 'var(--bg-secondary)',
                  color: msg.sender === 'user' ? '#FFFFFF' : 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: 600,
                  whiteSpace: 'pre-wrap',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                  border: msg.sender === 'user' ? 'none' : '1px solid var(--border-color)',
                  lineHeight: '1.5'
                }}>
                  {msg.text}
                </div>

                {/* Recommendations Box Widget */}
                {msg.recommendations && msg.recommendations.length > 0 && (
                  <div className="glass-card" style={{
                    marginTop: '8px',
                    padding: '12px',
                    width: '100%',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    {msg.recommendations.map((rec, rIdx) => (
                      <div key={rIdx} style={{ fontSize: '12px', borderBottom: rIdx < msg.recommendations.length - 1 ? '1px solid var(--border-color)' : 'none', paddingBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: 'var(--primary)' }}>
                          {rec.type === 'FLIGHT' ? <Plane size={12} /> : rec.type === 'HOTEL' ? <Hotel size={12} /> : <Bus size={12} />}
                          {rec.title}
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginTop: '2px' }}>{rec.details}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                          <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>₹{rec.price}</span>
                          <button
                            onClick={() => handleActionClick(msg)}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: 'var(--primary-light)',
                              color: 'var(--primary)',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '10px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Book Now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Direct Action Link */}
                {msg.action && msg.action !== 'NONE' && !msg.recommendations?.length && (
                  <button
                    onClick={() => handleActionClick(msg)}
                    style={{
                      marginTop: '6px',
                      padding: '8px 12px',
                      backgroundColor: 'var(--primary-light)',
                      color: 'var(--primary)',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    View Search Results &rarr;
                  </button>
                )}
              </div>
            ))}
            
            {loading && (
              <div style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '12px', backgroundColor: 'var(--bg-tertiary)', fontSize: '12px', color: 'var(--text-muted)' }}>
                <span className="dot-loading">AI is thinking...</span>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions buttons */}
          <div style={{
            display: 'flex',
            gap: '6px',
            padding: '8px 16px',
            backgroundColor: 'var(--bg-primary)',
            overflowX: 'auto',
            borderTop: '1px solid var(--border-color)'
          }}>
            <button onClick={() => handleSend('Flights Delhi to Mumbai')} style={{ padding: '6px 12px', border: '1px solid var(--border-color)', borderRadius: '12px', fontSize: '11px', fontWeight: 600, backgroundColor: 'var(--bg-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              ✈️ Flights to Mumbai
            </button>
            <button onClick={() => handleSend('hotels in Goa under 6000')} style={{ padding: '6px 12px', border: '1px solid var(--border-color)', borderRadius: '12px', fontSize: '11px', fontWeight: 600, backgroundColor: 'var(--bg-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              🏨 Goa Hotels
            </button>
            <button onClick={() => handleSend('Bus Delhi to Jaipur tomorrow')} style={{ padding: '6px 12px', border: '1px solid var(--border-color)', borderRadius: '12px', fontSize: '11px', fontWeight: 600, backgroundColor: 'var(--bg-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              🚌 Delhi to Jaipur Bus
            </button>
          </div>

          {/* Footer Input */}
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <input
              type="text"
              placeholder="Ask anything about flights, hotels..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyPress}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: 'var(--btn-radius)',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                fontSize: '13px'
              }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!inputValue.trim() || loading}
              style={{
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                border: 'none',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)'
              }}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
      
      <style>{`
        .chat-toggle-btn:hover {
          transform: scale(1.1) rotate(-5deg);
          box-shadow: 0 10px 36px rgba(99, 102, 241, 0.5);
        }
        @keyframes blink {
          0% { opacity: .2; }
          20% { opacity: 1; }
          100% { opacity: .2; }
        }
        .dot-loading {
          font-style: italic;
        }
      `}</style>
    </div>
  );
};
export default FloatingChat;
