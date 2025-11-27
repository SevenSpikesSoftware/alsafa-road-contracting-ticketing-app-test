import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faExclamationTriangle } from "@fortawesome/free-solid-svg-icons";

const UnauthorizedPage = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-page">
      <div className="text-center bg-card p-8 rounded-lg shadow-lg max-w-md">
        <FontAwesomeIcon
          icon={faExclamationTriangle}
          className="text-yellow-500 text-6xl mb-4"
        />
        <h1 className="text-2xl font-bold text-default-text mb-4">
          Access Denied
        </h1>
        <p className="text-default-text mb-6">
          You don't have permission to access this page.
        </p>
        <Link
          href="/"
          className="bg-blue-accent hover:bg-blue-accent-hover text-white px-6 py-2 rounded transition-colors"
        >
          Go Back to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
