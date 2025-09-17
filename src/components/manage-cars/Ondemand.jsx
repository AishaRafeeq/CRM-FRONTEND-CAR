import React, { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  getOnDemandCars,
  createOnDemandCar,
  updateOnDemandCar,
  deleteOnDemandCar,
  createOnDemandView,
} from "../../api/api";

export default function OnDemandCars({ token }) {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);
  const [editingCar, setEditingCar] = useState(null);

  const [formData, setFormData] = useState({
    make: "",
    model: "",
    year: "",
    price: "",
    description: "",
    broker_name: "",
    broker_contact: "",
    company_commission: "",
    image: null,
  });

  const [scheduleData, setScheduleData] = useState({
    client_name: "",
    client_contact: "",
    scheduled_date: "",
    notes: "",
  });

  // Fetch cars from backend
  const fetchCars = async () => {
    setLoading(true);
    try {
      const res = await getOnDemandCars({}, { headers: { Authorization: `Bearer ${token}` } });
      setCars(res.data || res);
    } catch {
      toast.error("Failed to fetch cars");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCars();
  }, []);

  // Open Add New Car Modal
  const handleAddNew = () => {
    setEditingCar(null);
    setFormData({
      make: "",
      model: "",
      year: "",
      price: "",
      description: "",
      broker_name: "",
      broker_contact: "",
      company_commission: "",
      image: null,
    });
    setShowFormModal(true);
  };

  // Open Edit Car Modal
  const handleEdit = (car) => {
    setEditingCar(car);
    setFormData({
      make: car.make,
      model: car.model,
      year: car.year,
      price: car.price,
      description: car.description || "",
      broker_name: car.broker_name || "",
      broker_contact: car.broker_contact || "",
      company_commission: car.company_commission || "",
      image: null,
    });
    setShowFormModal(true);
  };

  // Delete car
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this car?")) return;
    try {
      await deleteOnDemandCar(id, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Car deleted!");
      fetchCars();
    } catch {
      toast.error("Failed to delete car");
    }
  };

  // Submit Add/Edit Car Form
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const submitData = new FormData();
    Object.keys(formData).forEach((key) => {
      if (formData[key] !== null) submitData.append(key, formData[key]);
    });

    try {
      if (editingCar) {
        await updateOnDemandCar(editingCar.id, submitData, { headers: { Authorization: `Bearer ${token}` } });
        toast.success("Car updated!");
      } else {
        await createOnDemandCar(submitData, { headers: { Authorization: `Bearer ${token}` } });
        toast.success("Car added!");
      }
      setShowFormModal(false);
      await fetchCars();
    } catch {
      toast.error("Failed to save car");
    }
  };

  // Input change handler for car form
  const handleInputChange = (e) => {
    const { name, value, files } = e.target;
    setFormData((prev) => ({ ...prev, [name]: files ? files[0] : value }));
  };

  // Input change handler for schedule form
  const handleScheduleChange = (e) => {
    const { name, value } = e.target;
    setScheduleData((prev) => ({ ...prev, [name]: value }));
  };

  // Submit schedule view
  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCar) return;

    try {
      await createOnDemandView(
        {
          car: Number(selectedCar.id),
          client_name: scheduleData.client_name,
          client_contact: scheduleData.client_contact,
          scheduled_at: scheduleData.scheduled_date,
          notes: scheduleData.notes,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("View scheduled!");
      setShowScheduleModal(false);
      setScheduleData({ client_name: "", client_contact: "", scheduled_date: "", notes: "" });
    } catch {
      toast.error("Failed to schedule view");
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <ToastContainer position="top-right" autoClose={2500} />
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 24 }}>On-Demand Cars</h1>
      <button
        onClick={handleAddNew}
        style={{
          background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "10px 18px",
          fontWeight: 600,
          cursor: "pointer",
          marginBottom: 16,
        }}
      >
        + Add On-Demand Car
      </button>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 24,
          }}
        >
          {cars.map((car) => (
            <div
              key={car.id}
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 16,
                boxShadow: "0 4px 8px rgba(0,0,0,0.06)",
              }}
              onClick={() => {
                setSelectedCar(car);
                setShowDetailsModal(true);
              }}
            >
              {car.image && (
                <img
                  src={car.image}
                  alt={car.make}
                  style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 12 }}
                />
              )}
              <div style={{ fontWeight: 700, marginTop: 8 }}>
                {car.make} {car.model}
              </div>
              <div style={{ color: "#64748B", fontSize: 14 }}>Ref #: {car.reference_number}</div>
              <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(car);
                  }}
                  style={{
                    background: "#10B981",
                    color: "#fff",
                    borderRadius: 8,
                    padding: "6px 12px",
                    border: "none",
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(car.id);
                  }}
                  style={{
                    background: "#EF4444",
                    color: "#fff",
                    borderRadius: 8,
                    padding: "6px 12px",
                    border: "none",
                  }}
                >
                  Delete
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCar(car);
                    setShowScheduleModal(true);
                  }}
                  style={{
                    background: "#6366F1",
                    color: "#fff",
                    borderRadius: 8,
                    padding: "6px 12px",
                    border: "none",
                  }}
                >
                  Schedule View
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showFormModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
          onClick={() => setShowFormModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 16, padding: 24, width: "90%", maxWidth: 500 }}
          >
            <h2>{editingCar ? "Edit Car" : "Add New Car"}</h2>
            <form onSubmit={handleFormSubmit}>
              {["make", "model", "year", "price", "broker_name", "broker_contact", "company_commission"].map((f) => (
                <input
                  key={f}
                  type={f === "year" || f === "price" ? "number" : "text"}
                  name={f}
                  placeholder={f.replace("_", " ")}
                  value={formData[f]}
                  onChange={handleInputChange}
                  required
                  style={{ marginBottom: 8, padding: 8, width: "100%" }}
                />
              ))}
              <textarea
                name="description"
                placeholder="Description"
                value={formData.description}
                onChange={handleInputChange}
                style={{ marginBottom: 8, padding: 8, width: "100%" }}
              />
              <input type="file" name="image" onChange={handleInputChange} style={{ marginBottom: 8 }} />
              <div style={{ marginTop: 12 }}>
                <button
                  type="submit"
                  style={{ marginRight: 8, background: "#6366F1", color: "#fff", padding: "8px 16px", border: "none", borderRadius: 8 }}
                >
                  {editingCar ? "Update" : "Add"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  style={{ background: "#EF4444", color: "#fff", padding: "8px 16px", border: "none", borderRadius: 8 }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedCar && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
          onClick={() => setShowDetailsModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 16, padding: 20, width: "90%", maxWidth: 450, maxHeight: "80vh", overflowY: "auto" }}
          >
            <h2>
              {selectedCar.make} {selectedCar.model}
            </h2>
            <p>
              <strong>Ref #:</strong> {selectedCar.reference_number}
            </p>
            <p>
              <strong>Year:</strong> {selectedCar.year}
            </p>
            <p>
              <strong>Price:</strong> ${selectedCar.price}
            </p>
            <p>
              <strong>Description:</strong> {selectedCar.description || "N/A"}
            </p>
            <p>
              <strong>Broker:</strong> {selectedCar.broker_name || "N/A"}
            </p>
            <p>
              <strong>Contact:</strong> {selectedCar.broker_contact || "N/A"}
            </p>
            <p>
              <strong>Commission:</strong> {selectedCar.company_commission || "N/A"}
            </p>
            <p>
              <strong>Sold:</strong> {selectedCar.is_sold ? "Yes" : "No"}
            </p>
            <p>
              <strong>Created At:</strong> {selectedCar.created_at}
            </p>
            <p>
              <strong>Updated At:</strong> {selectedCar.updated_at}
            </p>
            {selectedCar.image && <img src={selectedCar.image} alt="car" style={{ width: "100%", marginTop: 12, borderRadius: 12, objectFit: "cover" }} />}
            <button
              onClick={() => setShowDetailsModal(false)}
              style={{ marginTop: 16, background: "#EF4444", color: "#fff", padding: "8px 16px", border: "none", borderRadius: 8, width: "100%" }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && selectedCar && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
          onClick={() => setShowScheduleModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 16, padding: 24, width: "90%", maxWidth: 400 }}
          >
            <h2>
              Schedule View for {selectedCar.make} {selectedCar.model}
            </h2>
            <form onSubmit={handleScheduleSubmit}>
              <input
                type="text"
                name="client_name"
                placeholder="Client Name"
                value={scheduleData.client_name}
                onChange={handleScheduleChange}
                required
                style={{ marginBottom: 8, padding: 8, width: "100%" }}
              />
              <input
                type="text"
                name="client_contact"
                placeholder="Client Contact"
                value={scheduleData.client_contact}
                onChange={handleScheduleChange}
                required
                style={{ marginBottom: 8, padding: 8, width: "100%" }}
              />
              <input
                type="datetime-local"
                name="scheduled_date"
                value={scheduleData.scheduled_date}
                onChange={handleScheduleChange}
                required
                style={{ marginBottom: 8, padding: 8, width: "100%" }}
              />
              <textarea
                name="notes"
                placeholder="Notes"
                value={scheduleData.notes}
                onChange={handleScheduleChange}
                style={{ marginBottom: 8, padding: 8, width: "100%" }}
              />
              <div style={{ marginTop: 12 }}>
                <button
                  type="submit"
                  style={{ marginRight: 8, background: "#6366F1", color: "#fff", padding: "8px 16px", border: "none", borderRadius: 8 }}
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  style={{ background: "#EF4444", color: "#fff", padding: "8px 16px", border: "none", borderRadius: 8 }}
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
