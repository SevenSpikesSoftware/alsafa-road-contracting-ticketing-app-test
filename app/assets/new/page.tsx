"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../contexts/AuthContext";
import AssetForm from "../../(component)/AssetForm";
import { ErrorPanel, PageLoader } from "../../(component)/ui";

const NewAssetPage: React.FC = () => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading || !user) return <PageLoader />;

  if (user.role !== "admin" && user.role !== "engineer") {
    return (
      <ErrorPanel
        title="Only IT staff can add assets"
        body="If you need new equipment, raise a ticket and the team will take it from there."
        action={
          <Link href="/TicketPage/new" className="btn">
            Report a problem
          </Link>
        }
      />
    );
  }

  return <AssetForm asset={{ _id: "new" }} />;
};

export default NewAssetPage;
