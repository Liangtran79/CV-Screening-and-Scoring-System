import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
});

export async function loginUser(username, password) {
  const { data } = await api.post("/auth/login", { username, password });
  return data;
}

export async function registerUser(username, password, role) {
  const { data } = await api.post("/auth/register", { username, password, role });
  return data;
}

export async function logoutUser() {
  const { data } = await api.post("/auth/logout");
  return data;
}

export async function fetchMe() {
  const { data } = await api.get("/auth/me");
  return data;
}

export async function analyzeCandidate(formData) {
  const { data } = await api.post("/candidate/analyze", formData);
  return data;
}

export async function fetchCandidateHistory() {
  const { data } = await api.get("/candidate/history");
  return data;
}

export async function updateCandidateHistory(id, payload) {
  const { data } = await api.patch(`/candidate/history/${id}`, payload);
  return data;
}

export async function deleteCandidateHistory(id) {
  const { data } = await api.delete(`/candidate/history/${id}`);
  return data;
}

export async function screenHrBatch(formData) {
  const { data } = await api.post("/hr/screen", formData);
  return data;
}

export async function fetchHrHistory() {
  const { data } = await api.get("/hr/history");
  return data;
}

export async function fetchHrSession(sessionId) {
  const { data } = await api.get(`/hr/history/${sessionId}`);
  return data;
}

export async function updateHrSession(sessionId, payload) {
  const { data } = await api.patch(`/hr/history/${sessionId}`, payload);
  return data;
}

export async function deleteHrSession(sessionId) {
  const { data } = await api.delete(`/hr/history/${sessionId}`);
  return data;
}

export async function fetchBenchmark(rerun = false) {
  const { data } = await api.get("/benchmark", { params: { rerun } });
  return data;
}

export async function fetchAiStatus() {
  const { data } = await api.get("/ai/status");
  return data;
}

export async function retrainAiFromDb() {
  const { data } = await api.post("/ai/retrain");
  return data;
}

export async function sendAiChat(message, explainerMode = "auto", audience = "auto") {
  const { data } = await api.post("/ai/chat", {
    message,
    explainer_mode: explainerMode,
    audience,
  });
  return data;
}
