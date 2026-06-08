from converter import markdown_to_plurk

def test_markdown_to_plurk():
    tests = [
        {
            "name": "Bold with **",
            "input": "This is **bold** text.",
            "expected": "This is **bold** text."
        },
        {
            "name": "Bold with __",
            "input": "This is __bold__ text.",
            "expected": "This is **bold** text."
        },
        {
            "name": "Italics with *",
            "input": "This is *italic* text.",
            "expected": "This is *italic* text."
        },
        {
            "name": "Italics with _",
            "input": "This is _italic_ text.",
            "expected": "This is *italic* text."
        },
        {
            "name": "Strikethrough with ~~",
            "input": "This is ~~strikethrough~~ text.",
            "expected": "This is --strikethrough-- text."
        },
        {
            "name": "Underline with <u>",
            "input": "This is <u>underlined</u> text.",
            "expected": "This is __underlined__ text."
        },
        {
            "name": "Inline code",
            "input": "This is `code` segment.",
            "expected": "This is `code` segment."
        },
        {
            "name": "Inline code preservation",
            "input": "This code `x = _helper(y)` should not be touched.",
            "expected": "This code `x = _helper(y)` should not be touched."
        },
        {
            "name": "Code block preservation",
            "input": "Code:\n```python\n# This is a comment with ~~strikethrough~~\nx = _helper(y)\n```\nDone.",
            "expected": "Code:\n```python\n# This is a comment with ~~strikethrough~~\nx = _helper(y)\n```\nDone."
        },
        {
            "name": "Link conversion",
            "input": "Check [Google](https://google.com) for details.",
            "expected": "Check https://google.com (Google) for details."
        },
        {
            "name": "Mixed formatting",
            "input": "Hello **world**, check [this](https://example.com) ~~now~~!",
            "expected": "Hello **world**, check https://example.com (this) --now--!"
        },
        {
            "name": "List layout normalization",
            "input": "* Item 1\n  * Item 1a\n    * Item 1a-i\n1. Numbered 1\n  1. Numbered 1.1",
            "expected": "　• Item 1\n　　↳ Item 1a\n　　　↳ Item 1a-i\n\n1. Numbered 1\n　　↳ 1. Numbered 1.1"
        },
        {
            "name": "Inline bullet splitting",
            "input": "1. Test title: • Bullet 1 • Bullet 2",
            "expected": "1. Test title:\n　• Bullet 1\n　• Bullet 2"
        },
        {
            "name": "Single asterisk inline header to bold",
            "input": "• Tabelog 評分： 3.59 * 在地饕客真實客單價（含酒水稅費）： • 午餐： 15,000",
            "expected": "　• Tabelog 評分： 3.59 **在地饕客真實客單價（含酒水稅費）**：\n　• 午餐： 15,000"
        },
        {
            "name": "YouTube link reordering",
            "input": "Hello.\n影片連結：http://www.youtube.com/watch?v=123\nToken usage: 12%",
            "expected": "影片連結：http://www.youtube.com/watch?v=123\nHello.\nToken usage: 12%"
        },
        {
            "name": "YouTube timestamp linking",
            "input": "http://www.youtube.com/watch?v=123\nTime: [00:16] and [01:02:03]",
            "expected": "http://www.youtube.com/watch?v=123\nTime: http://www.youtube.com/watch?v=123&t=16s ([00:16]) and http://www.youtube.com/watch?v=123&t=1h2m3s ([01:02:03])"
        }
    ]

    failed = 0
    for test in tests:
        actual = markdown_to_plurk(test["input"])
        try:
            assert actual == test["expected"]
            print(f"✅ PASS: ${test['name']}")
        except AssertionError:
            print(f"❌ FAIL: {test['name']}")
            print(f"   Input:    {repr(test['input'])}")
            print(f"   Expected: {repr(test['expected'])}")
            print(f"   Actual:   {repr(actual)}")
            failed += 1

    # Chunking / Splitting Tests
    print("\n--- Running Splitting Tests ---")
    
    text_to_split = "abcdef\nghijkl"
    split_res = markdown_to_plurk(text_to_split, split_limit=10)
    try:
        assert split_res == ["abcdef", "ghijkl"]
        print("✅ PASS: Simple line splitting")
    except AssertionError:
        print(f"❌ FAIL: Simple line splitting, got {split_res}")
        failed += 1
        
    text_to_split_sentences = "abcdef。ghijkl"
    split_res = markdown_to_plurk(text_to_split_sentences, split_limit=10)
    try:
        assert split_res == ["abcdef。", "ghijkl"]
        print("✅ PASS: Sentence boundary splitting")
    except AssertionError:
        print(f"❌ FAIL: Sentence boundary splitting, got {split_res}")
        failed += 1

    text_to_split_long = "abcdefghijkl"
    split_res = markdown_to_plurk(text_to_split_long, split_limit=10)
    try:
        assert split_res == ["abcdefghij", "kl"]
        print("✅ PASS: Hard length character splitting")
    except AssertionError:
        print(f"❌ FAIL: Hard length character splitting, got {split_res}")
        failed += 1

    if failed > 0:
        exit(1)
    else:
        print("\nAll tests passed successfully!")

if __name__ == "__main__":
    test_markdown_to_plurk()
