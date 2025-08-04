// src/hooks/useAutoLogout.js
import { useEffect } from 'react';

export const useAutoLogout = (logout, timeout = 10 * 60 * 1000) => { // 10 min
  useEffect(() => {
    let timer;

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        alert("Sesión cerrada por inactividad");
        logout();
      }, timeout);
    };

    const events = ['mousemove', 'mousedown', 'keypress', 'touchstart', 'scroll'];

    events.forEach(event => window.addEventListener(event, resetTimer));
    resetTimer(); // inicializa

    return () => {
      events.forEach(event => window.removeEventListener(event, resetTimer));
      clearTimeout(timer);
    };
  }, [logout, timeout]);
};
