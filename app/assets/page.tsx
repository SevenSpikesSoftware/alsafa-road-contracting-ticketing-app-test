"use client";

import AssetForm from "../(component)/AssetForm";
import { useAuth } from "../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const AssetsTestPage = () => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Mock asset data for testing - you can switch between these
  const mockNewAsset = { _id: "new" };

  const mockEditAsset = {
    _id: "64a7b8c9d1e2f3456789abcd",
    category: "CONSTRUCTION_EQUIPMENT",
    subCategory: "EXCAVATOR",
    requisitionNo: "REQ-2024-001234",
    lpo: "LPO-2024-001234",
    assetStatus: "ACTIVE",
    assetPrice: 125000,
    comments: "Heavy duty excavator for road construction projects",
    isAssigned: true,
    assignedTo: { _id: "1", name: "John Doe" },
    brand: "Caterpillar",
    model: "320D2",
    serialNumber: "CAT123456789",
    purchaseDate: "2024-01-15",
    warrantyExpiry: "2027-01-15",
    location: "Main Construction Site",
    department: "OPERATIONS",
    depreciationRate: 15,
    assetNumber: "AST-2024-000123",
  };

  // Change this to test different scenarios:
  // - Use mockNewAsset to test creating a new asset
  // - Use mockEditAsset to test editing an existing asset
  const assetToTest = mockNewAsset; // Change this to mockEditAsset to test edit mode

  return (
    <div>
      {/* Header with instructions */}
      <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6">
        <div className="flex">
          <div className="ml-3">
            <p className="text-sm text-blue-700">
              <strong>Asset Form Mockup Page</strong>
            </p>
          </div>
        </div>
      </div>

      <AssetForm asset={assetToTest} />
    </div>
  );
};

export default AssetsTestPage;
