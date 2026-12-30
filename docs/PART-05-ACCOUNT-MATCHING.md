# ALERT TANTRA — Part 5 Account Matching

- Matches strictly using verified `externalAccountRef` mapped to an active/sandbox `LinkedBankAccount`.
- Never matches by customer name or mobile number alone.
- Ambiguous matches (`candidates.length > 1`) route to `PENDING_REVIEW` and create a `TransactionException`.
- Missing/unmatched accounts route to `UNMATCHED` and create an exception — never exposed to any customer.
