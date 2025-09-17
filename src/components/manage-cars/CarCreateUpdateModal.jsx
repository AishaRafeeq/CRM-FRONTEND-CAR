import React, { useState, useEffect } from 'react';
import api from '../../api/api';
import { toast } from 'react-toastify';

export default function CarCreateUpdateModal({ token, onClose, onSuccess, car }) {
  const [form, setForm] = useState({
    make: car?.make || '',
    model: car?.model || '',
    brand: car?.brand || '',
    year: car?.year || '',
    price: car?.price || '',
    color: car?.color || '',
    status: car?.status || 'Available',
    image: null
  });

  // For image preview URL
  const [previewUrl, setPreviewUrl] = useState(car?.image || null);

  // Cleanup old preview URL if new image selected
  useEffect(() => {
    if (!form.image) return;

    const objectUrl = URL.createObjectURL(form.image);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [form.image]);

  const handleChange = e => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setForm({ ...form, [name]: files[0] });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();

    const formData = new FormData();
    Object.keys(form).forEach(key => {
      if (form[key] !== null) formData.append(key, form[key]);
    });

    try {
      if (car) {
        await api.put(`/cars/${car.id}/`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Car updated successfully!');
      } else {
        await api.post('/cars/', formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Car created successfully!');
      }
      onSuccess();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save car. Please check all required fields.');
    }
  };

  return (
    <div style={overlayStyle}>
      <form onSubmit={handleSubmit} style={formContainerStyle}>

        <h2 style={headingStyle}>{car ? 'Update Car Details' : 'Add New Car'}</h2>

        <div style={gridStyle}>
          <input name="make" placeholder="Car Make" value={form.make} onChange={handleChange} required style={inputStyle} />
          <input name="model" placeholder="Car Model" value={form.model} onChange={handleChange} required style={inputStyle} />
          <input name="brand" placeholder="Brand" value={form.brand} onChange={handleChange} required style={inputStyle} />
          <input name="year" type="number" placeholder="Year" value={form.year} onChange={handleChange} required style={inputStyle} />
          <input name="price" type="number" placeholder="Price" value={form.price} onChange={handleChange} required style={inputStyle} />
          <input name="color" placeholder="Color" value={form.color} onChange={handleChange} style={inputStyle} />
          <select name="status" value={form.status} onChange={handleChange} style={inputStyle}>
            <option value="Available">Available</option>
            <option value="Sold">Sold</option>
            <option value="Reserved">Reserved</option>
          </select>

          <label style={{ gridColumn: '1 / -1', fontSize: 14, fontWeight: 500 }}>
            Upload Image:
            <input type="file" name="image" accept="image/*" onChange={handleChange} style={{ marginTop: 6 }} />
          </label>

          {/* Image preview */}
          {previewUrl && (
            <div style={{ gridColumn: '1 / -1', marginTop: 8, textAlign: 'center' }}>
              <img
                src={previewUrl}
                alt="Preview"
                style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 12, objectFit: 'contain' }}
              />
            </div>
          )}
        </div>

        <div style={buttonGroupStyle}>
          <button type="button" onClick={onClose} style={cancelButtonStyle}>
            Cancel
          </button>
          <button type="submit" style={submitButtonStyle}>
            {car ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ✅ Styles
const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 999
};

const formContainerStyle = {
  background: 'rgba(255,255,255,0.95)',
  backdropFilter: 'blur(12px)',
  padding: '24px',
  borderRadius: '20px',
  maxWidth: '600px',
  width: '90%',
  boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
  maxHeight: '90vh', // ✅ limit height
  overflowY: 'auto', // ✅ enable scroll
  scrollbarWidth: 'thin', // (optional) thin scrollbar for Firefox
  paddingBottom: '100px' // ✅ prevent last button from being hidden
};


const headingStyle = {
  textAlign: 'center',
  fontSize: '1.5rem',
  fontWeight: '700',
  color: '#1F2937',
  marginBottom: '8px'
};

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '12px'
};

const inputStyle = {
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid #E5E7EB',
  fontSize: '14px',
  width: '100%',
  outline: 'none',
  transition: 'all 0.2s ease',
  boxSizing: 'border-box'
};

const buttonGroupStyle = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '10px',
  marginTop: '8px'
};

const cancelButtonStyle = {
  padding: '10px 20px',
  borderRadius: '10px',
  border: 'none',
  background: '#F3F4F6',
  color: '#374151',
  cursor: 'pointer',
  fontWeight: '500',
  transition: 'background 0.2s ease'
};

const submitButtonStyle = {
  padding: '10px 24px',
  borderRadius: '10px',
  border: 'none',
  background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
  color: '#fff',
  fontWeight: '600',
  cursor: 'pointer',
  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
  transition: 'transform 0.2s ease'
};
