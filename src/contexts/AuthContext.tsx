import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  createdAt: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, phone: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Don't auto-login on initial page load
    // Only restore session if user explicitly navigates back after login
    // This ensures Login button shows on first visit
    const token = localStorage.getItem("auth_token");
    const storedUser = localStorage.getItem("user_data");
    
    // Comment out auto-login to ensure Login button shows first
    // if (token && storedUser) {
    //   setIsAuthenticated(true);
    //   setUser(JSON.parse(storedUser));
    // }
  }, []);

  // Simple password hashing function (in production, use bcrypt or similar)
  const hashPassword = (password: string): string => {
    return btoa(password + "salt"); // Simple hashing for demo
  };

  const verifyPassword = (password: string, hashedPassword: string): boolean => {
    return hashPassword(password) === hashedPassword;
  };

  const signup = async (name: string, email: string, phone: string, password: string): Promise<boolean> => {
    try {
      // Check if user already exists
      const existingUsers = JSON.parse(localStorage.getItem("users") || "[]");
      if (existingUsers.find((u: any) => u.email === email)) {
        return false; // User already exists
      }

      // Create new user
      const newUser: User = {
        id: crypto.randomUUID(),
        name,
        email,
        phone,
        createdAt: new Date().toISOString()
      };

      const hashedPassword = hashPassword(password);
      const userData = { ...newUser, password: hashedPassword };

      // Store user
      existingUsers.push(userData);
      localStorage.setItem("users", JSON.stringify(existingUsers));

      // Auto-login after signup
      const token = btoa(`${email}:${Date.now()}`);
      localStorage.setItem("auth_token", token);
      localStorage.setItem("user_data", JSON.stringify(newUser));
      setIsAuthenticated(true);
      setUser(newUser);

      return true;
    } catch (error) {
      console.error("Signup error:", error);
      return false;
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const users = JSON.parse(localStorage.getItem("users") || "[]");
      const user = users.find((u: any) => u.email === email);

      if (!user || !verifyPassword(password, user.password)) {
        return false;
      }

      // Create session token
      const token = btoa(`${email}:${Date.now()}`);
      localStorage.setItem("auth_token", token);
      
      // Store user data without password
      const { password: _, ...userWithoutPassword } = user;
      localStorage.setItem("user_data", JSON.stringify(userWithoutPassword));
      
      setIsAuthenticated(true);
      setUser(userWithoutPassword);
      
      return true;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_data");
    setIsAuthenticated(false);
    setUser(null);
  };

  const updateProfile = (data: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...data };
      setUser(updatedUser);
      localStorage.setItem("user_data", JSON.stringify(updatedUser));
      
      // Update user in users array
      const users = JSON.parse(localStorage.getItem("users") || "[]");
      const userIndex = users.findIndex((u: any) => u.email === user.email);
      if (userIndex !== -1) {
        users[userIndex] = { ...users[userIndex], ...data };
        localStorage.setItem("users", JSON.stringify(users));
      }
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const users = JSON.parse(localStorage.getItem("users") || "[]");
      const userData = users.find((u: any) => u.email === user.email);

      if (!userData || !verifyPassword(currentPassword, userData.password)) {
        return false;
      }

      // Update password
      userData.password = hashPassword(newPassword);
      localStorage.setItem("users", JSON.stringify(users));
      
      return true;
    } catch (error) {
      console.error("Password change error:", error);
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ 
      isAuthenticated, 
      user, 
      login, 
      signup, 
      logout, 
      updateProfile, 
      changePassword 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
