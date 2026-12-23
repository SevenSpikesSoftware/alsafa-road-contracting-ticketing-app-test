import Link from "next/link";
import { ErrorPanel } from "../(component)/ui";

const UnauthorizedPage = () => (
  <ErrorPanel
    title="This page is not open to you"
    body="Your account does not have access here. If you think it should, ask an administrator."
    action={
      <Link href="/" className="btn">
        Back to tickets
      </Link>
    }
  />
);

export default UnauthorizedPage;
