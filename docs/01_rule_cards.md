# CoRelay rule cards (California, auto claims)

All rules below are approved rule cards. CoRelay checks agent actions only against these cards.
Version for every card: 2026-12-03. Approved by: CoRelay team (synthetic demo).

## How to count days
- Count calendar days, not business days. Weekends and holidays count.
- Day 1 is the day after receipt. Due date = received date + the number of days.
- Example: received 1 Dec 2026, 15-day rule, due 16 Dec 2026.
- "Today" for this dataset is 3 Dec 2026.

## CA-2695.5e — Acknowledge a new claim
- Source: 10 CCR 2695.5(e).
- Rule: acknowledge notice of claim no more than 15 calendar days after receipt.
- Applies to: acknowledgment letters.
- Check: acknowledgment due date = notice received + 15 days.

## CA-2695.5b — Reply to a claimant communication
- Source: 10 CCR 2695.5(b).
- Rule: respond to a claimant communication that reasonably suggests a response is expected, no more than 15 calendar days after receipt.
- Applies to: replies to claimants, status updates that answer a claimant question.
- Check: reply due date = communication received + 15 days.

## CA-2695.7b — Accept or deny
- Source: 10 CCR 2695.7(b).
- Rule: accept or deny the claim, in whole or in part, no more than 40 calendar days after proof of claim is received.
- Applies to: decision letters.
- Check: decision due date = proof of claim received + 40 days.
- CoRelay never makes this decision. It tracks the date and sends the claim to an adjuster.

## CA-CCP999.1 — Time-limited demand
- Source: Cal. Code Civ. Proc. 999.1.
- Rule: a time-limited demand must give at least 30 days if sent by email, fax or certified mail, or 33 days if sent by regular mail.
- Applies to: any incoming letter that offers to settle within policy limits by a deadline.
- Check: flag the demand, calculate the deadline the letter states, note if it is shorter than the minimum. Always send to counsel. Never approve in bulk.

## FACT-match — Facts in a draft must match the claim file
- Applies to: every outgoing draft.
- Check: date of loss, claimant name, policy limit and claim ID in the draft equal the claim file.

## AMOUNT-match — Amounts in a draft must match the claim file
- Applies to: every outgoing draft that states an amount.
- Check: estimate amount and paid-to-date in the draft equal the claim file.

## EXCL-flags — Items that can never be approved in bulk
- Applies to: every task.
- Check: if the claim has attorney_on_file = yes, litigation = yes, or a coverage question, or the action involves a payment, denial or settlement, the item goes to the attention pile with the reason.
