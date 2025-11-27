"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faEye,
  faEdit,
  faTrash,
  faCalendar,
  faUser,
  faBuilding,
  faDollarSign,
  faExclamationTriangle,
  faCheckCircle,
  faClock,
} from "@fortawesome/free-solid-svg-icons";

// Type definitions
interface IRequisition {
  _id: string;
  requisitionNumber: string;
  requestedBy?: {
    _id: string;
    name: string;
  };
  staffName?: string;
  department: string;
  category: string;
  subCategory?: string;
  totalAmount: number;
  items?: any[];
  status:
    | "DRAFT"
    | "SUBMITTED"
    | "PENDING_SUPERVISOR_APPROVAL"
    | "PENDING_MANAGER_APPROVAL"
    | "APPROVED"
    | "REJECTED"
    | "COMPLETED";
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT" | "EMERGENCY";
  createdAt: string;
  updatedAt: string;
}

type FilterStatus =
  | "ALL"
  | "DRAFT"
  | "SUBMITTED"
  | "PENDING_SUPERVISOR_APPROVAL"
  | "PENDING_MANAGER_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "COMPLETED";

const RequisitionsPage: React.FC = () => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [requisitions, setRequisitions] = useState<IRequisition[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<FilterStatus>("ALL");

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    } else if (user) {
      fetchRequisitions();
    }
  }, [user, loading, router]);

  const fetchRequisitions = async (): Promise<void> => {
    try {
      const response = await fetch("/api/requisitions", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setRequisitions(data.requisitions);
      } else {
        console.error("Failed to fetch requisitions");
      }
    } catch (error) {
      console.error("Error fetching requisitions:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: IRequisition["status"]): string => {
    const colors: Record<IRequisition["status"], string> = {
      DRAFT: "bg-gray-100 text-gray-800",
      SUBMITTED: "bg-blue-100 text-blue-800",
      PENDING_SUPERVISOR_APPROVAL: "bg-yellow-100 text-yellow-800",
      PENDING_MANAGER_APPROVAL: "bg-orange-100 text-orange-800",
      APPROVED: "bg-green-100 text-green-800",
      REJECTED: "bg-red-100 text-red-800",
      COMPLETED: "bg-purple-100 text-purple-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  const getStatusIcon = (status: IRequisition["status"]) => {
    const icons: Record<IRequisition["status"], any> = {
      DRAFT: faClock,
      SUBMITTED: faCheckCircle,
      PENDING_SUPERVISOR_APPROVAL: faExclamationTriangle,
      PENDING_MANAGER_APPROVAL: faExclamationTriangle,
      APPROVED: faCheckCircle,
      REJECTED: faTrash,
      COMPLETED: faCheckCircle,
    };
    return icons[status] || faClock;
  };

  const getPriorityColor = (priority: IRequisition["priority"]): string => {
    const colors: Record<IRequisition["priority"], string> = {
      LOW: "text-green-600",
      NORMAL: "text-blue-600",
      HIGH: "text-orange-600",
      URGENT: "text-red-600",
      EMERGENCY: "text-red-800 font-bold",
    };
    return colors[priority] || "text-gray-600";
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: "AED",
    }).format(amount);
  };

  const filteredRequisitions = requisitions.filter((req) => {
    if (filter === "ALL") return true;
    return req.status === filter;
  });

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

  const filterOptions: FilterStatus[] = [
    "ALL",
    "DRAFT",
    "SUBMITTED",
    "PENDING_SUPERVISOR_APPROVAL",
    "APPROVED",
    "REJECTED",
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Requisitions</h1>
              <p className="mt-2 text-gray-600">
                Manage your procurement requests
              </p>
            </div>
            <Link
              href="/requisitions/new"
              className="inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <FontAwesomeIcon icon={faPlus} className="mr-2" />
              New Requisition
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-2">
            {filterOptions.map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === status
                    ? "bg-blue-500 text-white"
                    : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-300"
                }`}
              >
                {status.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FontAwesomeIcon icon={faUser} className="text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Requisitions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {requisitions.length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <FontAwesomeIcon
                  icon={faExclamationTriangle}
                  className="text-yellow-600"
                />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Pending Approval</p>
                <p className="text-2xl font-bold text-gray-900">
                  {
                    requisitions.filter((r) => r.status.includes("PENDING"))
                      .length
                  }
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <FontAwesomeIcon
                  icon={faCheckCircle}
                  className="text-green-600"
                />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Approved</p>
                <p className="text-2xl font-bold text-gray-900">
                  {requisitions.filter((r) => r.status === "APPROVED").length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <FontAwesomeIcon
                  icon={faDollarSign}
                  className="text-purple-600"
                />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Value</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(
                    requisitions.reduce((sum, req) => sum + req.totalAmount, 0)
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Requisitions List */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Requisitions ({filteredRequisitions.length})
            </h3>
          </div>

          {filteredRequisitions.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-gray-500">No requisitions found.</p>
              <Link
                href="/requisitions/new"
                className="mt-4 inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                <FontAwesomeIcon icon={faPlus} className="mr-2" />
                Create First Requisition
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Requisition
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Priority
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredRequisitions.map((requisition) => (
                    <tr key={requisition._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {requisition.requisitionNumber}
                          </div>
                          <div className="text-sm text-gray-500">
                            <FontAwesomeIcon icon={faUser} className="mr-1" />
                            {requisition.requestedBy?.name ||
                              requisition.staffName}
                          </div>
                          <div className="text-sm text-gray-500">
                            <FontAwesomeIcon
                              icon={faBuilding}
                              className="mr-1"
                            />
                            {requisition.department}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {requisition.category?.replace("_", " ")}
                        </div>
                        <div className="text-sm text-gray-500">
                          {requisition.subCategory?.replace("_", " ")}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(requisition.totalAmount)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {requisition.items?.length || 0} item(s)
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                            requisition.status
                          )}`}
                        >
                          <FontAwesomeIcon
                            icon={getStatusIcon(requisition.status)}
                            className="mr-1"
                          />
                          {requisition.status?.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`text-sm font-medium ${getPriorityColor(
                            requisition.priority
                          )}`}
                        >
                          {requisition.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <FontAwesomeIcon icon={faCalendar} className="mr-1" />
                        {formatDate(requisition.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end space-x-2">
                          <Link
                            href={`/requisitions/${requisition._id}`}
                            className="text-blue-600 hover:text-blue-900"
                            title="View"
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </Link>
                          {(requisition.requestedBy?._id === user._id ||
                            user.role === "admin") &&
                            requisition.status === "DRAFT" && (
                              <Link
                                href={`/requisitions/${requisition._id}/edit`}
                                className="text-green-600 hover:text-green-900"
                                title="Edit"
                              >
                                <FontAwesomeIcon icon={faEdit} />
                              </Link>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RequisitionsPage;
