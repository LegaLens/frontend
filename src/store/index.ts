import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { createAuthSlice, AuthState } from "./slices/authSlice";
import { createUiSlice, UiState } from "./slices/uiSlice";
import { createDashboardSlice, DashboardState } from "./slices/dashboardSlice";

// Combined store interface
interface AppStore extends AuthState, UiState, DashboardState {
  // Add more slices here as needed
}

// Create the combined store
export const useAppStore = create<AppStore>()(
  devtools(
    (...a) => ({
      ...createAuthSlice(...a),
      ...createUiSlice(...a),
      ...createDashboardSlice(...a),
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
  const handleLogin = useAppStore((state) => state.handleLogin);
  const handleLogout = useAppStore((state) => state.handleLogout);
  const handleUpdateProfile = useAppStore((state) => state.handleUpdateProfile);
  const handleBasicLogin = useAppStore((state) => state.handleBasicLogin);
  const handleLoginWithNavigate = useAppStore(
    (state) => state.handleLoginWithNavigate
  );
  const initializeAuth = useAppStore((state) => state.initializeAuth);

  return {
    user,
    isAuthenticated,
    login,
    logout,
    updateProfile,
    handleLogin,
    handleLogout,
    handleUpdateProfile,
    handleBasicLogin,
    handleLoginWithNavigate,
    initializeAuth,
  };
};

export const useUI = () =>
  useAppStore((state) => ({
    theme: state.theme,
    sidebarOpen: state.sidebarOpen,
    toggleTheme: state.toggleTheme,
    setSidebarOpen: state.setSidebarOpen,
  }));

export const useDashboard = () => {
  const dragActive = useAppStore((state) => state.dragActive);
  const profileDialogOpen = useAppStore((state) => state.profileDialogOpen);
  const editName = useAppStore((state) => state.editName);
  const editEmail = useAppStore((state) => state.editEmail);
  const setDragActive = useAppStore((state) => state.setDragActive);
  const setProfileDialogOpen = useAppStore(
    (state) => state.setProfileDialogOpen
  );
  const setEditName = useAppStore((state) => state.setEditName);
  const setEditEmail = useAppStore((state) => state.setEditEmail);
  const handleDrag = useAppStore((state) => state.handleDrag);
  const handleDrop = useAppStore((state) => state.handleDrop);
  const handleChange = useAppStore((state) => state.handleChange);
  const handleFile = useAppStore((state) => state.handleFile);
  const handleSaveProfile = useAppStore((state) => state.handleSaveProfile);

  return {
    dragActive,
    profileDialogOpen,
    editName,
    editEmail,
    setDragActive,
    setProfileDialogOpen,
    setEditName,
    setEditEmail,
    handleDrag,
    handleDrop,
    handleChange,
    handleFile,
    handleSaveProfile,
  };
};

// Export types
export type { AppStore, AuthState, UiState, DashboardState };
