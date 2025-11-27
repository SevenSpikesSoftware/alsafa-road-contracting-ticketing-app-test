"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { IRequisition, IRequisitionItem, RequisitionFormProps } from "../types";

const RequisitionForm: React.FC<RequisitionFormProps> = ({ requisition }) => {
  const { user } = useAuth();
  const EDITMODE = requisition?._id !== "new";

  interface FormData {
    category: string;
    subCategory: string;
    items: IRequisitionItem[];
    department: string;
    office: string;
    justification: string;
    requiredDate: string;
    priority: string;
  }

  const [formData, setFormData] = useState<FormData>({
    category: "HARDWARE",
    subCategory: "MONITOR",
    items: [
      {
        description: "",
        quantity: 1,
        unitPrice: 0,
        totalPrice: 0,
        specifications: "",
      },
    ],
    department: user?.department || "ADMINISTRATION",
    office: "MAIN_OFFICE",
    justification: "",
    requiredDate: "",
    priority: "NORMAL",
  });

  const categories: Record<string, string[]> = {
    HARDWARE: ["MONITOR", "COMPUTERS", "SERVERS", "NETWORK_EQUIPMENT"],
    ACCESSORIES: ["CABLES", "KEYBOARDS", "MOUSE", "ADAPTERS"],
    SOFTWARE: ["LICENSES", "APPLICATIONS", "OPERATING_SYSTEMS"],
    EQUIPMENT: ["TOOLS", "MACHINERY", "VEHICLES"],
    SUPPLIES: ["OFFICE_SUPPLIES", "CONSUMABLES", "STATIONERY"],
  };

  const addItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          description: "",
          quantity: 1,
          unitPrice: 0,
          totalPrice: 0,
          specifications: "",
        },
      ],
    }));
  };

  const updateItem = (
    index: number,
    field: keyof IRequisitionItem,
    value: string | number
  ) => {
    const newItems = [...formData.items];
    (newItems[index] as any)[field] = value;

    if (field === "quantity" || field === "unitPrice") {
      newItems[index].totalPrice =
        newItems[index].quantity * newItems[index].unitPrice;
    }

    setFormData((prev) => ({ ...prev, items: newItems }));
  };

  const removeItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const getTotalAmount = () => {
    return formData.items.reduce((sum, item) => sum + item.totalPrice, 0);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const requisitionData = {
      ...formData,
      totalAmount: getTotalAmount(),
      requestedBy: user?._id,
      staffName: user?.name,
      emailId: user?.email,
      status: "SUBMITTED",
    };

    try {
      const response = await fetch("/api/requisitions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(requisitionData),
      });

      if (response.ok) {
        const result = await response.json();
        alert("Requisition submitted successfully!");

        window.location.href = "/requisitions";
      } else {
        const error = await response.json();
        alert("Error: " + (error.message || "Failed to submit requisition"));
      }
    } catch (error: any) {
      console.error("Error submitting requisition:", error);
      alert("Error: " + (error.message || "An error occurred"));
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">
        {EDITMODE ? "Edit Requisition" : "New Requisition"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category *
            </label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  category: e.target.value,
                  subCategory: "",
                })
              }
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select Category</option>
              {Object.keys(categories).map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sub Category *
            </label>
            <select
              value={formData.subCategory}
              onChange={(e) =>
                setFormData({ ...formData, subCategory: e.target.value })
              }
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select Sub Category</option>
              {formData.category &&
                categories[formData.category]?.map((subCat) => (
                  <option key={subCat} value={subCat}>
                    {subCat.replace("_", " ")}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Department
            </label>
            <input
              type="text"
              value={formData.department}
              readOnly
              className="w-full p-3 border border-gray-300 rounded-md bg-gray-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Office Location *
            </label>
            <select
              value={formData.office}
              onChange={(e) =>
                setFormData({ ...formData, office: e.target.value })
              }
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="MAIN_OFFICE">Main Office</option>
              <option value="WARSAN_3_SITE_OFFICE">Warsan 3 Site Office</option>
              <option value="JORDAN_OFFICE">Jordan Office</option>
              <option value="WAREHOUSE">Warehouse</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Required Date
            </label>
            <input
              type="date"
              value={formData.requiredDate}
              onChange={(e) =>
                setFormData({ ...formData, requiredDate: e.target.value })
              }
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Priority
            </label>
            <select
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: e.target.value })
              }
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            >
              <option value="LOW">Low</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
              <option value="EMERGENCY">Emergency</option>
            </select>
          </div>
        </div>

        {/* Items Section */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Items</h3>
            <button
              type="button"
              onClick={addItem}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
            >
              Add Item
            </button>
          </div>

          {formData.items.map((item, index) => (
            <div
              key={index}
              className="border border-gray-200 rounded-md p-4 mb-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                  </label>
                  <textarea
                    value={item.description}
                    onChange={(e) =>
                      updateItem(index, "description", e.target.value)
                    }
                    className="w-full p-2 border border-gray-300 rounded-md text-sm"
                    rows={2}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(
                        index,
                        "quantity",
                        parseFloat(e.target.value) || 0
                      )
                    }
                    className="w-full p-2 border border-gray-300 rounded-md text-sm"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unit Price (AED)
                  </label>
                  <input
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(
                        index,
                        "unitPrice",
                        parseFloat(e.target.value) || 0
                      )
                    }
                    className="w-full p-2 border border-gray-300 rounded-md text-sm"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Total Price (AED)
                  </label>
                  <input
                    type="number"
                    value={item.totalPrice}
                    readOnly
                    className="w-full p-2 border border-gray-300 rounded-md text-sm bg-gray-100"
                  />
                </div>

                <div className="flex items-end">
                  {formData.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Specifications
                </label>
                <textarea
                  value={item.specifications}
                  onChange={(e) =>
                    updateItem(index, "specifications", e.target.value)
                  }
                  className="w-full p-2 border border-gray-300 rounded-md text-sm"
                  rows={2}
                  placeholder="Brand, model, technical specifications..."
                />
              </div>
            </div>
          ))}

          <div className="text-right">
            <div className="text-lg font-semibold text-gray-800">
              Total Amount: AED {getTotalAmount().toFixed(2)}
            </div>
          </div>
        </div>

        {/* Justification */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Justification *
          </label>
          <textarea
            value={formData.justification}
            onChange={(e) =>
              setFormData({ ...formData, justification: e.target.value })
            }
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            rows={4}
            placeholder="Please provide business justification for this requisition..."
            required
          />
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            className="px-6 py-3 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Save as Draft
          </button>
          <button
            type="submit"
            className="px-6 py-3 bg-blue-500 text-white rounded-md hover:bg-blue-600"
          >
            Submit Requisition
          </button>
        </div>
      </form>
    </div>
  );
};

export default RequisitionForm;
