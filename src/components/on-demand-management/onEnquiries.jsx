import React, { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import api from "../../api/api"; // Make sure you have your axios instance
import {
  getEnquiries,
  createEnquiry,
  markLeadSold,
  markLeadLost,
} from "../../api/api";
import { FaTrash, FaEdit, FaSave, FaTimes } from "react-icons/fa"; // Add react-icons for better icons

const customDropdownStyle = {
  appearance: "none",
  WebkitAppearance: "none",
  MozAppearance: "none",
  backgroundColor: "#f9fafb",
  border: "1.5px solid #cbd5e1",
  borderRadius: 8,
  padding: "8px 32px 8px 12px",
  fontSize: 15,
  color: "#222",
  fontWeight: 500,
  boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
  cursor: "pointer",
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M6 8L10 12L14 8' stroke='%23666' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 12px center",
  transition: "border 0.2s, box-shadow 0.2s",
};

// Helper to format date and time to ISO 8601
function getISOLocal(date, time) {
  if (!date || !time) return "";
  return `${date}T${time}:00`;
}

export default function Enquiries({ token }) {
  const [enquiries, setEnquiries] = useState([]);
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending"); // pending | positive | history
  const [showModal, setShowModal] = useState(false);
  const [newEnquiry, setNewEnquiry] = useState({
    car: "",
    client_name: "",
    client_contact: "",
  });
  const [editNoteId, setEditNoteId] = useState(null);
  const [editNoteValue, setEditNoteValue] = useState("");
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleEnquiry, setScheduleEnquiry] = useState(null);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [scheduleNote, setScheduleNote] = useState("");

  // Add state to track scheduled viewings for each enquiry
  const [scheduledViewings, setScheduledViewings] = useState({});

  // Fetch all enquiries
  const fetchEnquiries = async () => {
    setLoading(true);
    try {
      const res = await getEnquiries({}, { headers: { Authorization: `Bearer ${token}` } });
      setEnquiries(res.data);
    } catch {
      toast.error("Failed to fetch enquiries");
    } finally {
      setLoading(false);
    }
  };

  // Fetch all available (unsold) cars for ondemand
  const fetchCars = async () => {
    try {
      const res = await api.get("/on-demand-enquiries/available-cars/", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res && res.data) setCars(res.data);
    } catch {
      toast.error("Failed to fetch cars");
    }
  };

  // Fetch scheduled viewings for interested enquiries
  const fetchScheduledViewings = async (enquiriesList) => {
    // Only fetch for interested enquiries
    const interestedIds = enquiriesList.filter(e => e.status === "interested").map(e => e.id);
    if (interestedIds.length === 0) {
      setScheduledViewings({});
      return;
    }
    try {
      // Fetch all scheduled views (you may want to filter by client/enquiry if your API supports it)
      const res = await api.get("/on-demand-views/", {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Map enquiryId to scheduled view if exists
      const mapping = {};
      res.data.forEach(view => {
        // Match by client_name, client_contact, car, and scheduled_at in the future
        const match = enquiriesList.find(
          e =>
            e.id &&
            e.status === "interested" &&
            e.client_name === view.client_name &&
            e.client_contact === view.client_contact &&
            e.car === view.car
        );
        if (match) {
          mapping[match.id] = view;
        }
      });
      setScheduledViewings(mapping);
    } catch {
      setScheduledViewings({});
    }
  };

  useEffect(() => {
    fetchCars();
    fetchEnquiries();
  }, []);

  // When enquiries change, fetch scheduled viewings for interested ones
  useEffect(() => {
    fetchScheduledViewings(enquiries);
  }, [enquiries]);

  // Handle add enquiry
  const handleAddEnquiry = async (e) => {
    e.preventDefault();
    if (!newEnquiry.car || !newEnquiry.client_name || !newEnquiry.client_contact) {
      toast.error("Please fill all fields");
      return;
    }
    const payload = {
      ...newEnquiry,
      car: Number(newEnquiry.car),
      notes: newEnquiry.notes || "",
    };
    try {
      await createEnquiry(payload, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Enquiry added successfully");
      setNewEnquiry({ car: "", client_name: "", client_contact: "", notes: "" });
      setShowModal(false);
      fetchEnquiries();
    } catch (err) {
      if (err.response && err.response.data && err.response.data.car) {
        toast.error(err.response.data.car[0]);
      } else {
        toast.error("Failed to add enquiry");
      }
    }
  };

  // Edit note logic
  const handleEditNote = (id, currentNote) => {
    setEditNoteId(id);
    setEditNoteValue(currentNote || "");
  };

  const handleSaveNote = async (id) => {
    try {
      await api.patch(
        `/on-demand-enquiries/${id}/`,
        { notes: editNoteValue },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Note updated");
      setEditNoteId(null);
      setEditNoteValue("");
      fetchEnquiries();
    } catch {
      toast.error("Failed to update note");
    }
  };

  const handleStatusChange = async (id, action) => {
    try {
      if (action === "sold") await markLeadSold(id, {}, { headers: { Authorization: `Bearer ${token}` } });
      else if (action === "lost") await markLeadLost(id, {}, { headers: { Authorization: `Bearer ${token}` } });

      toast.success(`Enquiry marked as ${action}`);
      fetchEnquiries();
    } catch {
      toast.error("Failed to update enquiry status");
    }
  };

  // Status update handler for dropdown
  const handleStatusDropdownChange = async (id, newStatus) => {
    try {
      await api.patch(
        `/on-demand-enquiries/${id}/`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Status updated");
      fetchEnquiries();
    } catch {
      toast.error("Failed to update status");
    }
  };

  // Only show "contacted" and "interested" on pending tab
  const filteredEnquiries = enquiries.filter((e) => {
    if (activeTab === "pending") return e.status === "contacted" || e.status === "interested";
    if (activeTab === "positive") return e.status === "interested";
    if (activeTab === "history") return ["not_interested", "closed", "lost", "sold"].includes(e.status);
    return true;
  });

  // Schedule View Modal (update to use scheduled_at)
  const ScheduleViewModal = ({ enquiry, onClose }) => (
    <div style={{
      position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
      background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000
    }}>
      <div style={{ background: "#fff", padding: 32, borderRadius: 12, minWidth: 320 }}>
        <h2>Schedule Viewing</h2>
        <p>
          Please select a date and time to schedule a viewing for this positive lead.<br />
          <b>Only leads marked as "Interested" can be scheduled for a viewing.</b>
        </p>
        <p>
          Car: {renderCarInfo(enquiry.car)}<br />
          Client: {enquiry.client_name} ({enquiry.client_contact})
        </p>
        <form
          onSubmit={ev => {
            ev.preventDefault();
            handleScheduleSubmit(enquiry.id);
          }}
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <input
            type="date"
            value={scheduleDate}
            onChange={e => setScheduleDate(e.target.value)}
            required
            style={{ padding: 8, borderRadius: 6 }}
          />
          <input
            type="time"
            value={scheduleTime}
            onChange={e => setScheduleTime(e.target.value)}
            required
            style={{ padding: 8, borderRadius: 6 }}
          />
          <textarea
            placeholder="Notes (optional)"
            value={scheduleNote}
            onChange={e => setScheduleNote(e.target.value)}
            style={{ padding: 8, borderRadius: 6, minHeight: 40 }}
          />
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "6px 12px",
                background: "#ef4444",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: "6px 12px",
                background: "#3b82f6",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              Schedule
            </button>
          </div>
        </form>
        <div style={{ marginTop: 16, color: "#888", fontSize: 13 }}>
          If you need to mark this lead as "Not Interested," please do so from the Pending tab before scheduling a viewing.
        </div>
      </div>
    </div>
  );

  const renderCarInfo = (carId) => {
    const car = cars.find((c) => c.id === carId);
    return car
      ? `${car.make} ${car.model} (${car.reference_number}) | Broker: ${car.broker_name}`
      : `Car ID: ${carId}`;
  };

  // Update handleScheduleSubmit to use ISO format (like ondemand.jsx)
  const handleScheduleSubmit = async (enquiryId) => {
    if (!scheduleDate || !scheduleTime) {
      toast.error("Please select date and time");
      return;
    }
    const scheduled_at = getISOLocal(scheduleDate, scheduleTime); // "YYYY-MM-DDTHH:mm:00"
    try {
      await api.post(
        `/positive-leads/${enquiryId}/schedule_viewing/`,
        { scheduled_at, notes: scheduleNote }, // <-- use scheduled_at
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Viewing scheduled!");
      setShowScheduleModal(false);
      setScheduleDate("");
      setScheduleTime("");
      setScheduleNote("");
    } catch (err) {
      toast.error(
        err?.response?.data?.error ||
        "Failed to schedule viewing"
      );
    }
  };

  // Delete enquiry handler
  const handleDeleteEnquiry = async (id) => {
    if (!window.confirm("Are you sure you want to delete this enquiry?")) return;
    try {
      await api.delete(`/on-demand-enquiries/${id}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Enquiry deleted");
      fetchEnquiries();
    } catch {
      toast.error("Failed to delete enquiry");
    }
  };

  return (
    <div style={{ padding: 24, fontFamily: "Arial, sans-serif" }}>
      <ToastContainer position="top-right" autoClose={2500} />
      <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 24 }}>Enquiries</h1>

      {/* Add Enquiry Button */}
      <button
        onClick={() => setShowModal(true)}
        style={{
          padding: "8px 16px",
          marginBottom: 24,
          background: "#3b82f6",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          cursor: "pointer",
        }}
      >
        Add Enquiry
      </button>

      {/* Modal */}
      {showModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 24,
              borderRadius: 12,
              minWidth: 320,
              maxWidth: 500,
            }}
          >
            <h2 style={{ marginBottom: 16 }}>Add New Enquiry</h2>
            <form onSubmit={handleAddEnquiry} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <select
                value={newEnquiry.car}
                onChange={(e) => setNewEnquiry({ ...newEnquiry, car: Number(e.target.value) })}
                style={{ padding: 8, borderRadius: 6 }}
                required
              >
                <option value="">Select Car</option>
                {cars.length > 0 ? (
                  cars.map((car) => (
                    <option key={car.id} value={car.id}>
                      {car.make} {car.model} ({car.reference_number}) | Broker: {car.broker_name}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    Loading cars...
                  </option>
                )}
              </select>
              <input
                type="text"
                placeholder="Client Name"
                value={newEnquiry.client_name}
                onChange={(e) => setNewEnquiry({ ...newEnquiry, client_name: e.target.value })}
                style={{ padding: 8, borderRadius: 6 }}
                required
              />
              <input
                type="text"
                placeholder="Client Contact"
                value={newEnquiry.client_contact}
                onChange={(e) => setNewEnquiry({ ...newEnquiry, client_contact: e.target.value })}
                style={{ padding: 8, borderRadius: 6 }}
                required
              />
              <textarea
                placeholder="Note"
                value={newEnquiry.notes || ""}
                onChange={(e) => setNewEnquiry({ ...newEnquiry, notes: e.target.value })}
                style={{ padding: 8, borderRadius: 6, minHeight: 60 }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    padding: "6px 12px",
                    background: "#ef4444",
                    color: "#fff",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "6px 12px",
                    background: "#3b82f6",
                    color: "#fff",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={{ marginBottom: 24 }}>
        <button
          onClick={() => setActiveTab("pending")}
          style={{
            marginRight: 12,
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            cursor: "pointer",
            background: activeTab === "pending" ? "#3b82f6" : "#e5e7eb",
            color: activeTab === "pending" ? "#fff" : "#000",
          }}
        >
          Pending
        </button>
        <button
          onClick={() => setActiveTab("positive")}
          style={{
            marginRight: 12,
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            cursor: "pointer",
            background: activeTab === "positive" ? "#10b981" : "#e5e7eb",
            color: activeTab === "positive" ? "#fff" : "#000",
          }}
        >
          Positive
        </button>
        <button
          onClick={() => setActiveTab("history")}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            cursor: "pointer",
            background: activeTab === "history" ? "#f59e0b" : "#e5e7eb",
            color: activeTab === "history" ? "#fff" : "#000",
          }}
        >
          History
        </button>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "#f3f4f6" }}>
            <tr>
              <th style={{ padding: 16 }}>Car</th>
              <th style={{ padding: 16 }}>Client Name</th>
              <th style={{ padding: 16 }}>Contact</th>
              <th style={{ padding: 16 }}>Status</th>
              <th style={{ padding: 16 }}>Note</th>
              <th style={{ padding: 16 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredEnquiries.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 16, textAlign: "center" }}>
                  No enquiries
                </td>
              </tr>
            ) : (
              filteredEnquiries.map((e) => (
                <tr key={e.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: 16 }}>{renderCarInfo(e.car)}</td>
                  <td style={{ padding: 16 }}>{e.client_name}</td>
                  <td style={{ padding: 16 }}>{e.client_contact}</td>
                  {/* Pending tab: show status dropdown */}
                  {activeTab === "pending" ? (
                    <td style={{ padding: 16 }}>
                      <select
                        value={e.status}
                        onChange={ev => handleStatusDropdownChange(e.id, ev.target.value)}
                        style={customDropdownStyle}
                      >
                        <option value="contacted">Pending</option>
                        <option value="interested">Interested</option>
                        <option value="not_interested">Not Interested</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                  ) : (
                    <td style={{ padding: 16, fontWeight: 600 }}>
                      {e.status === "contacted" && "Pending"}
                      {e.status === "interested" && "Interested"}
                      {e.status === "not_interested" && "Not Interested"}
                      {e.status === "closed" && "Closed"}
                      {e.status === "lost" && "Lost"}
                      {e.status === "sold" && "Sold"}
                    </td>
                  )}
                  {/* Note column, editable everywhere except history */}
                  <td style={{ padding: 16 }}>
                    {editNoteId === e.id ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <textarea
                          value={editNoteValue}
                          onChange={ev => setEditNoteValue(ev.target.value)}
                          style={{
                            padding: 8,
                            borderRadius: 8,
                            minWidth: 140,
                            minHeight: 40,
                            border: "1.5px solid #3b82f6",
                            fontSize: 15,
                            background: "#f8fafc",
                            color: "#222",
                            outline: "none",
                            resize: "vertical",
                          }}
                        />
                        <button
                          onClick={() => handleSaveNote(e.id)}
                          title="Save"
                          style={{
                            padding: "6px 10px",
                            background: "#10b981",
                            color: "#fff",
                            border: "none",
                            borderRadius: 6,
                            cursor: "pointer",
                            fontSize: 16,
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          <FaSave />
                        </button>
                        <button
                          onClick={() => setEditNoteId(null)}
                          title="Cancel"
                          style={{
                            padding: "6px 10px",
                            background: "#ef4444",
                            color: "#fff",
                            border: "none",
                            borderRadius: 6,
                            cursor: "pointer",
                            fontSize: 16,
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span>{e.notes || <span style={{ color: "#888" }}>No note</span>}</span>
                        {activeTab !== "history" && (
                          <button
                            onClick={() => handleEditNote(e.id, e.notes)}
                            title="Edit"
                            style={{
                              padding: "4px 8px",
                              background: "#f3f4f6",
                              color: "#3b82f6",
                              border: "1px solid #cbd5e1",
                              borderRadius: 6,
                              cursor: "pointer",
                              fontSize: 16,
                              display: "flex",
                              alignItems: "center",
                            }}
                          >
                            <FaEdit />
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                  {/* Actions column */}
                  <td style={{ padding: 16, display: "flex", gap: 8, alignItems: "center" }}>
                    {/* Pending: no extra actions */}
                    {activeTab === "pending" && null}
                    {/* Positive: show schedule view button or "View Scheduled" */}
                    {activeTab === "positive" && (
                      scheduledViewings[e.id] ? (
                        <span style={{
                          padding: "6px 12px",
                          background: "#e0e7ff",
                          color: "#1e40af",
                          borderRadius: 8,
                          fontWeight: 600,
                          display: "inline-block"
                        }}>
                          View Scheduled
                        </span>
                      ) : (
                        <button
                          style={{
                            padding: "6px 12px",
                            background: "#3b82f6",
                            color: "#fff",
                            border: "none",
                            borderRadius: 8,
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            setScheduleEnquiry(e);
                            setShowScheduleModal(true);
                          }}
                        >
                          Schedule View
                        </button>
                      )
                    )}
                    {/* Delete action (always visible except in history) */}
                    {activeTab !== "history" && (
                      <button
                        onClick={() => handleDeleteEnquiry(e.id)}
                        title="Delete"
                        style={{
                          padding: "6px 10px",
                          background: "#fff",
                          color: "#ef4444",
                          border: "1.5px solid #ef4444",
                          borderRadius: 6,
                          cursor: "pointer",
                          fontSize: 16,
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        <FaTrash />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {/* Schedule View Modal */}
      {showScheduleModal && scheduleEnquiry && (
        <ScheduleViewModal
          enquiry={scheduleEnquiry}
          onClose={() => setShowScheduleModal(false)}
        />
      )}
    </div>
  );
}

