// import { useEffect } from "react";

// export function Login() {
//   useEffect(() => {
//     // Immediately redirect to backend login endpoint
//     window.location.replace("https://api.legalens.org/account-service/login");
//   }, []);

//   return null; // nothing rendered
// }


import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export function Login() {
  const navigate = useNavigate();

  useEffect(() => {
    const isDev = window.location.hostname === "localhost";

    if (isDev) {
      // mock user for local testing
      const mockUser = { id: "dev", email: "dev@local", name: "Dev User" };
      localStorage.setItem("legalens_user", JSON.stringify(mockUser));
      navigate("/dashboard", { replace: true });
    } else {
      // real backend login in production
      window.location.replace("https://api.legalens.org/account-service/login");
    }
  }, [navigate]);

  return null;
}
