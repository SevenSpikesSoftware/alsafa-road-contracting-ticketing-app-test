"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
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
  const total = assets.reduce((sum, a) => sum + (a.currentValue || 0), 0);

  return (
    <div className="page">
      <PageHeader
        title={isStaff ? "Assets" : "My equipment"}
        subtitle={
          loading
            ? " "
            : isStaff
              ? `${assets.length} assets, ${inUse} handed out, worth ${formatMoney(total)} today.`
              : assets.length
                ? `${assets.length} item${assets.length === 1 ? " is" : "s are"} assigned to you.`
                : "Nothing is assigned to you yet."
        }
        action={
          isStaff && (
            <Link href="/assets/new" className="btn w-full sm:w-auto">
              <Plus className="h-4 w-4" aria-hidden />
              Add asset
            </Link>
          )
        }
      />
      {loading ? <PageLoader label="Loading assets" /> : <AssetTable assets={assets} />}
    </div>
  );
};

export default AssetsPage;
