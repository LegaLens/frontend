// import { useEffect } from "react";

// export function Login() {
//   useEffect(() => {
//     // Immediately redirect to backend login endpoint
//     window.location.replace("https://api.legalens.org/account-service/userLogin");
//   }, []);

//   return null; // nothing rendered
// }

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../store";

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    const isDev = window.location.hostname === "localhost";

    if (isDev) {
      // mock user for local testing
      const mockUser = { id: "dev", email: "dev@local", name: "Dev User" };
      login(mockUser);
      navigate("/dashboard", { replace: true });
    } else {
      // real backend login in production
      window.location.replace(
        "https://api.legalens.org/account-service/userLogin"
      );
    }
  }, [navigate, login]);

  return null;
}
