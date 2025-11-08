// import { useEffect } from "react";

// export function Login() {
//   useEffect(() => {
//     // Immediately redirect to backend login endpoint
//     window.location.replace("https://api.legalens.org/account-service/userLogin");
//   }, []);

//   return null; // nothing rendered
// }

import { useEffect } from "react";


export function Login() {
  useEffect(() => {
    console.log("[Login] Component mounted");
    // Redirect to Cognito login
    window.location.replace(
      `${import.meta.env.VITE_BACKEND_BASE_URL}/account-service/userLogin`
    );
  }, []);

  return null;
}
