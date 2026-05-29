import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi, LoginParams } from '../api/auth';

export type Role = 'SUPER_ADMIN' | 'RESTAURANT_OWNER' | 'STAFF' | null;

interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  login: (params: LoginParams | Role) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize and verify session on load
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      
      if (token) {
        if (token === 'mock-token' && savedUser) {
          setUser(JSON.parse(savedUser));
          setLoading(false);
          return;
        }

        try {
          const data = await authApi.getMe();
          let mappedRole: Role = null;
          if (data.role === 'super_admin') mappedRole = 'SUPER_ADMIN';
          else if (data.role === 'admin' || data.role === 'RESTAURANT_OWNER') mappedRole = 'RESTAURANT_OWNER';
          else if (data.role === 'staff' || data.role === 'STAFF') mappedRole = 'STAFF';

          const loggedUser: User = {
            id: data.id || data._id,
            name: data.name,
            email: data.email,
            role: mappedRole,
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + mappedRole,
          };
          setUser(loggedUser);
          localStorage.setItem('user', JSON.stringify(loggedUser));
        } catch (error) {
          console.error('Failed to verify token:', error);
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (params: LoginParams | Role) => {
    let email = '';
    let password = '';

    if (typeof params === 'string') {
      if (params === 'RESTAURANT_OWNER') {
        email = 'admin@gmail.com';
        password = '123456';
      } else if (params === 'STAFF') {
        email = 'staff@gmail.com';
        password = '123456';
      } else {
        const mockUser: User = {
          id: '1',
          name: 'Quản Lý Nền Tảng',
          email: 'superadmin@example.com',
          role: 'SUPER_ADMIN',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=SUPER_ADMIN',
        };
        setUser(mockUser);
        localStorage.setItem('user', JSON.stringify(mockUser));
        localStorage.setItem('token', 'mock-token');
        return;
      }
    } else {
      email = params.email;
      password = params.password || '';
    }

    try {
      const data = await authApi.login({ email, password });
      if (data.success && data.token) {
        localStorage.setItem('token', data.token);
        
        const u = data.user;
        let mappedRole: Role = null;
        if (u.role === 'super_admin') mappedRole = 'SUPER_ADMIN';
        else if (u.role === 'admin' || u.role === 'RESTAURANT_OWNER') mappedRole = 'RESTAURANT_OWNER';
        else if (u.role === 'staff' || u.role === 'STAFF') mappedRole = 'STAFF';

        const loggedUser: User = {
          id: u.id || u._id,
          name: u.name,
          email: u.email,
          role: mappedRole,
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + mappedRole,
        };

        setUser(loggedUser);
        localStorage.setItem('user', JSON.stringify(loggedUser));
      } else {
        throw new Error(data.message || 'Đăng nhập thất bại');
      }
    } catch (err: any) {
      const responseData = err.response?.data;
      if (responseData && (responseData.unverified || responseData.isVerified === false)) {
        throw {
          message: responseData.message || 'Tài khoản chưa được xác minh. Vui lòng kiểm tra email để lấy mã xác minh 6 số.',
          unverified: true,
          email: responseData.email || email
        };
      }
      throw new Error(responseData?.message || err.message || 'Đăng nhập thất bại');
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
