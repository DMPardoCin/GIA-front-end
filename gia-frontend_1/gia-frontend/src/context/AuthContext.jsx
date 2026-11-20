// Sesión del usuario.
// Guarda quién inició sesión, permite entrar y salir, y recupera la sesión al recargar.
// Cualquier componente puede leer el usuario con useAuth().

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/index.js';
import { setUnauthorizedHandler, tokenStore } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Cierra la sesión: borra el token y el usuario.
  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Al abrir la app, si hay un token guardado, pide al backend los datos del usuario.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!tokenStore.get()) { setLoading(false); return; }
    authService.me()
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, [logout]);

  // Inicia sesión: envía correo y contraseña y guarda el token que devuelve el backend.
  const login = useCallback(async (email, password) => {
    const { token, usuario } = await authService.login(email, password);
    tokenStore.set(token);
    setUser(usuario);
    return usuario;
  }, []);

  const value = useMemo(() => ({ user, setUser, loading, login, logout }), [user, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Atajo para leer la sesión desde cualquier componente.
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
