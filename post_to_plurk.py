import os
import sys
import argparse
from converter import markdown_to_plurk
from plurk_api import post_plurk, post_response

def main():
    # 1. Parse arguments
    parser = argparse.ArgumentParser(description="Convert Markdown to Plurk formatting and post it to Plurk.")
    parser.add_argument("file", nargs="?", help="Path to markdown file (reads from stdin if omitted)")
    parser.add_argument("-r", "--reply-to", type=int, help="ID of an existing Plurk to post all entries as replies to")
    args = parser.parse_args()

    # 2. Fetch credentials
    app_key = os.environ.get("PLURK_APP_KEY", "Vf1ZRCLEylT4")
    app_secret = os.environ.get("PLURK_APP_SECRET")
    token = os.environ.get("PLURK_ACCESS_TOKEN")
    token_secret = os.environ.get("PLURK_ACCESS_TOKEN_SECRET")

    # 3. Check if credentials exist
    if not all([app_key, app_secret, token, token_secret]):
        print("❌ Error: Missing Plurk API credentials.", file=sys.stderr)
        print("Please export the following environment variables before running:", file=sys.stderr)
        print("  export PLURK_APP_KEY=\"Vf1ZRCLEylT4\"", file=sys.stderr)
        print("  export PLURK_APP_SECRET=\"your_app_secret\"", file=sys.stderr)
        print("  export PLURK_ACCESS_TOKEN=\"your_access_token\"", file=sys.stderr)
        print("  export PLURK_ACCESS_TOKEN_SECRET=\"your_access_token_secret\"", file=sys.stderr)
        sys.exit(1)

    # 4. Read input markdown text (from file argument or stdin)
    if args.file:
        try:
            with open(args.file, "r", encoding="utf-8") as f:
                md_content = f.read()
        except Exception as e:
            print(f"❌ Error reading file {args.file}: {e}", file=sys.stderr)
            sys.exit(1)
    else:
        if sys.stdin.isatty():
            print("Reading markdown from standard input (Ctrl+D to finish)...")
        md_content = sys.stdin.read()

    if not md_content.strip():
        print("❌ Error: Empty input content.", file=sys.stderr)
        sys.exit(1)

    # 5. Convert and chunk the markdown to Plurk entries (limit to 360 chars)
    print("Converting markdown...")
    chunks = markdown_to_plurk(md_content, split_limit=360)
    
    if not chunks:
        print("No content to post.", file=sys.stderr)
        sys.exit(1)

    print(f"Divided into {len(chunks)} Plurk entries.")

    # 6. Post entries
    if args.reply_to:
        plurk_id = args.reply_to
        print(f"Posting all {len(chunks)} entries as replies to existing Plurk ID: {plurk_id}...")
        start_idx = 1
    else:
        first_chunk = chunks[0]
        print(f"Posting Main Plurk (size: {len(first_chunk)} chars)...")
        try:
            res = post_plurk(first_chunk, "says", app_key, app_secret, token, token_secret)
            plurk_id = res.get("plurk_id")
            print(f"✅ Main Plurk posted successfully! Plurk ID: {plurk_id}")
        except Exception as e:
            print(f"❌ Failed to post main Plurk: {e}", file=sys.stderr)
            sys.exit(1)
        # Shift chunks to exclude the first one since we posted it as the main plurk
        chunks = chunks[1:]
        start_idx = 2

    # Post the rest of the chunks (or all chunks if reply_to was specified)
    for idx, chunk in enumerate(chunks, start=start_idx):
        print(f"Posting Reply #{idx} (size: {len(chunk)} chars)...")
        try:
            post_response(plurk_id, chunk, ":", app_key, app_secret, token, token_secret)
            print(f"✅ Reply #{idx} posted successfully!")
        except Exception as e:
            print(f"❌ Failed to post reply #{idx}: {e}", file=sys.stderr)
            print("Stopping further replies.", file=sys.stderr)
            sys.exit(1)

    print("\n🎉 All entries posted successfully!")

if __name__ == "__main__":
    main()
