"""Order a DomainSSL certificate via DVDNSOrder."""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from gs_api import dvdns_order

def main():
    csr = os.environ.get("INPUT_CSR", "")
    product_code = os.environ.get("INPUT_PRODUCT_CODE", "DV_HIGH_DNS_SHA2")
    order_kind = os.environ.get("INPUT_ORDER_KIND", "new")
    months = os.environ.get("INPUT_MONTHS", "6")
    first_name = os.environ.get("INPUT_FIRST_NAME", "")
    last_name = os.environ.get("INPUT_LAST_NAME", "")
    phone = os.environ.get("INPUT_PHONE", "")
    email = os.environ.get("INPUT_EMAIL", "")

    print(f"[Aegis] Ordering {product_code} ({order_kind}) for {months} months...")
    result = dvdns_order(csr, product_code, order_kind, months,
                         first_name, last_name, phone, email)
    print(f"[Aegis] Result: SuccessCode={result['successCode']}, OrderID={result['orderId']}")

    if result["successCode"] == "0" or result["successCode"] == "1":
        # Update pending.json
        pending_path = "data/pending.json"
        pending = json.load(open(pending_path)) if os.path.exists(pending_path) else {"orders": []}
        pending["orders"].append({
            "orderId": result["orderId"],
            "fqdn": "",  # Will be updated later
            "dnsTxt": result["dnsTxt"],
            "verificationFqdns": result["verificationFqdns"],
            "createdAt": "",
        })
        with open(pending_path, "w") as f:
            json.dump(pending, f, indent=2)
        print(f"[Aegis] Pending order saved. DNS TXT: {result['dnsTxt']}")
    else:
        print(f"[Aegis] ERROR: {result['errorCode']} - {result['errorMessage']}")
        sys.exit(1)

if __name__ == "__main__":
    main()
