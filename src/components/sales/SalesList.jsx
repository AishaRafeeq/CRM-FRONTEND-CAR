import React, { useEffect, useState } from 'react';
import api from '../../api/api';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function SalesList({ token, onLogout }) {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Filters/search/sort
  const [search, setSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paidStatus, setPaidStatus] = useState('');
  const [ordering, setOrdering] = useState('-sale_date');
  const [typing, setTyping] = useState(null);

  // Add Sale modal
  const [addOpen, setAddOpen] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [scheduledOptions, setScheduledOptions] = useState([]);
  const [form, setForm] = useState({
    scheduled_view: '',
    viewer_name: '',
    price: '',
    bargained_price: '',
    final_price: '',
    customer_details: '',
    notes: '',
    payment_method: 'cash',
    paid_status: 'pending'
  });
  const [submitting, setSubmitting] = useState(false);

  // Sale Details modal
  const [selectedSale, setSelectedSale] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const buildQuery = () => {
    const p = new URLSearchParams();
    p.set('page', String(page));
    if (search) p.set('search', search);
    if (paymentMethod) p.set('payment_method', paymentMethod);
    if (paidStatus) p.set('paid_status', paidStatus);
    if (ordering) p.set('ordering', ordering);
    return p.toString();
  };

  const fetchSales = async () => {
    try {
      setLoading(true);
      setError('');
      const qs = buildQuery();
      const res = await api.get(`/processedsales/${qs ? `?${qs}` : ''}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data?.results) {
        setSales(res.data.results);
        setCount(res.data.count || 0);
        setPageSize(res.data.results.length > 0 ? res.data.results.length : 10);
      } else if (Array.isArray(res.data)) {
        setSales(res.data);
        setCount(res.data.length);
        setPageSize(res.data.length);
      } else {
        setSales([]);
        setCount(0);
      }
    } catch (err) {
      if (err.response && err.response.status === 401) onLogout();
      else setError(err.response?.data?.detail || err.message || 'Failed to load processed sales');
    } finally {
      setLoading(false);
    }
  };

  const fetchScheduled = async () => {
    try {
      setAddLoading(true);
      const res = await api.get('/viewings/', {
        params: { 
          status: 'interested',
          page: 1
        },
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = Array.isArray(res.data) ? res.data : (res.data?.results || []);
      setScheduledOptions(data);
    } catch (err) {
      console.error('Failed to fetch viewing requests:', err);
      setScheduledOptions([]);
    } finally {
      setAddLoading(false);
    }
  };

  const fetchSaleDetails = async (reference_number) => {
    try {
      setDetailsLoading(true);
      setSelectedSale(null);
      const res = await api.get(`/processedsales/${reference_number}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedSale(res.data);
    } catch (err) {
      console.error(err);
      alert('Failed to fetch sale details');
    } finally {
      setDetailsLoading(false);
    }
  };

  const openAddModal = async () => {
    setAddOpen(true);
    setForm({
      scheduled_view: '',
      viewer_name: '',
      price: '',
      bargained_price: '',
      final_price: '',
      customer_details: '',
      notes: '',
      payment_method: 'cash',
      paid_status: 'pending'
    });
    setScheduledOptions([]);
    await fetchScheduled();
  };

  const submitAdd = async () => {
    if (!form.scheduled_view) {
      alert('Please select a scheduled view');
      return;
    }

    try {
      setSubmitting(true);
      const body = {
        viewing_request: Number(form.scheduled_view),
        viewer_name: form.viewer_name,
        price: form.price ? Number(form.price) : 0,
        bargained_price: form.bargained_price ? Number(form.bargained_price) : null,
        final_price: form.final_price ? Number(form.final_price) : 0,
        customer_details: form.customer_details,
        notes: form.notes || null,
        payment_method: form.payment_method,
        paid_status: form.paid_status
      };

      const saleResponse = await api.post('/processedsales/', body, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (saleResponse.data) {
        try {
          await api.post(`/viewings/${form.scheduled_view}/mark_sold/`, {}, {
            headers: { Authorization: `Bearer ${token}` }
          });
        } catch (markSoldError) {
          console.warn('Could not mark viewing as sold:', markSoldError);
        }

        setAddOpen(false);
        setForm({
          scheduled_view: '',
          viewer_name: '',
          price: '',
          bargained_price: '',
          final_price: '',
          customer_details: '',
          notes: '',
          payment_method: 'cash',
          paid_status: 'pending'
        });
        fetchSales();
        toast.success('Sale added successfully! The car has been marked as sold.');
      }

    } catch (err) {
      console.error('Error adding sale:', err.response?.data || err.message);
      const errorMessage = err.response?.data?.detail ||
        err.response?.data?.scheduled_view?.[0] ||
        'Failed to add sale';
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, [token, page, paymentMethod, paidStatus, ordering]);

  useEffect(() => {
    if (typing) clearTimeout(typing);
    const t = setTimeout(() => fetchSales(), 400);
    setTyping(t);
  }, [search]);

  const totalPages = Math.ceil(count / pageSize) || 1;

  if (loading) {
    return (
      <div style={centered}>
        <div style={spinner} />
        <p style={{ color: '#64748B' }}>Loading processed sales…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <div style={{ fontSize: 24, marginBottom: 8 }}>⚠️</div>
        <h3 style={{ margin: 0 }}>Unable to load processed sales</h3>
        <p style={{ color: '#64748B' }}>{error}</p>
        <button onClick={fetchSales} style={btn('#2563EB', '#fff')}>Try Again</button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <ToastContainer position="top-right" autoClose={2500} />
      {/* Header */}
      <div style={header}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>Processed Sales</h1>
          <p style={{ margin: 0, color: '#64748B' }}>All completed sales from scheduled viewings</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={openAddModal} style={btn('#2563EB', '#fff')}>+ Add Sale</button>
          <button 
            onClick={() => setPage(Math.max(1, page - 1))} 
            style={btn('#E5E7EB', '#0F172A')} 
            disabled={page <= 1}
          >
            Prev
          </button>
          <span style={{ alignSelf: 'center', color: '#64748B' }}>
            Page {page} of {totalPages}
          </span>
          <button 
            onClick={() => setPage(Math.min(totalPages, page + 1))} 
            style={btn('#E5E7EB', '#0F172A')} 
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={filterRow}>
        <input placeholder="Search (ref, viewer)" value={search} onChange={(e) => setSearch(e.target.value)} style={input} />
        <select value={paymentMethod} onChange={(e) => { setPaymentMethod(e.target.value); setPage(1); }} style={input}>
          <option value="">All payment methods</option>
          <option value="cash">Cash</option>
          <option value="card">Card</option>
          <option value="bank">Bank</option>
          <option value="other">Other</option>
        </select>
        <select value={paidStatus} onChange={(e) => { setPaidStatus(e.target.value); setPage(1); }} style={input}>
          <option value="">All paid status</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          {/* <option value="partial">Partial</option> */}
        </select>
        <select value={ordering} onChange={(e) => setOrdering(e.target.value)} style={input}>
          <option value="-sale_date">Newest</option>
          <option value="sale_date">Oldest</option>
          <option value="-final_price">Price High</option>
          <option value="final_price">Price Low</option>
        </select>
      </div>

      {/* Table */}
      <div style={tableWrapper}>
        <div style={tableHeader}>
          <div>Reference</div>
          <div>Viewer</div>
          <div>Final Price (QAR)</div>
          <div>Payment</div>
          <div>Status</div>
          <div>Sale Date</div>
        </div>
        {sales.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#64748B' }}>
            No processed sales found{(paymentMethod || paidStatus) ? ' for this filter.' : '.'}
          </div>
        ) : (
          sales
            .filter(s => s.paid_status !== 'partial')
            .map(s => (
              <div
                key={s.reference_number}
                style={{ ...tableRow, cursor: 'pointer' }}
                onClick={() => fetchSaleDetails(s.reference_number)}
              >
                <div style={{ fontWeight: 700 }}>{s.reference_number}</div>
                <div>{s.viewer_name}</div>
                <div>{s.final_price != null ? `QAR ${Number(s.final_price).toLocaleString()}` : '—'}</div>
                <div>{s.payment_method}</div>
                <div style={{
                  color: s.paid_status === 'paid' ? '#065F46' : '#374151',
                  fontWeight: 700
                }}>{s.paid_status}</div>
                <div>{s.sale_date ? new Date(s.sale_date).toLocaleString() : '—'}</div>
              </div>
            ))
        )}
      </div>

      {/* Add Modal */}
      {addOpen && (
        <div style={overlay} onClick={() => setAddOpen(false)}>
          <div style={modal} onClick={(e) => e.stopPropagation()}>
            <button style={close} onClick={() => setAddOpen(false)}>✕</button>
            <h2 style={{ marginBottom: 16 }}>Add New Sale</h2>
            <div style={scrollableForm}>
              <label style={label}>Scheduled View
                <select
                  value={form.scheduled_view}
                  onChange={(e) => setForm({ ...form, scheduled_view: e.target.value })}
                  style={input}
                >
                  <option value="">Select scheduled view…</option>
                  {addLoading && <option>Loading…</option>}
                  {!addLoading && scheduledOptions.length === 0 && (
                    <option value="" disabled>No interested scheduled views</option>
                  )}
                  {!addLoading && scheduledOptions.length > 0 && scheduledOptions.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.reference_number} — {v.client_name || 'No name'} {v.preferred_datetime ? `(${new Date(v.preferred_datetime).toLocaleDateString()})` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label style={label}>Viewer Name
                <input value={form.viewer_name} onChange={(e) => setForm({ ...form, viewer_name: e.target.value })} style={input} />
              </label>
              <label style={label}>Price (QAR)
                <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} style={input} />
              </label>
              <label style={label}>Bargained Price (QAR)
                <input type="number" value={form.bargained_price} onChange={(e) => setForm({ ...form, bargained_price: e.target.value })} style={input} />
              </label>
              <label style={label}>Final Price (QAR)
                <input type="number" value={form.final_price} onChange={(e) => setForm({ ...form, final_price: e.target.value })} style={input} />
              </label>
              <label style={label}>Payment Method
                <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} style={input}>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bank">Bank</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label style={label}>Paid Status
                <select value={form.paid_status} onChange={(e) => setForm({ ...form, paid_status: e.target.value })} style={input}>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  
                </select>
              </label>
              <label style={label}>Customer Details
                <textarea value={form.customer_details} onChange={(e) => setForm({ ...form, customer_details: e.target.value })} style={{ ...input, height: 80 }} />
              </label>
              <label style={label}>Notes
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ ...input, height: 80 }} />
              </label>
            </div>
            <div style={footerButtons}>
              <button onClick={() => setAddOpen(false)} style={btn('#6B7280', '#fff')}>Cancel</button>
              <button disabled={submitting || !form.scheduled_view} onClick={submitAdd} style={btn('#2563EB', '#fff')}>
                {submitting ? 'Submitting…' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sale Details Modal */}
      {selectedSale && (
        <div style={overlay} onClick={() => setSelectedSale(null)}>
          <div style={modal} onClick={e => e.stopPropagation()}>
            <button style={close} onClick={() => setSelectedSale(null)}>✕</button>
            <h2 style={{ marginBottom: 12 }}>Sale Details</h2>
            {detailsLoading ? (
              <div style={{ color: '#64748B', margin: 24 }}>Loading…</div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                <div><b>Reference Number:</b> {selectedSale.reference_number || '—'}</div>
                <div><b>Viewer Name:</b> {selectedSale.viewer_name}</div>
                <div><b>Final Price:</b> {selectedSale.final_price != null ? `QAR ${Number(selectedSale.final_price).toLocaleString()}` : '—'}</div>
                <div><b>Payment Method:</b> {selectedSale.payment_method}</div>
                <div><b>Paid Status:</b> {selectedSale.paid_status}</div>
                <div><b>Sale Date:</b> {selectedSale.sale_date ? new Date(selectedSale.sale_date).toLocaleString() : '—'}</div>
                <div><b>Customer Details:</b> {selectedSale.customer_details || '—'}</div>
                <div><b>Notes:</b> {selectedSale.notes || '—'}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* Styles */
const header = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 };
const filterRow = { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 };
const tableWrapper = { border: '1px solid #E2E8F0', borderRadius: 12, background: '#fff', overflow: 'hidden' };
const tableHeader = { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1fr', padding: '10px 14px', background: '#F8FAFC', color: '#475569', fontSize: 12, fontWeight: 600, textTransform: 'uppercase' };


const tableRow = { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1fr', padding: '12px 14px', borderTop: '1px solid #F1F5F9', fontSize: 14 };
const overlay = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 };
const modal = { background: '#F9FAFB', padding: 24, borderRadius: 16, width: 'min(700px, 95vw)', position: 'relative', display: 'flex', flexDirection: 'column', maxHeight: '90vh', boxShadow: '0 8px 24px rgba(0,0,0,0.15)' };
const scrollableForm = { display: 'grid', gap: 12, overflowY: 'auto', maxHeight: '60vh', paddingRight: 8 };
const footerButtons = { display: 'flex', gap: 12, marginTop: 16, justifyContent: 'flex-end' };
const close = { position: 'absolute', top: 12, right: 12, border: 'none', background: 'transparent', fontSize: 18, cursor: 'pointer', color: '#64748B' };
const label = { fontSize: 13, color: '#475569', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 6 };
const input = { border: '1px solid #CBD5E1', borderRadius: 10, padding: '10px 12px', fontSize: 14, outline: 'none', transition: '0.2s', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)', background: '#fff', ':focus': { borderColor: '#2563EB', boxShadow: '0 0 0 2px rgba(37,99,235,0.2)' } };
const btn = (bg, color) => ({ padding: '10px 16px', borderRadius: 10, border: 'none', background: bg, color, fontWeight: 700, cursor: 'pointer', transition: '0.3s', ':hover': { opacity: 0.9 } });
const spinner = { width: 40, height: 40, border: '4px solid #F1F5F9', borderTop: '4px solid #3B82F6', borderRadius: '50%', animation: 'spin 1s linear infinite' };
const centered = { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 40 };
