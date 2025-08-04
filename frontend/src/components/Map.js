import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { googleTiles } from '../utils/constants';
import { obtenerGPS } from '../services/api';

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

const Map = ({
  puntos,
  estilo,
  setEstilo,
  formData,
  setFormData,
  selectedId,
  setSelectedId,
  showLabels,
  cargarPuntos,
  token,
  mapRef
}) => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markerRefs = useRef({});
  const gpsMarkersRef = useRef({});

const actualizarPosicionesGPS = async () => {
  try {
    const data = await obtenerGPS();

    // 🔴 Eliminar marcadores que ya no están en la data
    Object.keys(gpsMarkersRef.current).forEach(id => {
      if (!data.some(p => p.id === id)) {
        gpsMarkersRef.current[id].remove();
        delete gpsMarkersRef.current[id];
      }
    });

    // 🔵 Agregar o actualizar marcadores
    data.forEach((vehiculo) => {
      if (!vehiculo.lat || !vehiculo.lon) return;
      const pos = [vehiculo.lon, vehiculo.lat];

      const popup = new maplibregl.Popup().setHTML(`
        <div style="font-size: 12px; max-height: 200px; overflow-y: auto;">
          <b>Alias:</b> ${vehiculo.alias || '-'}<br/>
          <b>ID del Vehículo:</b> ${vehiculo.id || '-'}<br/>
          <b>Fecha:</b> ${vehiculo.fecha || '-'}<br/>
          <b>Hora:</b> ${vehiculo.hora || '-'}<br/>
          <b>Latitud:</b> ${vehiculo.lat || '-'}<br/>
          <b>Longitud:</b> ${vehiculo.lon || '-'}<br/>
          <b>Velocidad(km/h):</b> ${vehiculo.velocidad || '0'}<br/>
          <b>Curso:</b> ${vehiculo.curso || '-'}<br/>
          <b>Altitud:</b> ${vehiculo.altitud || '-'}<br/>
          <b>Evento:</b> ${vehiculo.evento || '-'}<br/>
          <b>Punto Cercano:</b> ${vehiculo.puntoCercano || '-'}<br/>
          <b>Mensaje:</b> ${vehiculo.mensaje || '-'}<br/>
          <b>Sats:</b> ${vehiculo.sats || '-'}<br/>
          <b>Fecha de PC:</b> ${vehiculo.fechaPC || '-'}<br/>
          <b>Hora de PC:</b> ${vehiculo.horaPC || '-'}<br/>
          <b>Advertencias:</b> ${vehiculo.advertencias || '-'}<br/>
        </div>
      `);

      // Si ya existe, solo actualizar posición y popup
      if (gpsMarkersRef.current[vehiculo.id]) {
        gpsMarkersRef.current[vehiculo.id].setLngLat(pos).setPopup(popup);
        return;
      }

      // Crear marcador si no existe
      const el = document.createElement('div');
      el.style.display = 'flex';
      el.style.flexDirection = 'column';
      el.style.alignItems = 'center';

      const img = document.createElement('img');
      img.src = '/iconos/vehiculo.png';
      img.style.width = '32px';
      img.style.height = '32px';
      img.style.display = 'block';

      const label = document.createElement('span');
      label.innerText = vehiculo.alias;
      label.style.background = 'white';
      label.style.color = 'red';
      label.style.padding = '2px 5px';
      label.style.borderRadius = '4px';
      label.style.fontSize = '12px';
      label.style.fontWeight = 'bold';
      label.style.marginTop = '2px';
      label.style.pointerEvents = 'none';

      el.appendChild(img);
      el.appendChild(label);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(pos)
        .setPopup(popup)
        .addTo(map.current);

      gpsMarkersRef.current[vehiculo.id] = marker;
    });

  } catch (err) {
    console.error("Error actualizando GPS:", err);
  }
};
  useEffect(() => {
    if (!mapContainer.current) return;
    const savedCenter = JSON.parse(localStorage.getItem('map_center')) || [-63.17, -17.78];
    const savedZoom = parseFloat(localStorage.getItem('map_zoom')) || 5;
    const isGoogle = Object.keys(googleTiles).includes(estilo);
    const tileURL = googleTiles[estilo] || googleTiles['google-m'];
    const styleObject = isGoogle ? buildGoogleStyle(tileURL) : estilo;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: styleObject,
      center: savedCenter,
      zoom: savedZoom
    });
  if (mapRef) {
  mapRef.current = map.current;
}
    map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.current.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }));
    map.current.addControl(new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
      showUserHeading: true
    }));

    map.current.on('moveend', () => {
      const center = map.current.getCenter();
      const zoom = map.current.getZoom();
      localStorage.setItem('map_center', JSON.stringify([center.lng, center.lat]));
      localStorage.setItem('map_zoom', zoom);
    });

    map.current.on('dblclick', (e) => {
      const { lng, lat } = e.lngLat;
      setFormData({
        name: '', latitude: lat.toFixed(6), longitude: lng.toFixed(6),
        type: '', address: '', description: '', icon: ''
      });
      setSelectedId(null);

      if (map.current._tempMarker) map.current._tempMarker.remove();
      map.current._tempMarker = new maplibregl.Marker({ color: 'red' })
        .setLngLat([lng, lat])
        .addTo(map.current);
    });

    map.current.on('contextmenu', () => {
      setFormData({ name: '', latitude: '', longitude: '', type: '', address: '', description: '', icon: '' });
      setSelectedId(null);
      if (map.current._tempMarker) map.current._tempMarker.remove();
    });

    map.current.on('load', () => {
      cargarPuntos();
      actualizarPosicionesGPS();
    });

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Buscar calle...';
    Object.assign(searchInput.style, {
      position: 'absolute', top: '150px', right: '10px', zIndex: 10,
      padding: '6px', borderRadius: '4px', border: '1px solid #ccc'
    });

    const searchButton = document.createElement('button');
    searchButton.innerText = '🔍';
    Object.assign(searchButton.style, {
      position: 'absolute', top: '150px', right: '180px', zIndex: 10,
      padding: '6px', border: '1px solid #ccc', backgroundColor: '#fff', cursor: 'pointer'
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

    return () => {
      map.current.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    const isGoogle = Object.keys(googleTiles).includes(estilo);
    const tileURL = googleTiles[estilo] || googleTiles['google-m'];
    const newStyle = isGoogle ? buildGoogleStyle(tileURL) : estilo;
    const center = map.current.getCenter();
    const zoom = map.current.getZoom();
    const bearing = map.current.getBearing();
    const pitch = map.current.getPitch();

    map.current.setStyle(newStyle);

  map.current.once('style.load', () => {
  map.current.jumpTo({ center, zoom, bearing, pitch });
  gpsMarkersRef.current = {};          // ✅ fuerza recreación de GPS
  cargarPuntos();
  actualizarPosicionesGPS();
});
  }, [estilo]);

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
          fetch(`${window.location.protocol}//${window.location.hostname}:5000/puntos/${punto.id}`, {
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
    const interval = setInterval(() => {
      actualizarPosicionesGPS();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return <div ref={mapContainer} style={{ height: '100vh', width: '100vw' }} />;
};

export default Map;