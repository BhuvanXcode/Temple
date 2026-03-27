const API_URL = '/api';

export const fetchWithAuth = async (endpoint: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'An error occurred' }));
    
    // Only intercept 401 for invalid tokens, not for invalid login credentials
    if (response.status === 401 && endpoint !== '/login' && endpoint !== '/register') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('auth-error'));
      // Return a promise that never resolves so the component doesn't try to render the error
      return new Promise(() => {});
    }
    
    throw new Error(errorData.error || 'An error occurred');
  }
  return response.json();
};
