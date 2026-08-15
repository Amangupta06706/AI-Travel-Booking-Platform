import React from 'react';

export const SkeletonLoader = ({ count = 3, type = 'card' }) => {
  const items = Array(count).fill(0);

  if (type === 'list') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
        {items.map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '72px', width: '100%' }} />
        ))}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      {items.map((_, i) => (
        <div key={i} className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center' }}>
            <div className="skeleton" style={{ height: '24px', width: '150px' }} />
            <div className="skeleton" style={{ height: '24px', width: '80px' }} />
          </div>
          <div className="skeleton" style={{ height: '16px', width: '100%' }} />
          <div className="skeleton" style={{ height: '16px', width: '60%' }} />
          <div style={{ display: 'flex', justifyContent: 'end', marginTop: '8px' }}>
            <div className="skeleton" style={{ height: '36px', width: '120px', borderRadius: '12px' }} />
          </div>
        </div>
      ))}
    </div>
  );
};
export default SkeletonLoader;
