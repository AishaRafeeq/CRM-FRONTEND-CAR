import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import SalesList from '../sales/SalesList';

export default function ScheduledViewings({ token, onLogout }) {
  const [viewings, setViewings] = useState([]);
  const [removedViewings, setRemovedViewings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [processingIds, setProcessingIds] = useState([]);
  const [search, setSearch] = useState("");

  // Details modal
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsId, setDetailsId] = useState(null);
  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Sale modal state
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [saleForm, setSaleForm] = useState({ viewer_name: '', price: '', bargained_price: '', final_price: '', customer_details: '', notes: '', payment_method: 'cash', paid_status: 'pending' });
  const [saleViewingId, setSaleViewingId] = useState(null);
  const [saleViewingRef, setSaleViewingRef] = useState('');
  const [saleScheduledOptions, setSaleScheduledOptions] = useState([]);
  const [saleSelectedScheduledId, setSaleSelectedScheduledId] = useState('');
  const [saleLookupError, setSaleLookupError] = useState('');
  const [saleSubmitting, setSaleSubmitting] = useState(false);

  

  const navigate = useNavigate();

  // Resolve absolute media host from API baseURL
  const mediaHost = useMemo(() => {
    try {
      const base = api.defaults.baseURL || '';
      return base.replace(/\/?api\/?$/, '');
    } catch { return ''; }
  }, []);

  const resolveImage = (src) => {
  if (!src) return PLACEHOLDER_DATA_URI;

  // Already a complete base64 or external URL → return directly
  if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) {
    return src;
  }

  // Normalize relative paths to always use mediaHost
  let normalized = src.startsWith('/') ? src : `/${src}`;
  return `${mediaHost}${normalized}`;
};


  // Debug function to log image resolution
  const debugImage = (src, context) => {
    console.log(`Image resolution for ${context}:`, {
      original: src,
      resolved: resolveImage(src),
      mediaHost: mediaHost
    });
  };

  const buildQuery = () => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    if (filterStatus && filterStatus !== 'all') params.set('status', filterStatus);
    return params.toString();
  };

  const fetchRemoved = async () => {
    try {
      const res = await api.get('/viewings/?status=not_interested&page=1', { headers: { Authorization: `Bearer ${token}` } });
      const data = Array.isArray(res.data) ? res.data : (res.data?.results || []);
      setRemovedViewings(data);
    } catch(_) { /* non-blocking */ }
  };

  const fetchViewings = async () => {
    try {
      setLoading(true);
      setError('');
      const qs = buildQuery();
      const url = `/viewings/${qs ? `?${qs}` : ''}`;
      const response = await api.get(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = Array.isArray(response.data) ? response.data : (response.data?.results || []);
      setViewings(data);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        onLogout();
      } else {
        const serverMsg = err.response?.data?.detail || err.message || '';
        setError(`Failed to load scheduled viewings. ${serverMsg}`.trim());
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchScheduledViews = async () => {
    const res = await api.get('/viewings/', {
      params: { status: 'interested' },
      headers: { Authorization: `Bearer ${token}` }
    });
    setViewings(res.data.results || []);
  };

  const refreshLists = async () => {
    await Promise.all([fetchViewings(), fetchRemoved()]);
  };

  // Add this function:
  const refreshScheduledViews = () => {
    fetchViewings();
    fetchRemoved();
  };

  useEffect(() => { fetchViewings(); fetchRemoved(); }, [token, filterStatus, page]);

  const setBusy = (id, busy) => {
    setProcessingIds(prev => busy ? [...prev, id] : prev.filter(x => x !== id));
  };

  // Optimistic status handlers
  const optimisticallyMove = (id, toRemoved) => {
    if (toRemoved) {
      const v = viewings.find(x => x.id === id);
      if (!v) return;
      setViewings(prev => prev.filter(x => x.id !== id));
      setRemovedViewings(prev => [{ ...v, status: 'not_interested' }, ...prev]);
    } else {
      const v = removedViewings.find(x => x.id === id);
      if (!v) return;
      setRemovedViewings(prev => prev.filter(x => x.id !== id));
      setViewings(prev => [{ ...v, status: 'pending' }, ...prev]);
    }
  };

  // Only allow status change between pending and interested in main list
  const onStatusChange = (viewing) => (async (e) => {
    const id = viewing.id;
    const target = e.target.value;
    const prevStatus = viewing.status || 'pending';

    if (target === prevStatus) return;

    if (target === 'pending') {
      try {
        setBusy(id, true);
        await api.post('/viewings/reset_status/', { ids: [id] }, { headers: { Authorization: `Bearer ${token}` } });
        setViewings(prev => prev.map(v => v.id === id ? { ...v, status: 'pending' } : v));
      } catch (err) {
        alert('Failed to reset status.');
      } finally {
        setBusy(id, false);
      }
    } else if (target === 'interested') {
      try {
        setBusy(id, true);
        await api.post(`/viewings/${id}/mark_interested/`, {}, { headers: { Authorization: `Bearer ${token}` } });
        setViewings(prev => prev.map(v => v.id === id ? { ...v, status: 'interested' } : v));
        // Removed: openSaleModal(viewing);
        // No sale modal should pop up here
      } catch (err) {
        alert('Failed to mark interested.');
      } finally {
        setBusy(id, false);
      }
    }
  });

  // Details
  const openDetails = async (id) => {
    setDetailsOpen(true);
    setDetailsId(id);
    setDetails(null);
    try {
      setDetailsLoading(true);
      const res = await api.get(`/viewings/${id}/`, { headers: { Authorization: `Bearer ${token}` } });
      console.log('Details response:', res.data); // Debug log
      setDetails(res.data);
    } catch (err) {
      console.error('Error fetching details:', err);
      setDetails(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Sale modal (same as saleslist)
  const openSaleModal = async (viewing) => {
    setSaleViewingId(viewing.id);
    setSaleViewingRef(viewing.reference_number || '');
    setSaleLookupError('');
    setSaleSelectedScheduledId('');
    setSaleScheduledOptions([]);
    setSaleForm({
      viewer_name: viewing.client_name || '',
      price: viewing.car_price || '',
      bargained_price: '',
      final_price: viewing.car_price || '',
      customer_details: `${viewing.client_name || ''} | ${viewing.client_phone || ''}`.trim(),
      notes: '',
      payment_method: 'cash',
      paid_status: 'pending',
    });
    setSaleModalOpen(true);
          try {
        // Use the viewing ID directly since we're working with viewing requests
        setSaleSelectedScheduledId(String(viewing.id));
        setSaleScheduledOptions([{ id: viewing.id, reference_number: viewing.reference_number }]);
      } catch { /* ignore */ }
  };

  const submitSale = async () => {
    if (!saleViewingId) return;
    try {
      setSaleSubmitting(true);
      if (!saleSelectedScheduledId) {
        setSaleLookupError('Select a Scheduled View for this sale.'); setSaleSubmitting(false); return;
      }
      const body = {
        scheduled_view: Number(saleSelectedScheduledId),
        viewer_name: saleForm.viewer_name,
        price: saleForm.price ? Number(saleForm.price) : 0,
        bargained_price: saleForm.bargained_price ? Number(saleForm.bargained_price) : null,
        final_price: saleForm.final_price ? Number(saleForm.final_price) : 0,
        customer_details: saleForm.customer_details,
        notes: saleForm.notes || null,
        payment_method: saleForm.payment_method,
        paid_status: saleForm.paid_status,
      };
      
      // Step 1: Create the processed sale
      const saleResponse = await api.post('/processedsales/', body, { headers: { Authorization: `Bearer ${token}` } });
      
      if (saleResponse.data) {
        // Step 2: Mark the viewing as sold
        try {
          await api.post(`/viewings/${saleViewingId}/mark_sold/`, {}, {
            headers: { Authorization: `Bearer ${token}` }
          });
        } catch (markSoldError) {
          console.warn('Could not mark viewing as sold:', markSoldError);
          // Continue anyway as the sale was created successfully
        }
        
        setSaleModalOpen(false);
        // Remove from scheduled viewings after sale
        setViewings(prev => prev.filter(v => v.id !== saleViewingId));
        fetchScheduledViews();
        navigate('/admin/sales');
      }
    } catch (err) {
      const msg = err?.response?.data?.detail || err?.message || 'Failed to process sale.'; setSaleLookupError(msg); alert(msg);
    } finally { setSaleSubmitting(false); }
  };

  // Filter options: pending, interested, all (pending+interested), not_interested (history)
  const filterOptions = [
    { value: 'pending', label: 'Pending' },
    { value: 'interested', label: 'Interested' },
    { value: 'all', label: 'All (Pending & Interested)' },
    { value: 'not_interested', label: 'History (Not Interested)' }
  ];

  // Filter viewings for "all" and search
  const filteredViewings = useMemo(() => {
    let list = viewings;
    if (filterStatus === 'all') {
      list = viewings.filter(v => v.status === 'pending' || v.status === 'interested');
    }
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      list = list.filter(v =>
        (v.car_make_model && v.car_make_model.toLowerCase().includes(s)) ||
        (v.client_name && v.client_name.toLowerCase().includes(s)) ||
        (v.reference_number && v.reference_number.toLowerCase().includes(s)) ||
        (v.broker_name && v.broker_name.toLowerCase().includes(s)) ||
        (v.client_phone && v.client_phone.toLowerCase().includes(s))
      );
    }
    return list;
  }, [viewings, filterStatus, search]);

  // Search for history table
  const filteredRemovedViewings = useMemo(() => {
    if (!search.trim()) return removedViewings;
    const s = search.trim().toLowerCase();
    return removedViewings.filter(v =>
      (v.car_make_model && v.car_make_model.toLowerCase().includes(s)) ||
      (v.client_name && v.client_name.toLowerCase().includes(s)) ||
      (v.reference_number && v.reference_number.toLowerCase().includes(s)) ||
      (v.broker_name && v.broker_name.toLowerCase().includes(s)) ||
      (v.client_phone && v.client_phone.toLowerCase().includes(s))
    );
  }, [removedViewings, search]);

  // Main table pagination state
const [mainPage, setMainPage] = useState(1);
const mainPageSize = 10;
const mainTotalPages = Math.max(1, Math.ceil(filteredViewings.length / mainPageSize));
const pagedMainViewings = useMemo(() => {
  const start = (mainPage - 1) * mainPageSize;
  return filteredViewings.slice(start, start + mainPageSize);
}, [filteredViewings, mainPage, mainPageSize]);
useEffect(() => {
  if (mainPage > mainTotalPages) setMainPage(1);
  // eslint-disable-next-line
}, [mainTotalPages]);

// History table pagination state
const [historyPage, setHistoryPage] = useState(1);
const historyPageSize = 10;
const historyTotalPages = Math.max(1, Math.ceil(filteredRemovedViewings.length / historyPageSize));
const pagedHistoryViewings = useMemo(() => {
  const start = (historyPage - 1) * historyPageSize;
  return filteredRemovedViewings.slice(start, start + historyPageSize);
}, [filteredRemovedViewings, historyPage, historyPageSize]);
useEffect(() => {
  if (historyPage > historyTotalPages) setHistoryPage(1);
  // eslint-disable-next-line
}, [historyTotalPages]);

  if (loading) {
    return (
      <div style={loadingContainerStyle}>
        <div style={loadingSpinnerStyle}></div>
        <p style={loadingTextStyle}>Loading scheduled viewings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={errorContainerStyle}>
        <div style={errorIconStyle}>⚠️</div>
        <h3 style={errorTitleStyle}>Unable to Load Viewings</h3>
        <p style={errorTextStyle}>{error}</p>
        <button onClick={refreshLists} style={retryButtonStyle}>
          <i className="fas fa-redo" style={{ marginRight: 8 }}></i>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div>
          <h1 style={titleStyle}>Scheduled Viewings</h1>
          <p style={subtitleStyle}>Review, update status, and process sales</p>
        </div>
        <div style={filterContainerStyle}>
          <input
            type="text"
            placeholder="Search by car, client, ref, broker, phone..."
            value={search}
            onChange={e => { setSearch(e.target.value); setMainPage(1); setHistoryPage(1); }}
            style={{
              padding: "7px 12px",
              borderRadius: 7,
              border: "1px solid #E5E7EB",
              marginRight: 12,
              fontSize: 15,
              minWidth: 220
            }}
          />
          <select
            value={filterStatus}
            onChange={(e) => { setPage(1); setFilterStatus(e.target.value); }}
            style={filterSelectStyle}
          >
            {filterOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Header for Main Table (keep flex: 2 for all columns for even spacing) */}
      <div style={{ ...rowStyle, ...tableHeaderStyle }}>
        <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>Car</div>
        <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>Client</div>
        <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>Preferred</div>
        <div style={{ ...cellBaseStyle, flex: 3, justifyContent: 'flex-start', textAlign: 'left' }}>Broker</div>
        <div style={{ ...cellBaseStyle, flex: 3, justifyContent: 'flex-start', textAlign: 'left' }}>Ref</div>
        <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>Status</div>
      </div>

      {/* Card-like Table (use the same flex and alignment for each cell) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {pagedMainViewings.map((v, idx) => {
          const busy = processingIds.includes(v.id);
          const isInterested = v.status === 'interested';
          const formatPrice = (price) => {
            if (!price) return '';
            if (typeof price === 'string') {
              const cleanPrice = price.replace(/[$,]/g, '');
              const numPrice = parseFloat(cleanPrice);
              return isNaN(numPrice) ? price : `${numPrice.toLocaleString()} QAR`;
            }
            return `${Number(price).toLocaleString()} QAR`;
          };
          return (
            <div
              key={v.id}
              style={{
                ...rowStyle,
                background: isInterested ? '#D1FADF' : '#FFFFFF',
                borderBottom: idx !== filteredViewings.length - 1 ? '1px solid #E5E7EB' : 'none',
                marginBottom: 0,
                boxShadow: 'none',
                cursor: 'pointer'
              }}
              onClick={(e) => {
                const tag = e.target.tagName.toLowerCase();
                if (tag === 'select' || tag === 'button' || e.target.closest('button') || e.target.closest('select')) return;
                openDetails(v.id);
              }}
            >
              <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ color: v.car_is_sold ? '#B91C1C' : '#0F172A', fontWeight: 700 }}>
                    {v.car_is_sold ? 'Sold Out' : v.car_make_model || 'Car'}
                  </span>
                  <span style={{ fontSize: 12, color: '#64748B' }}>{formatPrice(v.car_price)}</span>
                </div>
              </div>
              <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600, color: '#0F172A' }}>{v.client_name}</span>
                  <span style={{ fontSize: 12, color: '#64748B' }}>{v.client_phone || ''}</span>
                </div>
              </div>
              <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                <span style={{ color: '#0F172A' }}>
                  {v.preferred_datetime ? new Date(v.preferred_datetime).toLocaleString() : '—'}
                </span>
              </div>
              <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                <span style={{ color: '#0F172A' }}>{v.broker_name || '—'}</span>
              </div>
              <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                <span style={{ color: '#0F172A' }}>{v.reference_number}</span>
              </div>
              <div style={{ ...cellBaseStyle, flex: 2, flexDirection: 'row', gap: 6, justifyContent: 'flex-start', textAlign: 'left' }}>
                <select
                  disabled={busy}
                  value={v.status || 'pending'}
                  onChange={async (e) => {
                    const target = e.target.value;
                    if (target === 'not_interested') {
                      setBusy(v.id, true);
                      await api.post(`/viewings/${v.id}/mark_not_interested/`, {}, { headers: { Authorization: `Bearer ${token}` } });
                      setBusy(v.id, false);
                      refreshLists();
                    } else {
                      onStatusChange(v)(e);
                    }
                  }}
                  style={{
                    ...statusSelectStyle,
                    background: isInterested ? '#A7F3D0' : '#FFFFFF',
                    borderColor: isInterested ? '#34D399' : '#E2E8F0',
                    color: isInterested ? '#065F46' : '#0F172A',
                    fontWeight: 700,
                    boxShadow: isInterested ? '0 0 0 2px #6EE7B7' : undefined,
                    marginBottom: 0,
                    textAlign: 'center'
                  }}
                >
                  <option value="pending">pending</option>
                  <option value="interested">interested</option>
                  <option value="not_interested">not interested</option>
                </select>
                <button
                  style={{ ...statusSelectStyle, background: '#FEE2E2', color: '#7F1D1D', marginLeft: 6, marginTop: 0 }}
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (!window.confirm('Remove this scheduled view?')) return;
                    await api.delete(`/viewings/${v.id}/`, { headers: { Authorization: `Bearer ${token}` } });
                    fetchViewings();
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <Pagination page={mainPage} totalPages={mainTotalPages} onPageChange={setMainPage} />

      {/* Removed/History */}
      {removedViewings.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <h3 style={{ margin: '12px 0' }}>History (Not Interested)</h3>
          {/* Use the same header as main table */}
          <div style={{ ...rowStyle, ...tableHeaderStyle }}>
            <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>Car</div>
            <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>Client</div>
            <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>Preferred</div>
            <div style={{ ...cellBaseStyle, flex: 3, justifyContent: 'flex-start', textAlign: 'left' }}>Broker</div>
            <div style={{ ...cellBaseStyle, flex: 3, justifyContent: 'flex-start', textAlign: 'left' }}>Ref</div>
            <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>Status</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {pagedHistoryViewings.map((v, idx) => {
              const formatPrice = (price) => {
                if (!price) return '';
                if (typeof price === 'string') {
                  const cleanPrice = price.replace(/[$,]/g, '');
                  const numPrice = parseFloat(cleanPrice);
                  return isNaN(numPrice) ? price : `${numPrice.toLocaleString()} QAR`;
                }
                return `${Number(price).toLocaleString()} QAR`;
              };
              return (
                <div
                  key={`removed-${v.id}`}
                  style={{
                    ...rowStyle,
                    borderBottom: idx !== removedViewings.length - 1 ? '1px solid #E5E7EB' : 'none',
                    marginBottom: 0,
                    boxShadow: 'none'
                  }}
                >
                  <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>{v.car_make_model || 'Car'}</span>
                      <span style={{ fontSize: 12, color: '#64748B' }}>{formatPrice(v.car_price)}</span>
                    </div>
                  </div>
                  <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>{v.client_name}</span>
                      <span style={{ fontSize: 12, color: '#64748B' }}>{v.client_phone || ''}</span>
                    </div>
                  </div>
                  <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                    <span style={{ color: '#0F172A' }}>{v.preferred_datetime ? new Date(v.preferred_datetime).toLocaleString() : '—'}</span>
                  </div>
                  <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                    <span style={{ color: '#0F172A' }}>{v.broker_name || '—'}</span>
                  </div>
                  <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                    <span style={{ color: '#0F172A' }}>{v.reference_number}</span>
                  </div>
                  <div style={{ ...cellBaseStyle, flex: 2, justifyContent: 'flex-start', textAlign: 'left' }}>
                    <span style={{ padding: '4px 10px', borderRadius: 999, background: '#FEE2E2', color: '#7F1D1D', fontSize: 12, fontWeight: 700 }}>not_interested</span>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination page={historyPage} totalPages={historyTotalPages} onPageChange={setHistoryPage} />
        </div>
      )}

      {/* Details Modal */}
      {detailsOpen && (
        <div style={overlayStyle} onClick={() => setDetailsOpen(false)}>
          <div
            style={{
              ...modalStyle,
              maxWidth: 520,
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: 28,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button style={closeBtnStyle} onClick={() => setDetailsOpen(false)}>
              <i className="fas fa-times"></i>
            </button>
            {detailsLoading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={loadingSpinnerStyle}></div>
                <span style={{ color: '#64748B' }}>Loading details…</span>
              </div>
            )}
            {details && (
              <>
                <h2 style={{ ...modalTitleStyle, fontSize: 20, marginBottom: 12 }}>
                  {details.client_name} — {details.car_details?.make || details.car_make_model || 'Car'} {details.car_details?.model || ''}
                </h2>
                {/* Car Image - full width */}
                {details.car_details?.image && (
                  <img
                    src={resolveImage(details.car_details.image)}
                    alt={details.car_details.make || 'Car'}
                    style={{
                      width: '100%',
                      maxHeight: 320,
                      objectFit: 'cover',
                      borderRadius: 12,
                      marginBottom: 16,
                      background: '#F3F4F6'
                    }}
                    onError={(e) => {
                      e.currentTarget.src = PLACEHOLDER_DATA_URI;
                    }}
                  />
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, fontSize: 15 }}>
                  <div><strong>Reference:</strong> {details.reference_number || '—'}</div>
                  <div><strong>Email:</strong> {details.client_email || '—'}</div>
                  <div><strong>Phone:</strong> {details.client_phone || '—'}</div>
                  <div><strong>Preferred:</strong> {details.preferred_datetime ? new Date(details.preferred_datetime).toLocaleString() : '—'}</div>
                  <div><strong>Broker:</strong> {details.broker_details?.name || '—'}</div>
                  <div><strong>Broker Ref:</strong> {details.broker_details?.reference_number || '—'}</div>
                  <div><strong>Status:</strong> {details.status_info?.label || details.status || '—'}</div>
                </div>

                {/* Car Details */}
                {details.car_details && (
                  <div style={{ marginTop: 16, padding: 12, background: '#F8FAFC', borderRadius: 9, fontSize: 14 }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: 16 }}>Car Details</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div><strong>Make:</strong> {details.car_details.make || '—'}</div>
                      <div><strong>Model:</strong> {details.car_details.model || '—'}</div>
                      <div><strong>Year:</strong> {details.car_details.year || '—'}</div>
                      <div><strong>Price:</strong> {details.car_details.price ? `${Number(details.car_details.price).toLocaleString()} QAR` : '—'}</div>
                    </div>
                  </div>
                )}

                <div style={{ marginTop: 12, fontSize: 14 }}>
                  <strong>Notes:</strong>
                  <div style={{ color: '#475569' }}>{details.notes || '—'}</div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Sale Modal */}
      {saleModalOpen && (
        <div style={overlayStyle} onClick={() => setSaleModalOpen(false)}>
          <div style={{ ...modalStyle, maxHeight: '85vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <button style={closeBtnStyle} onClick={() => setSaleModalOpen(false)}>
              <i className="fas fa-times"></i>
            </button>
            <h2 style={modalTitleStyle}>Process Sale</h2>
            {saleLookupError && (
              <div style={{ marginBottom: 12, color: '#B91C1C', fontWeight: 600, fontSize: 13 }}>{saleLookupError}</div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label style={formLabelStyle}>Scheduled View
                <select value={saleSelectedScheduledId} onChange={(e) => setSaleSelectedScheduledId(e.target.value)} style={formInputStyle}>
                  <option value="">Select by ID / Reference…</option>
                  {saleScheduledOptions.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.reference_number ? `${opt.id} — ${opt.reference_number}` : opt.id}</option>
                  ))}
                </select>
              </label>
              <label style={formLabelStyle}>Viewer Name<input value={saleForm.viewer_name} onChange={(e) => setSaleForm({ ...saleForm, viewer_name: e.target.value })} style={formInputStyle} /></label>
              <label style={formLabelStyle}>Price (QAR)<input type="number" value={saleForm.price} onChange={(e) => setSaleForm({ ...saleForm, price: e.target.value })} style={formInputStyle} /></label>
              <label style={formLabelStyle}>Bargained Price (QAR)<input type="number" value={saleForm.bargained_price} onChange={(e) => setSaleForm({ ...saleForm, bargained_price: e.target.value })} style={formInputStyle} /></label>
              <label style={formLabelStyle}>Final Price (QAR)<input type="number" value={saleForm.final_price} onChange={(e) => setSaleForm({ ...saleForm, final_price: e.target.value })} style={formInputStyle} /></label>
              <label style={formLabelStyle}>Payment Method
                <select value={saleForm.payment_method} onChange={(e) => setSaleForm({ ...saleForm, payment_method: e.target.value })} style={formInputStyle}>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bank">Bank</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label style={formLabelStyle}>Paid Status
                <select value={saleForm.paid_status} onChange={(e) => setSaleForm({ ...saleForm, paid_status: e.target.value })} style={formInputStyle}>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="partial">Partial</option>
                </select>
              </label>
              <label style={{ ...formLabelStyle, gridColumn: '1 / -1' }}>Customer Details<textarea value={saleForm.customer_details} onChange={(e) => setSaleForm({ ...saleForm, customer_details: e.target.value })} style={{ ...formInputStyle, height: 80, resize: 'vertical' }} /></label>
              <label style={{ ...formLabelStyle, gridColumn: '1 / -1' }}>Notes<textarea value={saleForm.notes} onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })} style={{ ...formInputStyle, height: 80, resize: 'vertical' }} /></label>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 16, justifyContent: 'flex-end' }}>
              <button onClick={() => setSaleModalOpen(false)} style={actionButton('#6B7280')}>Cancel</button>
              <button disabled={saleSubmitting} onClick={submitSale} style={actionButton('#2563EB')}>{saleSubmitting ? 'Submitting…' : 'Submit & Go to Sales'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// ---------- Styles ----------
const loadingContainerStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  height: "60vh",
  color: "#374151",
};

const loadingSpinnerStyle = {
  border: "4px solid #E5E7EB",
  borderTop: "4px solid #3B82F6",
  borderRadius: "50%",
  width: 40,
  height: 40,
  animation: "spin 1s linear infinite",
};

const loadingTextStyle = {
  marginTop: 12,
  fontSize: 14,
  color: "#6B7280",
};

const errorContainerStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  padding: 24,
  textAlign: "center",
};

const errorIconStyle = { fontSize: 40, marginBottom: 12 };
const errorTitleStyle = { fontSize: 18, fontWeight: "bold", marginBottom: 8 };
const errorTextStyle = { color: "#6B7280", marginBottom: 16 };
const retryButtonStyle = {
  background: "#2563EB",
  color: "white",
  padding: "8px 16px",
  borderRadius: 8,
  cursor: "pointer",
  border: "none",
};

const containerStyle = { padding: 24 };
const headerStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 };
const titleStyle = { fontSize: 24, fontWeight: "bold", marginBottom: 4 };
const subtitleStyle = { fontSize: 14, color: "#6B7280" };
const filterContainerStyle = {};
const filterSelectStyle = { padding: "6px 10px", borderRadius: 6 };

// Update tableHeaderStyle for bigger text and vertical alignment with rows
const tableHeaderStyle = {
  display: "flex",
  padding: "12px 16px", // match rowStyle padding
  fontWeight: "bold",
  fontSize: 17, // bigger header text
  background: "#F9FAFB",
  borderBottom: "1px solid #E5E7EB",
  textAlign: "left",
  alignItems: "center", // vertically center like rows
  minHeight: 48, // ensure header height matches row height
};

const cellBaseStyle = { 
  display: "flex", 
  alignItems: "center", 
  justifyContent: "center", // Center data
  padding: "6px 8px",
  textAlign: "center"
};

const rowStyle = { display: "flex", padding: "12px 16px", background: "#fff" };
const thumbImgStyle = { width: 56, height: 40, objectFit: "cover", borderRadius: 6 };

const statusSelectStyle = { padding: "4px 8px", borderRadius: 6, border: "1px solid #E5E7EB" };

const overlayStyle = {
  position: "fixed", top: 0, left: 0,
  width: "100vw", height: "100vh",
  background: "rgba(0,0,0,0.5)",
  display: "flex", justifyContent: "center", alignItems: "center",
  zIndex: 1000,
};

const modalStyle = {
  background: "#fff", borderRadius: 12, padding: 20,
  width: "90%", maxWidth: 600, position: "relative",
};
const closeBtnStyle = { position: "absolute", top: 12, right: 12, background: "transparent", border: "none", cursor: "pointer" };
const modalTitleStyle = { fontSize: 20, fontWeight: "bold", marginBottom: 12 };

const formLabelStyle = { display: "flex", flexDirection: "column", fontSize: 14, fontWeight: 600 };
const formInputStyle = { marginTop: 4, padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB" };

const actionButton = (bg) => ({
  padding: "8px 14px",
  borderRadius: 8,
  border: "none",
  cursor: "pointer",
  color: "white",
  background: bg,
});

// Inline SVG placeholder to avoid fetch glitches
const PLACEHOLDER_DATA_URI = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="112" height="80" viewBox="0 0 112 80"><rect width="112" height="80" fill="%23F3F4F6"/><text x="50%" y="50%" text-anchor="middle" fill="%239CA3AF" font-size="16" dy=".3em">No Image</text></svg>';

function Pagination({ page, totalPages, onPageChange }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 8, margin: '18px 0' }}>
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #E5E7EB', background: '#F3F4F6', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}
      >Prev</button>
      <span style={{ alignSelf: 'center', fontWeight: 600 }}>Page {page} of {totalPages}</span>
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #E5E7EB', background: '#F3F4F6', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}
      >Next</button>
    </div>
  );
}