"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../contexts/AuthContext";
import AssetForm from "../../(component)/AssetForm";
import { ErrorPanel, PageLoader } from "../../(component)/ui";
import { IAsset } from "../../types";

const AssetDetailPage = ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = use(params);
  const { user, loading } = useAuth();
  const router = useRouter();
  const [asset, setAsset] = useState<(Partial<IAsset> & { _id: string }) | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/assets/${id}`, { credentials: "include", cache: "no-store" });
        if (res.status === 404 || res.status === 400) {
          throw new Error("This asset does not exist, or it is not shared with you.");
        }
        if (!res.ok) throw new Error("The asset could not load. Check your connection and try again.");
        const data = await res.json();
        if (!cancelled) setAsset(data.asset);
      } catch (err: any) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, id]);

  if (loading || !user) return <PageLoader />;

  if (error) {
    return (
      <ErrorPanel
        title="Asset not found"
        body={error}
        action={
          <Link href="/assets" className="btn">
            Back to assets
          </Link>
        }
      />
    );
  }

  if (!asset) return <PageLoader label="Loading asset" />;

  return <AssetForm asset={asset} />;
};

export default AssetDetailPage;
