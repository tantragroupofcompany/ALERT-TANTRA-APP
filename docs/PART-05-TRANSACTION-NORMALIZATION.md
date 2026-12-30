# ALERT TANTRA — Part 5 Transaction Normalization

- Exact financial precision using PostgreSQL `BIGINT` (`amount_paise`) and `DECIMAL(18,2)` (`amount_decimal`). Zero floating-point math.
- Supports `₹0.10`, `₹0.20`, `₹0.50`, `₹1`, `₹5`, `₹500`, and higher amounts. No arbitrary ₹500 threshold.
- Optional fields (`merchantName`, `upiReference`, `transactionRef`, `paymentChannel`) stay `null` when absent — never fabricated.
- Unknown direction remains `UNKNOWN`; unknown transaction types normalize to `OTHER`.
