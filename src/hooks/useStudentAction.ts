import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { toast } from "sonner";
import { isAuthenticated } from "@/lib/apiClient";
import { getState } from "@/services/store";

/**
 * Guard for actions only signed-in students can take (save, apply, contact seller).
 * Returns `ensureStudent()`: true if the action may proceed; otherwise it sends the
 * visitor to log in (coming back here afterwards) or explains why employers can't.
 */
export function useStudentAction() {
  const navigate = useNavigate();
  return useCallback((): boolean => {
    if (!isAuthenticated()) {
      toast.info("Log in with your student account to continue.");
      navigate({
        to: "/login",
        search: { redirect: typeof window !== "undefined" ? window.location.pathname : undefined },
      });
      return false;
    }
    if (getState().user?.role === "EMPLOYER") {
      toast.info("This action is only available to student accounts.");
      return false;
    }
    return true;
  }, [navigate]);
}
