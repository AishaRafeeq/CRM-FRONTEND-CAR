import React, { useEffect, useState, useRef } from "react";
import { getAvailableCars } from "../../api/api";
import api, { ensureValidToken } from "../../api/api";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";
import ScheduleViewingModal from "../viewings/ScheduleViewingModal";

const statuses = ["pending", "interested", "contacted", "closed"];
const sources = ["whatsapp", "instagram", "facebook", "qatar_living", "other"];

export default function FollowUpsTable() {
  const [followUps, setFollowUps] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [cars, setCars] = useState([]);
  const [modelFilter, setModelFilter] = useState("All");
  const [newClient, setNewClient] = useState({
    client_name: "",
    client_phone: "",
    car: "",
    notes: "",
    source: "",
  });
  const [scheduleId, setScheduleId] = useState(null);
  const [scheduleDatetime, setScheduleDatetime] = useState("");
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleCar, setScheduleCar] = useState(null);
  const [modalToken, setModalToken] = useState(""); // <-- new state for modal token
  const [tab, setTab] = useState("active"); // "active" or "history"

  const hasAuthError = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchFollowUps();
  }, [search, statusFilter, modelFilter]);

  useEffect(() => {
    getAvailableCars()
      .then((res) => {
        const carList = Array.isArray(res.data)
          ? res.data
          : res.data.results || [];
        setCars(carList);
      })
      .catch(() => setCars([]));
  }, []);

  const fetchFollowUps = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/followups/`, {
        params: { search, status: statusFilter },
      });
      let data = res.data;
      if (modelFilter !== "All") {
        data = data.filter(
          (f) => f.car_details && f.car_details.model === modelFilter
        );
      }
      setFollowUps(data.filter((f) => !f.is_closed));
      setHistory(data.filter((f) => f.is_closed));
      hasAuthError.current = false;
    } catch (err) {
      toast.error("Failed to fetch follow-ups");
      console.error("FollowUps Fetch Error:", err.response?.data || err.message);
    }
    setLoading(false);
  };

  const handleAddClient = async (e) => {
    e.preventDefault();
    try {
      await api.post("/followups/", newClient);
      toast.success("Client added successfully!");
      setNewClient({
        client_name: "",
        client_phone: "",
        car: "",
        notes: "",
        source: "",
      });
      setShowModal(false);
      fetchFollowUps();
    } catch (err) {
      toast.error("Failed to add client.");
      console.error("Add Client Error:", err.response?.data || err.message);
    }
  };

  // Status change always posts to backend, including reverting to pending
  const handleStatusChange = async (id, status) => {
    let endpoint = "";
    if (status === "pending") endpoint = "mark_pending";
    else if (status === "contacted") endpoint = "mark_contacted";
    else if (status === "interested") endpoint = "mark_interested";
    else if (status === "closed") endpoint = "close";
    else return;

    try {
      await api.post(`/followups/${id}/${endpoint}/`);
      fetchFollowUps();
    } catch (err) {
      toast.error("Failed to update status.");
      console.error("Status Change Error:", err.response?.data || err.message);
    }
  };

  // Open modal with valid token
  const openScheduleModal = async (followup) => {
    try {
      const validToken = await ensureValidToken();
      setModalToken(validToken);
      setScheduleCar(followup.car_details);
      setShowScheduleModal(true);
    } catch {
      // Token refresh failed, user redirected to login
    }
  };

  // On successful viewing schedule
  const handleScheduleSuccess = () => {
    setShowScheduleModal(false);
    fetchFollowUps();
  };

  const uniqueModels = ["All", ...Array.from(new Set(cars.map((car) => car.model)))];

  return (
    <div style={styles.container}>
      <div style={styles.headerRow}>
        <h2 style={styles.pageTitle}>Follow-Ups</h2>
        <button style={styles.addButton} onClick={() => setShowModal(true)}>
          + Add Client
        </button>
      </div>

      {/* Tab Switch Buttons */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <button
          onClick={() => setTab("active")}
          style={{
            ...styles.buttonPrimary,
            backgroundColor: tab === "active" ? "#007bff" : "#f5f5f5",
            color: tab === "active" ? "#fff" : "#333",
            border: tab === "active" ? "none" : "1px solid #ccc",
          }}
        >
          Active Follow-Ups
        </button>
        <button
          onClick={() => setTab("history")}
          style={{
            ...styles.buttonPrimary,
            backgroundColor: tab === "history" ? "#007bff" : "#f5f5f5",
            color: tab === "history" ? "#fff" : "#333",
            border: tab === "history" ? "none" : "1px solid #ccc",
          }}
        >
          History
        </button>
      </div>

      {/* Filters - only show when not in history tab */}
      {tab === "active" && (
        <div style={styles.filterCard}>
          <input
            type="text"
            placeholder="Search by reference, name, phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.input}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={styles.input}
          >
            <option value="">All Statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>
          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            style={styles.input}
          >
            {uniqueModels.map((model, i) => (
              <option key={i} value={model}>
                {model}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Active Follow-ups */}
      {tab === "active" && (
        <div style={styles.card}>
          <h3 style={styles.sectionTitle}>Active Follow-Ups</h3>
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Reference</th>
                  <th style={styles.th}>Client</th>
                  <th style={styles.th}>Phone</th>
                  <th style={styles.th}>Car</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Source</th>
                  <th style={styles.th}>Notes</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={styles.centerCell}>
                      Loading...
                    </td>
                  </tr>
                ) : followUps.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={styles.centerCell}>
                      No follow-ups found.
                    </td>
                  </tr>
                ) : (
                  followUps.map((f) => (
                    <tr key={f.id} style={styles.tr}>
                      <td style={styles.td}>{f.reference_number}</td>
                      <td style={styles.td}>{f.client_name}</td>
                      <td style={styles.td}>{f.client_phone}</td>
                      <td style={styles.td}>
                        {f.car_details
                          ? `${f.car_details.make} ${f.car_details.model} (${f.car_details.year})`
                          : "-"}
                      </td>
                      <td style={styles.td}>
                        <select
                          value={f.status}
                          onChange={(e) =>
                            handleStatusChange(f.id, e.target.value)
                          }
                          style={styles.select}
                        >
                          {statuses.map((s) => (
                            <option key={s} value={s}>
                              {s.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={styles.td}>{f.source}</td>
                      <td style={styles.td}>{f.notes}</td>
                      <td style={styles.td}>
                        {f.status === "interested" && (
                          <button
                            style={styles.buttonDanger}
                            onClick={() => handleStatusChange(f.id, "closed")}
                          >
                            Close
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* History */}
      {tab === "history" && (
        <div style={styles.card}>
          <h3 style={styles.sectionTitle}>History</h3>
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Reference</th>
                  <th style={styles.th}>Client</th>
                  <th style={styles.th}>Phone</th>
                  <th style={styles.th}>Car</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Source</th>
                  <th style={styles.th}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {history.map((f) => (
                  <tr key={f.id} style={styles.tr}>
                    <td style={styles.td}>{f.reference_number}</td>
                    <td style={styles.td}>{f.client_name}</td>
                    <td style={styles.td}>{f.client_phone}</td>
                    <td style={styles.td}>
                      {f.car_details
                        ? `${f.car_details.make} ${f.car_details.model} (${f.car_details.year})`
                        : "-"}
                    </td>
                    <td style={styles.td}>{f.status.replace("_", " ")}</td>
                    <td style={styles.td}>{f.source}</td>
                    <td style={styles.td}>{f.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedule Viewing Modal */}
      {showScheduleModal && scheduleCar && (
        <ScheduleViewingModal
          token={modalToken}
          car={scheduleCar}
          onClose={() => setShowScheduleModal(false)}
          onSuccess={() => {
            setShowScheduleModal(false);
            // refresh followups if needed
          }}
        />
      )}

      {/* Modal */}
      {showModal && (
        <div style={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: 16 }}> Add New Client</h2>
            <form onSubmit={handleAddClient} style={styles.modalForm}>
              <label style={styles.label}>Client Name</label>
              <input
                type="text"
                placeholder="Client Name"
                value={newClient.client_name}
                onChange={(e) =>
                  setNewClient({ ...newClient, client_name: e.target.value })
                }
                required
                style={styles.input}
              />

              <label style={styles.label}>Phone</label>
              <input
                type="text"
                placeholder="Phone"
                value={newClient.client_phone}
                onChange={(e) =>
                  setNewClient({ ...newClient, client_phone: e.target.value })
                }
                required
                style={styles.input}
              />

              <label style={styles.label}>Car</label>
              <select
                value={newClient.car}
                onChange={(e) =>
                  setNewClient({ ...newClient, car: e.target.value })
                }
                style={styles.input}
                required
              >
                <option value="">Select Car</option>
                {cars.map((car) => (
                  <option key={car.id} value={car.id}>
                    {car.make} {car.model} ({car.year})
                  </option>
                ))}
              </select>

              <label style={styles.label}>Source</label>
              <select
                value={newClient.source}
                onChange={(e) =>
                  setNewClient({ ...newClient, source: e.target.value })
                }
                style={styles.input}
                required
              >
                <option value="">Select Source</option>
                {sources.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <label style={styles.label}>Notes</label>
              <textarea
                placeholder="Notes"
                value={newClient.notes}
                onChange={(e) =>
                  setNewClient({ ...newClient, notes: e.target.value })
                }
                style={{ ...styles.input, height: 60 }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 8,
                  marginTop: 16,
                }}
              >
                <button type="submit" style={styles.buttonPrimary}>
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={styles.buttonSecondary}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* --- Styles --- */
const styles = {
  container: {
    padding: 24,
    maxWidth: 1200,
    margin: "0 auto",
  },
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: 700,
    color: "#222",
  },
  addButton: {
    padding: "8px 16px",
    borderRadius: 6,
    border: "none",
    backgroundColor: "#007bff",
    color: "white",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 600,
  },
  filterCard: {
    display: "flex",
    gap: 12,
    flexWrap: "wrap",
    padding: 16,
    background: "#fff",
    border: "1px solid #eee",
    borderRadius: 8,
    marginBottom: 20,
    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
  },
  card: {
    background: "#fff",
    border: "1px solid #eee",
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 600,
    marginBottom: 12,
    color: "#333",
  },
  tableWrapper: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 14,
  },
  th: {
    background: "#f4f6f9",
    textAlign: "left",
    padding: "10px 12px",
    fontWeight: 600,
    borderBottom: "2px solid #ddd",
  },
  tr: {
    borderBottom: "1px solid #eee",
  },
  td: {
    padding: "10px 12px",
    textAlign: "left",
    verticalAlign: "middle",
  },
  select: {
    padding: "6px 10px",
    borderRadius: 4,
    border: "1px solid #ccc",
    background: "#fff",
    fontSize: 14,
  },
  input: {
    padding: 8,
    borderRadius: 6,
    border: "1px solid #ccc",
    fontSize: 14,
    width: "100%",
  },
  buttonPrimary: {
    padding: "6px 12px",
    borderRadius: 6,
    border: "none",
    backgroundColor: "#007bff",
    color: "white",
    cursor: "pointer",
    fontSize: 14,
  },
  buttonSecondary: {
    padding: "6px 12px",
    borderRadius: 6,
    border: "1px solid #ccc",
    backgroundColor: "#f5f5f5",
    color: "#333",
    cursor: "pointer",
    fontSize: 14,
  },
  buttonDanger: {
    padding: "6px 12px",
    borderRadius: 6,
    border: "none",
    backgroundColor: "#dc3545",
    color: "white",
    cursor: "pointer",
    fontSize: 14,
  },
  label: {
    fontWeight: 600,
    marginTop: 12,
    marginBottom: 6,
    fontSize: 14,
    color: "#444",
  },
  centerCell: {
    textAlign: "center",
    padding: 14,
    color: "#777",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 24,
    width: "90%",
    maxWidth: 500,
    boxShadow: "0 6px 20px rgba(0,0,0,0.2)",
  },
  modalForm: {
    display: "flex",
    flexDirection: "column",
  },
};
