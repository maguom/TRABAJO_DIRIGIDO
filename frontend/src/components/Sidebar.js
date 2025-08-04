import React from 'react';
import { estilos } from '../utils/constants';

const Sidebar = ({
  estilo,
  setEstilo,
  showLabels,
  setShowLabels,
  formData,
  setFormData,
  selectedId,
  setSelectedId,
  handleChange,
  handleSubmit,
  handleDelete,
  puntos,
  search,
  setSearch,
  handleSearch,
  handleImportCSV,
  handleLogout,
  sidebarCollapsed,
  setSidebarCollapsed
}) => {
  const fondo = '#1c5b5a';
  const fondoHeader = '#154e4d';

  return (
    <div style={{
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      width: sidebarCollapsed ? '40px' : '380px',
      background: fondo,
      color: '#fff',
      padding: sidebarCollapsed ? '10px 5px' : '0',
      boxShadow: '2px 0 5px rgba(0,0,0,0.3)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 10,
      overflowY: 'auto',
      overflowX: 'hidden',
      transition: 'width 0.3s ease'
    }}>

      {/* ✅ Botón SIEMPRE visible */}
<button
  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
  className="sidebar-toggle-button"
  title="Contraer/Expandir"
>
  {sidebarCollapsed ? '➡️' : '⬅️'}
</button>

      {/* Solo se muestra el contenido si NO está colapsado */}
      {!sidebarCollapsed && (
        <>
          <div style={{
            backgroundColor: fondoHeader,
            padding: '12px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontWeight: 'bold',
            fontSize: '16px'
          }}>
            <span><center>Gestor de Puntos TRS</center></span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {/* botones opcionales */}
            </div>
          </div>

          <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button onClick={handleLogout} style={buttonPrimary}>Cerrar sesión</button>

            <select value={Object.keys(estilos).find(k => estilos[k] === estilo)} onChange={(e) => setEstilo(estilos[e.target.value])}>
              {Object.entries(estilos).map(([nombre]) => (
                <option key={nombre} value={nombre}>{nombre}</option>
              ))}
            </select>

            <label>
              <input type="checkbox" checked={showLabels} onChange={() => setShowLabels(!showLabels)} /> Mostrar nombres
            </label>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <input name="name" placeholder="Nombre" value={formData.name} onChange={handleChange} required />
              <input name="latitude" placeholder="Latitud" value={formData.latitude} onChange={handleChange} required />
              <input name="longitude" placeholder="Longitud" value={formData.longitude} onChange={handleChange} required />
              <input name="type" placeholder="Tipo" value={formData.type} onChange={handleChange} />
              <input name="address" placeholder="Dirección" value={formData.address} onChange={handleChange} />
              <input name="icon" placeholder="Icono (ej. Green.bmp)" value={formData.icon} onChange={handleChange} />
              <textarea name="description" placeholder="Descripción" value={formData.description} onChange={handleChange} />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" style={buttonPrimary}>{selectedId ? 'Actualizar' : 'Agregar'} punto</button>
                {selectedId && <button type="button" onClick={handleDelete} style={buttonSecondary}>Eliminar</button>}
              </div>
            </form>

            <hr />

            <input
              list="punto-nombres"
              type="text"
              placeholder="Buscar por nombre"
              value={search}
              onInput={(e) => setSearch(e.target.value)}
            />
            <datalist id="punto-nombres">
              {puntos.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>

            <button onClick={handleSearch} style={buttonPrimary}>Buscar</button>

            <hr />
            <input type="file" accept=".csv" onChange={handleImportCSV} />
            <hr />
          </div>
        </>
      )}
    </div>
  );
};

const buttonPrimary = {
  padding: '6px 10px',
  backgroundColor: '#21867a',
  color: '#fff',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer'
};

const buttonSecondary = {
  ...buttonPrimary,
  backgroundColor: '#aa3e3e'
};

export default Sidebar;
