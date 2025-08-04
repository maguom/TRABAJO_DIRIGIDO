// src/hooks/useAuth.js
import { useState, useEffect } from 'react';
import { login as apiLogin, verificarToken } from '../services/api';

export const useAuth = () => {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isLoggedIn, setIsLoggedIn] = useState(!!token);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (!token) return;

    verificarToken(token).then((data) => {
      if (data.valid) {
        setIsLoggedIn(true);
      } else {
        logout();
        alert('Sesión expirada o inválida');
      }
    });
  }, [token]);

  const login = async () => {
    const data = await apiLogin(username, password);
    if (data.token) {
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setIsLoggedIn(true);
    } else {
      alert(data.error || 'Error al iniciar sesión');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setIsLoggedIn(false);
  };

  return {
    token,
    isLoggedIn,
    username,
    password,
    setUsername,
    setPassword,
    login,
    logout
  };
};
