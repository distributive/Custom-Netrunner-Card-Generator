import { Jimp, HorizontalAlign, measureText, measureTextHeight } from "jimp";

////////////////////////////////////////////////////////////////////////////////

export const ALIGNMENTS = {
  "l": HorizontalAlign.LEFT,
  "c": HorizontalAlign.CENTER,
  "r": HorizontalAlign.RIGHT,
}

export const ROT = {
  "R0": 0,
  "R90": 90,
  "R180": 180,
  "R270": 270,
}

////////////////////////////////////////////////////////////////////////////////

export function renderText(frame, pos, font, size, colour, text, rotation=ROT.R0, alignment="l", maxWidth=null, lineHeight=null) {
  text = decodeIcons(text);
  rotation = rotation ? rotation : ROT.R0;
  let rotated = ![ROT.R0, ROT.R180].includes(rotation);
  // Precalculate the size of the rendered text
  let options = { size: size };
  if (lineHeight) { options.lineHeight = lineHeight };
  let w = measureText(font, text, options);
  let h = measureTextHeight(font, text, maxWidth, options);
  // Calculate offset
  // We offset by 20px in both directions to account for large characters (will break with non-orthogonal rotations)
  let offset = rotation == ROT.R90 ? [20,-20,-20,-20]
             : rotation == ROT.R180 ? [20,20,20,20]
             : rotation == ROT.R270 ? [20,20,20,-20]
             : [20,20,-20,-20];
  // Render text
  let textFrame = new Jimp({ width: rotated ? frame.height : frame.width, height: rotated ? frame.width : frame.height, color: 0x0 });
  let params = {
    font: font,
    size: size,
    x: rotated ? offset[1] : offset[0],
    y: rotated ? offset[0] : offset[1],
    text: { text: text, alignmentX: ALIGNMENTS[alignment] },
    maxWidth: textFrame.width,
    maxHeight: textFrame.height
  };
  if (maxWidth) { params.maxWidth = maxWidth; }
  if (lineHeight) { params.lineHeight = lineHeight; }
  textFrame.print(params);
  textFrame.color([{ apply: 'xor', params: [colour] }]);
  if (rotation) {
    textFrame.rotate({ deg: rotation, mode: true });
  }
  frame.blit({
    src: textFrame,
    x: pos[0] + offset[2],
    y: pos[1] + offset[3]
  });
  // Return frame and textbox size
  return [frame, maxWidth ? Math.min(maxWidth, w) : w, h];
}

////////////////////////////////////////////////////////////////////////////////

export function renderTextBox(frame, pos, width, lineHeight, fonts, size, colour, text, rotation=ROT.R0) {
  let textFrame = new Jimp({ width: frame.width, height: frame.height, color: 0x0 });
  // Calculate offset
  // We offset by 20px in both directions to account for large characters (will break with non-orthogonal rotations)
  let offset = rotation == ROT.R90 ? [-20,20,-20,-20]
             : rotation == ROT.R180 ? [-20,-20,20,20]
             : rotation == ROT.R270 ? [20,-20,20,20]
             : [20,20,-20,-20];
  // Parse input
  let tokens = tokenise(decodeIcons(text));
  // logTokens(tokens);
  let state = tokens.reduce(
    function(state, token) { return token.parse(state); },
    newState(textFrame, [...offset], [...offset], width, lineHeight, fonts, size, colour)
  );
  if (rotation) {
    textFrame.rotate(rotation);
  }
  // Render text
  frame.blit({ src: textFrame, x: pos[0]+offset[2], y: pos[1]+offset[3] });
  return [frame, width, state.pos[1]]
}


////////////////////////////////////////////////////////////////////////////////

function decodeIcons(text) {
  return text == null ? "" : text.toString()
    .replaceAll("{credit}","")
    .replaceAll("{c}","")
    .replaceAll("{click}","")
    .replaceAll("{recurring}","")
    .replaceAll("{mu}","")
    .replaceAll("{interrupt}","")
    .replaceAll("{s}","")
    .replaceAll("{sub}","")
    .replaceAll("{subroutine}","")
    .replaceAll("{trash}","")
    .replaceAll("{link}","")
    .replaceAll("{point}","")
    .replaceAll("{points}","")
    .replaceAll("{hb}","")
    .replaceAll("{jinteki}","")
    .replaceAll("{nbn}","")
    .replaceAll("{weyland}","")
    .replaceAll("{anarch}","")
    .replaceAll("{criminal}","")
    .replaceAll("{shaper}","")
    .replaceAll("{u}","◆")
    .replaceAll("{unique}","◆")
    .replaceAll("→","")
    .replaceAll("->","")
    .replaceAll("=>","");
}

////////////////////////////////////////////////////////////////////////////////

const WHITESPACE = [" ", "\t", "\n"];

function tokenise(raw) {
  let tokens = [];
  let str = "";
  let escaped = false;
  let unescape;
  for (let i = 0; i < raw.length;) {
    let nextToken;
    unescape = true;
    if (raw[i] == "\n") {
      nextToken = new TokenNewLine();
      i++;
    } else if (WHITESPACE.includes(raw[i])) {
      nextToken = new TokenContent(raw[i]);
      i++
    } else if (raw[i] == "\\" && !escaped) {
      escaped = true;
      unescape = false;
    } else if (raw.slice(i,2) == "\\n") {
      nextToken = new TokenNewLine();
      i += 2;
    } else if (["\\b", "**"].includes(raw.slice(i,i+2))) {
      nextToken = new TokenBold();
      i += 2;
    } else if (["{b}"].includes(raw.slice(i,i+3))) {
      nextToken = new TokenBold();
      i += 3;
    } else if (["*", "_"].includes(raw.slice(i,i+1))) {
      nextToken = new TokenItalic();
      i++;
    } else if (["\\i"].includes(raw.slice(i,i+2))) {
      nextToken = new TokenItalic();
      i += 2;
    } else if (["{i}"].includes(raw.slice(i,i+3))) {
      nextToken = new TokenItalic();
      i += 3;
    } else {
      let matches = raw.slice(i,raw.length).match(/^{(size|s)=([^}]*)}/i);
      if (matches) {
        nextToken = new TokenFontSize(matches[2]);
        i += matches[0].length;
      }
      if (!matches) {
        matches = raw.slice(i,raw.length).match(/^{(lineheight|lh|h)=([^}]*)}/i);
        if (matches) {
          nextToken = new TokenLineSpacing(matches[2]);
          i += matches[0].length;
        }
      }
      if (!matches) {
        matches = raw.slice(i,raw.length).match(/^{(vspace|v)=([^}]*)}/i);
        if (matches) {
          nextToken = new TokenVSpace(matches[2]);
          i += matches[0].length;
        }
      }
      if (!matches) {
        str += raw[i];
        i++;
      }
    }
    escaped = unescape ? false : escaped;
    if (str.length > 0 && (nextToken || i >= raw.length)) {
      tokens.push(new TokenContent(str));
      str = "";
    }
    if (nextToken) {
      tokens.push(nextToken);
    }
  }
  return tokens;
}

////////////////////////////////////////////////////////////////////////////////

function logTokens(tokens) {
  console.log("[");
  tokens.forEach((token) => {
    console.log(`  ${token},`);
  });
  console.log("]");
}

////////////////////////////////////////////////////////////////////////////////

function newState(frame, startPos, pos, width, lineHeight, fonts, size, colour) {
  return {
    bold: false,
    italic: false,
    frame: frame,
    startPos: startPos,
    pos: pos,
    width: width,
    lineHeight: lineHeight,
    defaultLineHeight: lineHeight,
    fonts: fonts,
    size: size,
    defaultSize: size,
    colour: colour,
  }
}

////////////////////////////////////////////////////////////////////////////////

class Token {
  parse(state) {
   throw new Error("Method 'parse()' must be implemented and return state.");
  }
}
class TokenContent extends Token {
  constructor(content) {
    super();
    this.content = content;
  }
  parse(state) {
    // Determine if the word needs a new line
    let newPos = state.pos;
    let font = state.bold
      ? (state.italic ? state.fonts.boldItalic : state.fonts.bold)
      : (state.italic ? state.fonts.italic : state.fonts.regular);
    font = font ? font : state.fonts.regular;
    let w = measureText(font, this.content, { size: state.size });
    let endX = state.pos[0] + w;
    if (endX > state.startPos[0] + state.width) {
      state.pos = [state.startPos[0], state.pos[1] + state.lineHeight];
      if (WHITESPACE.includes(this.content)) {
        return state;
      }
    }
    // Render text
    let params = {
      font: font,
      size: state.size,
      x: state.pos[0],
      y: state.pos[1],
      text: { text: this.content, alignmentX: HorizontalAlign.LEFT },
    };
    state.frame.print(params);
    state.pos[0] += w;
    return state;
  }
  toString() {
    return `"${this.content}"`;
  }
}
class TokenNewLine extends Token {
  parse(state) {
    state.pos = [state.startPos[0], state.pos[1] += state.lineHeight];
    return state;
  }
  toString() {
    return `<newline>`;
  }
}
class TokenBold extends Token {
  parse(state) {
    state.bold = !state.bold;
    return state;
  }
  toString() {
    return `<b>`;
  }
}
class TokenItalic extends Token {
  parse(state) {
    state.italic = !state.italic;
    return state;
  }
  toString() {
    return `<i>`;
  }
}
class TokenNumber extends Token {
  constructor(value) {
    super();
    this.value = parseInt(value);
    this.value = isNaN(this.value) ? null : this.value;
  }
}
class TokenFontSize extends TokenNumber {
  parse(state) {
    state.size = this.value == null ? state.defaultSize : this.value;
    return state;
  }
  toString() {
    return `<fontsize=${this.value}>`;
  }
}
class TokenLineSpacing extends TokenNumber {
  parse(state) {
    state.lineHeight = this.value == null ? state.defaultLineHeight : this.value;
    return state;
  }
  toString() {
    return `<lineheight=${this.value}>`;
  }
}
class TokenVSpace extends TokenNumber {
  parse(state) {
    state.pos = [state.startPos[0], state.pos[1] + this.value];
    return state;
  }
  toString() {
    return `<vspace=${this.value}>`;
  }
}
