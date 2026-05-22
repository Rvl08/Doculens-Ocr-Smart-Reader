import React, { createContext, useContext, useState, useEffect } from "react";
import Cookies from "js-cookie";
import { api } from "./api";
import { User } from "@doculens/shared";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadUser() {
      const token = Cookies.get("doculens_token");
      if (token) {
        try {
          const userData = await api.get<User>("/auth/me");
          setUser(userData);
          setIsAuthenticated(true);
        } catch (error) {
          // Token is invalid or expired, evict it
          Cookies.remove("doculens_token");
          setUser(null);
          setIsAuthenticated(false);
        }
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
      setIsLoading(false);
    }

    loadUser();
  }, []);

  const login = (token: string, userData: User) => {
    Cookies.set("doculens_token", token, {
      sameSite: "Strict",
      secure: true,
      expires: 7, // 7 days TTL
    });
    setUser(userData);
    setIsAuthenticated(true);
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await api.post("/auth/logout");
    } catch (e) {
      // Gracefully ignore API failures during logout so client state is still cleared
    } finally {
      Cookies.remove("doculens_token");
      setUser(null);
      setIsAuthenticated(false);
      setIsLoading(false);
      if (typeof window !== "undefined") {
        window.location.href = "/auth/login/";
      }
    }
  };

  const updateUser = (userData: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...userData } : null));
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
