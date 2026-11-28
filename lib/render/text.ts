export function fitText(context: CanvasRenderingContext2D, text: string, width: number) {
  if (context.measureText(text).width <= width) return text;
  const chars = Array.from(text);
  while (chars.length && context.measureText(chars.join('') + '…').width > width) chars.pop();
  return chars.join('').trimEnd() + '…';
}

export function wrapHeadline(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.trim().split(/\n+/)) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const joined = line ? line + ' ' + word : word;
      if (context.measureText(joined).width <= width) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      // 공백 없는 긴 제목도 첫 줄에서 잘리지 않도록 글자 경계에서 나눕니다.
      for (const char of word) {
        if (line && context.measureText(line + char).width > width) {
          lines.push(line);
          line = char;
        } else {
          line += char;
        }
      }
    }
    if (line) lines.push(line);
  }
  if (lines.length > 2) lines[1] = lines.slice(1).join(' ');
  return lines.slice(0,2).map(line=>fitText(context,line,width));
}
