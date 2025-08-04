// src/App.js
import React, { useState, useRef } from 'react';
import './App.css';
import Map from './components/Map';
import Sidebar from './components/Sidebar';
import LoginForm from './components/LoginForm';
import { useAuth } from './hooks/useAuth';
import { useAutoLogout } from './hooks/useAutoLogout'; //
import { estilos } from './utils/constants';
import {
  fetchPuntos,
  createPunto,
  updatePunto,
  deletePunto,
  importarCSV
} from './services/api';

function App() {
  const {
    token,
    isLoggedIn,
    username,
    password,
    setUsername,
    setPassword,
    login,
    logout
  } = useAuth();
  useAutoLogout(logout);
  const [puntos, setPuntos] = useState([]);
  const [estilo, setEstilo] = useState(estilos["MapTiler Streets"]);
  const [formData, setFormData] = useState({ name: '', latitude: '', longitude: '', type: '', address: '', description: '', icon: '' });
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState('');
  const [showLabels, setShowLabels] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const mapRef = useRef(null); // ✅ referencia al mapa
  const cargarPuntos = () => {
    if (!token) return;
    fetchPuntos(token)
      .then(setPuntos)
      .catch(err => alert(err.message));
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const action = selectedId
      ? updatePunto(selectedId, formData, token)
      : createPunto(formData, token);

    action
      .then(() => cargarPuntos())
      .catch(err => alert(err.message));

    setFormData({ name: '', latitude: '', longitude: '', type: '', address: '', description: '', icon: '' });
    setSelectedId(null);
  };

  const handleDelete = () => {
    if (!selectedId) return;
    if (window.confirm('¿Eliminar este punto?')) {
      deletePunto(selectedId, token)
        .then(() => cargarPuntos())
        .catch(err => alert(err.message));
      setFormData({ name: '', latitude: '', longitude: '', type: '', address: '', description: '', icon: '' });
      setSelectedId(null);
    }
  };

const handleSearch = () => {
  console.log('Texto buscado:', search);
  console.log('Puntos disponibles:', puntos);

  const punto = puntos.find(p =>
    p.name?.toLowerCase().trim() === search.toLowerCase().trim()
  );

  if (punto) {
    console.log('✅ Punto encontrado:', punto);
    console.log('🌍 Mapa disponible:', mapRef.current);
    setSelectedId(punto.id);
    setFormData({ ...punto });

    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [parseFloat(punto.longitude), parseFloat(punto.latitude)],
        zoom: 16
      });
    }
  } else {
    console.log('❌ No se encontró el punto con:', search);
    alert('Punto no encontrado');
  }
};
  const handleImportCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    importarCSV(file, token)
      .then(() => cargarPuntos())
      .catch(() => alert('Error al importar puntos'));
  };

  if (!isLoggedIn) {
    return (
      <LoginForm
        username={username}
        password={password}
        setUsername={setUsername}
        setPassword={setPassword}
        login={login}
      />
    );
  }

  return (
    <div className="App">
      <Map
        puntos={puntos}
        estilo={estilo}
        setEstilo={setEstilo}
        formData={formData}
        setFormData={setFormData}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        showLabels={showLabels}
        cargarPuntos={cargarPuntos}
        token={token}
        mapRef={mapRef} // ✅ se pasa la referencia
      />

      <Sidebar
        estilo={estilo}
        setEstilo={setEstilo}
        showLabels={showLabels}
        setShowLabels={setShowLabels}
        formData={formData}
        setFormData={setFormData}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        handleChange={handleChange}
        handleSubmit={handleSubmit}
        handleDelete={handleDelete}
        puntos={puntos}
        search={search}
        setSearch={setSearch}
        handleSearch={handleSearch}
        handleImportCSV={handleImportCSV}
        handleLogout={logout}
        sidebarCollapsed={sidebarCollapsed}              // ✅ NUEVO
        setSidebarCollapsed={setSidebarCollapsed}        // ✅ NUEVO
      />
    </div>
  );
}

export default App;
