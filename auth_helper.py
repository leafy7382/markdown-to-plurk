import time
import uuid
import urllib.request
import urllib.parse
import sys
import ssl
from plurk_api import sign_request, USER_AGENT

def get_request_token(app_key: str, app_secret: str):
    url = "https://www.plurk.com/OAuth/request_token"
    params = {
        "oauth_consumer_key": app_key,
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": str(int(time.time())),
        "oauth_nonce": uuid.uuid4().hex,
        "oauth_version": "1.0",
        "oauth_callback": "oob"
    }
    
    signature = sign_request("GET", url, params, app_secret, "")
    params["oauth_signature"] = signature
    
    query_str = urllib.parse.urlencode(params)
    req_url = f"{url}?{query_str}"
    req = urllib.request.Request(req_url, method="GET")
    req.add_header("User-Agent", USER_AGENT)
    
    ssl_context = ssl._create_unverified_context()
    
    try:
        with urllib.request.urlopen(req, context=ssl_context) as resp:
            body = resp.read().decode('utf-8')
            res_params = urllib.parse.parse_qs(body)
            return res_params["oauth_token"][0], res_params["oauth_token_secret"][0]
    except Exception as e:
        print(f"❌ Error getting request token: {e}", file=sys.stderr)
        sys.exit(1)

def get_access_token(app_key: str, app_secret: str, req_token: str, req_token_secret: str, pin: str):
    url = "https://www.plurk.com/OAuth/access_token"
    params = {
        "oauth_consumer_key": app_key,
        "oauth_token": req_token,
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": str(int(time.time())),
        "oauth_nonce": uuid.uuid4().hex,
        "oauth_version": "1.0",
        "oauth_verifier": pin
    }
    
    signature = sign_request("GET", url, params, app_secret, req_token_secret)
    params["oauth_signature"] = signature
    
    query_str = urllib.parse.urlencode(params)
    req_url = f"{url}?{query_str}"
    req = urllib.request.Request(req_url, method="GET")
    req.add_header("User-Agent", USER_AGENT)
    
    ssl_context = ssl._create_unverified_context()
    
    try:
        with urllib.request.urlopen(req, context=ssl_context) as resp:
            body = resp.read().decode('utf-8')
            res_params = urllib.parse.parse_qs(body)
            return res_params["oauth_token"][0], res_params["oauth_token_secret"][0]
    except Exception as e:
        print(f"❌ Error getting access token: {e}", file=sys.stderr)
        sys.exit(1)

def main():
    import os
    app_key = os.environ.get("PLURK_APP_KEY", "Vf1ZRCLEylT4")
    app_secret = os.environ.get("PLURK_APP_SECRET")
    
    if not app_secret:
        print("Plurk App Secret not found in environment variables (PLURK_APP_SECRET).")
        app_secret = input("Please enter your Plurk App Secret: ").strip()
        if not app_secret:
            print("❌ Error: App Secret is required.")
            sys.exit(1)
    
    print("Step 1: Obtaining temporary Request Token from Plurk...")
    req_token, req_token_secret = get_request_token(app_key, app_secret)
    
    print("\nStep 2: Authorization URL generated successfully!")
    print("Please open the following link in your browser to log in and authorize the app:")
    print(f"👉 https://www.plurk.com/OAuth/authorize?oauth_token={req_token}\n")
    
    print("After authorizing, Plurk will show you a verification PIN code.")
    pin = input("Please enter the PIN code here: ").strip()
    
    if not pin:
        print("❌ Error: PIN cannot be empty.")
        sys.exit(1)
        
    print("\nStep 3: Exchanging PIN for Access Token...")
    acc_token, acc_token_secret = get_access_token(app_key, app_secret, req_token, req_token_secret, pin)
    
    print("\n🎉 Authorization successful!")
    print("Please export the following environment variables to run the posting script:")
    print("-" * 60)
    print(f"export PLURK_APP_KEY=\"{app_key}\"")
    print(f"export PLURK_APP_SECRET=\"{app_secret}\"")
    print(f"export PLURK_ACCESS_TOKEN=\"{acc_token}\"")
    print(f"export PLURK_ACCESS_TOKEN_SECRET=\"{acc_token_secret}\"")
    print("-" * 60)

if __name__ == "__main__":
    main()
