"use client";

import { useCallback, useEffect, useState } from "react";
import { IAssetType } from "../types";

// One request per page load, shared by every component that needs the list.
let cached: Promise<IAssetType[]> | null = null;

function load(force = false): Promise<IAssetType[]> {
  if (!cached || force) {
    cached = fetch("/api/asset-types", { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Asset types could not be loaded");
        return r.json();
      })
      .then((d) => (d.types ?? []) as IAssetType[])
      .catch((err) => {
        cached = null;
        throw err;
      });
  }
  return cached;
}

/** Every asset type (hidden ones too) with its field settings. */
export function useAssetTypes() {
  const [types, setTypes] = useState<IAssetType[] | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback((force = true) => {
    setError("");
    return load(force)
      .then(setTypes)
      .catch((err) => {
        setError(err.message);
        setTypes((t) => t ?? []);
      });
  }, []);

  useEffect(() => {
    refresh(false);
  }, [refresh]);

  /** Put a type the server returned into the list, without a reload. */
  const replace = useCallback((type: IAssetType) => {
    setTypes((list) => {
      const next = [...(list ?? []).filter((t) => t._id !== type._id), type];
      cached = Promise.resolve(next);
      return next;
    });
  }, []);

  return { types, loading: types === null, error, refresh, replace };
}
