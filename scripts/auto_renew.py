"""Auto-renewal check: find expiring certs, check budget, place orders."""
import os, sys, json
from datetime import datetime, timedelta
sys.path.insert(0, os.path.dirname(__file__))
from gs_api import get_expiring_orders, dvdns_order

def main():
    config_path = "data/config.json"
    config = json.load(open(config_path)) if os.path.exists(config_path) else {}
    ar = config.get("autoRenew", {})

    if not ar.get("enabled", True):
        print("[Aegis] Auto-renew is disabled. Exiting.")
        return

    days_before = ar.get("daysBefore", 30)
    budget_limit = ar.get("budgetLimit", 100000)
    budget_used = ar.get("budgetUsed", 0)

    if budget_used >= budget_limit:
        print("[Aegis] ⚠ Budget limit reached. Auto-renew stopped.")
        log_entry("budget-stop", "", "", "stopped", f"Budget {budget_used}/{budget_limit}")
        return

    # Date range for expiring certs
    now = datetime.utcnow()
    from_date = now.strftime("%Y-%m-%dT%H:%M:%S.000Z")
    to_date = (now + timedelta(days=days_before)).strftime("%Y-%m-%dT%H:%M:%S.000Z")

    print(f"[Aegis] Checking expirations: {from_date} to {to_date}")
    result = get_expiring_orders(from_date, to_date)

    if result["successCode"] != "0":
        print(f"[Aegis] API Error: {result['errorMessage']}")
        return

    expiring = result["orders"]
    print(f"[Aegis] Found {len(expiring)} expiring certificate(s)")

    for order in expiring:
        if budget_used >= budget_limit:
            print("[Aegis] ⚠ Budget limit reached during renewal. Stopping.")
            break

        fqdn = order["fqdn"]
        print(f"[Aegis] → Renewal candidate: {fqdn} (OrderID: {order['orderId']})")
        log_entry("auto-renew-candidate", order["orderId"], fqdn, "identified", "")

    print("[Aegis] Auto-renew check complete. Manual DNS TXT setup required for new orders.")


def log_entry(action, order_id, fqdn, result, price):
    logs_path = "data/logs.json"
    logs = json.load(open(logs_path)) if os.path.exists(logs_path) else {"entries": []}
    logs["entries"].insert(0, {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "orderId": order_id,
        "fqdn": fqdn,
        "action": action,
        "result": result,
        "price": price,
    })
    with open(logs_path, "w") as f:
        json.dump(logs, f, indent=2)


if __name__ == "__main__":
    main()
