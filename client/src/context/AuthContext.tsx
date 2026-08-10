import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/auth.api';
import { Role, User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
  isAdmin: boolean;
  isSales: boolean;
  isWarehouse: boolean;
  isAccounts: boolean;
  switchDemoRole: (role: Role) => Promise<void>;
}

const DEMO_USERS: Record<Role, { email: string; tokenKey: string }> = {
  ADMIN: { email: 'admin@flowerp.com', tokenKey: 'Admin@123' },
  SALES: { email: 'sales@flowerp.com', tokenKey: 'Sales@123' },
  WAREHOUSE: { email: 'warehouse@flowerp.com', tokenKey: 'Warehouse@123' },
  ACCOUNTS: { email: 'accounts@flowerp.com', tokenKey: 'Accounts@123' },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('flowerp_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('flowerp_token');
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkAuth = async () => {
      const storedToken = localStorage.getItem('flowerp_token');
      if (storedToken) {
        try {
          const freshUser = await authApi.getMe();
          setUser(freshUser);
          localStorage.setItem('flowerp_user', JSON.stringify(freshUser));
        } catch (err) {
          console.warn('Session expired or invalid, logging out...');
          localStorage.removeItem('flowerp_token');
          localStorage.removeItem('flowerp_user');
          setUser(null);
          setToken(null);
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.login(email, pass);
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('flowerp_token', res.token);
      localStorage.setItem('flowerp_user', JSON.stringify(res.user));
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('flowerp_token');
    localStorage.removeItem('flowerp_user');
    setUser(null);
    setToken(null);
  };

  const switchDemoRole = async (role: Role) => {
    const creds = DEMO_USERS[role];
    if (creds) {
      await login(creds.email, creds.tokenKey);
    }
  };

  const hasRole = (...roles: Role[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  const isAdmin = user?.role === 'ADMIN';
  const isSales = user?.role === 'SALES';
  const isWarehouse = user?.role === 'WAREHOUSE';
  const isAccounts = user?.role === 'ACCOUNTS';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        logout,
        hasRole,
        isAdmin,
        isSales,
        isWarehouse,
        isAccounts,
        switchDemoRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
