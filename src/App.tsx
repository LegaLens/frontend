import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./AppRoutes";
import type { Contract } from "./store/slices/contractSlice";

// Types
export type { Contract };

// Main App Component
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
