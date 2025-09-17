import React, { useEffect, useState } from 'react';
import api from '../../api/api';

export default function HistoryList({ token, onLogout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const fetchItems = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/transactions/?page=${page}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = Array.isArray(res.data) ? res.data : (res.data?.results || []);
      setItems(data);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        onLogout();
      } else {
        setError(err.response?.data?.detail || err.message || 'Failed to load history');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, [token, page]);

  if (loading) return (<div style={{ padding: 40, textAlign: 'center' }}>Loading history…</div>);
  if (error) return (<div style={{ padding: 40, textAlign: 'center' }}>{error}</div>);

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>Transaction History</h1>
          <p style={{ margin: 0, color: '#64748B' }}>All payments recorded for sold cars</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setPage(Math.max(1, page - 1))} style={btn('#E5E7EB', '#0F172A')}>Prev</button>
          <span style={{ alignSelf: 'center', color: '#64748B' }}>Page {page}</span>
          <button onClick={() => setPage(page + 1)} style={btn('#E5E7EB', '#0F172A')}>Next</button>
        </div>
      </div>
      <div style={{ border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr 1fr', padding: '10px 14px', background: '#F8FAFC', color: '#475569', fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>
          <div>Reference</div>
          <div>Sold Car Ref</div>
          <div>Amount (QAR)</div>
          <div>Method</div>
          <div>Date</div>
        </div>
        {items.map(it => (
          <div key={it.id || it.reference_number} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr 1fr', padding: '12px 14px', borderTop: '1px solid #F1F5F9', fontSize: 14 }}>
            <div style={{ fontWeight: 700, color: '#0F172A' }}>{it.reference_number}</div>
            <div style={{ color: '#0F172A' }}>{it.sold_car}</div>
            <div style={{ color: '#0F172A' }}>{it.amount != null ? `QAR ${Number(it.amount).toLocaleString()}` : '—'}</div>
            <div style={{ color: '#0F172A' }}>{it.payment_method || '—'}</div>
            <div style={{ color: '#0F172A' }}>{it.transaction_date ? new Date(it.transaction_date).toLocaleString() : '—'}</div>
          </div>
        ))}
        {items.length === 0 && (
          <div style={{ padding: 24, textAlign: 'center', color: '#64748B' }}>No transactions found.</div>
        )}
      </div>
    </div>
  );
}

const btn = (bg, color) => ({ padding: '8px 12px', borderRadius: 8, border: 'none', background: bg, color, fontWeight: 700, cursor: 'pointer' });
