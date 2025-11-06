import type { StateCreator } from "zustand";
import {
  storeToken,
  getToken,
  removeToken,
  storeUser,
  getUser,
  removeUser,
  clearAuth,
  type StoredUser,
} from "../../utils/tokenStorage";
import { apiGet, apiPost } from "../../utils/apiClient";

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  login: (user: User, token?: string) => void;
  logout: () => void;
  updateProfile: (name: string, email: string) => void;
  handleLogin: () => void;
  handleLoginWithNavigate: (navigate: (path: string) => void) => void;
  handleLogout: (
    setContracts: (contracts: any[]) => void,
    navigate: (path: string) => void
  ) => void;
  handleUpdateProfile: (name: string, email: string) => void;
  handleBasicLogin: (email: string, password: string) => boolean;
  initializeAuth: (navigate: (path: string) => void) => Promise<void>;
}

export const createAuthSlice: StateCreator<AuthState> = (set, get) => ({
  user: null,
  isAuthenticated: false,
  isAuthLoading: true,
  login: (user, token?) => {
    set({ user, isAuthenticated: true });
    storeUser(user);
    if (token) {
      storeToken(token);
    }
  },
  logout: () => {
    set({ user: null, isAuthenticated: false });
    clearAuth();
  },
  updateProfile: (name, email) => {
    const currentUser = get().user;
    if (currentUser) {
      const updatedUser = { ...currentUser, name, email };
      set({ user: updatedUser });
      storeUser(updatedUser);
    }
  },
  handleLogin: () => {
    const isBasicAuth = (import.meta as any).env?.VITE_AUTH_MODE === "basic";

    if (isBasicAuth) {
      // Basic auth mode - redirect to login page
      window.location.href = "/login";
    } else {
      // Cognito login
      window.location.href =
        "https://api.legalens.org/account-service/userLogin";
    }
  },
  handleLogout: (setContracts, navigate) => {
    get().logout();
    setContracts([]);
    localStorage.removeItem("legalens_contracts");
    navigate("/");
  },
  handleUpdateProfile: (name, email) => {
    const user = get().user;
    if (!user) return;
    get().updateProfile(name, email);
  },
  handleLoginWithNavigate: (navigate) => {
    const isBasicAuth = (import.meta as any).env?.VITE_AUTH_MODE === "basic";

    if (isBasicAuth) {
      // Basic auth mode - use React Router navigation
      navigate("/login");
    } else {
      // Cognito login
      window.location.href =
        "https://api.legalens.org/account-service/userLogin";
    }
  },
  handleBasicLogin: (email, password) => {
    const isBasicAuth = (import.meta as any).env?.VITE_AUTH_MODE === "basic";
    if (!isBasicAuth) return false;

    if (email === "admin" && password === "admin") {
      const adminUser = {
        id: "admin",
        email: "admin@local",
        name: "Admin User",
      };
      const basicToken = "basic_auth_token";
      get().login(adminUser, basicToken);
      return true;
    }
    return false;
  },
  initializeAuth: async (navigate) => {
    set({ isAuthLoading: true });
    
    // Check if we have both user and token stored
    const storedUser = getUser();
    const storedToken = getToken();

    if (storedUser && storedToken) {
      // We have both, use them
      get().login(storedUser, storedToken);
      set({ isAuthLoading: false });
      // User is logged in, let them proceed to wherever they were going
      return;
    }

    // If we have user but no token, clear everything and require re-login
    if (storedUser && !storedToken) {
      console.warn("User found but no token - clearing auth");
      clearAuth();
      set({ isAuthLoading: false });
      navigate("/");
      return;
    }

    const isBasicAuth = (import.meta as any).env?.VITE_AUTH_MODE === "basic";

    if (isBasicAuth) {
      // Basic auth mode - stay on home page, user needs to login manually
      set({ isAuthLoading: false });
      navigate("/");
    } else {
      // No stored credentials - user needs to login
      set({ isAuthLoading: false });
      // Don't navigate, let user stay on current page
    }
  },
});
