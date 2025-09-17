import React, { useEffect, useState, useMemo, useRef, forwardRef, useImperativeHandle } from 'react';
import api from '../../api/api';
import ScheduleViewingModal from './ScheduleViewingModal';

const Toast = forwardRef((props, ref) => {
  const [msg, setMsg] = useState("");
  const [visible, setVisible] = useState(false);

  useImperativeHandle(ref, () => ({
    success(message) {
      setMsg(message);
      setVisible(true);
      setTimeout(() => setVisible(false), 2500);
    }
  }));

  if (!visible) return null;
  return (
    <div style={{
      position: "fixed",
      top: 24,
      right: 24,
      background: "#22c55e",
      color: "#fff",
      padding: "14px 28px",
      borderRadius: 8,
      fontWeight: 600,
      fontSize: 16,
      boxShadow: "0 4px 16px #0002",
      zIndex: 9999
    }}>
      {msg}
    </div>
  );
});

export default function CarGridForViewing({ token, onLogout }) {
  const [cars, setCars] = useState([]);
  const [selectedCar, setSelectedCar] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const toastRef = useRef();

  // Resolve absolute media host from API baseURL
  const mediaHost = useMemo(() => {
    try {
      const base = api.defaults.baseURL || '';
      return base.replace(/\/?api\/?$/, '');
    } catch { return ''; }
  }, []);

  const resolveImage = (src) => {
    if (!src) return null;
    if (src.startsWith('data:')) return src;
    if (src.startsWith('http://') || src.startsWith('https://')) return src;
    if (src.startsWith('/media/')) return `${mediaHost}${src}`;
    if (src.startsWith('/')) return `${mediaHost}${src}`;
    return `${mediaHost}/${src}`;
  };

  useEffect(() => {
    api.get('/cars/', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setCars(res.data))
      .catch(err => {
        if (err.response && err.response.status === 401) onLogout();
        else setError('Failed to load cars');
      });
  }, [token, onLogout]);

  // Filter cars based on search input
  const filteredCars = cars.filter(car =>
    car.reference_number?.toLowerCase().includes(search.toLowerCase()) ||
    car.make?.toLowerCase().includes(search.toLowerCase()) ||
    car.model?.toLowerCase().includes(search.toLowerCase())
  );

  if (error) return <div style={{ color: 'red' }}>{error}</div>;

  return (
    <div>
      <Toast ref={toastRef} />
      <h2 style={{ marginBottom: 16 }}>Book a Car Viewing</h2>

      {/* Search Box */}
      <div style={{ marginBottom: 20 }}>
        <input
          type="text"
          placeholder="Search by Reference #, Make or Model"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            padding: "10px 14px",
            width: "100%",
            maxWidth: 400,
            border: "1px solid #CBD5E1",
            borderRadius: 8,
            outline: "none",
            fontSize: 14
          }}
        />
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: 24
      }}>
        {filteredCars.length > 0 ? (
          filteredCars.map(car => (
            <div
              key={car.id}
              style={{
                background: '#fff',
                borderRadius: 16,
                boxShadow: '0 4px 8px rgba(0,0,0,0.06)',
                border: '1px solid #E2E8F0',
                cursor: 'pointer',
                overflow: 'hidden',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease'
              }}
              onClick={() => setSelectedCar(car)}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.1)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.06)';
              }}
            >
              {/* Car Image */}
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
                    height: 200,
                    objectFit: 'contain',
                    background: '#F9FAFB',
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
                    fontSize: 14
                  }}
                >
                  No Image
                </div>
              )}

              {/* Details */}
              <div style={{ padding: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 6 }}>
                  {car.make} {car.model}
                </div>
                <div style={{ color: '#64748B', marginBottom: 6, fontSize: 14 }}>
                  Ref #: {car.reference_number}
                </div>
                <div style={{ fontSize: 13, color: '#94A3B8', marginBottom: 4 }}>
                  Year: {car.year}
                </div>
                <div style={{ fontSize: 13, color: '#94A3B8', marginBottom: 4 }}>
                  Price: {car.price ? `${Number(car.price).toLocaleString()} QAR` : '—'}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div style={{ gridColumn: "1/-1", textAlign: "center", color: "#64748B" }}>
            🚗 Nothing found
          </div>
        )}
      </div>

      {selectedCar && (
        <ScheduleViewingModal
          token={token}
          car={selectedCar}
          onClose={() => setSelectedCar(null)}
          onSuccess={() => {
            setSelectedCar(null);
            toastRef.current?.success('Viewing booked successfully!');
          }}
        />
      )}
    </div>
  );
}
