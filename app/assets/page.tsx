"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Plus, SlidersHorizontal } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import AssetTable from "../(component)/AssetTable";
import { ErrorPanel, PageHeader, PageLoader } from "../(component)/ui";
import { formatMoney } from "../libs/format";
import { IAsset } from "../types";

const AssetsPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [assets, setAssets] = useState<IAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isStaff = user?.role === "admin" || user?.role === "engineer";

  const fetchAssets = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/assets", { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAssets(data.assets || []);
    } catch (err) {
      console.error("Error fetching assets:", err);
      setError("The asset list could not load. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    fetchAssets();
  }, [user, authLoading, router]);

  if (authLoading || !user) return <PageLoader />;

  if (error) {
    return (
      <ErrorPanel
        title="Assets did not load"
        body={error}
        action={
          <button type="button" onClick={fetchAssets} className="btn">
            Try again
          </button>
        }
      />
    );
  }

  const inUse = assets.filter((a) => a.isAssigned).length;
  // Same rule as the asset report: disposed, lost and retired assets are
  // worth nothing to the company, and unpriced ones cannot be valued.
  const valued = assets.filter(
    (a) => a.assetPrice != null && !["DISPOSED", "LOST", "RETIRED"].includes(a.assetStatus)
  );
  const total = valued.reduce((sum, a) => sum + (a.currentValue || 0), 0);
  const valueText = valued.length
    ? ` Worth ${formatMoney(total)} today, counting the ${valued.length} with a price.`
    : "";

  return (
    <div className="page">
      <PageHeader
        title={isStaff ? "Assets" : "My equipment"}
        subtitle={
          loading
            ? " "
            : isStaff
              ? `${assets.length.toLocaleString("en-US")} assets, ${inUse.toLocaleString("en-US")} handed out.${valueText}`
              : assets.length
                ? `${assets.length} item${assets.length === 1 ? " is" : "s are"} assigned to you.`
                : "Nothing is assigned to you yet."
        }
        action={
          isStaff && (
            <>
              {user?.role === "admin" && (
                <Link href="/asset-types" className="btn-secondary flex-1 sm:flex-none">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden />
                  Types and fields
                </Link>
              )}
              <Link href="/reports" className="btn-secondary flex-1 sm:flex-none">
                <BarChart3 className="h-4 w-4" aria-hidden />
                Overview
              </Link>
              <Link href="/assets/new" className="btn flex-1 sm:flex-none">
                <Plus className="h-4 w-4" aria-hidden />
                Add asset
              </Link>
            </>
          )
        }
      />
      {loading ? <PageLoader label="Loading assets" /> : <AssetTable assets={assets} />}
    </div>
  );
};

export default AssetsPage;
