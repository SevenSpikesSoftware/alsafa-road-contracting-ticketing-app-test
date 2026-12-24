"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Search, UserPlus, Users, X } from "lucide-react";
import { IEmployee } from "../types";

/** Who an asset is going to: someone in the directory, or a new name. */
export type HolderChoice =
  | { kind: "employee"; employee: IEmployee }
  | { kind: "new"; name: string; code: string }
  | null;

export function holderChoiceLabel(choice: HolderChoice) {
  if (!choice) return "";
  return choice.kind === "employee" ? choice.employee.fullName : choice.name;
}

/** The body the check-out route and the new-asset form expect. */
export function holderChoicePayload(choice: HolderChoice) {
  if (!choice) return {};
  return choice.kind === "employee"
    ? { employeeId: choice.employee._id }
    : { holderName: choice.name.trim(), employeeCode: choice.code.trim() };
}

export function isHolderChoiceComplete(choice: HolderChoice) {
  return !!choice && (choice.kind === "employee" || choice.name.trim() !== "");
}

function EmployeeLine({ e }: { e: IEmployee }) {
  const detail = [e.employeeCode, e.designation, e.location].filter(Boolean).join(" · ");
  return (
    <span className="min-w-0">
      <span className="flex items-center gap-2">
        <span className="truncate text-[15px] font-medium text-gray-900">{e.fullName}</span>
        {e.isShared && <span className="pill bg-gray-100 text-gray-600">Shared</span>}
      </span>
      {detail && <span className="block truncate text-sm text-gray-500">{detail}</span>}
    </span>
  );
}

/**
 * Search the staff directory by name, code or site. When the person is not
 * there, add them by name; the database files them in the directory.
 */
const EmployeePicker: React.FC<{
  value: HolderChoice;
  onChange: (choice: HolderChoice) => void;
  /** Leave this person out of the results (the current holder). */
  excludeId?: string | null;
  label?: string;
  autoFocus?: boolean;
}> = ({ value, onChange, excludeId, label = "Who is it going to?", autoFocus }) => {
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<IEmployee[]>([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/employees?show=active&limit=8&q=${encodeURIComponent(q)}`, {
          credentials: "include",
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        setResults((data.employees as IEmployee[]).filter((e) => e._id !== excludeId));
        setFailed(false);
      } catch (err: any) {
        if (err?.name !== "AbortError") setFailed(true);
      } finally {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query, excludeId]);

  useEffect(() => setActive(0), [results]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const q = query.trim();
  // The results, then "add as a new person" as the last option.
  const options = q.length >= 2 ? results.length + 1 : 0;

  const choose = (index: number) => {
    if (index < results.length) onChange({ kind: "employee", employee: results[index] });
    else onChange({ kind: "new", name: q.replace(/\s+/g, " "), code: "" });
    setQuery("");
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!options) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % options);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + options) % options);
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  // Chosen: show who, with a way to change it.
  if (value?.kind === "employee") {
    return (
      <div>
        <span className="block text-sm font-medium text-gray-800">{label}</span>
        <div className="mt-1.5 flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/50 px-3.5 py-2.5">
          <EmployeeLine e={value.employee} />
          <button type="button" onClick={() => onChange(null)} className="btn-ghost h-9 shrink-0 px-2.5">
            <X className="h-4 w-4" aria-hidden />
            Change
          </button>
        </div>
      </div>
    );
  }

  if (value?.kind === "new") {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-gray-800">New person</span>
          <button type="button" onClick={() => onChange(null)} className="btn-ghost h-9 px-2.5">
            <Search className="h-4 w-4" aria-hidden />
            Search the directory
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
          <div>
            <label htmlFor={`${id}-name`}>Full name</label>
            <input
              id={`${id}-name`}
              value={value.name}
              onChange={(e) => onChange({ ...value, name: e.target.value })}
              required
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor={`${id}-code`}>Employee code</label>
            <input
              id={`${id}-code`}
              value={value.code}
              onChange={(e) => onChange({ ...value, code: e.target.value })}
              placeholder="e.g. EMP001"
              autoComplete="off"
            />
          </div>
        </div>
        <p className="hint !mt-0">They are added to the staff directory, so their devices stay together.</p>
      </div>
    );
  }

  const listId = `${id}-list`;

  return (
    <div ref={wrapRef} className="relative">
      <label htmlFor={`${id}-q`}>{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
        <input
          id={`${id}-q`}
          type="search"
          role="combobox"
          aria-expanded={open && options > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options ? `${id}-opt-${active}` : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Name, employee code or site"
          autoComplete="off"
          autoFocus={autoFocus}
          className="!pl-10"
        />
      </div>

      {open && options > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1.5 max-h-80 w-full overflow-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-[0_16px_40px_-16px_rgba(17,24,39,0.25)]"
        >
          {results.map((e, i) => (
            <li
              key={e._id}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={active === i}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={() => choose(i)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 ${active === i ? "bg-gray-100" : ""}`}
            >
              <EmployeeLine e={e} />
              {e.assetCount > 0 && (
                <span className="tabular shrink-0 text-xs text-gray-500">
                  has {e.assetCount}
                </span>
              )}
            </li>
          ))}
          {!searching && results.length === 0 && (
            <li className="px-3 py-2 text-sm text-gray-500">
              {failed ? "The directory could not be searched." : `No one called “${q}” in the directory.`}
            </li>
          )}
          <li
            id={`${id}-opt-${results.length}`}
            role="option"
            aria-selected={active === results.length}
            onMouseDown={(ev) => ev.preventDefault()}
            onClick={() => choose(results.length)}
            onMouseEnter={() => setActive(results.length)}
            className={`mt-1 flex cursor-pointer items-center gap-2.5 rounded-lg border-t border-gray-100 px-3 py-2.5 text-sm text-blue-700 ${
              active === results.length ? "bg-blue-50" : ""
            }`}
          >
            <UserPlus className="h-4 w-4 shrink-0" aria-hidden />
            Add “{q}” as a new person
          </li>
        </ul>
      )}

      {q.length > 0 && q.length < 2 && <p className="hint">Type at least two letters.</p>}
      {q.length === 0 && (
        <p className="hint flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" aria-hidden />
          Teams and stores are in the directory too, e.g. “Site team”.
        </p>
      )}
    </div>
  );
};

export default EmployeePicker;
