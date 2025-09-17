import React, { useEffect, useState } from "react";
import api from "../../api/api";

export default function AgreementList({ token, onLogout }) {
  const [agreements, setAgreements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedAgreement, setSelectedAgreement] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState({
    client_name: "",
    sold_car: "",
    car_model: "",
    car_color: "",
    car_year: "",
    sold_date: "",
    agreement_file: null,
    terms: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // 🔍 search state
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchAgreements() {
      try {
        setLoading(true);
        setError("");
        const res = await api.get("/agreements/", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAgreements(Array.isArray(res.data) ? res.data : res.data.results || []);
      } catch (err) {
        if (err.response && err.response.status === 401) onLogout();
        else setError(err.response?.data?.detail || err.message || "Failed to load agreements");
      } finally {
        setLoading(false);
      }
    }
    fetchAgreements();
  }, [token, onLogout, submitting]);

  // Handle form input changes
  const handleFormChange = e => {
    const { name, value, files } = e.target;
    setForm(f => ({
      ...f,
      [name]: files ? files[0] : value
    }));
  };

  // Handle agreement creation
  const handleCreateAgreement = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (value !== null && value !== "") formData.append(key, value);
      });
      await api.post("/agreements/", formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowCreateModal(false);
      setForm({
        client_name: "",
        sold_car: "",
        car_model: "",
        car_color: "",
        car_year: "",
        sold_date: "",
        agreement_file: null,
        terms: "",
      });
    } catch (err) {
      alert(err.response?.data?.detail || err.message || "Failed to add agreement");
    } finally {
      setSubmitting(false);
    }
  };

  // 🔍 filter agreements
  const filteredAgreements = agreements.filter(a =>
    [a.reference_number, a.client_name, a.car_model, a.car_color, a.car_year]
      .filter(Boolean)
      .some(field => field.toString().toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <div style={loadingContainer}>Loading agreements…</div>;
  if (error) return <div style={loadingContainer}>Error: {error}</div>;

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      <div style={headerRow}>
        <h1 style={{ margin: 0, fontSize: 24 }}>Agreements</h1>
        <div style={{ display: "flex", gap: 10 }}>
          <input
            type="text"
            placeholder="Search agreements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={searchInput}
          />
          <button
            style={addBtn}
            onClick={() => setShowCreateModal(true)}
          >+ Add Agreement</button>
        </div>
      </div>
      <div style={tableWrapper}>
        <div style={tableHeader}>
          <div>Reference</div>
          <div>Client Name</div>
          <div>Car Model</div>
          <div>Color</div>
          <div>Year</div>
          <div>Sold Date</div>
          <div></div>
        </div>
        {filteredAgreements.map(a => (
          <div key={a.reference_number} style={tableRow}>
            <div style={{ fontWeight: 700 }}>{a.reference_number}</div>
            <div>{a.client_name}</div>
            <div>{a.car_model}</div>
            <div>{a.car_color}</div>
            <div>{a.car_year}</div>
            <div>{a.sold_date ? new Date(a.sold_date).toLocaleDateString() : "—"}</div>
            <div>
              <button
                style={detailsBtn}
                onClick={() => setSelectedAgreement(a)}
              >Details</button>
            </div>
          </div>
        ))}
        {filteredAgreements.length === 0 && (
          <div style={{ padding: 24, textAlign: 'center', color: '#64748B' }}>
            No agreements found.
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedAgreement && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <button
              onClick={() => setSelectedAgreement(null)}
              style={closeBtn}
            >Close</button>
            <h2>Agreement Details</h2>
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 8 }}>
              <tbody>
                <tr><td style={tdLabel}>Reference:</td><td>{selectedAgreement.reference_number}</td></tr>
                <tr><td style={tdLabel}>Client Name:</td><td>{selectedAgreement.client_name}</td></tr>
                <tr><td style={tdLabel}>Car Model:</td><td>{selectedAgreement.car_model}</td></tr>
                <tr><td style={tdLabel}>Color:</td><td>{selectedAgreement.car_color}</td></tr>
                <tr><td style={tdLabel}>Year:</td><td>{selectedAgreement.car_year}</td></tr>
                <tr><td style={tdLabel}>Sold Date:</td><td>{selectedAgreement.sold_date ? new Date(selectedAgreement.sold_date).toLocaleString() : "—"}</td></tr>
                <tr><td style={tdLabel}>Terms:</td><td>{selectedAgreement.terms || "—"}</td></tr>
                <tr>
                  <td style={tdLabel}>Agreement File:</td>
                  <td>{selectedAgreement.agreement_file
                    ? <a href={selectedAgreement.agreement_file} target="_blank" rel="noopener noreferrer">Download</a>
                    : "—"}</td>
                </tr>
                <tr><td style={tdLabel}>Signed At:</td><td>{selectedAgreement.signed_at ? new Date(selectedAgreement.signed_at).toLocaleString() : "—"}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Agreement Modal */}
      {showCreateModal && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <button
              onClick={() => setShowCreateModal(false)}
              style={closeBtn}
            >Close</button>
            <h2 style={{ marginBottom: 12 }}>Add New Agreement</h2>
            <form onSubmit={handleCreateAgreement}>
              <div style={formRow}>
                <label>Client Name:</label>
                <input name="client_name" value={form.client_name} onChange={handleFormChange} required style={inputStyle} />
              </div>
              <div style={formRow}>
                <label>Sold Car ID:</label>
                <input name="sold_car" value={form.sold_car} onChange={handleFormChange} required style={inputStyle} />
              </div>
              <div style={formRow}>
                <label>Car Model:</label>
                <input name="car_model" value={form.car_model} onChange={handleFormChange} required style={inputStyle} />
              </div>
              <div style={formRow}>
                <label>Color:</label>
                <input name="car_color" value={form.car_color} onChange={handleFormChange} style={inputStyle} />
              </div>
              <div style={formRow}>
                <label>Year:</label>
                <input name="car_year" value={form.car_year} onChange={handleFormChange} type="number" style={inputStyle} />
              </div>
              <div style={formRow}>
                <label>Sold Date:</label>
                <input name="sold_date" value={form.sold_date} onChange={handleFormChange} type="datetime-local" style={inputStyle} />
              </div>
              <div style={formRow}>
                <label>Agreement File:</label>
                <input name="agreement_file" type="file" onChange={handleFormChange} style={inputStyle} />
              </div>
              <div style={formRow}>
                <label>Terms:</label>
                <textarea name="terms" value={form.terms} onChange={handleFormChange} style={inputStyle} />
              </div>
              <button type="submit" style={addBtn} disabled={submitting}>
                {submitting ? "Adding…" : "Add Agreement"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Styles ----------
const headerRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 };
const addBtn = {
  background: '#2563EB', color: '#fff', border: 'none', borderRadius: 8,
  padding: '8px 18px', fontWeight: 700, cursor: 'pointer', fontSize: 15
};
const searchInput = {
  padding: "8px 12px", border: "1px solid #E2E8F0", borderRadius: 8, fontSize: 14, width: 220
};
const tableWrapper = { border: '1px solid #E2E8F0', borderRadius: 12, background: '#fff', overflow: 'hidden' };
const tableHeader = {
  display: 'grid', gridTemplateColumns: '1.2fr 1.5fr 1.2fr 1fr 0.8fr 1.2fr 1fr',
  padding: '14px 18px', background: '#F8FAFC', color: '#475569', fontSize: 13, fontWeight: 600, textTransform: 'uppercase'
};
const tableRow = {
  display: 'grid', gridTemplateColumns: '1.2fr 1.5fr 1.2fr 1fr 0.8fr 1.2fr 1fr',
  padding: '14px 18px', borderTop: '1px solid #F1F5F9', fontSize: 15, alignItems: 'center'
};
const detailsBtn = {
  background: '#6366F1', color: '#fff', border: 'none', borderRadius: 8,
  padding: '6px 12px', fontWeight: 600, cursor: 'pointer'
};
const modalOverlay = {
  position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
  background: "rgba(0,0,0,0.25)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
};
const modalBox = {
  background: "#fff", borderRadius: 12, padding: 24, maxWidth: 420, width: "100%",
  boxShadow: "0 2px 16px #0002", position: "relative", maxHeight: "80vh", overflowY: "auto"
};
const closeBtn = {
  position: "absolute", top: 12, right: 12, background: "#F3F4F6", border: "none",
  borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontWeight: 700
};
const loadingContainer = {
  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
  height: "60vh", color: "#374151"
};
const tdLabel = { fontWeight: 600, color: "#475569", paddingRight: 12, verticalAlign: "top" };
const formRow = { display: "flex", flexDirection: "column", marginBottom: 12 };
const inputStyle = {
  padding: "8px 10px", border: "1px solid #E2E8F0", borderRadius: 8, fontSize: 14, marginTop: 4
};
