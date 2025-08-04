// src/services/api.js
const API = `${window.location.protocol}//${window.location.hostname}:5000`;

export const login = async (username, password) => {
  const res = await fetch(`${API}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  return res.json();
};

export const verificarToken = async (token) => {
  const res = await fetch(`${API}/verificar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });
  return res.json();
};

export const fetchPuntos = async (token) => {
  const res = await fetch(`${API}/puntos`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Error al cargar puntos');
  return res.json();
};

export const updatePunto = async (id, punto, token) => {
  return fetch(`${API}/puntos/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(punto)
  });
};

export const createPunto = async (punto, token) => {
  return fetch(`${API}/puntos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(punto)
  });
};

export const deletePunto = async (id, token) => {
  return fetch(`${API}/puntos/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
};

export const importarCSV = async (archivo, token) => {
  const formData = new FormData();
  formData.append('archivo', archivo);
  const res = await fetch(`${API}/importar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData
  });
  return res.json();
};

export const obtenerGPS = async () => {
  const res = await fetch(`${API}/api/gps`);
  return res.json();
};
