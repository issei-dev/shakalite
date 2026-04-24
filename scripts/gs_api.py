"""
GlobalSign SOAP API Helper — Aegis Panel
Handles all SOAP XML construction and API calls.
"""
import os
import sys
import json
import requests
from xml.etree import ElementTree as ET

# --- Environment ---
ENV = os.environ.get("GS_ENV", "test")
USERNAME = os.environ.get("GS_USERNAME", "")
PASSWORD = os.environ.get("GS_PASSWORD", "")

ENDPOINTS = {
    "prod": {
        "ssl": "https://system.globalsign.com/kb/ws/v1/ServerSSLService",
        "query": "https://system.globalsign.com/kb/ws/v1/GASService",
    },
    "test": {
        "ssl": "https://test-gcc.globalsign.com/kb/ws/v1/ServerSSLService",
        "query": "https://test-gcc.globalsign.com/kb/ws/v1/GASService",
    },
}

HEADERS = {"Content-Type": "text/xml; charset=utf-8"}

NS = "http://stub.order.gasapiserver.esp.globalsign.com"
NS_QUERY = "http://stub.query.gasapiserver.esp.globalsign.com"


def _auth_block():
    return f"""<AuthToken>
        <UserName>{USERNAME}</UserName>
        <Password>{PASSWORD}</Password>
    </AuthToken>"""


def _envelope(body, action_ns=NS):
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ns="{action_ns}">
  <soapenv:Header/>
  <soapenv:Body>
    {body}
  </soapenv:Body>
</soapenv:Envelope>"""


def _post(endpoint_key, soap_xml):
    url = ENDPOINTS[ENV][endpoint_key]
    resp = requests.post(url, data=soap_xml.encode("utf-8"), headers=HEADERS, timeout=60)
    resp.raise_for_status()
    return resp.text


def _parse_response(xml_text):
    """Return the root ET element, stripping namespaces for easier access."""
    xml_text = xml_text.replace('xmlns=', 'xmlns_orig=')
    return ET.fromstring(xml_text)


def _find_text(root, tag, default=""):
    el = root.iter()
    for e in root.iter():
        if tag in e.tag:
            return e.text or default
    return default


def _find_all_text(root, tag):
    results = []
    for e in root.iter():
        if tag in e.tag:
            results.append(e.text or "")
    return results


# ========== API FUNCTIONS ==========

def decode_csr(csr, product_type="DV"):
    body = f"""<ns:DecodeCSR>
      <Request>
        <QueryRequestHeader>{_auth_block()}</QueryRequestHeader>
        <CSR>{csr}</CSR>
        <ProductType>{product_type}</ProductType>
      </Request>
    </ns:DecodeCSR>"""
    xml = _post("query", _envelope(body, NS_QUERY))
    root = _parse_response(xml)
    return {
        "successCode": _find_text(root, "SuccessCode"),
        "commonName": _find_text(root, "CommonName"),
        "organization": _find_text(root, "Organization"),
        "country": _find_text(root, "Country"),
        "keyLength": _find_text(root, "KeyLength"),
        "errorMessage": _find_text(root, "ErrorMessage"),
        "rawXml": xml,
    }


def dvdns_order(csr, product_code, order_kind, months,
                first_name, last_name, phone, email):
    body = f"""<ns:DVDNSOrder>
      <Request>
        <OrderRequestHeader>{_auth_block()}</OrderRequestHeader>
        <OrderRequestParameter>
          <ProductCode>{product_code}</ProductCode>
          <OrderKind>{order_kind}</OrderKind>
          <Licenses>1</Licenses>
          <ValidityPeriod><Months>{months}</Months></ValidityPeriod>
          <CSR>{csr}</CSR>
        </OrderRequestParameter>
        <ContactInfo>
          <FirstName>{first_name}</FirstName>
          <LastName>{last_name}</LastName>
          <Phone>{phone}</Phone>
          <Email>{email}</Email>
        </ContactInfo>
      </Request>
    </ns:DVDNSOrder>"""
    xml = _post("ssl", _envelope(body))
    root = _parse_response(xml)
    return {
        "successCode": _find_text(root, "SuccessCode"),
        "orderId": _find_text(root, "OrderID"),
        "dnsTxt": _find_text(root, "DNSTXT"),
        "verificationFqdns": _find_all_text(root, "VerificationFQDN"),
        "errorCode": _find_text(root, "ErrorCode"),
        "errorMessage": _find_text(root, "ErrorMessage"),
    }


def dvdns_verify(order_id, approver_fqdn):
    body = f"""<ns:DVDNSVerificationForIssue>
      <Request>
        <OrderRequestHeader>{_auth_block()}</OrderRequestHeader>
        <OrderID>{order_id}</OrderID>
        <ApproverFQDN>{approver_fqdn}</ApproverFQDN>
      </Request>
    </ns:DVDNSVerificationForIssue>"""
    xml = _post("ssl", _envelope(body))
    root = _parse_response(xml)
    return {
        "successCode": _find_text(root, "SuccessCode"),
        "certificateStatus": _find_text(root, "CertificateStatus"),
        "commonName": _find_text(root, "CommonName"),
        "serialNumber": _find_text(root, "SerialNumber"),
        "startDate": _find_text(root, "StartDate"),
        "endDate": _find_text(root, "EndDate"),
        "x509Cert": _find_text(root, "X509Cert"),
        "pkcs7Cert": _find_text(root, "PKCS7Cert"),
        "errorCode": _find_text(root, "ErrorCode"),
        "errorMessage": _find_text(root, "ErrorMessage"),
    }


def get_order_by_id(order_id):
    body = f"""<ns:GetOrderByOrderID>
      <Request>
        <QueryRequestHeader>{_auth_block()}</QueryRequestHeader>
        <OrderID>{order_id}</OrderID>
        <OrderQueryOption>
          <ReturnCertificateInfo>true</ReturnCertificateInfo>
          <ReturnFulfillment>true</ReturnFulfillment>
          <ReturnCACerts>true</ReturnCACerts>
        </OrderQueryOption>
      </Request>
    </ns:GetOrderByOrderID>"""
    xml = _post("query", _envelope(body, NS_QUERY))
    root = _parse_response(xml)
    return {
        "successCode": _find_text(root, "SuccessCode"),
        "orderStatus": _find_text(root, "OrderStatus"),
        "commonName": _find_text(root, "CommonName"),
        "serialNumber": _find_text(root, "SerialNumber"),
        "startDate": _find_text(root, "StartDate"),
        "endDate": _find_text(root, "EndDate"),
        "price": _find_text(root, "Price"),
        "currency": _find_text(root, "Currency"),
        "x509Cert": _find_text(root, "X509Cert"),
        "pkcs7Cert": _find_text(root, "PKCS7Cert"),
        "errorMessage": _find_text(root, "ErrorMessage"),
    }


def get_expiring_orders(from_date, to_date):
    body = f"""<ns:GetOrderByExpirationDate>
      <Request>
        <QueryRequestHeader>{_auth_block()}</QueryRequestHeader>
        <ExpirationFromDate>{from_date}</ExpirationFromDate>
        <ExpirationToDate>{to_date}</ExpirationToDate>
        <OrderStatus>4</OrderStatus>
      </Request>
    </ns:GetOrderByExpirationDate>"""
    xml = _post("query", _envelope(body, NS_QUERY))
    root = _parse_response(xml)
    orders = []
    for detail in root.iter():
        if "SearchOrderDetail" in detail.tag:
            orders.append({
                "orderId": _find_text(detail, "OrderID"),
                "fqdn": _find_text(detail, "FQDN"),
                "orderStatus": _find_text(detail, "OrderStatus"),
                "months": _find_text(detail, "Months"),
            })
    return {
        "successCode": _find_text(root, "SuccessCode"),
        "orders": orders,
        "errorMessage": _find_text(root, "ErrorMessage"),
    }
