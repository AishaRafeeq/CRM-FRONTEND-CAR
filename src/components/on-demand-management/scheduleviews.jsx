import React, { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  getOnDemandViews,
  markViewInterested,
  markViewNotInterested,
  getOnDemandCar,
  getOnDemandLeads,
  markLeadSold,
  markLeadLost,
} from "../../api/api";

export default function ScheduledViews({ token, onTransaction }) {
  const [views, setViews] = useState([]);
  const [history, setHistory] = useState([]);
  const [leads, setLeads] = useState([]);
  const [carsMap, setCarsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("scheduled");

  // Sale modal state
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [saleLead, setSaleLead] = useState(null);
  const [finalPrice, setFinalPrice] = useState("");
  const [companyCommission, setCompanyCommission] = useState("");

  // Add state for sales and analytics if you want to show them in the UI
  const [sales, setSales] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  // Fetch all required data
  const fetchAll = async () => {
    await Promise.all([fetchViews(), fetchLeads(), fetchSales(), fetchAnalytics()]);
  };

  // Fetch scheduled views
  const fetchViews = async () => {
    setLoading(true);
    try {
      const res = await getOnDemandViews({}, { headers: { Authorization: `Bearer ${token}` } });
      const pending = res.data.filter((v) => v.status.toLowerCase() === "pending");
      const past = res.data.filter((v) => v.status.toLowerCase() === "not_interested");
      const carIds = [...new Set(res.data.map((v) => v.car))];
      const carsData = {};
      for (let id of carIds) {
        const carRes = await getOnDemandCar(id, { headers: { Authorization: `Bearer ${token}` } });
        carsData[id] = carRes.data;
      }
      setCarsMap(carsData);
      setViews(pending);
      setHistory(past);
    } catch {
      toast.error("Failed to fetch scheduled views");
    } finally {
      setLoading(false);
    }
  };

  // Fetch positive leads
  const fetchLeads = async () => {
    try {
      const res = await getOnDemandLeads({}, { headers: { Authorization: `Bearer ${token}` } });
      setLeads(res.data);
    } catch {
      toast.error("Failed to fetch leads");
    }
  };

  // Fetch sales
  const fetchSales = async () => {
    try {
      const res = await api.get("/on-demand-sales/", { headers: { Authorization: `Bearer ${token}` } });
      setSales(res.data);
    } catch {
      setSales([]);
    }
  };

  // Fetch analytics
  const fetchAnalytics = async () => {
    try {
      const res = await api.get("/on-demand-analytics/", { headers: { Authorization: `Bearer ${token}` } });
      setAnalytics(res.data);
    } catch {
      setAnalytics(null);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  // Update handleStatusChange to always refresh all lists
  const handleStatusChange = async (id, status) => {
    try {
      if (status === "interested") {
        await markViewInterested(id, { headers: { Authorization: `Bearer ${token}` } });
        toast.success("Moved to Positive Leads");
      } else if (status === "not_interested") {
        await markViewNotInterested(id, { headers: { Authorization: `Bearer ${token}` } });
        toast.info("Moved to History");
      }
      await fetchAll();
    } catch {
      toast.error("Failed to update status");
    }
  };

  // Update handleLeadStatusChange to always refresh all lists
  const handleLeadStatusChange = async (id, action) => {
    try {
      if (action === "sold") {
        setSaleLead(id);
        setShowSaleModal(true);
        return;
      } else if (action === "lost") {
        await markLeadLost(id, { headers: { Authorization: `Bearer ${token}` } });
        toast.info("Lead moved to History");
      }
      await fetchAll();
    } catch {
      toast.error("Failed to update lead status");
    }
  };

  // Sale modal submit
  const handleSaleSubmit = async (e) => {
    e.preventDefault();
    if (!finalPrice || !companyCommission) {
      toast.error("Please enter all sale details");
      return;
    }
    try {
      await markLeadSold(
        saleLead,
        {
          final_price: finalPrice,
          company_commission: companyCommission,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Lead marked as Sold");
      setShowSaleModal(false);
      setSaleLead(null);
      setFinalPrice("");
      setCompanyCommission("");
      await fetchAll();
      if (onTransaction) onTransaction();
    } catch {
      toast.error("Failed to mark as sold");
    }
  };

  const renderCarInfo = (carId) => {
    const car = carsMap[carId];
    return car
      ? `${car.make} ${car.model} (${car.reference_number}) | Broker: ${car.broker_name} (${car.broker_contact})`
      : `Car ID: ${carId}`;
  };

  return (
    <div style={{ padding: 24, fontFamily: "Arial, sans-serif" }}>
      <ToastContainer position="top-right" autoClose={2500} />
      <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 24 }}>Lead Stack</h1>

      {/* Tabs */}
      <div style={{ marginBottom: 24 }}>
        <button
          onClick={() => setActiveTab("scheduled")}
          style={{
            marginRight: 12,
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            cursor: "pointer",
            background: activeTab === "scheduled" ? "#3b82f6" : "#e5e7eb",
            color: activeTab === "scheduled" ? "#fff" : "#000",
          }}
        >
          Scheduled Views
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
          Positive Leads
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
        <>
          {/* Scheduled Views */}
          {activeTab === "scheduled" && (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f3f4f6" }}>
                <tr>
                  <th style={{ padding: 16 }}>Car</th>
                  <th style={{ padding: 16 }}>Client Name</th>
                  <th style={{ padding: 16 }}>Contact</th>
                  <th style={{ padding: 16 }}>Scheduled At</th>
                  <th style={{ padding: 16 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {views.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 16, textAlign: "center" }}>
                      No pending views
                    </td>
                  </tr>
                ) : (
                  views.map((view) => (
                    <tr key={view.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                      <td style={{ padding: 16 }}>{renderCarInfo(view.car)}</td>
                      <td style={{ padding: 16 }}>{view.client_name}</td>
                      <td style={{ padding: 16 }}>{view.client_contact}</td>
                      <td style={{ padding: 16 }}>
                        {view.scheduled_at ? new Date(view.scheduled_at).toLocaleString() : "-"}
                      </td>
                      <td style={{ padding: 16 }}>
                        <select
                          value={view.status}
                          onChange={(e) => handleStatusChange(view.id, e.target.value)}
                          style={{ padding: "6px 12px", borderRadius: 8 }}
                        >
                          <option value="pending">Pending</option>
                          <option value="interested">Interested</option>
                          <option value="not_interested">Not Interested</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {/* Positive Leads */}
          {activeTab === "positive" && (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f3f4f6" }}>
                <tr>
                  <th style={{ padding: 16 }}>Car</th>
                  <th style={{ padding: 16 }}>Client Name</th>
                  <th style={{ padding: 16 }}>Contact</th>
                  <th style={{ padding: 16 }}>Status</th>
                  <th style={{ padding: 16 }}>Actions</th>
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
                      <td style={{ padding: 16 }}>
                        {lead.view?.car_details || renderCarInfo(lead.view?.car)}
                      </td>
                      <td style={{ padding: 16 }}>{lead.view?.client_name}</td>
                      <td style={{ padding: 16 }}>{lead.view?.client_contact}</td>
                      <td style={{ padding: 16, color: "#10b981", fontWeight: 600 }}>
                        Positive Lead
                      </td>
                      <td style={{ padding: 16 }}>
                        <button
                          onClick={() => handleLeadStatusChange(lead.id, "sold")}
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
                          onClick={() => handleLeadStatusChange(lead.id, "lost")}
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
          )}

          {/* Sale Modal */}
          {showSaleModal && (
            <div
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                width: "100vw",
                height: "100vh",
                background: "rgba(0,0,0,0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 2000,
              }}
            >
              <form
                onSubmit={handleSaleSubmit}
                style={{
                  background: "#fff",
                  padding: 32,
                  borderRadius: 12,
                  minWidth: 320,
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                }}
              >
                <h2>Mark as Sold</h2>
                <label>
                  Final Price
                  <input
                    type="number"
                    step="0.01"
                    value={finalPrice}
                    onChange={(e) => setFinalPrice(e.target.value)}
                    required
                    style={{ padding: 8, borderRadius: 6, width: "100%" }}
                  />
                </label>
                <label>
                  Company Commission
                  <input
                    type="number"
                    step="0.01"
                    value={companyCommission}
                    onChange={(e) => setCompanyCommission(e.target.value)}
                    required
                    style={{ padding: 8, borderRadius: 6, width: "100%" }}
                  />
                </label>
                <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSaleModal(false);
                      setSaleLead(null);
                      setFinalPrice("");
                      setCompanyCommission("");
                    }}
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
                    Submit
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* History */}
          {activeTab === "history" && (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f9fafb" }}>
                <tr>
                  <th style={{ padding: 16 }}>Car</th>
                  <th style={{ padding: 16 }}>Client Name</th>
                  <th style={{ padding: 16 }}>Contact</th>
                  <th style={{ padding: 16 }}>Scheduled At</th>
                  <th style={{ padding: 16 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 16, textAlign: "center" }}>
                      No history
                    </td>
                  </tr>
                ) : (
                  history.map((view) => (
                    <tr key={view.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                      <td style={{ padding: 16 }}>{renderCarInfo(view.car)}</td>
                      <td style={{ padding: 16 }}>{view.client_name}</td>
                      <td style={{ padding: 16 }}>{view.client_contact}</td>
                      <td style={{ padding: 16 }}>
                        {view.scheduled_at ? new Date(view.scheduled_at).toLocaleString() : "-"}
                      </td>
                      <td style={{ padding: 16, color: "#ef4444", fontWeight: 600 }}>
                        {view.status === "lost" ? "Lost" : "Not Interested"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
