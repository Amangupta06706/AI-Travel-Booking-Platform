import React from 'react';
import { Armchair } from 'lucide-react';

export const SeatGrid = ({ seatLayout = [], selectedSeats = [], onSeatToggle }) => {
  // Separate seats into Left Column (A) and Right Column (B)
  const leftColumnSeats = seatLayout.filter(seat => seat.seatId.startsWith('A'));
  const rightColumnSeats = seatLayout.filter(seat => seat.seatId.startsWith('B'));

  // Sort them numerically so they line up row by row (e.g. A1, A2, A3)
  const sortSeats = (seats) => {
    return [...seats].sort((a, b) => {
      const numA = parseInt(a.seatId.replace(/\D/g, ''));
      const numB = parseInt(b.seatId.replace(/\D/g, ''));
      return numA - numB;
    });
  };

  const sortedLeft = sortSeats(leftColumnSeats);
  const sortedRight = sortSeats(rightColumnSeats);

  // Group by row index (two seats per row on each side)
  const rows = [];
  const totalRows = Math.max(
    Math.ceil(sortedLeft.length / 2),
    Math.ceil(sortedRight.length / 2)
  );

  for (let i = 0; i < totalRows; i++) {
    rows.push({
      left: sortedLeft.slice(i * 2, i * 2 + 2),
      right: sortedRight.slice(i * 2, i * 2 + 2)
    });
  }

  const renderSeat = (seat) => {
    if (!seat) return <div key="empty" style={{ width: '40px' }} />;

    const isBooked = seat.isBooked;
    const isSelected = selectedSeats.includes(seat.seatId);

    let bgColor = 'var(--bg-secondary)';
    let border = '2px solid var(--border-color)';
    let color = 'var(--text-secondary)';
    let cursor = 'pointer';

    if (isBooked) {
      bgColor = 'var(--bg-tertiary)';
      border = '2px solid var(--border-color)';
      color = 'var(--text-muted)';
      cursor = 'not-allowed';
    } else if (isSelected) {
      bgColor = 'var(--primary)';
      border = '2px solid var(--primary)';
      color = '#FFFFFF';
    }

    return (
      <button
        key={seat.seatId}
        disabled={isBooked}
        onClick={() => onSeatToggle(seat.seatId)}
        title={`${seat.seatId} (${seat.type}) - ${isBooked ? 'Booked' : isSelected ? 'Selected' : 'Available'}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '44px',
          height: '44px',
          borderRadius: '8px',
          backgroundColor: bgColor,
          border: border,
          color: color,
          cursor: cursor,
          fontWeight: 700,
          fontSize: '11px',
          opacity: isBooked ? 0.4 : 1,
          transition: 'all 0.2s ease',
          position: 'relative'
        }}
        className={`seat-btn ${isSelected ? 'selected' : ''}`}
      >
        <Armchair size={14} style={{ marginBottom: '2px', color: isBooked ? 'var(--text-muted)' : isSelected ? '#FFFFFF' : 'var(--primary)' }} />
        {seat.seatId}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
      
      {/* Legend Indicator */}
      <div style={{ display: 'flex', gap: '16px', fontSize: '12px', fontWeight: 600 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '16px', height: '16px', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }} />
          Available ({seatLayout.filter(s => !s.isBooked && !selectedSeats.includes(s.seatId)).length})
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '16px', height: '16px', borderRadius: '4px', backgroundColor: 'var(--primary)' }} />
          Selected ({selectedSeats.length})
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '16px', height: '16px', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-tertiary)' }} />
          Booked ({seatLayout.filter(s => s.isBooked).length})
        </div>
      </div>

      {/* Bus Steering Wheel Indicator */}
      <div className="glass-card" style={{
        padding: '24px',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        minWidth: '240px'
      }}>
        {/* Front Dashboard / Windshield */}
        <div style={{
          height: '8px',
          backgroundColor: 'var(--text-muted)',
          borderRadius: '4px',
          width: '100%',
          marginBottom: '16px',
          display: 'flex',
          justifyContent: 'end'
        }} />

        {/* Rows */}
        {rows.map((row, idx) => (
          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '40px' }}>
            
            {/* Left Side (Column A seats) */}
            <div style={{ display: 'flex', gap: '8px' }}>
              {row.left[0] && renderSeat(row.left[0])}
              {row.left[1] && renderSeat(row.left[1])}
            </div>

            {/* Aisle Walkway spacer */}
            <div style={{ width: '20px', display: 'flex', justifyContent: 'center', fontSize: '9px', color: 'var(--text-muted)', fontWeight: 700 }}>
              {idx === 0 ? '▲' : ''}
            </div>

            {/* Right Side (Column B seats) */}
            <div style={{ display: 'flex', gap: '8px' }}>
              {row.right[0] && renderSeat(row.right[0])}
              {row.right[1] && renderSeat(row.right[1])}
            </div>

          </div>
        ))}

        {/* Back Row (Engine/Extra Seats) */}
        <div style={{
          marginTop: '12px',
          borderTop: '1px dashed var(--border-color)',
          paddingTop: '12px',
          textAlign: 'center',
          fontSize: '10px',
          color: 'var(--text-muted)'
        }}>
          EXIT DOOR / REAR
        </div>
      </div>
      
      <style>{`
        .seat-btn:hover:not(:disabled) {
          border-color: var(--primary) !important;
          transform: scale(1.05);
        }
        .seat-btn.selected:hover {
          background-color: var(--primary-hover) !important;
        }
      `}</style>
    </div>
  );
};
export default SeatGrid;
