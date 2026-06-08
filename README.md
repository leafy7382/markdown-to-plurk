# Markdown to Plurk Converter & Posting Tool

A robust converter and publishing toolkit to parse Markdown formatting into Plurk's styling markup, split long texts into 360-character posts, and publish them directly to Plurk timelines or threads.

Available in both **Python** (dependency-free CLI and OAuth client) and **JavaScript** (library and browser bookmarklet).

---

## Features

- **Markdown formatting mapping**:
  - `**bold**` / `__bold__` $\rightarrow$ `**bold**`
  - `*italic*` / `_italic_` $\rightarrow$ `*italic*`
  - `~~strikethrough~~` $\rightarrow$ `--strikethrough--`
  - `<u>underline</u>` $\rightarrow$ `__underline__`
  - `[link text](url)` $\rightarrow$ `url (link text)`
- **List Layout Normalization**: Normalizes Markdown lists (`*`, `-`, `+`, `•`, `1.`) to Plurk-friendly layouts using full-width space paddings (`　`) and sub-level arrows (`↳`) to represent nesting hierarchy neatly.
- **Inline Bullet Splitting**: Automatically splits inline bullet points (`•`) following numbered headings onto new lines.
- **YouTube Link Reordering**: Moves a YouTube link at the end of the text to the beginning of the first Plurk post, prompting Plurk to generate the video/link card preview.
- **YouTube Timestamp Linking**: Automatically translates bracketed timestamps (e.g. `[00:16]` or `[01:02:03]`) into clickable YouTube time-coded URLs.
- **Character Splitting / Chunking**: Automatically splits long texts into threads of at most 360 characters. It prioritizing splitting at line breaks and sentence punctuation (`。`, `！`, `？`, `；`) to keep sentences readable, falling back to exact character splitting if necessary.
- **Threaded Replies**: Posts the first chunk as a new Plurk, and then chains all subsequent chunks as threaded replies to it.
- **Reply Mode**: Allows posting the entire content as threaded replies to a pre-existing Plurk thread ID using the `--reply-to` flag.

---

## Directory Structure

```
markdown-to-plurk/
├── README.md                 # Project documentation
├── converter.py              # Core Python conversion engine
├── test_converter.py         # Python test suite
├── plurk_api.py              # Pure Python OAuth 1.0a Plurk API client
├── auth_helper.py            # CLI OAuth login/PIN helper script
├── post_to_plurk.py          # Command line posting CLI script
├── index.js                  # Equivalent JS conversion engine
├── index.test.js             # JavaScript test suite
├── package.json              # NPM package definition
├── bookmarklet.js            # Glassmorphic browser bookmarklet script
└── bookmarklet_installer.html# Local page to drag-and-drop the bookmarklet
```

---

## Python CLI Usage

### 1. Authentication Setup
To publish to your Plurk timeline, you will need User Access Tokens. Run the terminal helper:
```bash
python3 auth_helper.py
```
This will guide you to:
1. Open a Plurk authorization page in your browser.
2. Grant access and receive a PIN.
3. Paste the PIN into the terminal.
4. Export the resulting credential environment variables.

### 2. Export Credentials
Export the credentials outputted by `auth_helper.py` in your shell:
```bash
export PLURK_APP_KEY="Vf1ZRCLEylT4"
export PLURK_APP_SECRET="your_app_secret"
export PLURK_ACCESS_TOKEN="your_access_token"
export PLURK_ACCESS_TOKEN_SECRET="your_access_token_secret"
```

### 3. Posting Markdown
You can pipe markdown directly, or pass a file path:
```bash
# Post from standard input
echo "Hello **world**! https://youtube.com/watch?v=dQw4w9WgXcQ [00:43]" | python3 post_to_plurk.py

# Post from a markdown file
python3 post_to_plurk.py notes.md
```

### 4. Appending as Replies
To post the converted output as replies to an existing Plurk (for example, Plurk url `https://www.plurk.com/p/g7o6rg`):
```bash
python3 post_to_plurk.py -r 1573295843 notes.md
```

---

## Browser Bookmarklet

The browser bookmarklet runs inside your browser and bypasses CORS limits by running on the Plurk origin.

### Installation
1. Open [bookmarklet_installer.html](file:///Users/leafy/Projects/markdown-to-plurk/bookmarklet_installer.html) in your browser.
2. Drag the **"Drag me to your Bookmarks Bar"** link into your browser bookmarks bar (or copy the javascript snippet to create a bookmark manually).

### Usage
1. Navigate to [plurk.com](https://www.plurk.com/).
2. Click the bookmarklet in your bookmarks bar.
3. Enter your OAuth credentials in the **API Key Settings** panel (saved locally in browser `localStorage`).
4. Paste your Markdown text, select the mode (New Plurk vs. Reply to existing Plurk ID/URL), and click **Convert & Post**.

---

## Testing

To run the Python unit tests and verify the conversion rules:
```bash
python3 test_converter.py
```
