import React from 'react';

export default function Modal({ isOpen, onClose, title, children, footer }) {
  if (!isOpen) return null;

  return (
    <div style={overlay} onClick={onClose}>
      <div style={modal} onClick={e => e.stopPropagation()}>
        <button style={close} onClick={onClose}>✕</button>
        <h2 style={{ marginBottom: 16 }}>{title}</h2>
        <div style={scrollableForm}>{children}</div>
        {footer && <div style={footerButtons}>{footer}</div>}
      </div>
    </div>
  );
}

/* Reuse your existing styles */
const overlay = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 };
const modal = { background: '#F9FAFB', padding: 24, borderRadius: 16, width: 'min(700px, 95vw)', position: 'relative', display: 'flex', flexDirection: 'column', maxHeight: '90vh', boxShadow: '0 8px 24px rgba(0,0,0,0.15)' };
const scrollableForm = { display: 'grid', gap: 12, overflowY: 'auto', maxHeight: '60vh', paddingRight: 8 };
const footerButtons = { display: 'flex', gap: 12, marginTop: 16, justifyContent: 'flex-end' };
const close = { position: 'absolute', top: 12, right: 12, border: 'none', background: 'transparent', fontSize: 18, cursor: 'pointer', color: '#64748B' };
