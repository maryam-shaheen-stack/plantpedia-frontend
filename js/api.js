// ─── API Configuration ────────────────────────────────────────────────────────
// IMPORTANT: Change this to your Render backend URL after deployment
const API_BASE = 'https://plantpedia-backend-production.up.railway.app/api';
// For local development use: const API_BASE = 'http://localhost:5000/api';

// ─── Auth Helpers ─────────────────────────────────────────────────────────────
const getToken = () => localStorage.getItem('plantpedia_token');
const getUser = () => JSON.parse(localStorage.getItem('plantpedia_user') || 'null');
const isLoggedIn = () => !!getToken();
const isAdmin = () => { const u = getUser(); return u && u.role === 'admin'; };

const authHeader = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getToken()}`
});

// ─── API Request Helper ───────────────────────────────────────────────────────
async function apiRequest(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Request failed');
    return data;
  } catch (error) {
    throw error;
  }
}

// ─── Auth API ─────────────────────────────────────────────────────────────────
async function registerUser(username, email, password) {
  return apiRequest('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password })
  });
}

async function loginUser(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
}

function saveAuth(token, user) {
  localStorage.setItem('plantpedia_token', token);
  localStorage.setItem('plantpedia_user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('plantpedia_token');
  localStorage.removeItem('plantpedia_user');
  window.location.href = '/index.html';
}

// ─── Plants API ───────────────────────────────────────────────────────────────
async function getFeaturedPlants() {
  return apiRequest('/plants/featured');
}

async function getAllPlants(params = {}) {
  const query = new URLSearchParams(params).toString();
  return apiRequest(`/plants?${query}`);
}

async function getPlantById(id) {
  return apiRequest(`/plants/${id}`);
}

async function submitPlant(formData) {
  return fetch(`${API_BASE}/plants`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${getToken()}` },
    body: formData
  }).then(r => r.json());
}

// ─── Admin API ────────────────────────────────────────────────────────────────
async function getPendingPlants() {
  return apiRequest('/plants/admin/pending', { headers: authHeader() });
}

async function getAllPlantsAdmin() {
  return apiRequest('/plants/admin/all', { headers: authHeader() });
}

async function updatePlantStatus(id, status, adminNote = '') {
  return apiRequest(`/plants/admin/${id}/status`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify({ status, adminNote })
  });
}

async function deletePlant(id) {
  return apiRequest(`/plants/admin/${id}`, {
    method: 'DELETE',
    headers: authHeader()
  });
}

async function getAllUsers() {
  return apiRequest('/users', { headers: authHeader() });
}

async function deleteUser(id) {
  return apiRequest(`/users/${id}`, { method: 'DELETE', headers: authHeader() });
}

// ─── UI Helpers ───────────────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3500);
}

function updateNavAuth() {
  const navAuth = document.getElementById('nav-auth');
  const navAdmin = document.getElementById('nav-admin');
  if (!navAuth) return;

  if (isLoggedIn()) {
    const user = getUser();
    navAuth.innerHTML = `
      <span class="nav-username">👤 ${user.username}</span>
      <button onclick="logout()" class="btn-logout">Logout</button>
    `;
    if (navAdmin && isAdmin()) {
      navAdmin.style.display = 'block';
    }
  } else {
    navAuth.innerHTML = `
      <a href="/pages/login.html" class="nav-link">Login</a>
      <a href="/pages/register.html" class="btn-nav-cta">Sign Up</a>
    `;
  }
}

function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = '/pages/login.html';
    return false;
  }
  return true;
}

function requireAdmin() {
  if (!isAdmin()) {
    window.location.href = '/index.html';
    return false;
  }
  return true;
}

// Plant card HTML generator
function plantCardHTML(plant) {
  const img = plant.imageUrl || 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&q=80';
  return `
    <div class="plant-card" onclick="window.location.href='/pages/plant-detail.html?id=${plant._id}'">
      <div class="plant-card-img">
        <img src="${img}" alt="${plant.name}" loading="lazy">
        <span class="plant-badge">${plant.category}</span>
      </div>
      <div class="plant-card-body">
        <h3>${plant.name}</h3>
        <p>${plant.description.substring(0, 100)}...</p>
        <div class="plant-card-meta">
          <span>☀️ ${plant.sunlightRequirement}</span>
          <span>💧 ${plant.wateringGuide.substring(0, 20)}...</span>
        </div>
        <button class="btn-read-more">Read More →</button>
      </div>
    </div>
  `;
}

// Init nav on every page
document.addEventListener('DOMContentLoaded', updateNavAuth);
