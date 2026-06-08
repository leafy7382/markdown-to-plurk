import time
import uuid
import hmac
import hashlib
import base64
import urllib.request
import urllib.parse
import json
import ssl

# A standard browser User-Agent to prevent Plurk/Cloudflare from blocking the requests as bot traffic
USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

def percent_encode(val: str) -> str:
    """Percent encode string according to RFC 3986 / OAuth 1.0a."""
    return urllib.parse.quote(val, safe='~')

def sign_request(method: str, url: str, params: dict, app_secret: str, token_secret: str) -> str:
    """Generates OAuth 1.0a HMAC-SHA1 signature."""
    encoded_params = []
    for k, v in params.items():
        encoded_params.append((percent_encode(k), percent_encode(str(v))))
    
    encoded_params.sort()
    param_str = "&".join(f"{k}={v}" for k, v in encoded_params)
    
    base_str = "&".join([
        method.upper(),
        percent_encode(url),
        percent_encode(param_str)
    ])
    
    signing_key = f"{percent_encode(app_secret)}&{percent_encode(token_secret)}".encode('utf-8')
    hashed = hmac.new(signing_key, base_str.encode('utf-8'), hashlib.sha1)
    return base64.b64encode(hashed.digest()).decode('utf-8')

def post_plurk(content: str, qualifier: str, app_key: str, app_secret: str, token: str, token_secret: str) -> dict:
    """Posts a plurk to the user's timeline using pure Python OAuth 1.0a."""
    url = "https://www.plurk.com/APP/Timeline/plurkAdd"
    
    params = {
        "oauth_consumer_key": app_key,
        "oauth_token": token,
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": str(int(time.time())),
        "oauth_nonce": uuid.uuid4().hex,
        "oauth_version": "1.0",
        "content": content,
        "qualifier": qualifier
    }
    
    signature = sign_request("POST", url, params, app_secret, token_secret)
    params["oauth_signature"] = signature
    
    data = urllib.parse.urlencode(params).encode('utf-8')
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    req.add_header("User-Agent", USER_AGENT)
    
    ssl_context = ssl._create_unverified_context()
    
    try:
        with urllib.request.urlopen(req, context=ssl_context) as response:
            return json.loads(response.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        err_msg = e.read().decode('utf-8')
        raise RuntimeError(f"Plurk API error: {e.code} - {err_msg}")

def post_response(plurk_id: int, content: str, qualifier: str, app_key: str, app_secret: str, token: str, token_secret: str) -> dict:
    """Posts a response (reply) to a plurk."""
    url = "https://www.plurk.com/APP/Responses/responseAdd"
    
    params = {
        "oauth_consumer_key": app_key,
        "oauth_token": token,
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": str(int(time.time())),
        "oauth_nonce": uuid.uuid4().hex,
        "oauth_version": "1.0",
        "plurk_id": str(plurk_id),
        "content": content,
        "qualifier": qualifier
    }
    
    signature = sign_request("POST", url, params, app_secret, token_secret)
    params["oauth_signature"] = signature
    
    data = urllib.parse.urlencode(params).encode('utf-8')
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    req.add_header("User-Agent", USER_AGENT)
    
    ssl_context = ssl._create_unverified_context()
    
    try:
        with urllib.request.urlopen(req, context=ssl_context) as response:
            return json.loads(response.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        err_msg = e.read().decode('utf-8')
        raise RuntimeError(f"Plurk API error: {e.code} - {err_msg}")
