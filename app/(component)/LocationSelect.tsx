"use client";

import React, { useEffect, useMemo, useState } from "react";

export interface LocationOption {
  _id: string;
  name: string;
  country: string;
  active: boolean;
}

let cached: Promise<LocationOption[]> | null = null;

function loadLocations(): Promise<LocationOption[]> {
  if (!cached) {
    cached = fetch("/api/locations", { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Sites could not be loaded");
        return r.json();
      })
      .then((d) => (d.locations ?? []) as LocationOption[])
      .catch((err) => {
        cached = null;
        throw err;
      });
  }
  return cached;
}

function sameText(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * A Site dropdown backed by the locations table; value is a location id.
 * Only active sites are offered, but a record's current site always shows,
 * even when an admin has hidden it.
 */
const LocationSelect: React.FC<{
  id: string;
  value: string;
  onChange: (locationId: string) => void;
  /** Only offer this country's sites, when it has any. */
  country?: string;
  /** Shown while the list loads, or if the current site is missing from it. */
  currentName?: string;
  required?: boolean;
  disabled?: boolean;
  emptyLabel?: string;
}> = ({ id, value, onChange, country, currentName, required, disabled, emptyLabel = "Choose a site" }) => {
  const [locations, setLocations] = useState<LocationOption[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    loadLocations()
      .then((list) => live && setLocations(list))
      .catch(() => {
        if (!live) return;
        setFailed(true);
        setLocations([]);
      });
    return () => {
      live = false;
    };
  }, []);

  const shown = useMemo(() => {
    const active = (locations ?? []).filter((l) => l.active);
    if (!country) return active;
    const inCountry = active.filter((l) => sameText(l.country, country));
    return inCountry.length ? inCountry : active;
  }, [locations, country]);

  const groups = useMemo(() => {
    const map = new Map<string, LocationOption[]>();
    for (const l of shown) map.set(l.country, [...(map.get(l.country) ?? []), l]);
    return [...map.entries()];
  }, [shown]);

  // The current site, when it is not among the options offered.
  const extra = useMemo(() => {
    if (!value || shown.some((l) => l._id === value)) return null;
    const known = (locations ?? []).find((l) => l._id === value);
    if (known) return { name: known.name, hidden: !known.active };
    return { name: currentName || "Current site", hidden: false };
  }, [value, shown, locations, currentName]);

  const loading = locations === null;
  const option = (l: LocationOption) => (
    <option key={l._id} value={l._id}>
      {l.name}
    </option>
  );

  return (
    <>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        disabled={disabled || loading}
      >
        <option value="">{loading ? currentName || "Loading sites..." : emptyLabel}</option>
        {extra && (
          <option value={value}>
            {extra.name}
            {extra.hidden ? " (no longer offered)" : ""}
          </option>
        )}
        {groups.length > 1
          ? groups.map(([c, list]) => (
              <optgroup key={c} label={c}>
                {list.map(option)}
              </optgroup>
            ))
          : shown.map(option)}
      </select>
      {failed && <p className="hint">The list of sites could not be loaded. Refresh to try again.</p>}
      {!loading && !failed && shown.length === 0 && (
        <p className="hint">No sites have been set up yet. Ask an admin to add them.</p>
      )}
    </>
  );
};

export default LocationSelect;
