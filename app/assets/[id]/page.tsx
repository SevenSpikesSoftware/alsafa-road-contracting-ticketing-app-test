"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/navigation";
import AssetForm from "../../(component)/AssetForm";
import { IAsset } from "../../types";

interface AssetPageParams {
  params: Promise<{ id: string }>;
}

const AssetDetailPage: React.FC<AssetPageParams> = ({ params }) => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [asset, setAsset] = useState<Partial<IAsset> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchAsset = async () => {
      if (!user) return;

      try {
        const resolvedParams = await params;
        const { id } = resolvedParams;

        const response = await fetch(`/api/assets/${id}`, {
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch asset: ${response.status}`);
        }

        const data = await response.json();
        setAsset(data.asset || {});
      } catch (error: any) {
        console.error("Error fetching asset:", error);
        setError(error.message);
        setAsset(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAsset();
  }, [user, params]);

  if (loading || isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (error || !asset) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md">
          <h2 className="text-xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-700 mb-4">{error || "Asset not found"}</p>
          <button
            onClick={() => router.push("/assets")}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Back to Assets
          </button>
        </div>
      </div>
    );
  }

  return <AssetForm asset={asset as Partial<IAsset> & { _id: string }} />;
};

export default AssetDetailPage;
