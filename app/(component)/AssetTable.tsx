"use client";

import React, { useState } from "react";
import Link from "next/link";
import { IAsset } from "../types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEdit,
  faEye,
  faPlus,
  faMapMarkerAlt,
  faFilter,
  faCalendar,
} from "@fortawesome/free-solid-svg-icons";

interface AssetTableProps {
  assets: IAsset[];
  onAssetUpdate?: () => void;
}

const AssetTable: React.FC<AssetTableProps> = ({ assets, onAssetUpdate }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [subCategoryFilter, setSubCategoryFilter] = useState("");
  const [officeFilter, setOfficeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Filter assets
  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      !searchTerm ||
      asset.assetNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.requisitionNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.serialNumber?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      !categoryFilter || asset.category === categoryFilter;
    const matchesSubCategory =
      !subCategoryFilter || asset.subCategory === subCategoryFilter;
    const matchesOffice =
      !officeFilter || asset.location?.includes(officeFilter);
    const matchesStatus = !statusFilter || asset.assetStatus === statusFilter;
    const matchesEmployee =
      !employeeFilter ||
      (typeof asset.assignedTo === "object" &&
        asset.assignedTo?.name
          ?.toLowerCase()
          .includes(employeeFilter.toLowerCase()));

    return (
      matchesSearch &&
      matchesCategory &&
      matchesSubCategory &&
      matchesOffice &&
      matchesStatus &&
      matchesEmployee
    );
  });

  // Pagination
  const totalPages = Math.ceil(filteredAssets.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedAssets = filteredAssets.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Get unique values for filters
  const categories = [...new Set(assets.map((a) => a.category))];
  const subCategories = [
    ...new Set(
      assets
        .filter((a) => !categoryFilter || a.category === categoryFilter)
        .map((a) => a.subCategory)
    ),
  ];
  const offices = [...new Set(assets.map((a) => a.location))];
  const statuses = [...new Set(assets.map((a) => a.assetStatus))];

  const handleReset = () => {
    setCategoryFilter("");
    setSubCategoryFilter("");
    setOfficeFilter("");
    setStatusFilter("");
    setEmployeeFilter("");
    setDateRange("");
    setSearchTerm("");
    setCurrentPage(1);
  };

  const formatDate = (date: Date | string | undefined): string => {
    if (!date) return "-";
    const d = new Date(date);
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatPrice = (price: number): string => {
    return `${price.toFixed(2)} AED`;
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<
      string,
      { color: string; bg: string; label: string }
    > = {
      ACTIVE: { color: "text-green-800", bg: "bg-green-100", label: "Active" },
      INACTIVE: {
        color: "text-gray-800",
        bg: "bg-gray-100",
        label: "Inactive",
      },
      UNDER_MAINTENANCE: {
        color: "text-yellow-800",
        bg: "bg-yellow-100",
        label: "Maintenance",
      },
      DISPOSED: { color: "text-red-800", bg: "bg-red-100", label: "Disposed" },
      LOST: { color: "text-red-800", bg: "bg-red-100", label: "Lost" },
      DAMAGED: {
        color: "text-orange-800",
        bg: "bg-orange-100",
        label: "Damaged",
      },
      ON_LOAN: { color: "text-blue-800", bg: "bg-blue-100", label: "On Loan" },
      RETIRED: {
        color: "text-gray-800",
        bg: "bg-gray-100",
        label: "Retired",
      },
    };

    const config = statusMap[status] || statusMap.ACTIVE;
    return (
      <span
        className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.color}`}
      >
        {config.label}
      </span>
    );
  };

  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Asset Inventory</h2>
            <p className="text-sm text-gray-600 mt-1">
              Showing {startIndex + 1} to{" "}
              {Math.min(startIndex + itemsPerPage, filteredAssets.length)} of{" "}
              {filteredAssets.length} entries
            </p>
          </div>
          <Link
            href="/assets/new"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FontAwesomeIcon icon={faPlus} className="mr-2" />
            ADD ASSET
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-2 mb-3">
          <FontAwesomeIcon
            icon={faFilter}
            className="text-gray-500 text-sm"
          />
          <span className="text-sm font-medium text-gray-700">Filters</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {/* Shows per page */}
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Shows{" "}
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="inline-block w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>{" "}
              Rows
            </label>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setSubCategoryFilter("");
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            >
              <option value="">--Select Category--</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>

          {/* Sub Category Filter */}
          <div>
            <select
              value={subCategoryFilter}
              onChange={(e) => {
                setSubCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              disabled={!categoryFilter}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            >
              <option value="">--Select Sub Category--</option>
              {subCategories.map((subCat) => (
                <option key={subCat} value={subCat}>
                  {subCat?.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>

          {/* Office Filter */}
          <div>
            <select
              value={officeFilter}
              onChange={(e) => {
                setOfficeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            >
              <option value="">--Select Office--</option>
              {offices.map((office) => (
                <option key={office} value={office}>
                  {office}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            >
              <option value="">--Select Status--</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>

          {/* Employee Filter */}
          <div>
            <input
              type="text"
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="--Select Employee--"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Date Range */}
          <div>
            <input
              type="text"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              placeholder="Start and End Date"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Reset Button */}
          <div>
            <button
              onClick={handleReset}
              className="w-full px-4 py-2 bg-gray-800 text-white text-sm rounded hover:bg-gray-900 transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="mt-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search Asset"
            className="w-full md:w-80 px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left">
                <input type="checkbox" className="rounded" />
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                Asset
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                Sl No.
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                Requisition No.
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                LPO
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                Assigned To
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                Assigned Date
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                Category - Sub Category
              </th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">
                Price
              </th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                Status
              </th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedAssets.length === 0 ? (
              <tr>
                <td
                  colSpan={11}
                  className="px-6 py-12 text-center text-gray-500"
                >
                  No assets found matching your criteria.
                </td>
              </tr>
            ) : (
              paginatedAssets.map((asset, index) => (
                <tr key={asset._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <input type="checkbox" className="rounded" />
                  </td>

                  {/* Asset Column (checkbox placeholder) */}
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {startIndex + index + 1}
                  </td>

                  {/* Sl No */}
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                    {asset.assetNumber}
                  </td>

                  {/* Requisition No */}
                  <td className="px-4 py-3">
                    <Link
                      href={`/assets/${asset._id}`}
                      className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      {asset.requisitionNo}
                    </Link>
                  </td>

                  {/* LPO */}
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {asset.lpo || "NA"}
                  </td>

                  {/* Assigned To */}
                  <td className="px-4 py-3">
                    {asset.isAssigned && asset.assignedTo ? (
                      <div className="flex items-center text-sm">
                        <FontAwesomeIcon
                          icon={faMapMarkerAlt}
                          className="text-red-500 mr-2 text-xs"
                        />
                        <span className="text-gray-900">
                          {typeof asset.assignedTo === "object"
                            ? asset.assignedTo.name
                            : "Assigned"}
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>

                  {/* Assigned Date */}
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {formatDate(asset.assignedDate)}
                  </td>

                  {/* Category - Sub Category */}
                  <td className="px-4 py-3">
                    <div className="text-sm text-gray-900">
                      {asset.category.replace(/_/g, " ")} -{" "}
                      {asset.subCategory?.replace(/_/g, " ")}
                    </div>
                  </td>

                  {/* Price */}
                  <td className="px-4 py-3 text-right text-sm font-medium text-gray-900">
                    {formatPrice(asset.assetPrice)}
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3 text-center">
                    {getStatusBadge(asset.assetStatus)}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center space-x-2">
                      <Link
                        href={`/assets/${asset._id}`}
                        className="text-blue-600 hover:text-blue-800 p-2 rounded hover:bg-blue-50"
                        title="View Asset"
                      >
                        <FontAwesomeIcon icon={faEye} className="text-sm" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Showing {startIndex + 1} to{" "}
            {Math.min(startIndex + itemsPerPage, filteredAssets.length)} of{" "}
            {filteredAssets.length} entries
          </div>
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              «
            </button>

            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }

              return (
                <button
                  key={i}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`px-3 py-1 border rounded ${
                    currentPage === pageNum
                      ? "bg-blue-600 text-white border-blue-600"
                      : "border-gray-300 hover:bg-gray-100"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() =>
                setCurrentPage(Math.min(totalPages, currentPage + 1))
              }
              disabled={currentPage === totalPages}
              className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              »
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssetTable;