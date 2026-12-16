/** Limits of a wallet top-up and of the balance (wallet_spec.md §2). */
export const WALLET_TOPUP_MIN_CENTS = 10_00;
export const WALLET_TOPUP_MAX_CENTS = 5_000_00;
export const WALLET_BALANCE_MAX_CENTS = 10_000_00;
/** Unsettled bank transfers one account may have open at once. */
export const WALLET_MAX_PENDING_TRANSFERS = 3;
