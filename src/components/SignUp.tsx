import { useEffect } from "react";

export function SignUp() {
  useEffect(() => {
    // Instantly redirect to backend signup endpoint
    window.location.replace("https://api.legalens.org/account-service/login");
  }, []);

  return null; // nothing visible
}
