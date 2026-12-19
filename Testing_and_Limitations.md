# Testing and verification
Evidence date: 19 Dec 2026. Team screenshots and console excerpts are user-supplied observations, not tests independently performed during packaging. Different timestamps/tickets are not asserted to be a single end-to-end run.

| Case | Evidence observation | Result |
|---|---|---|
| Kiosk menu, language, dining, payment choice | Pizza/drink listings and dropdowns shown | UI demonstrated |
| Kiosk cart and receipt | A1015 confirmed; cart displayed PHP 415 in original screenshot | Demonstrated |
| Cashier login and incoming queue | Staff session, incoming/all-active, order details | UI demonstrated |
| Cashier paid/ready/release | A1010 PHP 130, Paid/Ready with release button | UI demonstrated; release actions also present in audit trail |
| Cashier pending payment/receipt | A1016 PHP 515 shown in ticket and receipt | Evidence shown; actual Payment Entry not independently verified |
| Counter and transactions | Populated menu; paid shift count 3, cash PHP 790, online PHP 160 displayed | UI demonstrated; not audited totals |
| Kitchen queue | Kong Connected; A1015 received, preparing and ready screenshots; A1016 received | State UI demonstrated; separate host connectivity also had timeout |
| Customer public display | A1018 Payment, A1016 Preparing, Ready empty | Two columns demonstrated; Ready appearance not evidenced |
| ERPNext | Item variants and Sales Order list visible; underlying company Papa's Pizzeria | ERP item/Sales Order UI shown; Payment Entry/HRMS not shown |
| Docker host | Docker ps and inspect show active Kong and backend/ERP services | Host configuration evidence |
| Separate clients | Distinct machine identifiers, Tailscale/Wi-Fi network and UI evidence | Supports separate-machine use; full successful client curl/API log not supplied |
| Error evidence | Earlier offline/empty menu, docker unavailable on clients, kitchen curl timeout | Troubleshooting evidence only, not proof of success |

A1015's earlier PHP 415 kiosk cart and later PHP 275 order shown at cashier/kitchen have different item lines; later screenshot omits Royal. Do not claim an unchanged transaction across all modules. A1016 appears in multiple modules, but the order-status display screenshot only shows it Preparing. Record one fresh ticket for a fully correlated proof.

## Packaging checks
- Current sources reviewed and obsolete backups omitted.
- Syntax checks on recovered backend/kitchen/cashier JS and newly generated display, plus kiosk build/lint if available (see submission checklist).
- No live backend/ERP integration validation was performed locally because the team host and complete deployed configuration were not provided.

## Remaining limits
Missing original ERP sync, original order-status display source, exact complete current cashier Fixed HTML, backend Compose/lock, ERPNext full Compose/database import and HRMS proof. New reference display and fallback sync are clearly distinguished. Backend does not enforce idempotency, staff authentication, item removal, discounts, or persistence of dine-in/takeout and preferred payment. Cancellation changes fulfillment only; POS expects payment CANCELLED too. The current source is not an enterprise financial system. Source code and evidence are not represented as fully production ready.

