import React, { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  getOnDemandLeads,
  getOnDemandViews,
  createOnDemandLead,
  markLeadSold,
  markLeadLost,
} from "../../api/api";

export default function PositiveLeads({ token }) {
  const [leads, setLeads] = useState([]);
  const [interestedViews, setInterestedViews] = useState([]);
  const [selectedView, setSelectedView] = useState("");
  const [loading, setLoading] = useState(true);
  const [creatingLead, setCreatingLead] = useState(false);

  // Fetch positive leads
  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await getOnDemandLeads({}, { headers: { Authorization: `Bearer ${token}` } });
      setLeads(res.data);
    } catch (err) {
      toast.error("Failed to fetch leads");
    } finally {
      setLoading(false);
    }
  };

  // Fetch interested views for dropdown
  const fetchInterestedViews = async () => {
    try {
      const res = await getOnDemandViews({ status: "interested" }, { headers: { Authorization: `Bearer ${token}` } });
      setInterestedViews(res.data);
    } catch (err) {
      toast.error("Failed to fetch interested clients");
    }
  };

  useEffect(() => {
    fetchLeads();
    fetchInterestedViews();
  }, []);

  const handleStatusChange = async (id, action) => {
    try {
      if (action === "sold") await markLeadSold(id, {}, { headers: { Authorization: `Bearer ${token}` } });
      else if (action === "lost") await markLeadLost(id, { headers: { Authorization: `Bearer ${token}` } });

      toast.success(`Lead marked as ${action}`);
      fetchLeads();
    } catch (err) {
      toast.error("Failed to update lead status");
    }
  };

  const handleCreateLead = async () => {
    if (!selectedView) {
      toast.error("Please select an interested client");
      return;
    }

    setCreatingLead(true);
    try {
      await createOnDemandLead({ view_id: selectedView }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Positive lead created successfully!");
      setSelectedView("");
      fetchLeads();
      fetchInterestedViews();
    } catch (err) {
      toast.error("Failed to create lead");
    } finally {
      setCreatingLead(false);
    }
  };

  return (
    <div style={{ padding: "24px", fontFamily: "Arial, sans-serif" }}>
      <ToastContainer position="top-right" autoClose={2500} />
      <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 24 }}>Positive Leads</h1>

      {/* Create New Lead Section */}
      <div style={{ marginBottom: 24, display: "flex", alignItems: "center", gap: 12 }}>
        <select
          value={selectedView}
          onChange={(e) => setSelectedView(e.target.value)}
          style={{ padding: 8, borderRadius: 8, border: "1px solid #d1d5db", flex: 1 }}
        >
          <option value="">Select Interested Client</option>
          {interestedViews.map((view) => (
            <option key={view.id} value={view.id}>
              {view.client_name} - {view.car_details || `Car ID: ${view.car}`}
            </option>
          ))}
        </select>
        <button
          onClick={handleCreateLead}
          disabled={creatingLead}
          style={{
            padding: "8px 16px",
            background: "#10b981",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          {creatingLead ? "Creating..." : "Create Lead"}
        </button>
      </div>

      {/* Positive Leads Table */}
      {loading ? (
        <p>Loading...</p>
      ) : (
        <div style={{ borderRadius: 16, overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: "#f3f4f6" }}>
              <tr>
                <th style={{ padding: 16, textAlign: "left" }}>Car</th>
                <th style={{ padding: 16, textAlign: "left" }}>Client Name</th>
                <th style={{ padding: 16, textAlign: "left" }}>Contact</th>
                <th style={{ padding: 16, textAlign: "left" }}>Status</th>
                <th style={{ padding: 16, textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: 16, textAlign: "center" }}>
                    No positive leads
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                    <td style={{ padding: 16 }}>{lead.view.car_details || `Car ID: ${lead.view.car}`}</td>
                    <td style={{ padding: 16 }}>{lead.view.client_name}</td>
                    <td style={{ padding: 16 }}>{lead.view.client_contact}</td>
                    <td style={{ padding: 16, color: "#10b981", fontWeight: 600 }}>Positive Lead</td>
                    <td style={{ padding: 16, textAlign: "center" }}>
                      <button
                        onClick={() => handleStatusChange(lead.id, "sold")}
                        style={{
                          marginRight: 8,
                          padding: "6px 12px",
                          background: "#3b82f6",
                          color: "#fff",
                          border: "none",
                          borderRadius: 8,
                          cursor: "pointer",
                        }}
                      >
                        Mark Sold
                      </button>
                      <button
                        onClick={() => handleStatusChange(lead.id, "lost")}
                        style={{
                          padding: "6px 12px",
                          background: "#ef4444",
                          color: "#fff",
                          border: "none",
                          borderRadius: 8,
                          cursor: "pointer",
                        }}
                      >
                        Mark Lost
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
