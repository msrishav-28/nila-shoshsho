const SENTENCE_END = /[.!?।॥:;,]$/;
const SPEECH_LIMIT = 2400;

export function speechParts(answer) {
  const parts = [];
  let text = cleanSpeechText(answer);
  while (text.length > SPEECH_LIMIT) {
    const preview = text.slice(0, SPEECH_LIMIT);
    const sentences = [...preview.matchAll(/[.!?।॥](?= )/g)];
    const sentenceEnd = sentences.at(-1)?.index + 1 || 0;
    const wordEnd = text.lastIndexOf(' ', SPEECH_LIMIT);
    let end =
      sentenceEnd >= SPEECH_LIMIT / 2
        ? sentenceEnd
        : wordEnd > 0
        ? wordEnd
        : SPEECH_LIMIT;
    if (/[\uD800-\uDBFF]/.test(text[end - 1])) {
      end -= 1;
    }
    parts.push(text.slice(0, end));
    text = text.slice(end).trimStart();
  }
  if (text) {
    parts.push(text);
  }
  return parts;
}

/**
 * Strip Markdown syntax and decorative symbols so TTS reads natural speech
 * while preserving normal sentence punctuation, decimal numbers, and Indian scripts.
 */
export function cleanSpeechText(input) {
  if (typeof input !== 'string' || !input.trim()) {
    return '';
  }

  let text = input.replace(/\r\n?/g, '\n');

  // Remove fenced code block delimiters while keeping inner text.
  text = text.replace(/```[^\n]*\n?/g, '');
  // Unwrap inline code.
  text = text.replace(/`([^`]*)`/g, '$1');
  // Markdown images -> alt text; Markdown links -> label.
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  // Remove bare URLs.
  text = text.replace(/https?:\/\/\S+/gi, '');

  const lines = text.split('\n');
  const cleanedLines = [];

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) {
      continue;
    }
    // Skip horizontal rules or symbol-only lines.
    if (/^[-_=*~.,|#\s]+$/.test(line)) {
      continue;
    }

    // Strip heading, blockquote, and bullet prefixes.
    line = line.replace(/^#{1,6}\s+/, '');
    line = line.replace(/^>\s*/, '');
    line = line.replace(/^[-*+•◦▪▸‣→➜➤➢]+\s+/, '');
    line = line.replace(/^(\d+)[.)]\s+/, '$1. ');

    // Replace inline arrows and bullet symbols with natural pauses.
    line = line.replace(
      /\s*(?:<->|<-->|-->|->|==>|<--|=?>|<-|→|⇒|←|➜|•|◦|▪)\s*/g,
      ', ',
    );

    // Remove emphasis/strikethrough/table/code symbols.
    line = line.replace(/\*\*|__|~~|[*~`|#^]/g, '');
    // Replace underscores between word characters with spaces.
    line = line.replace(/_/g, ' ');

    // Collapse repeated dashes/em-dashes/en-dashes into a comma pause.
    line = line.replace(/\s*(?:-{2,}|—+|–+)\s*/g, ', ');
    // Collapse ellipsis and repeated dots/commas/bangs/questions.
    line = line.replace(/…|\.{2,}/g, '.');
    line = line.replace(/,{2,}/g, ',');
    line = line.replace(/([!?]){2,}/g, '$1');
    // Remove standalone punctuation tokens surrounded by spaces.
    line = line.replace(/\s+[.,;:-]+\s+/g, ' ');
    // Collapse mixed adjacent punctuation like ",." or ".,".
    line = line.replace(/([.,!?।॥])\s*[.,;:-]+/g, '$1');
    // Clean extra spaces and leading/trailing stray commas or dashes.
    line = line
      .replace(/\s+/g, ' ')
      .replace(/^[\s,;-]+/, '')
      .trim();

    if (!line || /^[-_=*~.,|#\s]+$/.test(line)) {
      continue;
    }
    if (!SENTENCE_END.test(line)) {
      line = `${line}.`;
    }
    cleanedLines.push(line);
  }

  return cleanedLines
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?।॥])/g, '$1')
    .trim();
}
