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
  handleBasicLogin: (email: string, password: string) => boolean;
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
    const isBasicAuth = (import.meta as any).env?.VITE_AUTH_MODE === "basic";

    if (isBasicAuth) {
      // Basic auth mode - redirect to login page
      window.location.href = "/login";
    } else {
      // Detect dev/local for mock auth
      const isDev = window.location.hostname === "localhost";

      if (isDev) {
        // Create mock user for instant login
        const mockUser = { id: "dev", email: "dev@local", name: "Dev User" };
        get().login(mockUser);

        // Optional: if you want to persist empty contracts too
        localStorage.setItem("legalens_contracts", JSON.stringify([]));

        // Directly go to dashboard
        window.location.href = "/dashboard";
      } else {
        // Production login (Cognito)
        window.location.href =
          "https://api.legalens.org/account-service/userLogin";
      }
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
      // Detect dev/local for mock auth
      const isDev = window.location.hostname === "localhost";

      if (isDev) {
        // Create mock user for instant login
        const mockUser = { id: "dev", email: "dev@local", name: "Dev User" };
        get().login(mockUser);

        // Optional: if you want to persist empty contracts too
        localStorage.setItem("legalens_contracts", JSON.stringify([]));

        // Directly go to dashboard
        navigate("/dashboard");
      } else {
        // Production login (Cognito)
        window.location.href =
          "https://api.legalens.org/account-service/userLogin";
      }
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
      get().login(adminUser);
      return true;
    }
    return false;
  },
  initializeAuth: async (navigate) => {
    const storedUser = localStorage.getItem("legalens_user");
    if (storedUser) {
      get().login(JSON.parse(storedUser));
      return;
    }

    const isBasicAuth = (import.meta as any).env?.VITE_AUTH_MODE === "basic";

    if (isBasicAuth) {
      // Basic auth mode - stay on home page, user needs to login manually
      navigate("/");
    } else {
      // Detect dev/local for mock auth
      const isDev = window.location.hostname === "localhost";

      if (isDev) {
        // Create mock user for instant login
        const mockUser = { id: "dev", email: "dev@local", name: "Dev User" };
        get().login(mockUser);

        // Optional: if you want to persist empty contracts too
        localStorage.setItem("legalens_contracts", JSON.stringify([]));

        // Directly go to dashboard
        navigate("/dashboard");
      } else {
        // 🔍 No stored user — ask backend who we are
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
      }
    }
  },
});
