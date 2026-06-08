function extractAndMoveYoutubeLink(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let ytLineIdx = -1;
  let ytLine = "";

  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (/(https?:\/\/(?:www\.)?(?:youtube\.com\/[^\s]+|youtu\.be\/[^\s]+))/.test(line)) {
      ytLineIdx = i;
      ytLine = line;
      break;
    }
  }

  if (ytLineIdx !== -1) {
    if (lines.length - ytLineIdx <= 5) {
      lines.splice(ytLineIdx, 1);
      const textWithoutYt = lines.join('\n');
      return ytLine + '\n' + textWithoutYt;
    }
  }

  return text;
}

function linkYoutubeTimestamps(text) {
  const ytMatch = text.match(/(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+))/);
  if (!ytMatch) {
    return text;
  }

  const baseUrl = ytMatch[1];

  return text.replace(/\[(\d{1,2}(?::\d{2}){1,2})\]/g, (match, timeStr) => {
    const parts = timeStr.split(':').map(Number);
    let timeParam = "";
    if (parts.length === 3) {
      const h = parts[0];
      const m = parts[1];
      const s = parts[2];
      if (h > 0) timeParam += `${h}h`;
      if (m > 0 || h > 0) timeParam += `${m}m`;
      timeParam += `${s}s`;
    } else if (parts.length === 2) {
      const m = parts[0];
      const s = parts[1];
      if (m > 0) timeParam += `${m}m`;
      timeParam += `${s}s`;
    } else {
      return match;
    }

    const separator = baseUrl.includes('?') ? '&' : '?';
    const link = `${baseUrl}${separator}t=${timeParam}`;
    return `${link} ([${timeStr}])`;
  });
}

function formatInlineBullets(text) {
  const lines = text.split('\n');
  const formattedLines = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (/^([ \t]*)([*+-•]|\d+\.)/.test(line)) {
      // Replace inline bullet patterns like " • " with a newline and bullet
      line = line.replace(/(\S.*?)\s*(•)\s+/g, '$1\n$2 ');
    }
    formattedLines.push(line);
  }

  return formattedLines.join('\n');
}

function formatPlurkLists(text) {
  const lines = text.split('\n');
  const formattedLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(/^([ \t]*)([*+-•]|\d+\.)\s+(.*)$/);
    if (match) {
      const indent = match[1];
      const bullet = match[2];
      const content = match[3];

      const tabs = (indent.match(/\t/g) || []).length;
      const spaces = (indent.match(/ /g) || []).length;
      const level = tabs + Math.floor(spaces / 2);

      if (level === 0) {
        if (bullet === '*' || bullet === '-' || bullet === '+' || bullet === '•') {
          // Add a full-width space padding in front of Level 0 bullets
          formattedLines.push(`　• ${content}`);
        } else {
          formattedLines.push(`${bullet} ${content}`);
        }
      } else {
        // Add full-width space padding + level indentations for nested items
        const fullWidthSpaces = '　'.repeat(level + 1);
        if (bullet === '*' || bullet === '-' || bullet === '+' || bullet === '•') {
          formattedLines.push(`${fullWidthSpaces}↳ ${content}`);
        } else {
          formattedLines.push(`${fullWidthSpaces}↳ ${bullet} ${content}`);
        }
      }
    } else {
      formattedLines.push(line);
    }
  }

  return formattedLines.join('\n');
}

function splitPlurkPosts(text, limit = 360) {
  const rawBlocks = text.split(/\n\s*\n/);
  const blocks = [];
  for (let i = 0; i < rawBlocks.length; i++) {
    const b = rawBlocks[i].trim();
    if (b) blocks.push(b);
  }

  const posts = [];
  let currentPost = "";

  function splitLargeBlock(blockText, limit) {
    const blockPosts = [];
    let currentBp = "";
    const lines = blockText.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineToAdd = line + (i < lines.length - 1 ? '\n' : '');
      if (currentBp.length + lineToAdd.length <= limit) {
        currentBp += lineToAdd;
      } else {
        if (currentBp) {
          blockPosts.push(currentBp.replace(/\n$/, ''));
          currentBp = "";
        }

        if (line.length > limit) {
          const sentences = line.split(/([。！？；])/);
          const reconstructed = [];
          let temp = "";
          for (let k = 0; k < sentences.length; k++) {
            const part = sentences[k];
            if (part === '。' || part === '！' || part === '？' || part === '；') {
              reconstructed.push(temp + part);
              temp = "";
            } else {
              if (temp) reconstructed.push(temp);
              temp = part;
            }
          }
          if (temp) reconstructed.push(temp);

          for (let k = 0; k < reconstructed.length; k++) {
            const s = reconstructed[k];
            if (currentBp.length + s.length <= limit) {
              currentBp += s;
            } else {
              if (currentBp) {
                blockPosts.push(currentBp.replace(/\n$/, ''));
                currentBp = "";
              }

              if (s.length > limit) {
                for (let j = 0; j < s.length; j += limit) {
                  const chunk = s.substring(j, j + limit);
                  if (currentBp.length + chunk.length <= limit) {
                    currentBp += chunk;
                  } else {
                    if (currentBp) blockPosts.push(currentBp.replace(/\n$/, ''));
                    currentBp = chunk;
                  }
                }
              } else {
                currentBp = s;
              }
            }
          }
          if (i < lines.length - 1) currentBp += '\n';
        } else {
          currentBp = lineToAdd;
        }
      }
    }
    if (currentBp) {
      blockPosts.push(currentBp.replace(/\n$/, ''));
    }
    return blockPosts;
  }

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (!currentPost) {
      if (block.length <= limit) {
        currentPost = block;
      } else {
        const subPosts = splitLargeBlock(block, limit);
        if (subPosts.length > 0) {
          for (let k = 0; k < subPosts.length - 1; k++) {
            posts.push(subPosts[k]);
          }
          currentPost = subPosts[subPosts.length - 1];
        }
      }
    } else {
      if (currentPost.length + 2 + block.length <= limit) {
        currentPost += "\n\n" + block;
      } else {
        posts.push(currentPost);
        if (block.length <= limit) {
          currentPost = block;
        } else {
          const subPosts = splitLargeBlock(block, limit);
          if (subPosts.length > 0) {
            for (let k = 0; k < subPosts.length - 1; k++) {
              posts.push(subPosts[k]);
            }
            currentPost = subPosts[subPosts.length - 1];
          }
        }
      }
    }
  }

  if (currentPost) {
    posts.push(currentPost);
  }

  return posts;
}

/**
 * Converts Markdown text to Plurk styling markup.
 * 
 * Rules:
 * 1. Bold: Markdown **text** or __text__ -> Plurk **text**
 * 2. Italic: Markdown *text* or _text_ -> Plurk *text*
 * 3. Strikethrough: Markdown ~~text~~ -> Plurk --text--
 * 4. Underline: Markdown <u>text</u> -> Plurk __text__
 * 5. Code: Markdown `text` -> Plurk `text` (kept as is)
 * 6. Links: Markdown [text](url) -> Plurk url (text)
 * 
 * If splitLimit is specified, returns an array of strings chunked to that character limit.
 * 
 * @param {string} md - The markdown string to convert.
 * @param {number} [splitLimit] - Character limit for splitting output.
 * @returns {string|string[]} The Plurk markup string or array of strings.
 */
function markdownToPlurk(md, splitLimit = null) {
  if (typeof md !== 'string') {
    return splitLimit !== null ? [] : '';
  }

  let result = md;

  // Move YouTube link to the top if it exists at the end
  result = extractAndMoveYoutubeLink(result);

  // Convert timestamps to YouTube time-coded links if a YouTube link exists
  result = linkYoutubeTimestamps(result);

  const placeholders = [];

  function savePlaceholder(match) {
    const placeholder = `\x00CODEBLOCK${placeholders.length}\x00`;
    placeholders.push(match);
    return placeholder;
  }

  // 1. Temporarily extract/hide multiline code blocks
  result = result.replace(/```[\s\S]*?```/g, savePlaceholder);

  // 2. Temporarily extract/hide inline code
  result = result.replace(/`[^`\n]+`/g, savePlaceholder);

  // 3. Split inline bullets that immediately follow numbered items
  result = formatInlineBullets(result);

  // 4. Format lists to Plurk-friendly representation
  result = formatPlurkLists(result);

  // Insert blank line before any numbered section starting with "1. ", "2. ", etc.
  const lines = result.split('\n');
  const formattedLines = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\d+\.\s/.test(line)) {
      if (i > 0 && formattedLines.length > 0 && formattedLines[formattedLines.length - 1].trim() !== "") {
        formattedLines.push("");
      }
    }
    formattedLines.push(line);
  }
  result = formattedLines.join('\n');

  // 5. Convert Markdown links [text](url) -> url (text)
  result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$2 ($1)');

  // Convert single asterisk inline/list headers to bold (e.g. "* label:" -> "**label**:")
  result = result.replace(/(\s|^)\*\s+([^：:\n]+)(?=：|:)/g, '$1**$2**');

  // 6. Convert Markdown bold with __bold__ -> **bold** (to free up __ for underlines)
  result = result.replace(/__(.*?)__/g, '**$1**');

  // 7. Convert Underline <u>text</u> -> __text__
  result = result.replace(/<u>(.*?)<\/u>/gi, '__$1__');

  // 8. Convert Markdown italic with _italic_ -> *italic*
  result = result.replace(/(?<!_)_([^_]+)_(?!_)/g, '*$1*');

  // 9. Convert Markdown strikethrough ~~text~~ -> --text--
  result = result.replace(/~~(.*?)~~/g, '--$1--');

  // 10. Restore the code blocks and inline code
  for (let i = 0; i < placeholders.length; i++) {
    result = result.replace(`\x00CODEBLOCK${i}\x00`, placeholders[i]);
  }

  if (splitLimit !== null) {
    return splitPlurkPosts(result, splitLimit);
  }

  return result;
}

module.exports = { markdownToPlurk };
