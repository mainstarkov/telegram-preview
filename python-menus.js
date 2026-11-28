// Read only the literal subset used by aiogram inline menus.
const literal = String.raw`("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')`;
const buttonPattern = new RegExp(
  String.raw`InlineKeyboardButton\s*\(\s*(?:text\s*=\s*)?` + literal +
  String.raw`\s*,\s*(?:callback_data\s*=\s*)?` + literal, 'g'
);

function decode(value) {
  return value.slice(1,-1).replace(/\\([\\'"nrt])/g, (_,char) =>
    ({n:'\n',r:'\r',t:'\t'}[char] ?? char));
}

function markupEnd(code, open) {
  const tokens = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|#[^\n]*|[()]/g;
  tokens.lastIndex = open;
  let depth = 0;
  for (let match; (match = tokens.exec(code)); ) {
    if (match[0] === '(') depth++;
    if (match[0] === ')' && --depth === 0) return match.index;
  }
  return -1;
}

function markupButtons(code, open) {
  const end = markupEnd(code,open);
  if (end < 0) return [];
  return Array.from(code.slice(open+1,end).matchAll(buttonPattern),m=>[decode(m[1]),decode(m[2])]);
}

export function pythonMenus(files, sourceLink) {
  const screens = new Map();
  const globals = new Map();
  for (const {file,source} of files) {
    if (!file.endsWith('.py')) continue;
    for (const match of source.matchAll(/^(\w+)\s*=\s*InlineKeyboardMarkup\s*\(/gm)) {
      const name = match[1];
      const buttons = markupButtons(source,match.index+match[0].length-1);
      if (!globals.has(name)) globals.set(name,buttons);
      else globals.set(name,null); // Ambiguous names across files.
    }
  }

  for (const {file,source} of files) {
    if (!file.endsWith('.py')) continue;
    const decorators = /^([ \t]*)@[\w.]+\.(message|callback_query)\s*\(\s*(CommandStart\s*\(\s*\)|Command\s*\(\s*["']([\w]+)["']\s*\)|F\.data\s*==\s*["']([^"'\n]+)["'])\s*\)[ \t]*\r?\n[ \t]*(?:async\s+)?def\s+\w+\s*\([^\n]*\)[^\n:]*:[ \t]*\r?\n/gm;
    for (const match of source.matchAll(decorators)) {
      const target = match[2] === 'callback_query' ? match[5] && 'callback:'+match[5] :
        match[5] ? null : '/'+(match[4] ?? 'start');
      if (!target) continue;
      const after = source.slice(match.index+match[0].length);
      const indent = after.match(/^(?:[ \t]*\r?\n)*([ \t]+)\S/)?.[1];
      if (!indent) continue;
      const lines = after.split('\n');
      const end = lines.findIndex(line=>line.trim() && !line.startsWith(indent));
      const handler = lines.slice(0,end < 0 ? lines.length : end).join('\n');
      const reply = Array.from(handler.matchAll(/^([ \t]+)(?:await\s+)?[\w.]+\.(?:answer|reply|reply_text|edit_text)\s*\(/gm))
        .find(call=>call[1] === indent);
      if (!reply) continue;
      const open = reply.index+reply[0].length-1;
      const close = markupEnd(handler,open);
      if (close < 0) continue;
      const args = handler.slice(open+1,close);
      const text = args.match(new RegExp(String.raw`^\s*(?:text\s*=\s*)?`+literal+String.raw`(?=\s*(?:,|$))`));
      if (!text) continue;
      const markup = args.match(/,\s*reply_markup\s*=\s*(InlineKeyboardMarkup\s*\(|\w+(?=\s*(?:,|$)))/);
      let buttons = [];
      if (markup?.[1].startsWith('InlineKeyboardMarkup')) {
        buttons = markupButtons(args,markup.index+markup[0].length-1);
      } else if (markup) {
        const name = markup[1];
        const definition = Array.from(handler.slice(0,open).matchAll(/^([ \t]+)(\w+)\s*=\s*InlineKeyboardMarkup\s*\(/gm))
          .findLast(item=>item[1]===indent && item[2]===name);
        buttons = definition ? markupButtons(handler,definition.index+definition[0].length-1) : globals.get(name) ?? [];
      }
      // Avoid guessing which of multiple matching handlers Telegram would run.
      if (screens.has(target)) screens.set(target,null);
      else screens.set(target,{
        text:decode(text[1]), buttons:buttons.slice(0,12).map(([label,value])=>[label,'callback:'+value]),
        source:sourceLink(file,source,match.index)
      });
    }
  }
  return screens;
}
