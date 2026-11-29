import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { Category } from "@/lib/types";

export function useCatalog(category?: Category, productId?: string) {
  const { ready, ensureCatalog } = useStore();
  const key = `${category ?? "all"}:${productId ?? ""}`;
  const [result, setResult] = useState({ key: "", error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    void ensureCatalog(category, productId).then(() => {
      if (active) setResult({ key, error: "" });
    }).catch(() => {
      if (active) setResult({ key, error: "Products could not be loaded. Please try again." });
    });
    return () => { active = false; };
  }, [ready, ensureCatalog, category, productId, key, attempt]);
  return {
    loading: !ready || result.key !== key,
    error: result.key === key ? result.error : "",
    retry: () => { setResult({ key: "", error: "" }); setAttempt((n) => n + 1); },
  };
}