import { WithdrawalQueue } from "@/features/app/withdrawals/ui";
import { WalletTransferQueue } from "@/features/app/wallet/ui";

/**
 * The operator queue: who is asking for money, and the three answers. Below
 * it, the wallet bank transfers finance has yet to see arrive (wallet_spec.md).
 */
export default function AdminWithdrawalsPage() {
  return (
    <>
      <WithdrawalQueue />
      <WalletTransferQueue />
    </>
  );
}
