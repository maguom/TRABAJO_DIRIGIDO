// src/utils/constants.js
export const estilos = {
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

export const googleTiles = {
  'custom-google': 'https://mt0.google.com/vt/lyrs=y,traffic&hl=sl&x={x}&y={y}&z={z}&s=Ga',
  'google-m': 'https://mt0.google.com/vt/lyrs=m&hl=es&x={x}&y={y}&z={z}',
  'google-s': 'https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
  'google-sh': 'https://mt0.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}',
  'google-p': 'https://mt0.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
  'google-mt': 'https://mt0.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}',
  'google-yt': 'https://mt0.google.com/vt/lyrs=y,traffic&x={x}&y={y}&z={z}'
};