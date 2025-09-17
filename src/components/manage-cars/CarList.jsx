import React, { useEffect, useState, useCallback } from 'react';
import api from '../../api/api';
import CarCreateUpdateModal from './CarCreateUpdateModal';
import CarDetailsModal from './CarDetailsModal';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function CarList({ token, onLogout }) {
  const [cars, setCars] = useState([]);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [carToEdit, setCarToEdit] = useState(null);

  // Fetch cars function
  const fetchCars = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .get(`/cars/?search=${search}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        const activeCars = res.data.filter(car => car.status !== 'Sold');
        setCars(activeCars);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        if (err.response && err.response.status === 401) {
          onLogout();
        } else {
          setError('Failed to load cars');
          toast.error('Failed to load cars');
        }
      });
  }, [search, token, onLogout]);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCars();
    }, 500);
    return () => clearTimeout(timer);
  }, [search, fetchCars]);

  // Delete car
  const deleteCar = (carId) => {
    if (window.confirm('Are you sure you want to delete this car?')) {
      api
        .delete(`/cars/${carId}/`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
          fetchCars();
          toast.success('Car deleted successfully!');
        })
        .catch(() => {
          setError('Failed to delete car');
          toast.error('Failed to delete car');
        });
    }
  };

  if (loading) return <div>Loading cars...</div>;
  if (error) return <div style={{ color: 'red' }}>{error}</div>;

  return (
    <div>
      <ToastContainer position="top-right" autoClose={2500} />

      {/* Page Heading */}
    <h1 style={{
      fontSize: 28,
      fontWeight: 700,
      color: "#222",
      marginBottom: 24,
    }}>
      Inventory
    </h1>
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 24,
        }}
      >
        <input
          type="text"
          placeholder="Search by reference number or car name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: 8,
            borderRadius: 8,
            border: '1px solid #E2E8F0',
            width: 300,
          }}
        />
        <button
          onClick={() => setShowCreateModal(true)}
          style={{
            background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', // gradient button
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            padding: '10px 18px',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            transition: 'transform 0.2s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
          onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
        >
          + Add Car
        </button>
      </div>

      {/* Car Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 24,
        }}
      >
        {cars.map((car) => (
          <div
            key={car.id}
            style={{
              background: '#fff',
              borderRadius: 16,
              boxShadow: '0 4px 8px rgba(0,0,0,0.06)',
              border: '1px solid #E2E8F0',
              cursor: 'pointer',
              transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              overflow: 'hidden',
            }}
            onClick={() => setSelectedCar(car)}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow =
                '0 8px 16px rgba(0,0,0,0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow =
                '0 4px 8px rgba(0,0,0,0.06)';
            }}
          >
            {/* Image */}
            {car.image ? (
              <img
  src={
    car.image.startsWith('http')
      ? car.image
      : `${process.env.REACT_APP_API_URL}${car.image}`
  }
  alt={car.model}
  style={{
    width: '100%',
    height: 200, // give more space
    objectFit: 'contain', // show full image without cropping
    background: '#F9FAFB', // add a light background for empty space
  }}
/>

            ) : (
              <div
                style={{
                  width: '100%',
                  height: 160,
                  background: '#F3F4F6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#9CA3AF',
                  fontSize: 14,
                }}
              >
                No Image
              </div>
            )}

            {/* Details */}
            <div style={{ padding: 16 }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 18,
                  marginBottom: 6,
                }}
              >
                {car.brand} {car.model}
              </div>
              <div
                style={{
                  color: '#64748B',
                  marginBottom: 6,
                  fontSize: 14,
                }}
              >
                Ref #: {car.reference_number}
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: '#94A3B8',
                  marginBottom: 4,
                }}
              >
               <strong>Price:</strong> {new Intl.NumberFormat('en-QA', { style: 'currency', currency: 'QAR' }).format(car.price)}

              </div>
              <div
                style={{
                  fontSize: 13,
                  color: car.status === 'Sold' ? '#DC2626' : '#16A34A',
                  fontWeight: 600,
                }}
              >
                {car.status}
              </div>

              {/* Edit/Delete buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 12,
                }}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setCarToEdit(car);
                    setShowCreateModal(true);
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #10B981, #059669)', // green gradient
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '6px 12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 3px 8px rgba(0,0,0,0.12)',
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteCar(car.id);
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #EF4444, #DC2626)', // red gradient
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '6px 12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 3px 8px rgba(0,0,0,0.12)',
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modals */}
      {showCreateModal && (
        <CarCreateUpdateModal
          token={token}
          car={carToEdit}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchCars();
            setCarToEdit(null);
            toast.success('Car saved successfully!');
          }}
        />
      )}

      {selectedCar && (
        <CarDetailsModal
          car={selectedCar}
          onClose={() => setSelectedCar(null)}
        />
      )}
    </div>
  );
}
