import React, { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
  getSoldCar,
  getOnDemandAnalytics,
  getOnDemandSales,
  getOnDemandSale, // correct API for fetching single sale
} from "../../api/api";

export default function Transactions({ token }) {
  const [transactions, setTransactions] = useState([]);
  const [soldCarsMap, setSoldCarsMap] = useState({});
  const [loading, setLoading] = useState(true);

  const [weeklyCommission, setWeeklyCommission] = useState(0);
  const [monthlyCommission, setMonthlyCommission] = useState(0);
  const [yearlyCommission, setYearlyCommission] = useState(0);

  const [selectedSale, setSelectedSale] = useState(null); // for modal

  // -------------------------
  // Fetch Sales + Analytics
  // -------------------------
  const fetchTransactions = async () => {
    setLoading(true);
    try {
      // Fetch all sales
      const res = await getOnDemandSales({}, { headers: { Authorization: `Bearer ${token}` } });
      setTransactions(res.data);

      // Fetch related cars
      const carIds = [...new Set(res.data.map((t) => t.sold_car))];
      const carsData = {};
      for (let id of carIds) {
        try {
          const carRes = await getSoldCar(id, { headers: { Authorization: `Bearer ${token}` } });
          carsData[id] = carRes.data;
        } catch (err) {
          console.warn(`Failed to fetch car ${id}`, err);
        }
      }
      setSoldCarsMap(carsData);

      // Fetch analytics
      const analyticsRes = await getOnDemandAnalytics({}, { headers: { Authorization: `Bearer ${token}` } });
      const { weekly, monthly, yearly } = analyticsRes.data;

      setWeeklyCommission(weekly.length ? weekly[weekly.length - 1].total_commission : 0);
      setMonthlyCommission(monthly.length ? monthly[monthly.length - 1].total_commission : 0);
      setYearlyCommission(yearly.length ? yearly[yearly.length - 1].total_commission : 0);
    } catch (err) {
      toast.error("Failed to fetch sales or analytics");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // -------------------------
  // Helpers
  // -------------------------
  const renderCarInfo = (soldCarId) => {
    const car = soldCarsMap[soldCarId];
    return car ? `${car.make} ${car.model} (${car.reference_number})` : `Car ID: ${soldCarId}`;
  };

  const handleViewDetails = async (saleId) => {
    try {
      const res = await getOnDemandSale(saleId, { headers: { Authorization: `Bearer ${token}` } });
      setSelectedSale(res.data);
    } catch (err) {
      toast.error("Failed to fetch sale details");
      console.error(err);
    }
  };

  // -------------------------
  // Render
  // -------------------------
  return (
    <div style={{ padding: 24, fontFamily: "Arial, sans-serif" }}>
      <ToastContainer position="top-right" autoClose={2500} />
      <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 24 }}>Transactions & Analytics</h1>

      {/* Commission Dashboard */}
      <div style={{ display: "flex", gap: 24, marginBottom: 32 }}>
        <div style={{ padding: 16, background: "#3b82f6", color: "#fff", borderRadius: 12, flex: 1 }}>
          <h3>Weekly Commission</h3>
          <p style={{ fontSize: 24, fontWeight: 600 }}>{weeklyCommission}</p>
        </div>
        <div style={{ padding: 16, background: "#10b981", color: "#fff", borderRadius: 12, flex: 1 }}>
          <h3>Monthly Commission</h3>
          <p style={{ fontSize: 24, fontWeight: 600 }}>{monthlyCommission}</p>
        </div>
        <div style={{ padding: 16, background: "#f59e0b", color: "#fff", borderRadius: 12, flex: 1 }}>
          <h3>Yearly Commission</h3>
          <p style={{ fontSize: 24, fontWeight: 600 }}>{yearlyCommission}</p>
        </div>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "#f3f4f6" }}>
            <tr>
              <th style={{ padding: 16, textAlign: "left" }}>Car</th>
              <th style={{ padding: 16, textAlign: "left" }}>Broker</th>
              <th style={{ padding: 16, textAlign: "left" }}>Final Price</th>
              <th style={{ padding: 16, textAlign: "left" }}>Company Commission</th>
              <th style={{ padding: 16, textAlign: "left" }}>Date</th>
              <th style={{ padding: 16, textAlign: "left" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 16, textAlign: "center" }}>
                  No transactions yet
                </td>
              </tr>
            ) : (
              transactions.map((t) => (
                <tr key={t.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: 16 }}>{renderCarInfo(t.sold_car)}</td>
                  <td style={{ padding: 16 }}>{t.broker_name || "N/A"}</td>
                  <td style={{ padding: 16 }}>{t.final_price}</td>
                  <td style={{ padding: 16 }}>{t.company_commission}</td>
                  <td style={{ padding: 16 }}>
                    {t.sold_at ? new Date(t.sold_at).toLocaleDateString() : "N/A"}
                  </td>
                  <td style={{ padding: 16 }}>
                    <button
                      style={{
                        padding: "6px 12px",
                        border: "none",
                        borderRadius: 6,
                        background: "#3b82f6",
                        color: "#fff",
                        cursor: "pointer",
                      }}
                      onClick={() => handleViewDetails(t.id)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {/* Modal for Sale Details */}
      {selectedSale && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          onClick={() => setSelectedSale(null)}
        >
          <div
            style={{
              background: "#fff",
              padding: 24,
              borderRadius: 12,
              width: "500px",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ marginBottom: 16 }}>Sale Details</h2>
            <p><strong>Car:</strong> {renderCarInfo(selectedSale.lead?.view?.car)}</p>
            <p><strong>Client:</strong> {selectedSale.lead?.view?.client_name}</p>
            <p><strong>Final Price:</strong> {selectedSale.final_price}</p>
            <p><strong>Company Commission:</strong> {selectedSale.company_commission}</p>
            <p><strong>Sold At:</strong> {new Date(selectedSale.sold_at).toLocaleString()}</p>
            <button
              style={{
                marginTop: 16,
                padding: "6px 12px",
                border: "none",
                borderRadius: 6,
                background: "#ef4444",
                color: "#fff",
                cursor: "pointer",
              }}
              onClick={() => setSelectedSale(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
