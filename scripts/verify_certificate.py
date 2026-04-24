"""Verify DNS TXT and retrieve issued certificate."""
import os, sys, json
from datetime import datetime
sys.path.insert(0, os.path.dirname(__file__))
from gs_api import dvdns_verify, get_order_by_id

def main():
    order_id = os.environ.get("INPUT_ORDER_ID", "")
    approver_fqdn = os.environ.get("INPUT_APPROVER_FQDN", "")

    print(f"[Aegis] Verifying DNS TXT for OrderID={order_id}, FQDN={approver_fqdn}")
    result = dvdns_verify(order_id, approver_fqdn)
    print(f"[Aegis] SuccessCode={result['successCode']}")

    if result["successCode"] == "0":
        # Certificate issued — fetch full details
        detail = get_order_by_id(order_id)

        # Update certificates.json
        certs_path = "data/certificates.json"
        certs = json.load(open(certs_path)) if os.path.exists(certs_path) else {"certificates": []}

        cert_entry = {
            "orderId": order_id,
            "commonName": result.get("commonName", ""),
            "productCode": "DV_HIGH_DNS_SHA2",
            "orderStatus": 4,
            "status": "Issue completed",
            "startDate": result.get("startDate", ""),
            "expiresAt": result.get("endDate", ""),
            "endDate": result.get("endDate", ""),
            "serialNumber": result.get("serialNumber", ""),
            "x509Cert": result.get("x509Cert", ""),
            "pkcs7Cert": result.get("pkcs7Cert", ""),
            "price": detail.get("price", ""),
            "currency": detail.get("currency", ""),
        }

        # Remove duplicate
        certs["certificates"] = [c for c in certs["certificates"] if c["orderId"] != order_id]
        certs["certificates"].append(cert_entry)
        with open(certs_path, "w") as f:
            json.dump(certs, f, indent=2)

        # Remove from pending
        pending_path = "data/pending.json"
        if os.path.exists(pending_path):
            pending = json.load(open(pending_path))
            pending["orders"] = [o for o in pending["orders"] if o["orderId"] != order_id]
            with open(pending_path, "w") as f:
                json.dump(pending, f, indent=2)

        # Update budget
        config_path = "data/config.json"
        if os.path.exists(config_path):
            config = json.load(open(config_path))
            price = float(detail.get("price", 0) or 0)
            config["autoRenew"]["budgetUsed"] = config["autoRenew"].get("budgetUsed", 0) + price
            with open(config_path, "w") as f:
                json.dump(config, f, indent=2)

        # Log
        logs_path = "data/logs.json"
        logs = json.load(open(logs_path)) if os.path.exists(logs_path) else {"entries": []}
        logs["entries"].insert(0, {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "orderId": order_id,
            "fqdn": result.get("commonName", ""),
            "action": "verify-issue",
            "result": "success",
            "price": f"{detail.get('price', '0')} {detail.get('currency', '')}",
        })
        with open(logs_path, "w") as f:
            json.dump(logs, f, indent=2)

        print(f"[Aegis] Certificate issued and saved: {result.get('commonName', '')}")
    else:
        print(f"[Aegis] Verification failed: {result.get('errorCode', '')} - {result.get('errorMessage', '')}")
        sys.exit(1)

if __name__ == "__main__":
    main()
