import React, { useEffect, useState } from 'react';
import api from '../../api/api';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function BrokerList({ token, onLogout }) {
  const [brokers, setBrokers] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedBroker, setSelectedBroker] = useState(null);
  const [newBroker, setNewBroker] = useState({ name: '', email: '', phone: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBrokers();
  }, [search]);

  const fetchBrokers = () => {
    setLoading(true);
    api.get(`/brokers/?search=${search}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => setBrokers(res.data))
      .catch(err => {
        if (err.response && err.response.status === 401) {
          onLogout();
        } else {
          setError('Failed to load brokers');
        }
      })
      .finally(() => setLoading(false));
  };

  const handleAddBroker = (e) => {
    e.preventDefault();
    api.post('/brokers/', newBroker, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(() => {
        toast.success('Broker added successfully!');
        setShowAddModal(false);
        setNewBroker({ name: '', email: '', phone: '' });
        fetchBrokers();
      })
      .catch(() => toast.error('Failed to add broker.'));
  };

  if (error) return <div style={{ color: 'red', fontFamily: "'Poppins', sans-serif" }}>{error}</div>;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Broker Management</h2>
        <div style={styles.headerActions}>
          <input
            type="text"
            placeholder="Search by name, email, or phone"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={styles.searchInput}
          />
          <button
            onClick={() => setShowAddModal(true)}
            style={styles.gradientBtn}
          >
            + Add Broker
          </button>
        </div>
      </div>

      {/* Brokers Table */}
      <div style={styles.card}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Name</th>
              <th style={styles.th}>Reference #</th>
              <th style={styles.th}>Email</th>
              <th style={styles.th}>Phone</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} style={styles.centerCell}>Loading...</td>
              </tr>
            ) : brokers.length === 0 ? (
              <tr>
                <td colSpan={4} style={styles.centerCell}>No brokers found.</td>
              </tr>
            ) : (
              brokers.map(broker => (
                <tr
                  key={broker.id}
                  style={styles.tr}
                  onClick={() => { setSelectedBroker(broker); setShowDetailModal(true); }}
                >
                  <td style={styles.td}>{broker.name}</td>
                  <td style={styles.td}>{broker.reference_number}</td>
                  <td style={styles.td}>{broker.email}</td>
                  <td style={styles.td}>{broker.phone || 'N/A'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Broker Modal */}
      {showAddModal && (
        <div style={modalStyles.overlay}>
          <div style={modalStyles.content}>
            <h2 style={modalStyles.heading}>Add Broker</h2>
            <form onSubmit={handleAddBroker} style={modalStyles.form}>
              <input
                type="text"
                placeholder="Name"
                value={newBroker.name}
                onChange={e => setNewBroker({ ...newBroker, name: e.target.value })}
                required
                style={modalStyles.input}
              />
              <input
                type="email"
                placeholder="Email"
                value={newBroker.email}
                onChange={e => setNewBroker({ ...newBroker, email: e.target.value })}
                required
                style={modalStyles.input}
              />
              <input
                type="text"
                placeholder="Phone"
                value={newBroker.phone}
                onChange={e => setNewBroker({ ...newBroker, phone: e.target.value })}
                style={modalStyles.input}
              />
              <div style={modalStyles.buttonRow}>
                <button type="button" onClick={() => setShowAddModal(false)} style={modalStyles.cancelBtn}>Cancel</button>
                <button type="submit" style={styles.gradientBtn}>Add</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Broker Details Modal */}
      {showDetailModal && selectedBroker && (
        <div style={modalStyles.overlay}>
          <div style={modalStyles.content}>
            <h2 style={modalStyles.heading}>Broker Details</h2>
            <div style={modalStyles.detailsRow}>
              <span style={modalStyles.detailsLabel}>Name:</span>
              <span style={modalStyles.detailsValue}>{selectedBroker.name}</span>
            </div>
            <div style={modalStyles.detailsRow}>
              <span style={modalStyles.detailsLabel}>Reference #:</span>
              <span style={modalStyles.detailsValue}>{selectedBroker.reference_number}</span>
            </div>
            <div style={modalStyles.detailsRow}>
              <span style={modalStyles.detailsLabel}>Email:</span>
              <span style={modalStyles.detailsValue}>{selectedBroker.email}</span>
            </div>
            <div style={modalStyles.detailsRow}>
              <span style={modalStyles.detailsLabel}>Phone:</span>
              <span style={modalStyles.detailsValue}>{selectedBroker.phone || 'N/A'}</span>
            </div>
            <div style={{ textAlign: 'right', marginTop: 24 }}>
              <button onClick={() => setShowDetailModal(false)} style={modalStyles.cancelBtn}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Styles ---
const styles = {
  container: {
    maxWidth: 1200,
    margin: '0 auto',
    fontFamily: "'Poppins', sans-serif",
    padding: '32px 24px',
    backgroundColor: '#F9FAFB',
    borderRadius: 24,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
    flexWrap: 'wrap',
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 700,
    color: '#1E293B',
  },
  headerActions: {
    display: 'flex',
    gap: 12,
    flexWrap: 'wrap',
  },
  searchInput: {
    padding: 12,
    borderRadius: 10,
    border: '1px solid #CBD5E1',
    width: 300,
    fontSize: 15,
    outline: 'none',
    fontFamily: "'Poppins', sans-serif",
    minWidth: 200,
  },
  gradientBtn: {
    padding: '12px 20px',
    background: 'linear-gradient(135deg, #ff6a3d, #ff4bb2, #8a2eff)',
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: 15,
    fontFamily: "'Poppins', sans-serif",
    boxShadow: '0 6px 12px rgba(0,0,0,0.12)',
    transition: 'all 0.3s ease',
  },
  card: {
    background: '#FFFFFF',
    borderRadius: 20,
    boxShadow: '0 6px 12px rgba(0,0,0,0.08)',
    padding: 24,
    border: '1px solid #E2E8F0',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    textAlign: 'left',
    padding: '12px 16px',
    background: '#F1F5F9',
    color: '#475569',
    fontWeight: 600,
    fontSize: 14,
    borderBottom: '1px solid #CBD5E1',
  },
  td: {
    padding: '12px 16px',
    fontSize: 14,
    color: '#1E293B',
    borderBottom: '1px solid #E2E8F0',
  },
  tr: {
    cursor: 'pointer',
    transition: 'background 0.2s ease',
  },
  centerCell: {
    textAlign: 'center',
    padding: 24,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
};

const modalStyles = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.48)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: 16,
  },
  content: {
    background: '#fff',
    borderRadius: 20,
    padding: 32,
    width: 420,
    maxWidth: '100%',
    fontFamily: "'Poppins', sans-serif",
    boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  heading: {
    marginBottom: 12,
    fontWeight: 700,
    fontSize: 22,
    color: '#1E293B',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  input: {
    padding: 12,
    borderRadius: 12,
    border: '1px solid #CBD5E1',
    fontSize: 15,
    fontFamily: "'Poppins', sans-serif",
    outline: 'none',
  },
  buttonRow: {
    marginTop: 20,
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 14,
  },
  cancelBtn: {
    background: '#E2E8F0',
    border: 'none',
    padding: '12px 20px',
    borderRadius: 12,
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: 15,
    color: '#475569',
    fontFamily: "'Poppins', sans-serif",
    transition: 'background-color 0.3s ease',
  },
  detailsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #E2E8F0',
    fontSize: 15,
    color: '#334155',
  },
  detailsLabel: {
    fontWeight: 600,
    color: '#475569',
  },
  detailsValue: {
    fontWeight: 500,
    color: '#1E293B',
    maxWidth: '65%',
    textAlign: 'right',
    wordBreak: 'break-word',
  },
};
