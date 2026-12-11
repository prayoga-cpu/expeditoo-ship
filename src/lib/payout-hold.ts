/**
 * How long after a delivery an automatic transfer waits, so the client has
 * time to report a problem with the goods before the driver is paid
 * (client_feedback_2026_10_29_spec.md §N3, automatic_payouts_spec.md §3).
 * Here rather than in the release service, so the earnings screen can name
 * the delay without importing the Stripe client.
 */
export const PAYOUT_HOLD_HOURS = 48;
