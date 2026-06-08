import re
from typing import Union, List

def extract_and_move_youtube_link(text: str) -> str:
    """
    If there is a YouTube link in the last 5 lines of the text,
    moves that entire line to the very beginning of the text.
    """
    lines = text.rstrip().split('\n')
    yt_line_idx = -1
    yt_line = ""
    
    # Search from the bottom for a YouTube link
    for idx in range(len(lines) - 1, -1, -1):
        line = lines[idx]
        match = re.search(r'(https?://(?:www\.)?(?:youtube\.com|youtu\.be)/[^\s]+)', line)
        if match:
            yt_line_idx = idx
            yt_line = line
            break
            
    if yt_line_idx != -1:
        # Check if it's near the end (within last 5 lines)
        if len(lines) - yt_line_idx <= 5:
            lines.pop(yt_line_idx)
            text_without_yt = '\n'.join(lines)
            return yt_line + "\n" + text_without_yt
            
    return text

def link_youtube_timestamps(text: str) -> str:
    """
    If a YouTube video link is present in the text, converts bracketed
    timestamps (like [00:16] or [01:22:45]) to clickable Plurk links with YouTube timecodes.
    """
    yt_match = re.search(r'(https?://(?:www\.)?(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([a-zA-Z0-9_-]+))', text)
    if not yt_match:
        return text
    
    base_url = yt_match.group(1)
    
    def replace_timestamp(match):
        time_str = match.group(1)
        parts = list(map(int, time_str.split(':')))
        time_param = ""
        if len(parts) == 3:
            h, m, s = parts
            if h > 0:
                time_param += f"{h}h"
            if m > 0 or h > 0:
                time_param += f"{m}m"
            time_param += f"{s}s"
        elif len(parts) == 2:
            m, s = parts
            if m > 0:
                time_param += f"{m}m"
            time_param += f"{s}s"
        else:
            return match.group(0)
            
        separator = "&" if "?" in base_url else "?"
        link = f"{base_url}{separator}t={time_param}"
        return f"{link} ([{time_str}])"

    # Matches bracketed timestamps: [HH:MM:SS] or [MM:SS]
    return re.sub(r'\[(\d{1,2}(?::\d{2}){1,2})\]', replace_timestamp, text)

def format_inline_bullets(text: str) -> str:
    """
    Splits inline bullets (•) that follow list items onto new lines.
    For example: "1. Item: • Bullet" -> "1. Item:\n• Bullet"
    """
    lines = text.split('\n')
    formatted_lines = []
    for line in lines:
        if re.match(r'^([ \t]*)([*+-•]|\d+\.)', line):
            # Replace inline bullet patterns like " • " with a newline
            line = re.sub(r'(\S.*?)\s*(•)\s+', r'\1\n\2 ', line)
        formatted_lines.append(line)
    return '\n'.join(formatted_lines)

def format_plurk_lists(text: str) -> str:
    """
    Formats Markdown lists (bullets and numbered) to Plurk-friendly layouts.
    Uses full-width spaces (　) and sub-level arrows (↳) to represent indentation.
    """
    lines = text.split('\n')
    formatted_lines = []
    for line in lines:
        # Match indentation, bullet/numbering, and content
        match = re.match(r'^([ \t]*)([*+-•]|\d+\.)\s+(.*)$', line)
        if match:
            indent, bullet, content = match.groups()
            tabs = indent.count('\t')
            spaces = indent.count(' ')
            level = tabs + (spaces // 2)
            
            if level == 0:
                if bullet in ('*', '-', '+', '•'):
                    # Add a full-width space padding in front of Level 0 bullets
                    formatted_lines.append(f"　• {content}")
                else:
                    formatted_lines.append(f"{bullet} {content}")
            else:
                # Add full-width space padding + level indentations for nested items
                full_width_spaces = "　" * (level + 1)
                if bullet in ('*', '-', '+', '•'):
                    formatted_lines.append(f"{full_width_spaces}↳ {content}")
                else:
                    formatted_lines.append(f"{full_width_spaces}↳ {bullet} {content}")
        else:
            formatted_lines.append(line)
    return '\n'.join(formatted_lines)

def split_plurk_posts(text: str, limit: int = 360) -> List[str]:
    """
    Splits text into chunks of at most `limit` characters.
    Groups the text by blocks separated by blank lines (e.g. numbered sections),
    keeping sections intact in a single post if they fit, and inserts a newline between them.
    """
    # Split the text into logical blocks by blank lines
    raw_blocks = re.split(r'\n\s*\n', text)
    blocks = [b.strip() for b in raw_blocks if b.strip()]
    
    posts = []
    current_post = ""
    
    def split_large_block(block_text: str, limit: int) -> List[str]:
        # Helper to split a single large block using the line/sentence/character logic
        block_posts = []
        current_bp = ""
        lines = block_text.split('\n')
        for i, line in enumerate(lines):
            line_to_add = line + ('\n' if i < len(lines) - 1 else '')
            if len(current_bp) + len(line_to_add) <= limit:
                current_bp += line_to_add
            else:
                if current_bp:
                    block_posts.append(current_bp.rstrip('\n'))
                    current_bp = ""
                
                if len(line) > limit:
                    # Split line into sentences
                    sentences = re.split(r'([。！？；])', line)
                    reconstructed = []
                    temp = ""
                    for part in sentences:
                        if part in ('。', '！', '？', '；'):
                            reconstructed.append(temp + part)
                            temp = ""
                        else:
                            if temp:
                                reconstructed.append(temp)
                            temp = part
                    if temp:
                        reconstructed.append(temp)
                        
                    for s in reconstructed:
                        if len(current_bp) + len(s) <= limit:
                            current_bp += s
                        else:
                            if current_bp:
                                block_posts.append(current_bp.rstrip('\n'))
                                current_bp = ""
                            
                            if len(s) > limit:
                                for j in range(0, len(s), limit):
                                    chunk = s[j:j+limit]
                                    if len(current_bp) + len(chunk) <= limit:
                                        current_bp += chunk
                                    else:
                                        if current_bp:
                                            block_posts.append(current_bp.rstrip('\n'))
                                        current_bp = chunk
                            else:
                                current_bp = s
                    if i < len(lines) - 1:
                        current_bp += '\n'
                else:
                    current_bp = line_to_add
        if current_bp:
            block_posts.append(current_bp.rstrip('\n'))
        return block_posts

    for block in blocks:
        if not current_post:
            if len(block) <= limit:
                current_post = block
            else:
                # Block is too large, split it
                sub_posts = split_large_block(block, limit)
                if sub_posts:
                    posts.extend(sub_posts[:-1])
                    current_post = sub_posts[-1]
        else:
            # Check if block fits in the current post with a blank line separator
            if len(current_post) + 2 + len(block) <= limit:
                current_post += "\n\n" + block
            else:
                # Does not fit, save current post and start a new one
                posts.append(current_post)
                if len(block) <= limit:
                    current_post = block
                else:
                    sub_posts = split_large_block(block, limit)
                    if sub_posts:
                        posts.extend(sub_posts[:-1])
                        current_post = sub_posts[-1]
                        
    if current_post:
        posts.append(current_post)
        
    return posts

def markdown_to_plurk(md: str, split_limit: int = None) -> Union[str, List[str]]:
    """
    Converts Markdown text to Plurk styling markup.
    Preserves inline code and code blocks from being formatted.
    
    If split_limit is specified, returns a list of strings chunked to that character limit.
    """
    if not isinstance(md, str):
        if split_limit is not None:
            return []
        return ""

    result = md
    
    # Move YouTube link to the top if it exists at the end
    result = extract_and_move_youtube_link(result)
    
    # Convert timestamps to YouTube time-coded links if a YouTube link exists
    result = link_youtube_timestamps(result)
    
    placeholders = []

    def save_placeholder(match):
        placeholder = f"\x00CODEBLOCK{len(placeholders)}\x00"
        placeholders.append(match.group(0))
        return placeholder

    # 1. Temporarily extract/hide multiline code blocks
    result = re.sub(r'```.*?```', save_placeholder, result, flags=re.DOTALL)

    # 2. Temporarily extract/hide inline code
    result = re.sub(r'`[^`\n]+`', save_placeholder, result)

    # 3. Split inline bullets that immediately follow numbered items
    result = format_inline_bullets(result)

    # 4. Format lists to Plurk-friendly representation
    result = format_plurk_lists(result)

    # Insert blank line before any numbered section starting with "1. ", "2. ", etc.
    lines = result.split('\n')
    formatted_lines = []
    for i, line in enumerate(lines):
        if re.match(r'^\d+\.\s', line):
            if i > 0 and formatted_lines and formatted_lines[-1].strip() != "":
                formatted_lines.append("")
        formatted_lines.append(line)
    result = '\n'.join(formatted_lines)

    # 5. Convert Markdown links [text](url) -> url (text)
    result = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'\2 (\1)', result)

    # Convert single asterisk inline/list headers to bold (e.g. "* label:" -> "**label**:")
    result = re.sub(r'(\s|^)\*\s+([^：:\n]+)(?=：|:)', r'\1**\2**', result)

    # 6. Convert Markdown bold with __bold__ -> **bold** (to free up __ for underlines)
    result = re.sub(r'__(.*?)__', r'**\1**', result)

    # 7. Convert Underline <u>text</u> -> __text__
    result = re.sub(r'<u>(.*?)</u>', r'__\1__', result, flags=re.IGNORECASE)

    # 8. Convert Markdown italic with _italic_ -> *italic*
    result = re.sub(r'(?<!_)_([^_]+)_(?!_)', r'*\1*', result)

    # 9. Convert Markdown strikethrough ~~text~~ -> --text--
    result = re.sub(r'~~(.*?)~~', r'--\1--', result)

    # 10. Restore the code blocks and inline code
    for i, code_val in enumerate(placeholders):
        result = result.replace(f"\x00CODEBLOCK{i}\x00", code_val)

    if split_limit is not None:
        return split_plurk_posts(result, limit=split_limit)

    return result
