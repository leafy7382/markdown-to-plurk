import urllib.parse
import re

def main():
    print("Reading bookmarklet.js...")
    with open('bookmarklet.js', 'r', encoding='utf-8') as f:
        code = f.read()

    # 1. Strip comments carefully.
    # Single-line comments starting with // (preceded only by spaces/tabs)
    minified = re.sub(r'^[ \t]*//.*$', '', code, flags=re.MULTILINE)
    # Multiline comments /* ... */
    minified = re.sub(r'/\*.*?\*/', '', minified, flags=re.DOTALL)

    # 2. Collapse whitespace sequences to a single space
    minified = re.sub(r'\s+', ' ', minified)

    # 3. Trim extra space around symbols where JavaScript allows it.
    # We must be careful not to strip spaces within regexes or string templates that rely on them.
    # To be extremely safe, we only strip spaces around standard brackets, braces, semicolons, and commas,
    # avoiding operators like + or - or / which can be part of regex literals or string patterns.
    minified = re.sub(r'\s*([{}();,=])\s*', r'\1', minified)
    minified = minified.strip()

    # URL encode the payload
    # Note: Plurk's bookmarklet code should be url-encoded to be a valid bookmark link.
    # Safe characters are kept to make the output slightly more readable if needed, but standard url encoding is fine.
    url_encoded = 'javascript:' + urllib.parse.quote(minified)

    # Verify that the URL-encoded string contains the correct CryptoJS URL
    # (i.e. 'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js' shouldn't be stripped)
    decoded_check = urllib.parse.unquote(url_encoded)
    if 'https://cdnjs.cloudflare.com' not in decoded_check:
        raise ValueError("Error: CryptoJS URL was corrupted during minification!")
    
    print("CryptoJS URL verification passed!")

    print("Reading bookmarklet_installer.html...")
    with open('bookmarklet_installer.html', 'r', encoding='utf-8') as f:
        installer = f.read()

    # Update href attribute
    href_pattern = r'href="javascript:[^"]+"'
    if not re.search(href_pattern, installer):
        print("Warning: href pattern not found in installer!")
    installer = re.sub(href_pattern, f'href="{url_encoded}"', installer)

    # Update textarea content
    # Note: textarea content doesn't need quotes around it in the regex since it matches inside <textarea ...>...</textarea>
    textarea_pattern = r'<textarea readonly onclick="this\.select\(\)">javascript:[^<]+</textarea>'
    if not re.search(textarea_pattern, installer):
        print("Warning: textarea pattern not found in installer!")
    installer = re.sub(textarea_pattern, f'<textarea readonly onclick="this.select()">{url_encoded}</textarea>', installer)

    with open('bookmarklet_installer.html', 'w', encoding='utf-8') as f:
        f.write(installer)
    print("Successfully compiled and updated bookmarklet_installer.html!")

if __name__ == '__main__':
    main()
