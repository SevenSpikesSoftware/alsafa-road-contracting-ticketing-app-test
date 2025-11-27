"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";
import {
  IAsset,
  IUser,
  AssetCategory,
  AssetStatus,
  Department,
} from "../types";

interface AssetFormProps {
  asset: Partial<IAsset> & { _id: string };
}

const AssetForm: React.FC<AssetFormProps> = ({ asset }) => {
  const EDITMODE = asset?._id !== "new";
  const router = useRouter();
  const { user } = useAuth();

  const categories = {
    CONSTRUCTION_EQUIPMENT: [
      "EXCAVATOR",
      "BULLDOZER",
      "CRANE",
      "LOADER",
      "GRADER",
    ],
    VEHICLES: ["TRUCK", "CAR", "VAN", "MOTORCYCLE", "TRAILER"],
    IT_EQUIPMENT: ["LAPTOP", "DESKTOP", "PRINTER", "SERVER", "NETWORK_DEVICE"],
    OFFICE_FURNITURE: ["DESK", "CHAIR", "CABINET", "TABLE", "BOOKSHELF"],
    TOOLS: ["DRILL", "HAMMER", "SAW", "WRENCH", "SCREWDRIVER"],
    MACHINERY: ["GENERATOR", "COMPRESSOR", "WELDING_MACHINE", "PUMP", "MIXER"],
    SAFETY_EQUIPMENT: ["HELMET", "VEST", "GLOVES", "GOGGLES", "HARNESS"],
    ELECTRICAL_EQUIPMENT: ["TRANSFORMER", "CABLE", "SWITCH", "PANEL", "METER"],
    OTHER: ["OTHER"],
  };

  const statusOptions = [
    "ACTIVE",
    "INACTIVE",
    "UNDER_MAINTENANCE",
    "DISPOSED",
    "LOST",
    "DAMAGED",
    "ON_LOAN",
    "RETIRED",
  ];

  const departments = [
    "ADMINISTRATION",
    "ENGINEERING",
    "OPERATIONS",
    "FINANCE",
    "HR",
    "IT",
    "PROCUREMENT",
    "PROJECT_MANAGEMENT",
    "QUALITY_CONTROL",
    "SAFETY",
    "MAINTENANCE",
  ];

  interface FormData {
    category: AssetCategory | "";
    subCategory: string;
    requisitionNo: string;
    lpo: string;
    assetStatus: AssetStatus;
    assetPrice: string;
    comments: string;
    isAssigned: boolean;
    assignedTo: string;
    brand: string;
    assetModel: string;
    serialNumber: string;
    purchaseDate: string;
    warrantyExpiry: string;
    location: string;
    department: Department;
    depreciationRate: string;
  }

  const [formData, setFormData] = useState<FormData>({
    category: "",
    subCategory: "",
    requisitionNo: "",
    lpo: "",
    assetStatus: "ACTIVE",
    assetPrice: "",
    comments: "",
    isAssigned: false,
    assignedTo: "",
    brand: "",
    assetModel: "",
    serialNumber: "",
    purchaseDate: "",
    warrantyExpiry: "",
    location: "",
    department: (user?.department as Department) || "ADMINISTRATION",
    depreciationRate: "10",
  });

  // Use a simplified user interface for the assignment dropdown
  interface SimpleUser {
    _id: string;
    name: string;
    email: string;
  }

  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const formatDateForInput = (date: Date | string | undefined): string => {
    if (!date) return "";
    if (date instanceof Date) {
      return date.toISOString().split("T")[0];
    }
    if (typeof date === "string") {
      return date.split("T")[0];
    }
    return "";
  };

  useEffect(() => {
    if (EDITMODE && asset) {
      setFormData({
        category: asset.category || "",
        subCategory: asset.subCategory || "",
        requisitionNo: asset.requisitionNo || "",
        lpo: asset.lpo || "",
        assetStatus: asset.assetStatus || "ACTIVE",
        assetPrice: asset.assetPrice?.toString() || "",
        comments: asset.comments || "",
        isAssigned: asset.isAssigned || false,
        assignedTo:
          typeof asset.assignedTo === "object"
            ? asset.assignedTo?._id || ""
            : asset.assignedTo || "",
        brand: asset.brand || "",
        assetModel: asset.assetModel || "",
        serialNumber: asset.serialNumber || "",
        purchaseDate: formatDateForInput(asset.purchaseDate),
        warrantyExpiry: formatDateForInput(asset.warrantyExpiry),
        location: asset.location || "",
        department:
          (asset.department as Department) ||
          (user?.department as Department) ||
          "ADMINISTRATION",
        depreciationRate: asset.depreciationRate?.toString() || "10",
      });
    }

    fetchUsers();
  }, [EDITMODE, asset, user]);

  const fetchUsers = async () => {
    try {
      // Mock users data for testing without backend
      const mockUsers = [
        { _id: "1", name: "Emmanuel Lim", email: "Emmanuel.Lim@alsafa.com" },
        { _id: "2", name: "Sam Carter", email: "Sam.Carter@alsafa.com" },
        { _id: "3", name: "Engineer", email: "engineer@alsafa.com" },
        { _id: "4", name: "User", email: "user@alsafa.com" },
      ];

      setUsers(mockUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      setUsers([
        { _id: "1", name: "John Doe", email: "john@alsafa.com" },
        { _id: "2", name: "Jane Smith", email: "jane@alsafa.com" },
      ]);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value, type } = e.target;
    const checked = "checked" in e.target ? e.target.checked : false;

    if (name === "category") {
      setFormData((prev) => ({
        ...prev,
        [name]: value as AssetCategory,
        subCategory: "", // Reset subcategory when category changes
      }));
    } else if (name === "isAssigned") {
      setFormData((prev) => ({
        ...prev,
        [name]: checked,
        assignedTo: checked ? prev.assignedTo : "",
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = {
        ...formData,
        assetPrice: parseFloat(formData.assetPrice),
        depreciationRate: parseFloat(formData.depreciationRate),
      };

      // Mock submission for testing without backend
      console.log("Asset Form Data:", submitData);

      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Show success message with the data
      alert(
        `✅ Asset Form Submitted Successfully!\n\n` +
          `Mode: ${EDITMODE ? "Edit" : "Create"}\n` +
          `Category: ${submitData.category?.replace(/_/g, " ")}\n` +
          `Sub Category: ${submitData.subCategory?.replace(/_/g, " ")}\n` +
          `Requisition No: ${submitData.requisitionNo}\n` +
          `LPO: ${submitData.lpo}\n` +
          `Asset Price: AED ${submitData.assetPrice?.toLocaleString()}\n` +
          `Status: ${submitData.assetStatus?.replace(/_/g, " ")}\n` +
          `Location: ${submitData.location}\n` +
          `Department: ${submitData.department?.replace(/_/g, " ")}\n` +
          `${
            submitData.isAssigned
              ? `Assigned to: ${
                  users.find((u) => u._id === submitData.assignedTo)?.name ||
                  "Unknown User"
                }`
              : "Not assigned"
          }\n\n` +
          `Note: This is a demo. No data was actually saved.`
      );
    } catch (error: any) {
      console.error("Error saving asset:", error);
      alert("Error: " + (error?.message || "Unknown error occurred"));
    } finally {
      setLoading(false);
    }
  };

  const availableSubCategories = formData.category
    ? categories[formData.category] || []
    : [];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm">
          <div className="px-6 py-4 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900">
              {EDITMODE ? "Edit Asset" : "Add New Asset"}
            </h1>
            <p className="text-gray-600 mt-1">
              {EDITMODE
                ? "Update asset information"
                : "Add a new asset to the inventory"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">--Select--</option>
                  {Object.keys(categories).map((category) => (
                    <option key={category} value={category}>
                      {category.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sub Category *
                </label>
                <select
                  name="subCategory"
                  value={formData.subCategory}
                  onChange={handleChange}
                  required
                  disabled={!formData.category}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                >
                  <option value="">--Select--</option>
                  {availableSubCategories.map((subCategory) => (
                    <option key={subCategory} value={subCategory}>
                      {subCategory.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Requisition No. *
                </label>
                <input
                  type="text"
                  name="requisitionNo"
                  value={formData.requisitionNo}
                  onChange={handleChange}
                  required
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  LPO *
                </label>
                <input
                  type="text"
                  name="lpo"
                  value={formData.lpo}
                  onChange={handleChange}
                  required
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Asset Status *
                </label>
                <select
                  name="assetStatus"
                  value={formData.assetStatus}
                  onChange={handleChange}
                  required
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">--Select--</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Asset Price (AED) *
                </label>
                <input
                  type="number"
                  name="assetPrice"
                  value={formData.assetPrice}
                  onChange={handleChange}
                  required
                  min="0"
                  step="0.01"
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Additional Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Brand
                </label>
                <input
                  type="text"
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Model
                </label>
                <input
                  type="text"
                  name="assetModel"
                  value={formData.assetModel}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Serial Number
                </label>
                <input
                  type="text"
                  name="serialNumber"
                  value={formData.serialNumber}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Dates and Location */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Purchase Date
                </label>
                <input
                  type="date"
                  name="purchaseDate"
                  value={formData.purchaseDate}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Warranty Expiry
                </label>
                <input
                  type="date"
                  name="warrantyExpiry"
                  value={formData.warrantyExpiry}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Depreciation Rate (%)
                </label>
                <input
                  type="number"
                  name="depreciationRate"
                  value={formData.depreciationRate}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  step="0.1"
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Location and Department */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Location *
                </label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  required
                  placeholder="e.g., Main Office, Site 1, Warehouse"
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Department *
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Comments */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Comments
              </label>
              <textarea
                name="comments"
                value={formData.comments}
                onChange={handleChange}
                rows={3}
                maxLength={500}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Additional notes about the asset..."
              />
              <p className="text-sm text-gray-500 mt-1">
                {formData.comments.length}/500 characters
              </p>
            </div>

            {/* Asset Assignment */}
            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center space-x-3 mb-4">
                <input
                  type="checkbox"
                  name="isAssigned"
                  checked={formData.isAssigned}
                  onChange={handleChange}
                  className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label className="text-sm font-medium text-gray-700">
                  Asset Assignment
                </label>
              </div>

              {formData.isAssigned && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assigned To
                  </label>
                  <select
                    name="assignedTo"
                    value={formData.assignedTo}
                    onChange={handleChange}
                    className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select User</option>
                    {users.map((user) => (
                      <option key={user._id} value={user._id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-3 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
              >
                {loading
                  ? "Saving..."
                  : EDITMODE
                  ? "Update Asset"
                  : "Create Asset"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AssetForm;
