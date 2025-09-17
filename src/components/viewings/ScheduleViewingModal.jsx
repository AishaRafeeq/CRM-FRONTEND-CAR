import React, { useEffect, useState } from 'react';
import api from '../../api/api';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function ScheduleViewingModal({ token, car, onClose, onSuccess }) {
  const [brokers, setBrokers] = useState([]);
  const [form, setForm] = useState({
    client_name: '',
    client_email: '',
    client_phone: '',
    preferred_datetime: '',
    broker_id: ''
  });
  const [error, setError] = useState('');
  const [selectedBrokerId, setSelectedBrokerId] = useState('');

  // Fetch brokers for dropdown
  useEffect(() => {
    api.get('/brokers/', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setBrokers(res.data))
      .catch(() => setBrokers([]));
  }, [token]);

  // Only allow today or future dates
  const minDateTime = new Date().toISOString().slice(0, 16);

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    try {
      await api.post('/viewings/', {
        car: car.id,
        broker: selectedBrokerId, // Make sure this is the selected one
        client_name: form.client_name,
        client_email: form.client_email,
        client_phone: form.client_phone,
        preferred_datetime: form.preferred_datetime
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Viewing booked!');
      onSuccess();
    } catch (err) {
      const errorMessage = err.response?.data?.detail || 
                          err.response?.data?.car?.[0] || 
                          'Failed to book viewing. Please check all fields.';
      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  return (
    <div style={overlayStyle}>
      <form onSubmit={handleSubmit} style={modalStyle}>
        <h3 style={headingStyle}>
          Schedule Viewing for {car.make} {car.model}
        </h3>

        <input
          name="client_name"
          placeholder="Client Name"
          value={form.client_name}
          onChange={handleChange}
          required
          style={inputStyle}
        />
        <input
          name="client_email"
          type="email"
          placeholder="Client Email"
          value={form.client_email}
          onChange={handleChange}
          required
          style={inputStyle}
        />
        <input
          name="client_phone"
          placeholder="Client Phone"
          value={form.client_phone}
          onChange={handleChange}
          style={inputStyle}
        />

        <label style={labelStyle}>Broker (optional):</label>
        <select
          name="broker_id"
          value={selectedBrokerId}
          onChange={e => setSelectedBrokerId(e.target.value)}
          style={inputStyle}
        >
          <option value="">-- None --</option>
          {brokers.map(broker => (
            <option key={broker.id} value={broker.id}>
              {broker.name}
            </option>
          ))}
        </select>

        <label style={labelStyle}>Preferred Date & Time:</label>
        <input
          name="preferred_datetime"
          type="datetime-local"
          min={minDateTime}
          value={form.preferred_datetime}
          onChange={handleChange}
          required
          style={inputStyle}
        />

        {error && <div style={{ color: '#DC2626', fontSize: 13 }}>{error}</div>}

        <div style={buttonGroupStyle}>
          <button type="button" onClick={onClose} style={cancelButtonStyle}>
            Cancel
          </button>
          <button type="submit" style={submitButtonStyle}>
            Book Viewing
          </button>
        </div>
      </form>
      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}

// Styles
const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.6)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 999
};

const modalStyle = {
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(12px)',
  borderRadius: 16,
  padding: 24,
  minWidth: 340,
  maxWidth: 420,
  maxHeight: '85vh',
  overflowY: 'auto',
  boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  fontFamily: 'Inter, sans-serif',
  scrollbarColor: '#ffffff transparent'
};

// White scrollbar for WebKit
modalStyle['::-webkit-scrollbar'] = { width: '8px' };
modalStyle['::-webkit-scrollbar-thumb'] = {
  background: '#ffffff',
  borderRadius: '10px'
};

const headingStyle = {
  fontSize: '1.25rem',
  fontWeight: 600,
  marginBottom: 8,
  textAlign: 'center',
  color: '#111827'
};

const labelStyle = {
  fontSize: 14,
  marginTop: 4,
  color: '#374151'
};

const inputStyle = {
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1px solid #E5E7EB',
  fontSize: '14px',
  width: '100%',
  marginBottom: 8,
  outline: 'none'
};

const buttonGroupStyle = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 10,
  marginTop: 16
};

const cancelButtonStyle = {
  padding: '10px 20px',
  borderRadius: '8px',
  border: 'none',
  background: '#E5E7EB',
  cursor: 'pointer',
  fontWeight: '500'
};

const submitButtonStyle = {
  padding: '10px 20px',
  borderRadius: '8px',
  border: 'none',
  background: 'linear-gradient(90deg, #2563EB, #4F46E5)',
  color: '#fff',
  fontWeight: '600',
  cursor: 'pointer',
  boxShadow: '0 4px 12px rgba(79,70,229,0.3)',
  transition: 'all 0.2s ease'
};
