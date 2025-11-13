import React from "react";
import ProtectedRoute from "./(component)/ProtectedRoute";
import DashboardContent from "./(component)/DashboardContent";

const DashboardPage = () => {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
};

export default DashboardPage;
