import React, { useEffect, useState } from "react";
import api from "../../api/api";

export default function SoldList({ token, onLogout }) {
  const [soldCars, setSoldCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [typing, setTyping] = useState(null);
  const [selectedSoldCar, setSelectedSoldCar] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const fetchSoldCars = async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      params.set("page", String(page));
      if (search) params.set("search", search);

      const res = await api.get(`/soldcars/?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Handle paginated or non-paginated responses
      if (res.data.results) {
        setSoldCars(res.data.results);
        setTotalPages(Math.ceil(res.data.count / 10)); // assuming backend uses page_size=10
      } else if (Array.isArray(res.data)) {
        setSoldCars(res.data);
        setTotalPages(1);
      } else {
        setSoldCars([]);
        setTotalPages(1);
      }
    } catch (err) {
      if (err.response && err.response.status === 401) onLogout();
      else
        setError(
          err.response?.data?.detail ||
            err.message ||
            "Failed to load sold cars"
        );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSoldCars();
  }, [token, page]);

  useEffect(() => {
    if (typing) clearTimeout(typing);
    const t = setTimeout(() => {
      setPage(1); // reset to page 1 on new search
      fetchSoldCars();
    }, 400);
    setTyping(t);
  }, [search]);

  if (loading) {
    return (
      <div style={centered}>
        <div style={spinner} />
        <p style={{ color: "#64748B" }}>Loading sold cars…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: "center", padding: 40 }}>
        <div style={{ fontSize: 24, marginBottom: 8 }}>⚠️</div>
        <h3 style={{ margin: 0 }}>Unable to load sold cars</h3>
        <p style={{ color: "#64748B" }}>{error}</p>
        <button onClick={fetchSoldCars} style={btn("#2563EB", "#fff")}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      {/* Header */}
      <div style={header}>
        <h1 style={{ margin: 0, fontSize: 24 }}>Sold Cars</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={btn("#E5E7EB", "#0F172A")}
            disabled={page === 1}
          >
            Prev
          </button>
          <span style={{ alignSelf: "center", color: "#64748B" }}>
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            style={btn("#E5E7EB", "#0F172A")}
            disabled={page === totalPages}
          >
            Next
          </button>
        </div>
      </div>

      {/* Search */}
      <div style={searchContainer}>
        <input
          placeholder="Search by reference number or car model..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={searchInput}
        />
      </div>

      {/* Table */}
      <div style={tableWrapper}>
        <div style={tableHeaderLarge}>
          <div>Reference No</div>
          <div>Model</div>
          <div>Image</div>
          <div>Final Price</div>
          <div>Sold Date</div>
          <div></div>
        </div>
        {soldCars.map((car) => (
          <div key={car.reference_number} style={tableRowLarge}>
            <div style={{ fontWeight: 600 }}>{car.reference_number}</div>
            <div>
              {car.car?.make} {car.car?.model}
            </div>
            <div>
              {car.car?.image ? (
                <img
                  src={
                    car.car.image.startsWith("http")
                      ? car.car.image
                      : `${process.env.REACT_APP_API_URL}${car.car.image}`
                  }
                  alt={car.car.model}
                  style={{
                    width: 80,
                    height: 54,
                    objectFit: "cover",
                    borderRadius: 8,
                  }}
                />
              ) : (
                <span style={{ color: "#9CA3AF", fontSize: 12 }}>No Image</span>
              )}
            </div>
            <div>
              {car.processed_sale?.final_price != null
                ? `QAR ${Number(
                    car.processed_sale.final_price
                  ).toLocaleString()}`
                : "—"}
            </div>
            <div>
              {car.sold_at
                ? new Date(car.sold_at).toLocaleDateString()
                : "—"}
            </div>
            <div>
              <button
                style={btnGradient}
                onClick={() => setSelectedSoldCar(car)}
              >
                Details
              </button>
            </div>
          </div>
        ))}
        {soldCars.length === 0 && (
          <div style={{ padding: 24, textAlign: "center", color: "#64748B" }}>
            {search
              ? "No sold cars found matching your search."
              : "No sold cars found."}
          </div>
        )}
      </div>

      {/* Sold Car Details Modal */}
      {selectedSoldCar && (
        <div style={overlay}>
          <div style={modalBox}>
            <button onClick={() => setSelectedSoldCar(null)} style={closeBtn}>
              Close
            </button>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Sold Car Details</h2>
            {selectedSoldCar.car?.image && (
              <img
                src={
                  selectedSoldCar.car.image.startsWith("http")
                    ? selectedSoldCar.car.image
                    : `${process.env.REACT_APP_API_URL}${selectedSoldCar.car.image}`
                }
                alt={selectedSoldCar.car?.model}
                style={modalImage}
                onClick={() =>
                  setImagePreview(
                    selectedSoldCar.car.image.startsWith("http")
                      ? selectedSoldCar.car.image
                      : `${process.env.REACT_APP_API_URL}${selectedSoldCar.car.image}`
                  )
                }
              />
            )}
            <p>
              <strong>Reference:</strong> {selectedSoldCar.reference_number}
            </p>
            <p>
              <strong>Make:</strong> {selectedSoldCar.car?.make}
            </p>
            <p>
              <strong>Model:</strong> {selectedSoldCar.car?.model}
            </p>
            <p>
              <strong>Year:</strong> {selectedSoldCar.car?.year}
            </p>
            <p>
              <strong>Sold At:</strong>{" "}
              {selectedSoldCar.sold_at
                ? new Date(selectedSoldCar.sold_at).toLocaleString()
                : "—"}
            </p>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Sale Info</h3>
            <p>
              <strong>Price:</strong> {selectedSoldCar.processed_sale?.price}
            </p>
            <p>
              <strong>Bargained Price:</strong>{" "}
              {selectedSoldCar.processed_sale?.bargained_price}
            </p>
            <p>
              <strong>Final Price:</strong>{" "}
              {selectedSoldCar.processed_sale?.final_price}
            </p>
            <p>
              <strong>Buyer:</strong>{" "}
              {selectedSoldCar.processed_sale?.viewer_name}
            </p>
            <p>
              <strong>Payment Method:</strong>{" "}
              {selectedSoldCar.processed_sale?.payment_method}
            </p>
            <p>
              <strong>Paid Status:</strong>{" "}
              {selectedSoldCar.processed_sale?.paid_status}
            </p>
            <p>
              <strong>Notes:</strong> {selectedSoldCar.processed_sale?.notes}
            </p>
            <p>
              <strong>Customer Details:</strong>{" "}
              {selectedSoldCar.processed_sale?.customer_details}
            </p>
          </div>
        </div>
      )}

      {/* Full Image Preview */}
      {imagePreview && (
        <div style={overlay} onClick={() => setImagePreview(null)}>
          <img src={imagePreview} alt="Full Preview" style={fullImage} />
        </div>
      )}

      {/* Custom Scrollbar */}
      <style>{`
        ::-webkit-scrollbar {
          width: 8px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: #fff;
          border-radius: 6px;
        }
      `}</style>
    </div>
  );
}

/* Styles */
const header = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 16,
};
const searchContainer = { marginBottom: 16 };
const searchInput = {
  width: "100%",
  padding: "12px 16px",
  border: "1px solid #E2E8F0",
  borderRadius: 12,
  fontSize: 14,
  outline: "none",
};
const tableWrapper = {
  border: "1px solid #E2E8F0",
  borderRadius: 12,
  background: "#fff",
  overflow: "hidden",
};
const tableHeaderLarge = {
  display: "grid",
  gridTemplateColumns: "1.2fr 2fr 1.2fr 1.2fr 1.2fr 1fr",
  padding: "14px 18px",
  background: "#F8FAFC",
  color: "#475569",
  fontSize: 13,
  fontWeight: 600,
  textTransform: "uppercase",
};
const tableRowLarge = {
  display: "grid",
  gridTemplateColumns: "1.2fr 2fr 1.2fr 1.2fr 1.2fr 1fr",
  padding: "14px 18px",
  borderTop: "1px solid #F1F5F9",
  fontSize: 15,
  alignItems: "center",
};
const btn = (bg, color) => ({
  padding: "10px 16px",
  borderRadius: 10,
  border: "none",
  background: bg,
  color,
  fontWeight: 700,
  cursor: "pointer",
});
const btnGradient = {
  background: "linear-gradient(90deg, #6366F1, #2563EB)",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  padding: "8px 14px",
  fontWeight: 600,
  cursor: "pointer",
};
const spinner = {
  width: 40,
  height: 40,
  border: "4px solid #F1F5F9",
  borderTop: "4px solid #3B82F6",
  borderRadius: "50%",
  animation: "spin 1s linear infinite",
};
const centered = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  padding: 40,
};
const overlay = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: "rgba(0,0,0,0.6)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
};
const modalBox = {
  background: "#fff",
  borderRadius: 12,
  padding: 24,
  maxWidth: 380,
  width: "100%",
  maxHeight: "80vh",
  overflowY: "auto",
  boxShadow: "0 2px 16px #0002",
  position: "relative",
};
const modalImage = {
  width: "100%",
  height: 160,
  objectFit: "cover",
  borderRadius: 12,
  marginBottom: 16,
  background: "#F3F4F6",
  cursor: "pointer",
};
const closeBtn = {
  position: "absolute",
  top: 12,
  right: 12,
  background: "#F3F4F6",
  border: "none",
  borderRadius: 8,
  padding: "4px 10px",
  cursor: "pointer",
  fontWeight: 700,
};
const fullImage = {
  maxWidth: "90%",
  maxHeight: "90%",
  borderRadius: 12,
  boxShadow: "0 4px 30px rgba(0,0,0,0.5)",
};
