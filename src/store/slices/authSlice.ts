import type { StateCreator } from "zustand";

export interface User {
  id: string;
  email: string;
  name?: string;
  email_verified?: boolean;
  // Add other Cognito user attributes as needed
}

export interface AuthState {
  // State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  sessionToken: string | null;

  // Actions
  setTokens: (sessionToken: string) => void;
  // setUserFromToken: (idToken: string | null) => void;
  logout: () => void;
  login: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  checkAuthStatus: () => Promise<void>;
}

export const createAuthSlice: StateCreator<AuthState> = (set, get) => ({
  // Initial state
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  sessionToken: null,

  // Set tokens from OAuth callback
  setTokens: (sessionToken: string) => {
    localStorage.setItem("session_token", sessionToken);

    set({
      sessionToken,
    });

    // Parse user from ID token
    // get().setUserFromToken(sessionToken);
  },

  // Parse user information from ID token
  // setUserFromToken: (idToken: string | null) => {
  //   if (!idToken) return;

  //   try {
  //     const parts = idToken.split(".");
  //     if (parts.length < 2 || !parts[1]) {
  //       throw new Error("Invalid token format");
  //     }
  //     const payload = JSON.parse(atob(parts[1]));
  //     const user: User = {
  //       id: payload.sub,
  //       email: payload.email,
  //       name: payload.name || payload.given_name,
  //       email_verified: payload.email_verified,
  //     };

  //     set({
  //       user,
  //       isAuthenticated: true,
  //       error: null,
  //     });
  //   } catch (error) {
  //     console.error("Failed to parse ID token:", error);
  //     set({ error: "Invalid token" });
  //   }
  // },

  // Logout action
  logout: () => {
    localStorage.removeItem("cognito_access_token");
    localStorage.removeItem("cognito_id_token");
    localStorage.removeItem("cognito_refresh_token");

    set({
      user: null,
      isAuthenticated: false,
      // accessToken: null,
      // idToken: null,
      // refreshToken: null,
      error: null,
    });
  },

  // Login action
  login: () => {
    window.location.href = "https://api.legalens.org/account-service/userLogin";
  },

  // Set loading state
  setLoading: (loading: boolean) => set({ isLoading: loading }),

  // Set error state
  setError: (error: string | null) => set({ error }),

  // Check authentication status on app load
  checkAuthStatus: async () => {
    const accessToken = localStorage.getItem("cognito_access_token");
    const idToken = localStorage.getItem("cognito_id_token");
    const refreshToken = localStorage.getItem("cognito_refresh_token");

    if (!accessToken || !idToken) {
      set({ isAuthenticated: false, user: null });
      return;
    }

    set({ isLoading: true });
    try {
      // Validate token (you might want to call Cognito's user info endpoint or validate locally)
      // For simplicity, assume token is valid if present and parse user
      // get().setUserFromToken(idToken);
      set({
        // accessToken,
        // idToken,
        // refreshToken: refreshToken || null,
        isLoading: false,
      });
    } catch (error) {
      console.error("Token validation failed:", error);
      // If validation fails, try refresh or logout
      if (refreshToken) {
        // await get().refreshAccessToken();
      } else {
        get().logout();
      }
      set({ isLoading: false });
    }
  },
});
