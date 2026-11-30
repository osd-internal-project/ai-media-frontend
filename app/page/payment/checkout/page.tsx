import { Suspense } from "react";
import { Skeleton } from "antd";
import CheckoutClient from "./CheckoutClient";

/** Checkout entry — wraps the client component in Suspense for useSearchParams. */
export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="p-6">
          <Skeleton active paragraph={{ rows: 8 }} />
        </div>
      }
    >
      <CheckoutClient />
    </Suspense>
  );
}
