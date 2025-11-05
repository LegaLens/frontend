import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { createAuthSlice, AuthState } from "./slices/authSlice";
import { createUiSlice, UiState } from "./slices/uiSlice";

// Combined store interface
interface AppStore extends AuthState, UiState {
  // Add more slices here as needed
}

// Create the combined store
export const useAppStore = create<AppStore>()(
  devtools(
    (...a) => ({
      ...createAuthSlice(...a),
      ...createUiSlice(...a),
    }),
    {
      name: "app-store",
    }
  )
);

// Export individual hooks for convenience
export const useAuth = () => {
  const user = useAppStore((state) => state.user);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const login = useAppStore((state) => state.login);
  const logout = useAppStore((state) => state.logout);
  const updateProfile = useAppStore((state) => state.updateProfile);

  return { user, isAuthenticated, login, logout, updateProfile };
};

export const useUI = () =>
  useAppStore((state) => ({
    theme: state.theme,
    sidebarOpen: state.sidebarOpen,
    toggleTheme: state.toggleTheme,
    setSidebarOpen: state.setSidebarOpen,
  }));

// Export types
export type { AppStore, AuthState, UiState };
