import type { StateCreator } from "zustand";

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User) => void;
  logout: () => void;
  updateProfile: (name: string, email: string) => void;
  handleLogin: () => void;
  handleLoginWithNavigate: (navigate: (path: string) => void) => void;
  handleLogout: (
    setContracts: (contracts: any[]) => void,
    navigate: (path: string) => void
  ) => void;
  handleUpdateProfile: (name: string, email: string) => void;
  initializeAuth: (navigate: (path: string) => void) => Promise<void>;
}

export const createAuthSlice: StateCreator<AuthState> = (set, get) => ({
  user: null,
  isAuthenticated: false,
  login: (user) => {
    set({ user, isAuthenticated: true });
    localStorage.setItem("legalens_user", JSON.stringify(user));
  },
  logout: () => {
    set({ user: null, isAuthenticated: false });
    localStorage.removeItem("legalens_user");
  },
  updateProfile: (name, email) => {
    const currentUser = get().user;
    if (currentUser) {
      const updatedUser = { ...currentUser, name, email };
      set({ user: updatedUser });
      localStorage.setItem("legalens_user", JSON.stringify(updatedUser));
    }
  },
  handleLogin: () => {
    // Use AWS Cognito for both localhost and production
    window.location.href = "https://api.legalens.org/account-service/userLogin";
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
    // Use AWS Cognito for both localhost and production
    window.location.href = "https://api.legalens.org/account-service/userLogin";
  },
  initializeAuth: async (navigate) => {
    const storedUser = localStorage.getItem("legalens_user");
    if (storedUser) {
      get().login(JSON.parse(storedUser));
      return;
    }

    // Check with backend for authenticated session (works for both localhost and production)
    try {
      const response = await fetch(
        `${
          (import.meta as any).env?.VITE_BACKEND_BASE_URL ||
          "https://api.legalens.org"
        }/account-service/session`,
        {
          credentials: "include", // sends JSESSIONID
        }
      );
      const data = response.ok ? await response.json() : null;
      if (data?.user) {
        get().login(data.user);
        navigate("/dashboard");
      } else {
        navigate("/");
      }
    } catch {
      navigate("/");
    }
  },
});
