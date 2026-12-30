# ALERT TANTRA — Part 4 Transaction Event Format

- Exact monetary precision via **integer paise** (`BigInt` in DB, decimal string in JSON) using `parseRupeeStringToPaise()` — **zero floating-point arithmetic**.
- Supports small-value transactions (`₹0.10` = `10`, `₹0.20` = `20`, `₹0.50` = `50`, `₹1` = `100`, `₹500` = `50000`, and higher amounts). No arbitrary ₹500 minimum.
- 12 transaction types: `UPI`, `IMPS`, `NEFT`, `RTGS`, `ATM`, `DEBIT_CARD`, `POS`, `ECOMMERCE`, `AUTO_DEBIT`, `ECS_NACH`, `BANK_TRANSFER`, `OTHER` (unknown values normalize safely to `OTHER`).
- 4 distinct trust levels: `AUTHENTICATED_PROVIDER_EVENT`, `MATCHED_BANK_ACCOUNT`, `VERIFIED_TRANSACTION_EVENT`, `UNVERIFIED_EXTERNAL_NOTIFICATION`.
