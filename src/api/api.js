import axios from "axios";

// Set your backend base URL here
const BASE_URL = "https://graceful-healing-productionsnew.up.railway.app/api/";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

// --- AUTH ---
export const loginUser = (username, password) =>
  api.post("/token/", { username, password });

export const refreshToken = (refresh) =>
  api.post("/token/refresh/", { refresh });

// --- BROKERS ---
export const getBrokers = (params = {}, config = {}) =>
  api.get("/brokers/", { params, ...config });

export const getBroker = (id, config = {}) =>
  api.get(`/brokers/${id}/`, config);

export const createBroker = (data, config = {}) =>
  api.post("/brokers/", data, config);

export const updateBroker = (id, data, config = {}) =>
  api.put(`/brokers/${id}/`, data, config);

export const deleteBroker = (id, config = {}) =>
  api.delete(`/brokers/${id}/`, config);

// --- CARS ---
export const getCars = (params = {}, config = {}) =>
  api.get("/cars/", { params, ...config });

export const getCar = (id, config = {}) =>
  api.get(`/cars/${id}/`, config);

export const createCar = (data, config = {}) =>
  api.post("/cars/", data, config);

export const updateCar = (id, data, config = {}) =>
  api.put(`/cars/${id}/`, data, config);

export const deleteCar = (id, config = {}) =>
  api.delete(`/cars/${id}/`, config);

export const getAvailableCars = (config = {}) =>
  api.get("/cars/available/", config);

// --- CLIENT REQUESTS ---
export const getClientRequests = (params = {}, config = {}) =>
  api.get("/clientrequests/", { params, ...config });

export const getClientRequest = (id, config = {}) =>
  api.get(`/clientrequests/${id}/`, config);

export const createClientRequest = (data, config = {}) =>
  api.post("/clientrequests/", data, config);

export const updateClientRequest = (id, data, config = {}) =>
  api.put(`/clientrequests/${id}/`, data, config);

export const deleteClientRequest = (id, config = {}) =>
  api.delete(`/clientrequests/${id}/`, config);

export const acceptClientRequest = (id, config = {}) =>
  api.post(`/clientrequests/${id}/accept/`, {}, config);

export const rejectClientRequest = (id, config = {}) =>
  api.post(`/clientrequests/${id}/reject/`, {}, config);

// --- VIEWING REQUESTS ---
export const getViewingRequests = (params = {}, config = {}) =>
  api.get("/viewings/", { params, ...config });

export const getViewingRequest = (id, config = {}) =>
  api.get(`/viewings/${id}/`, config);

export const createViewingRequest = (data, config = {}) =>
  api.post("/viewings/", data, config);

export const updateViewingRequest = (id, data, config = {}) =>
  api.put(`/viewings/${id}/`, data, config);

export const deleteViewingRequest = (id, config = {}) =>
  api.delete(`/viewings/${id}/`, config);

export const markViewingAsSold = (id, config = {}) =>
  api.post(`/viewings/${id}/mark_sold/`, {}, config);

export const markViewingInterested = (id, config = {}) =>
  api.post(`/viewings/${id}/mark_interested/`, {}, config);

export const markViewingNotInterested = (id, config = {}) =>
  api.post(`/viewings/${id}/mark_not_interested/`, {}, config);

export const scheduleViewing = (id, data, config = {}) =>
  api.post(`/viewings/${id}/schedule_view/`, data, config);

export const rescheduleViewing = (id, data, config = {}) =>
  api.post(`/viewings/${id}/reschedule_view/`, data, config);

export const cancelViewing = (id, config = {}) =>
  api.post(`/viewings/${id}/cancel_view/`, {}, config);

export const resetViewingStatuses = (ids, config = {}) =>
  api.post(`/viewings/reset_status/`, { ids }, config);

// --- AGREEMENTS ---
export const getAgreements = (params = {}, config = {}) =>
  api.get("/agreements/", { params, ...config });

export const getAgreement = (id, config = {}) =>
  api.get(`/agreements/${id}/`, config);

export const createAgreement = (data, config = {}) =>
  api.post("/agreements/", data, config);

export const updateAgreement = (id, data, config = {}) =>
  api.put(`/agreements/${id}/`, data, config);

export const deleteAgreement = (id, config = {}) =>
  api.delete(`/agreements/${id}/`, config);

// --- PROCESSED SALES ---
export const getProcessedSales = (params = {}, config = {}) =>
  api.get("/processedsales/", { params, ...config });

export const getProcessedSale = (reference_number, config = {}) =>
  api.get(`/processedsales/${reference_number}/`, config);

export const createProcessedSale = (data, config = {}) =>
  api.post("/processedsales/", data, config);

export const updateProcessedSale = (reference_number, data, config = {}) =>
  api.put(`/processedsales/${reference_number}/`, data, config);

export const deleteProcessedSale = (reference_number, config = {}) =>
  api.delete(`/processedsales/${reference_number}/`, config);

// --- SOLD CARS ---
export const getSoldCars = (params = {}, config = {}) =>
  api.get("/soldcars/", { params, ...config });

export const getSoldCar = (id, config = {}) =>
  api.get(`/soldcars/${id}/`, config);

// --- TRANSACTION HISTORY ---
export const getTransactions = (params = {}, config = {}) =>
  api.get("/transactionhistory/", { params, ...config });

export const getTransaction = (id, config = {}) =>
  api.get(`/transactionhistory/${id}/`, config);

// --- SIDEBAR ---
export const getSidebarSections = (config = {}) =>
  api.get("/sidebarsections/", config).then((res) => res.data);

export const getSidebarItems = (params = {}, config = {}) =>
  api.get("/sidebaritems/", { params, ...config });

// --- ANALYTICS ---
export const getSalesAnalytics = (config = {}) =>
  api.get("/analytics/", config).then((res) => res.data);

export const getFollowUps = (params = {}, config = {}) =>
  api.get("/followups/", { params, ...config });

export const getFollowUp = (id, config = {}) =>
  api.get(`/followups/${id}/`, config);

export const createFollowUp = (data, config = {}) =>
  api.post("/followups/", data, config);

export const updateFollowUp = (id, data, config = {}) =>
  api.put(`/followups/${id}/`, data, config);

export const deleteFollowUp = (id, config = {}) =>
  api.delete(`/followups/${id}/`, config);

export const markFollowUpContacted = (id, config = {}) =>
  api.post(`/followups/${id}/mark_contacted/`, {}, config);

export const markFollowUpInterested = (id, config = {}) =>
  api.post(`/followups/${id}/mark_interested/`, {}, config);

export const scheduleFollowUpViewing = (id, data, config = {}) =>
  api.post(`/followups/${id}/schedule_viewing/`, data, config);

export const closeFollowUp = (id, config = {}) =>
  api.post(`/followups/${id}/close/`, {}, config);

// --- ON-DEMAND CARS ---
export const getOnDemandCars = (params = {}, config = {}) =>
  api.get("/on-demand-cars/", { params, ...config });

export const getOnDemandCar = (id, config = {}) =>
  api.get(`/on-demand-cars/${id}/`, config);

export const createOnDemandCar = (data, config = {}) =>
  api.post("/on-demand-cars/", data, config);

export const updateOnDemandCar = (id, data, config = {}) =>
  api.put(`/on-demand-cars/${id}/`, data, config);

export const deleteOnDemandCar = (id, config = {}) =>
  api.delete(`/on-demand-cars/${id}/`, config);

// --- ON-DEMAND VIEWS ---
export const getOnDemandViews = (params = {}, config = {}) =>
  api.get("/on-demand-views/", { params, ...config });

export const getOnDemandView = (id, config = {}) =>
  api.get(`/on-demand-views/${id}/`, config);

export const createOnDemandView = (data, config = {}) =>
  api.post("/on-demand-views/", data, config);

export const updateOnDemandView = (id, data, config = {}) =>
  api.put(`/on-demand-views/${id}/`, data, config);

export const deleteOnDemandView = (id, config = {}) =>
  api.delete(`/on-demand-views/${id}/`, config);

export const markViewInterested = (id, config = {}) =>
  api.post(`/on-demand-views/${id}/mark_interested/`, {}, config);

export const markViewNotInterested = (id, config = {}) =>
  api.post(`/on-demand-views/${id}/mark_not_interested/`, {}, config);

// --- ON-DEMAND LEADS ---
export const getOnDemandLeads = (params = {}, config = {}) =>
  api.get("/on-demand-leads/", { params, ...config });

export const createOnDemandLead = (data, config = {}) =>
  api.post("/on-demand-leads/", data, config);

export const updateOnDemandLead = (id, data, config = {}) =>
  api.put(`/on-demand-leads/${id}/`, data, config);

export const deleteOnDemandLead = (id, config = {}) =>
  api.delete(`/on-demand-leads/${id}/`, config);

export const markLeadSold = (id, data, config = {}) =>
  api.post(`/on-demand-leads/${id}/mark_sold/`, data, config);

export const markLeadLost = (id, config = {}) =>
  api.post(`/on-demand-leads/${id}/mark_lost/`, {}, config);

// --- ON-DEMAND SALES ---
export const getOnDemandSales = (params = {}, config = {}) =>
  api.get("/on-demand-sales/", { params, ...config });

export const getOnDemandSale = (id, config = {}) =>
  api.get(`/on-demand-sales/${id}/`, config);

export const createOnDemandSale = (data, config = {}) =>
  api.post("/on-demand-sales/", data, config);

// --- ON-DEMAND HISTORY ---
export const getOnDemandHistory = (params = {}, config = {}) =>
  api.get("/on-demand-history/", { params, ...config });

// --- ON-DEMAND ENQUIRIES ---
export const getEnquiries = (params = {}, config = {}) =>
  api.get("/on-demand-enquiries/", { params, ...config });

export const getEnquiry = (id, config = {}) =>
  api.get(`/on-demand-enquiries/${id}/`, config);

export const createEnquiry = (data, config = {}) =>
  api.post("/on-demand-enquiries/", data, config);

export const updateEnquiry = (id, data, config = {}) =>
  api.put(`/on-demand-enquiries/${id}/`, data, config);

export const deleteEnquiry = (id, config = {}) =>
  api.delete(`/on-demand-enquiries/${id}/`, config);
// --- ON-DEMAND ANALYTICS ---
export const getOnDemandAnalytics = (params = {}, config = {}) =>
  api.get("/on-demand-analytics/", { params, ...config });


// --- EXPORT AXIOS INSTANCE ---
export default api;

export async function ensureValidToken() {
  let access = localStorage.getItem("access_token");
  let refresh = localStorage.getItem("refresh_token");
  try {
    await api.get("/brokers/", {
      headers: { Authorization: `Bearer ${access}` }
    });
    return access;
  } catch (err) {
    if (
      refresh &&
      err.response?.data?.code === "token_not_valid" &&
      err.response?.data?.messages?.some(
        (m) => m.message === "Token is expired"
      )
    ) {
      try {
        const res = await api.post("/token/refresh/", { refresh });
        localStorage.setItem("access_token", res.data.access);
        return res.data.access;
      } catch (refreshErr) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.href = "/login";
        throw refreshErr;
      }
    }
    throw err;
  }
}
