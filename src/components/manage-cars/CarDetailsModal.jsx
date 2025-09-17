import React from 'react';
import { X, Trash2 } from 'lucide-react';
import api from '../../api/api';
import { toast } from 'react-toastify';

export default function CarDetailsModal({ car, onClose, token, onDeleted }) {
  if (!car) return null;

  // Determine image URL
  const imageUrl = car.image
    ? car.image.startsWith('http')
      ? car.image
      : `${process.env.REACT_APP_API_URL}${car.image}`
    : null;

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Sold':
        return { bg: '#FEE2E2', color: '#B91C1C' };
      case 'Reserved':
        return { bg: '#FEF3C7', color: '#B45309' };
      default:
        return { bg: '#DCFCE7', color: '#166534' };
    }
  };

  const statusStyle = getStatusStyle(car.status);

  // Handle delete
  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this car?')) return;

    try {
      await api.delete(`/cars/${car.id}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Car deleted successfully!');
      onDeleted(); // callback to parent to refresh list / close modal
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete car.');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
        padding: 16,
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 20,
          width: '100%',
          maxWidth: 520,
          boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
          overflow: 'hidden',
          position: 'relative',
          animation: 'fadeIn 0.3s ease-in-out',
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
            border: 'none',
            borderRadius: 50,
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
          }}
        >
          <X size={18} color="#fff" />
        </button>

        {/* Car Image */}
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`${car.brand} ${car.model}`}
            style={{
              width: '100%',
              height: 240,
              objectFit: 'cover',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: 240,
              background: '#F3F4F6',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              color: '#9CA3AF',
              fontSize: 16,
              fontWeight: 500,
            }}
          >
            No Image Available
          </div>
        )}

        {/* Car Details */}
        <div style={{ padding: 20 }}>
          <h2
            style={{
              fontSize: 22,
              marginBottom: 10,
              fontWeight: 700,
              color: '#1F2937',
            }}
          >
            {car.brand} {car.model} ({car.year})
          </h2>

          <div style={detailItem}><strong>Reference #:</strong> {car.reference_number}</div>
          <div style={detailItem}><strong>Price:</strong> {new Intl.NumberFormat('en-QA', { style: 'currency', currency: 'QAR' }).format(car.price)}
</div>
          <div style={detailItem}>
            <strong>Status:</strong>{' '}
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 8,
                background: statusStyle.bg,
                color: statusStyle.color,
                fontWeight: '600',
              }}
            >
              {car.status}
            </span>
          </div>
          {car.color && <div style={detailItem}><strong>Color:</strong> {car.color}</div>}
          {car.description && <div style={detailItem}><strong>Description:</strong> {car.description}</div>}

          {/* Created/Updated */}
          <p style={{ fontSize: 13, color: '#9CA3AF', marginTop: 14 }}>
            Created: {new Date(car.created_at).toLocaleString()}
          </p>
          <p style={{ fontSize: 13, color: '#9CA3AF' }}>
            Updated: {new Date(car.updated_at).toLocaleString()}
          </p>

          {/* Delete Button */}
          <div style={{ marginTop: 20, textAlign: 'right' }}>
            <button
              onClick={handleDelete}
              style={{
                padding: '10px 16px',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #F87171, #DC2626)',
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Trash2 size={16} /> Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// 🔧 Inline reusable styles
const detailItem = {
  fontSize: 15,
  color: '#374151',
  marginBottom: 8,
};
