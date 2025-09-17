import React, { useEffect, useState } from 'react';
import api from '../../api/api';

export default function ClientRequestsList({ token, onLogout }) {
  const [items, setItems] = useState([]);
  const [brokers, setBrokers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10); // default DRF page size
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [car, setCar] = useState('');
  const [ordering, setOrdering] = useState('-created_at');
  const [typing, setTyping] = useState(null);
  const [actionLoading, setActionLoading] = useState({});

  // Build query for filters
  const buildQuery = () => {
    const p = new URLSearchParams();
    p.set('page', String(page));
    if (search) p.set('search', search);
    if (status) p.set('status', status);
    if (car) p.set('car', car);
    if (ordering) p.set('ordering', ordering);
    return p.toString();
  };

  // Fetch client requests
  const fetchItems = async () => {
    try {
      setLoading(true);
      setError('');
      const qs = buildQuery();
      const res = await api.get(`/clientrequests/${qs ? `?${qs}` : ''}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Handle DRF paginated response
      if (res.data?.results) {
        setItems(res.data.results);
        setTotalCount(res.data.count || 0);
      } else if (Array.isArray(res.data)) {
        setItems(res.data);
        setTotalCount(res.data.length);
      } else {
        setItems([]);
        setTotalCount(0);
      }
    } catch (err) {
      if (err.response?.status === 401) onLogout();
      else setError(err.response?.data?.detail || err.message || 'Failed to load client requests');
    } finally {
      setLoading(false);
    }
  };

  // Fetch brokers (optional list)
  const fetchBrokers = async () => {
    try {
      const res = await api.get('/brokers/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBrokers(res.data?.results || res.data || []);
    } catch (err) {
      console.error("Failed to fetch brokers", err.message);
    }
  };

  useEffect(() => { fetchItems(); }, [token, page, status, car, ordering]);
  useEffect(() => { fetchBrokers(); }, [token]);

  // Debounced search
  useEffect(() => {
    if (typing) clearTimeout(typing);
    const t = setTimeout(() => {
      setPage(1); // reset page on new search
      fetchItems();
    }, 400);
    setTyping(t);
  }, [search]);

  // Accept / Reject handlers
  const handleAction = async (id, action) => {
    setActionLoading(l => ({ ...l, [id]: true }));
    try {
      await api.post(`/clientrequests/${id}/${action}/`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchItems();
    } catch (err) {
      alert(err.response?.data?.detail || err.message || `Failed to ${action}`);
    } finally {
      setActionLoading(l => ({ ...l, [id]: false }));
    }
  };

  // Split items
  const mainItems = items.filter(a => a.status !== 'rejected' && a.status !== 'accepted');
  const rejectedItems = items.filter(a => a.status === 'rejected');

  // Pagination logic
  const totalPages = Math.ceil(totalCount / pageSize);
  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <div style={styles.wrapper}>
      <h1 style={styles.heading}>Client Requests</h1>

      {/* Filters */}
      <div style={styles.filterRow}>
        <input placeholder="Search (name, email, phone, ref)" value={search} onChange={(e) => setSearch(e.target.value)} style={styles.input} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={styles.input}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
        </select>
        <input placeholder="Car ID" value={car} onChange={(e) => setCar(e.target.value)} style={styles.input} />
        <select value={ordering} onChange={(e) => setOrdering(e.target.value)} style={styles.input}>
          <option value="-created_at">Newest</option>
          <option value="created_at">Oldest</option>
        </select>
      </div>

      {loading ? (
        <div style={styles.stateBox}>Loading…</div>
      ) : error ? (
        <div style={{ ...styles.stateBox, color: '#B91C1C' }}>{error}</div>
      ) : (
        <>
          {/* Main Table */}
          <div style={styles.card}>
            <div style={styles.thRow}>
              <div>Reference</div>
              <div>Client</div>
              <div>Car</div>
              <div>Status</div>
              <div>Preferred Date</div>
              <div>Notes</div>
              <div>Action</div>
            </div>
            {mainItems.map(a => (
              <div key={a.id || a.reference_number} style={styles.tdRow}>
                <div style={{ fontWeight: 700 }}>{a.reference_number}</div>
                <div>{a.client_name} </div>
                <div>{a.car}</div>
                <div><span style={styles.badge(a.status)}>{a.status}</span></div>
                <div style={styles.dateTime}>
  {a.preferred_datetime ? (
    <>
      <div style={styles.date}>
        {new Date(a.preferred_datetime).toLocaleDateString()}
      </div>
      <div style={styles.time}>
        {new Date(a.preferred_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </div>
    </>
  ) : '—'}
</div>

                <div style={styles.notes}>{a.message || '—'}</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {a.status === 'pending' && (
                    <>
                      <button
                        style={styles.acceptBtn}
                        disabled={actionLoading[a.id]}
                        onClick={() => handleAction(a.id, 'accept')}
                      >Accept</button>
                      <button
                        style={styles.rejectBtn}
                        disabled={actionLoading[a.id]}
                        onClick={() => handleAction(a.id, 'reject')}
                      >Reject</button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {mainItems.length === 0 && <div style={styles.stateBox}>No client requests found.</div>}
          </div>

          {/* Rejected Requests */}
          {rejectedItems.length > 0 && (
            <div style={{ marginTop: 32 }}>
              <h3 style={{ margin: '16px 0 8px 0', color: '#7F1D1D' }}>Rejected Requests</h3>
              <div style={{ ...styles.card, border: '1px solid #FECACA' }}>
                <div style={{ ...styles.thRow, background: '#FEE2E2', color: '#7F1D1D' }}>
                  <div>Reference</div>
                  <div>Client</div>
                  <div>Car</div>
                  <div>Status</div>
                  <div>Preferred Date</div>
                  <div>Notes</div>
                </div>
                {rejectedItems.map(a => (
                  <div key={a.id || a.reference_number} style={styles.tdRow}>
                    <div style={{ fontWeight: 700 }}>{a.reference_number}</div>
                    <div>{a.client_name} </div>
                    <div>{a.car}</div>
                    <div><span style={styles.badge(a.status)}>{a.status}</span></div>
                    <div style={styles.dateTime}>
  {a.preferred_datetime ? (
    <>
      <div style={styles.date}>
        {new Date(a.preferred_datetime).toLocaleDateString()}
      </div>
      <div style={styles.time}>
        {new Date(a.preferred_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </div>
    </>
  ) : '—'}
</div>

                    <div style={styles.notes}>{a.message || '—'}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pagination */}
         {/* Pagination */}
{totalPages > 1 && (
  <div style={styles.pagination}>
    <button
      onClick={() => setPage(Math.max(1, page - 1))}
      disabled={page === 1}
      style={{
        ...styles.pageBtn,
        background: '#FFFFFF',
        color: '#000',
        border: '1px solid #ccc',
        cursor: page === 1 ? 'not-allowed' : 'pointer',
      }}
    >
      Prev
    </button>

    {pages.map(num => (
      <button
        key={num}
        onClick={() => setPage(num)}
        style={{
          ...styles.pageBtn,
          background: '#FFFFFF',
          color: '#000',
          border: num === page ? '2px solid #34D399' : '1px solid #ccc',
          cursor: 'pointer',
        }}
      >
        {num}
      </button>
    ))}

    <button
      onClick={() => setPage(Math.min(totalPages, page + 1))}
      disabled={page === totalPages}
      style={{
        ...styles.pageBtn,
        background: '#FFFFFF',
        color: '#000',
        border: '1px solid #ccc',
        cursor: page === totalPages ? 'not-allowed' : 'pointer',
      }}
    >
      Next
    </button>
  </div>
)}

        </>
      )}
    </div>
  );
}

const styles = {
  wrapper: { maxWidth: 1100, margin: '0 auto', fontFamily: "'Inter', sans-serif" },
  heading: { margin: 0, fontSize: 24, fontWeight: 700, marginBottom: 20, color: '#1E293B' },
  filterRow: { display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  input: { padding: '8px 12px', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 14, flex: '1 1 auto' },

  card: {
    border: '1px solid #E2E8F0',
    borderRadius: 16,
    overflow: 'hidden',
    background: '#FFFFFF',
    boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
    minWidth: 700,          // Ensure minimum width so columns don't shrink too much
  },

  thRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1.5fr 1fr 1fr 1.5fr 2fr 1fr',
    padding: '12px 16px',
    background: '#F8FAFC',
    color: '#475569',
    fontSize: 12,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    alignItems: 'center',      // Vertically align header cells
    whiteSpace: 'nowrap',      // Prevent header text from wrapping
    overflow: 'hidden',        // Hide overflow text
    boxSizing: 'border-box',   // Include padding inside width calculations
  },

  tdRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1.5fr 1fr 1fr 1.5fr 2fr 1fr',
    padding: '14px 16px',
    borderTop: '1px solid #F1F5F9',
    fontSize: 14,
    alignItems: 'center',
    boxSizing: 'border-box',
  },

  notes: { color: '#64748B', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  stateBox: { padding: 24, textAlign: 'center', color: '#64748B' },

  // Buttons
  acceptBtn: {
    padding: '8px 12px',
    borderRadius: 8,
    fontWeight: 700,
    border: 'none',
    cursor: 'pointer',
    color: '#fff',
    background: 'linear-gradient(90deg,#34D399,#059669)',
    transition: '0.2s'
  },
  rejectBtn: {
    padding: '8px 12px',
    borderRadius: 8,
    fontWeight: 700,
    border: 'none',
    cursor: 'pointer',
    color: '#fff',
    background: 'linear-gradient(90deg,#F87171,#DC2626)',
    transition: '0.2s'
  },
  pageBtn: {
    padding: '8px 14px',
    borderRadius: 8,
    border: 'none',
    fontWeight: 600,
    background: 'linear-gradient(90deg,#6366F1,#3B82F6)',
    color: '#fff',
    cursor: 'pointer'
  },

  // Pagination
  pagination: { display: 'flex', justifyContent: 'center', gap: 6, marginTop: 24, flexWrap: 'wrap' },

  // Badges
  badge: (status) => ({
    padding: '4px 10px',
    borderRadius: 999,
    background: status === 'accepted' ? '#D1FAE5' : status === 'rejected' ? '#FEE2E2' : '#E5E7EB',
    color: status === 'accepted' ? '#065F46' : status === 'rejected' ? '#7F1D1D' : '#374151',
    fontSize: 12,
    fontWeight: 700,
    textTransform: 'capitalize'
  })
};
