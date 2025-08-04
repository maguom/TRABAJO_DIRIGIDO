import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './App.css';

const estilos = {
  "OpenStreetMap": 'https://demotiles.maplibre.org/style.json',
  "MapTiler Streets": 'https://api.maptiler.com/maps/streets/style.json?key=uNwbX69uwy6DduBIT2XB',
  "MapTiler Satellite": 'https://api.maptiler.com/maps/hybrid/style.json?key=uNwbX69uwy6DduBIT2XB',
  "MapTiler Topographic": 'https://api.maptiler.com/maps/topo/style.json?key=uNwbX69uwy6DduBIT2XB',
  "MapTiler Light": 'https://api.maptiler.com/maps/basic/style.json?key=uNwbX69uwy6DduBIT2XB',
  "Google Maps Hybrid": 'custom-google',
  "Google Maps Calles": 'google-m',
  "Google Satélite puro": 'google-s',
  "Google Satélite con etiquetas": 'google-sh',
  "Google Terreno": 'google-p',
  "Google Calles + tráfico": 'google-mt',
  "Google Satélite + tráfico": 'google-yt'
};

function App() {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const [puntos, setPuntos] = useState([]);
  const [estilo, setEstilo] = useState(estilos["MapTiler Streets"]);
  const [formData, setFormData] = useState({ name: '', latitude: '', longitude: '', type: '', address: '', description: '', icon: '' });
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState('');
  const [showLabels, setShowLabels] = useState(true);
  const [center, setCenter] = useState(() => {
    const saved = localStorage.getItem('map_center');
    return saved ? JSON.parse(saved) : [-63.17, -17.78];
  });
  const [zoom, setZoom] = useState(() => {
    const saved = localStorage.getItem('map_zoom');
    return saved ? parseFloat(saved) : 5;
  });

  const [token, setToken] = useState(localStorage.getItem('token'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(!!token);

  const API = `${window.location.protocol}//${window.location.hostname}:5000`;
  const markerRefs = useRef({});
  const gpsMarkersRef = useRef({});
      const actualizarPosicionesGPS = async () => {
  try {
    const res = await fetch(`${API}/api/gps`);
    const data = await res.json();

    // Eliminar marcadores que ya no existen
    Object.keys(gpsMarkersRef.current).forEach(id => {
      if (!data.some(p => p.id === id)) {
        gpsMarkersRef.current[id].remove();
        delete gpsMarkersRef.current[id];
      }
    });

    // Añadir o actualizar marcadores nuevos
    data.forEach((vehiculo) => {
      const pos = [vehiculo.lon, vehiculo.lat];
      const popup = new maplibregl.Popup().setHTML(`
        <b>ID:</b> ${vehiculo.id}<br/>
        <b>Hora:</b> ${vehiculo.hora}<br/>
        <b>Velocidad:</b> ${vehiculo.velocidad}
      `);

      if (gpsMarkersRef.current[vehiculo.id]) {
        gpsMarkersRef.current[vehiculo.id].setLngLat(pos).setPopup(popup);
      } else {
        const marker = new maplibregl.Marker({ color: 'blue' }) // puedes personalizar color/icono aquí
          .setLngLat(pos)
          .setPopup(popup)
          .addTo(map.current);
        gpsMarkersRef.current[vehiculo.id] = marker;
      }
    });
  } catch (error) {
    console.error("Error actualizando posiciones GPS:", error);
  }
};
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok && data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setIsLoggedIn(true);
      } else {
        alert(data.error || 'Error al iniciar sesión');
      }
    } catch (err) {
      alert('Error de conexión');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setIsLoggedIn(false);
  };

  const cargarPuntos = () => {
    fetch(`${API}/puntos`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Error al cargar puntos');
        return res.json();
      })
      .then(data => setPuntos(data))
      .catch(err => alert(err.message));
  };

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/verificar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    }).then(res => res.json())
      .then(data => {
        if (data.valid) {
          setIsLoggedIn(true);
          cargarPuntos();
        } else {
          handleLogout();
          alert('Sesión expirada o inválida');
        }
      });
  }, [token]);

  useEffect(() => {
    if (!map.current) return;
    Object.values(markerRefs.current).forEach(marker => marker.remove());
    markerRefs.current = {};

    puntos.forEach(punto => {
      const el = document.createElement('div');
      el.className = 'custom-marker';
      el.style.backgroundImage = `url(/icons/${punto.icon || 'default.png'})`;
      el.style.backgroundSize = 'cover';
      el.style.backgroundPosition = 'center';
      el.style.width = '32px';
      el.style.height = '32px';
      el.style.borderRadius = '50%';
      el.style.cursor = 'pointer';

      const marker = new maplibregl.Marker({ element: el, draggable: true })
        .setLngLat([punto.longitude, punto.latitude])
        .setPopup(new maplibregl.Popup().setHTML(
          `<b>${punto.name}</b><br/>${punto.type || ''}<br/>${punto.address || ''}<br/>${punto.description || ''}`
        ))
        .addTo(map.current);

      if (showLabels) {
        const labelEl = document.createElement('div');
        labelEl.className = 'bubble-label';
        labelEl.innerText = punto.name;

        const label = new maplibregl.Marker({ element: labelEl })
          .setLngLat([punto.longitude, punto.latitude])
          .addTo(map.current);

        markerRefs.current[`label-${punto.id}`] = label;
      }

      el.addEventListener('mouseenter', () => {
        if (!showLabels) {
          const tooltip = new maplibregl.Popup({ closeButton: false, closeOnClick: false })
            .setLngLat([punto.longitude, punto.latitude])
            .setHTML(`<b>${punto.name}</b>`)
            .addTo(map.current);
          el._tooltip = tooltip;
        }
      });

      el.addEventListener('mouseleave', () => {
        if (el._tooltip) {
          el._tooltip.remove();
          delete el._tooltip;
        }
      });

      marker.on('dragend', () => {
        const lngLat = marker.getLngLat();
        if (window.confirm(`¿Actualizar ubicación de "${punto.name}"?`)) {
          fetch(`${API}/puntos/${punto.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ ...punto, longitude: lngLat.lng, latitude: lngLat.lat })
          })
            .then(() => cargarPuntos())
            .catch(err => alert('Error al actualizar punto'));
        } else {
          marker.setLngLat([punto.longitude, punto.latitude]);
        }
      });

      marker.getElement().addEventListener('click', () => {
        setFormData({
          name: punto.name,
          latitude: punto.latitude,
          longitude: punto.longitude,
          type: punto.type,
          address: punto.address,
          description: punto.description,
          icon: punto.icon
        });
        setSelectedId(punto.id);
      });

      markerRefs.current[punto.id] = marker;
    });
  }, [puntos, showLabels]);

useEffect(() => {
  if (!mapContainer.current) return;

  const googleTiles = {
    'custom-google': 'https://mt0.google.com/vt/lyrs=y,traffic&hl=sl&x={x}&y={y}&z={z}&s=Ga',
    'google-m': 'https://mt0.google.com/vt/lyrs=m&hl=es&x={x}&y={y}&z={z}',
    'google-s': 'https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    'google-sh': 'https://mt0.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}',
    'google-p': 'https://mt0.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
    'google-mt': 'https://mt0.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}',
    'google-yt': 'https://mt0.google.com/vt/lyrs=y,traffic&x={x}&y={y}&z={z}'
  };

  const isGoogle = Object.keys(googleTiles).includes(estilo);
  const tileURL = googleTiles[estilo] || googleTiles['google-m'];

  const buildGoogleStyle = (url) => ({
    version: 8,
    sources: {
      'google-tiles': {
        type: 'raster',
        tiles: [url],
        tileSize: 256,
        attribution: '© Google'
      }
    },
    layers: [{ id: 'google-layer', type: 'raster', source: 'google-tiles' }]
  });

  // 🔁 Si ya existe el mapa, solo cambia el estilo
  if (map.current) {
    const newStyle = isGoogle ? buildGoogleStyle(tileURL) : estilo;
    map.current.setStyle(newStyle);

    // ✅ Reagregar puntos y GPS después del cambio de estilo
    map.current.once('style.load', () => {
      cargarPuntos();
      actualizarPosicionesGPS();
    });

    return;
  }

  // 🗺️ Crear el mapa por primera vez
  map.current = new maplibregl.Map({
    container: mapContainer.current,
    style: isGoogle ? buildGoogleStyle(tileURL) : estilo,
    center,
    zoom
  });

  map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
  map.current.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }));
  map.current.addControl(new maplibregl.GeolocateControl({
    positionOptions: { enableHighAccuracy: true },
    trackUserLocation: true,
    showUserHeading: true
  }));

  // 🔍 Buscador de calles
  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.placeholder = 'Buscar calle...';
  Object.assign(searchInput.style, {
    position: 'absolute',
    top: '150px',
    right: '10px',
    zIndex: 10,
    padding: '6px',
    borderRadius: '4px',
    border: '1px solid #ccc'
  });

  const searchButton = document.createElement('button');
  searchButton.innerText = '🔍';
  Object.assign(searchButton.style, {
    position: 'absolute',
    top: '150px',
    right: '180px',
    zIndex: 10,
    padding: '6px'
  });

  mapContainer.current.appendChild(searchInput);
  mapContainer.current.appendChild(searchButton);

  searchButton.addEventListener('click', () => {
    const query = searchInput.value;
    if (!query) return;
    fetch(`https://api.maptiler.com/geocoding/${encodeURIComponent(query)}.json?key=uNwbX69uwy6DduBIT2XB`)
      .then(res => res.json())
      .then(data => {
        if (data.features.length > 0) {
          const [lng, lat] = data.features[0].geometry.coordinates;
          map.current.flyTo({ center: [lng, lat], zoom: 16 });
        } else {
          alert('Dirección no encontrada');
        }
      });
  });

  // ➕ Doble clic = agregar marcador rojo
  map.current.on('dblclick', (e) => {
    const { lng, lat } = e.lngLat;
    setFormData({
      name: '',
      latitude: lat.toFixed(6),
      longitude: lng.toFixed(6),
      type: '',
      address: '',
      description: '',
      icon: ''
    });
    setSelectedId(null);

    if (map.current._tempMarker) map.current._tempMarker.remove();
    map.current._tempMarker = new maplibregl.Marker({ color: 'red' })
      .setLngLat([lng, lat])
      .addTo(map.current);
  });

  // 🧹 Clic derecho = limpiar
  map.current.on('contextmenu', () => {
    setFormData({ name: '', latitude: '', longitude: '', type: '', address: '', description: '', icon: '' });
    setSelectedId(null);
    if (map.current._tempMarker) map.current._tempMarker.remove();
  });

  // 💾 Guardar posición
  map.current.on('moveend', () => {
    const center = map.current.getCenter();
    const zoom = map.current.getZoom();
    localStorage.setItem('map_center', JSON.stringify([center.lng, center.lat]));
    localStorage.setItem('map_zoom', zoom);
  });

  // ✅ Cargar puntos y GPS en el primer load
  map.current.on('load', () => {
    cargarPuntos();
    actualizarPosicionesGPS();
  });

  return () => {
    // Si desmontás el componente, eliminás el mapa
    if (map.current) {
      map.current.remove();
      map.current = null;
    }
  };
}, [estilo]);

  useEffect(() => {
  if (!map.current) return;
  const interval = setInterval(() => {
    actualizarPosicionesGPS();
  }, 5000); // cada 5 segundos
  return () => clearInterval(interval);
}, []);



  if (!isLoggedIn) {
    return (
      <div style={{ padding: 20 }}>
        <h2>Iniciar sesión</h2>
        <form onSubmit={handleLogin}>
          <input type="text" placeholder="Usuario" value={username} onChange={e => setUsername(e.target.value)} /><br />
          <input type="password" placeholder="Contraseña" value={password} onChange={e => setPassword(e.target.value)} /><br />
          <button type="submit">Entrar</button>
        </form>
      </div>
    );
  }

  

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const method = selectedId ? 'PUT' : 'POST';
    const url = selectedId ? `${API}/puntos/${selectedId}` : `${API}/puntos`;

    fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(formData)
    })
      .then(res => {
        if (!res.ok) throw new Error('Error al guardar');
        return res.json?.();
      })
      .then(() => cargarPuntos())
      .catch(err => alert(err.message));

    setFormData({ name: '', latitude: '', longitude: '', type: '', address: '', description: '', icon: '' });
    setSelectedId(null);
  };

  const handleDelete = () => {
    if (!selectedId) return;
    if (window.confirm('¿Eliminar este punto?')) {
      fetch(`${API}/puntos/${selectedId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (!res.ok) throw new Error('Error al eliminar');
          return res.json?.();
        })
        .then(() => cargarPuntos())
        .catch(err => alert(err.message));
      setFormData({ name: '', latitude: '', longitude: '', type: '', address: '', description: '', icon: '' });
      setSelectedId(null);
    }
  };

  const handleSearch = () => {
    const punto = puntos.find(p => p.name.toLowerCase().includes(search.toLowerCase()));
    if (punto && map.current) {
      map.current.flyTo({ center: [punto.longitude, punto.latitude], zoom: 16 });
    } else {
      alert('Punto no encontrado');
    }
  };

  const handleImportCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('archivo', file);
    fetch(`${API}/importar`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    })
      .then(res => {
        if (!res.ok) throw new Error('Error al importar puntos');
        return res.json?.();
      })
      .then(() => cargarPuntos())
      .catch(() => alert('Error al importar puntos'));
  };

return (
  <div className="App">
    <div ref={mapContainer} style={{ height: '100vh', width: '100vw' }} />

    <div style={{
      position: 'absolute',
      top: 0,
      left: 0,
      height: '100%',
      width: '320px',
      background: '#ffffffee',
      padding: '20px',
      boxShadow: '2px 0 5px rgba(0,0,0,0.2)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 10,
      overflowY: 'auto'
    }}>
      <button onClick={handleLogout} style={{ marginBottom: '10px' }}>Cerrar sesión</button>

      <select value={Object.keys(estilos).find(k => estilos[k] === estilo)} onChange={(e) => setEstilo(estilos[e.target.value])}>
        {Object.entries(estilos).map(([nombre]) => (
          <option key={nombre} value={nombre}>{nombre}</option>
        ))}
      </select>

      <label style={{ marginTop: '10px' }}>
        <input type="checkbox" checked={showLabels} onChange={() => setShowLabels(!showLabels)} /> Mostrar nombres
      </label>

      <form onSubmit={handleSubmit} style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <input name="name" placeholder="Nombre" value={formData.name} onChange={handleChange} required />
        <input name="latitude" placeholder="Latitud" value={formData.latitude} onChange={handleChange} required />
        <input name="longitude" placeholder="Longitud" value={formData.longitude} onChange={handleChange} required />
        <input name="type" placeholder="Tipo" value={formData.type} onChange={handleChange} />
        <input name="address" placeholder="Dirección" value={formData.address} onChange={handleChange} />
        <input name="icon" placeholder="Icono (ej. Green.bmp)" value={formData.icon} onChange={handleChange} />
        <textarea name="description" placeholder="Descripción" value={formData.description} onChange={handleChange} />
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="submit" style={{ flex: 1 }}>{selectedId ? 'Actualizar' : 'Agregar'} punto</button>
          {selectedId && <button type="button" onClick={handleDelete} style={{ flex: 1 }}>Eliminar</button>}
        </div>
      </form>

      <hr />

      <input list="punto-nombres" type="text" placeholder="Buscar por nombre" value={search} onChange={(e) => setSearch(e.target.value)} />
      <datalist id="punto-nombres">
        {puntos.map((p) => (
          <option key={p.id} value={p.name} />
        ))}
      </datalist>
      <button onClick={handleSearch} style={{ marginTop: '6px' }}>Buscar</button>

      <hr />
      <input type="file" accept=".csv" onChange={handleImportCSV} />
      <hr />
     
    </div>
  </div>
);

}

export default App;
