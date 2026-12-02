import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { POST_LOGIN_KEY, takePostLoginRedirect } from "@/lib/post-login";

/** After Google sign-in lands on "/", send the user to the page they started from (e.g. /seller). */
export function usePostLoginRedirect() {
  const router = useRouter();
  useEffect(() => {
    const go = () => {
      if (!localStorage.getItem(POST_LOGIN_KEY)) return;
      const to = takePostLoginRedirect();
      if (to && router.state.location.pathname !== to) router.history.replace(to);
    };
    void supabase.auth.getSession().then(({ data }) => { if (data.session) go(); });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) go();
    });
    return () => data.subscription.unsubscribe();
  }, [router]);
}
