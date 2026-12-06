import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Api } from './api';
import { clearTabDrafts, tabStore } from './constants';

const AuthContext = createContext(null);
const RETURN_KEY = 'engish.returnTo';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (Api.isLoggedIn() ? Api.user() : null));
  const [loggedIn, setLoggedIn] = useState(() => Api.isLoggedIn());

  // A 401 anywhere (api.js or the notification stream) fires this event.
  useEffect(() => {
    const onLogout = () => { clearTabDrafts(); setLoggedIn(false); setUser(null); };
    window.addEventListener('engish:logout', onLogout);
    return () => window.removeEventListener('engish:logout', onLogout);
  }, []);

  const login = useCallback(async (email, password) => {
    setUser(await Api.login(email, password));
    setLoggedIn(true);
  }, []);
  const register = useCallback(async (name, email, password) => {
    setUser(await Api.register(name, email, password));
    setLoggedIn(true);
  }, []);
  const updateUser = useCallback((u) => setUser(u), []); 
  const logout = useCallback(() => {
    Api.logout();
    clearTabDrafts();
    setLoggedIn(false);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loggedIn, login, register, logout, updateUser }), [user, loggedIn, login, register, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const rememberReturnTo = (path) => tabStore.set(RETURN_KEY, path);
export function takeReturnTo() {
  const back = tabStore.get(RETURN_KEY);
  tabStore.del(RETURN_KEY);
  return back && !back.startsWith('/login') && !back.startsWith('/register') ? back : '/';
}
