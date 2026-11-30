import { Suspense } from "react";
import { Skeleton } from "antd";
import PurchaseClient from "./PurchaseClient";

/** Purchase form entry — Suspense wraps the client for useSearchParams. */
export default function PurchasePage() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="p-6">
          <Skeleton active paragraph={{ rows: 8 }} />
        </div>
      }
    >
      <PurchaseClient />
    </Suspense>
  );
}
