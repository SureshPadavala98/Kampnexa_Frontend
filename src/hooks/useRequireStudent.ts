import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { isAuthenticated } from "@/lib/apiClient";
import { getCurrentUser, homePathFor } from "@/services/authService";
import { getState } from "@/services/store";

/**
 * Guard for standalone student pages that live outside the /student layout
 * (verify-college, complete-profile). Returns true once the visitor is known
 * to be a signed-in student; otherwise redirects.
 */
export function useRequireStudent(): boolean {
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate({ to: "/login", search: { redirect: window.location.pathname } });
      return;
    }
    const cachedRole = getState().user?.role;
    if (cachedRole && cachedRole !== "STUDENT") {
      navigate({ to: homePathFor(cachedRole) });
      return;
    }
    let active = true;
    getCurrentUser().then((user) => {
      if (!active) return;
      if (!user) {
        // Tokens are only cleared on a 401; on a network error let the page try anyway.
        if (!isAuthenticated())
          navigate({ to: "/login", search: { redirect: window.location.pathname } });
        else setAllowed(true);
      } else if (user.role !== "STUDENT") navigate({ to: homePathFor(user.role) });
      else setAllowed(true);
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  return allowed;
}
