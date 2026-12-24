"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import EmployeeForm from "../../(component)/EmployeeForm";
import { ErrorPanel, PageLoader } from "../../(component)/ui";

const NewEmployeePage: React.FC = () => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading || !user) return <PageLoader />;

  if (user.role !== "admin" && user.role !== "engineer") {
    return <ErrorPanel title="Only IT staff can add people" body="Ask the IT team to add someone to the directory." />;
  }

  return (
    <div className="page-narrow">
      <Link href="/employees" className="-ml-2 mb-4 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Employees
      </Link>
      <header className="mb-6">
        <h1 className="display text-[1.75rem] sm:text-4xl">Add a person</h1>
        <p className="mt-2 text-base text-gray-600">
          Add staff before their first hand-over, or a team or store that holds equipment.
        </p>
      </header>
      <div className="surface p-5 sm:p-6">
        <EmployeeForm
          isAdmin={user.role === "admin"}
          onSaved={(e) => router.push(`/employees/${e._id}`)}
          onCancel={() => router.push("/employees")}
        />
      </div>
    </div>
  );
};

export default NewEmployeePage;
