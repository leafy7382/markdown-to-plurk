const { markdownToPlurk } = require('./index');
const assert = require('assert');

const tests = [
  {
    name: 'Bold with **',
    input: 'This is **bold** text.',
    expected: 'This is **bold** text.'
  },
  {
    name: 'Bold with __',
    input: 'This is __bold__ text.',
    expected: 'This is **bold** text.'
  },
  {
    name: 'Italics with *',
    input: 'This is *italic* text.',
    expected: 'This is *italic* text.'
  },
  {
    name: 'Italics with _',
    input: 'This is _italic_ text.',
    expected: 'This is *italic* text.'
  },
  {
    name: 'Strikethrough with ~~',
    input: 'This is ~~strikethrough~~ text.',
    expected: 'This is --strikethrough-- text.'
  },
  {
    name: 'Underline with <u>',
    input: 'This is <u>underlined</u> text.',
    expected: 'This is __underlined__ text.'
  },
  {
    name: 'Inline code',
    input: 'This is `code` segment.',
    expected: 'This is `code` segment.'
  },
  {
    name: 'Inline code preservation',
    input: 'This code `x = _helper(y)` should not be touched.',
    expected: 'This code `x = _helper(y)` should not be touched.'
  },
  {
    name: 'Code block preservation',
    input: 'Code:\n```python\n# This is a comment with ~~strikethrough~~\nx = _helper(y)\n```\nDone.',
    expected: 'Code:\n```python\n# This is a comment with ~~strikethrough~~\nx = _helper(y)\n```\nDone.'
  },
  {
    name: 'Link conversion',
    input: 'Check [Google](https://google.com) for details.',
    expected: 'Check https://google.com (Google) for details.'
  },
  {
    name: 'Mixed formatting',
    input: 'Hello **world**, check [this](https://example.com) ~~now~~!',
    expected: 'Hello **world**, check https://example.com (this) --now--!'
  },
  {
    name: 'List layout normalization',
    input: '* Item 1\n  * Item 1a\n    * Item 1a-i\n1. Numbered 1\n  1. Numbered 1.1',
    expected: '　• Item 1\n　　↳ Item 1a\n　　　↳ Item 1a-i\n\n1. Numbered 1\n　　↳ 1. Numbered 1.1'
  },
  {
    name: 'Inline bullet splitting',
    input: '1. Test title: • Bullet 1 • Bullet 2',
    expected: '1. Test title:\n　• Bullet 1\n　• Bullet 2'
  },
  {
    name: 'Single asterisk inline header to bold',
    input: '• Tabelog 評分： 3.59 * 在地饕客真實客單價（含酒水稅費）： • 午餐： 15,000',
    expected: '　• Tabelog 評分： 3.59 **在地饕客真實客單價（含酒水稅費）**：\n　• 午餐： 15,000'
  },
  {
    name: 'YouTube link reordering',
    input: 'Hello.\n影片連結：http://www.youtube.com/watch?v=123\nToken usage: 12%',
    expected: '影片連結：http://www.youtube.com/watch?v=123\nHello.\nToken usage: 12%'
  },
  {
    name: 'YouTube timestamp linking',
    input: 'http://www.youtube.com/watch?v=123\nTime: [00:16] and [01:02:03]',
    expected: 'http://www.youtube.com/watch?v=123\nTime: http://www.youtube.com/watch?v=123&t=16s ([00:16]) and http://www.youtube.com/watch?v=123&t=1h2m3s ([01:02:03])'
  }
];

let failed = 0;
for (const test of tests) {
  let actual = '';
  try {
    actual = markdownToPlurk(test.input);
    assert.strictEqual(actual, test.expected);
    console.log(`✅ PASS: ${test.name}`);
  } catch (err) {
    console.error(`❌ FAIL: ${test.name}`);
    console.error(`   Input:    ${test.input}`);
    console.error(`   Expected: ${test.expected}`);
    console.error(`   Actual:   ${actual}`);
    failed++;
  }
}

// Splitting / Chunking Tests in JS
console.log('\n--- Running Splitting Tests ---');

try {
  const split_res = markdownToPlurk("abcdef\nghijkl", 10);
  assert.deepStrictEqual(split_res, ["abcdef", "ghijkl"]);
  console.log("✅ PASS: Simple line splitting");
} catch (err) {
  console.error("❌ FAIL: Simple line splitting");
  failed++;
}

try {
  const split_res = markdownToPlurk("abcdef。ghijkl", 10);
  assert.deepStrictEqual(split_res, ["abcdef。", "ghijkl"]);
  console.log("✅ PASS: Sentence boundary splitting");
} catch (err) {
  console.error("❌ FAIL: Sentence boundary splitting");
  failed++;
}

try {
  const split_res = markdownToPlurk("abcdefghijkl", 10);
  assert.deepStrictEqual(split_res, ["abcdefghij", "kl"]);
  console.log("✅ PASS: Hard length character splitting");
} catch (err) {
  console.error("❌ FAIL: Hard length character splitting");
  failed++;
}

if (failed > 0) {
  process.exit(1);
} else {
  console.log('\nAll tests passed successfully!');
}
