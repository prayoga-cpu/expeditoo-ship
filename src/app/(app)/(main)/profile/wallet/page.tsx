import { Suspense } from "react";
import { PageLoader } from "@/components/ui/page-loader";
import { WalletScreen } from "@/features/app/wallet/ui";

/**
 * « Mon portefeuille » (wallet_spec.md). `Suspense` is load-bearing: the
 * screen reads the return from Checkout out of the address.
 */
export default function WalletPage() {
  return (
    <div className="container mx-auto max-w-2xl px-3 py-4 sm:px-4 sm:py-6">
      <Suspense fallback={<PageLoader />}>
        <WalletScreen />
      </Suspense>
    </div>
  );
}
