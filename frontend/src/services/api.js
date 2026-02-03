import axios from 'axios';

// API base URL - Django backend
const API_BASE_URL = 'http://127.0.0.1:8000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'multipart/form-data', // Note: For JSON requests like login, axios automatically sets Content-Type to application/json if data is object
  },
});

/**
 * Login to get an auth token
 * @param {string} username 
 * @param {string} password 
 */
export const login = async (username, password) => {
  // For login, we need JSON content type, not multipart
  const response = await axios.post(`${API_BASE_URL}/login/`, { username, password }, {
    headers: { 'Content-Type': 'application/json' }
  });
  const { token } = response.data;
  if (token) {
    localStorage.setItem('auth_token', token);
  }
  return token;
};

/**
 * Logout - clear token
 */
export const logout = () => {
  localStorage.removeItem('auth_token');
};

// Add Auth header to requests if token exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      logout();
      // Optional: Redirect or event to trigger UI update
      window.dispatchEvent(new Event('auth-error'));
    }
    return Promise.reject(error);
  }
);

/**
 * Upload a CSV file and get parsed data with statistics
 * @param {File} file - The CSV file to upload
 * @returns {Promise} - Response with raw_data and summary_statistics
 */
export const uploadEquipmentFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/upload/', formData);
  return response.data;
};

/**
 * Get list of uploaded files (last 5)
 * @returns {Promise} - Response with files array
 */
export const getUploadHistory = async () => {
  const response = await api.get('/files/');
  return response.data;
};

export default api;
