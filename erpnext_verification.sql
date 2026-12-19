-- Read-only verification script; execute against the assigned ERPNext site database.
-- No credentials, production writes, raw customer information or destructive DDL.
SELECT item_code, item_name, item_group, disabled FROM `tabItem`
WHERE item_group IN ('Pizzas','Drinks') ORDER BY item_group,item_code;
SELECT item_code, price_list, price_list_rate, currency FROM `tabItem Price`
WHERE price_list='Standard Selling' ORDER BY item_code;
SELECT name, transaction_date, status, grand_total, currency, docstatus FROM `tabSales Order`
ORDER BY creation DESC LIMIT 20;
SELECT parent,item_code,qty,rate,amount FROM `tabSales Order Item`
WHERE parent IN (SELECT name FROM `tabSales Order` WHERE transaction_date = CURRENT_DATE)
ORDER BY parent,idx;
SELECT name,posting_date,payment_type,paid_amount,received_amount,docstatus
FROM `tabPayment Entry` ORDER BY creation DESC LIMIT 20;

