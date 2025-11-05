import { StateCreator } from "zustand";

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
});
