import { Jimp, HorizontalAlign, measureText, measureTextHeight, cssColorToHex } from "jimp";

////////////////////////////////////////////////////////////////////////////////

export const ALIGNMENT = {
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

function getOffset(rotation, alignment) {
  // We offset by 20px in both directions to account for large characters (will break with non-orthogonal rotations)
  if (alignment == "r") {
    return rotation == ROT.R90  ? [ 20,-20,-20,-20]
         : rotation == ROT.R180 ? [-20, 20,-20, 20]
         : rotation == ROT.R270 ? [-20, 20,-20,-20]
         :                        [-20, 20, 20,-20];
  }
  if (alignment == "c") {
    return rotation == ROT.R90  ? [0,-20, 0,-20]
         : rotation == ROT.R180 ? [0, 20, 0, 20]
         : rotation == ROT.R270 ? [0, 20, 0,-20]
         :                        [0, 20, 0,-20];
  }
  return rotation == ROT.R90  ? [20,-20,-20,-20]
       : rotation == ROT.R180 ? [20, 20, 20, 20]
       : rotation == ROT.R270 ? [20, 20, 20,-20]
       :                        [20, 20,-20,-20];
}

////////////////////////////////////////////////////////////////////////////////

export function renderText(frame, pos, font, size, color, text, rotation=ROT.R0, alignment="l", maxWidth=null, lineHeight=null) {
  if (!text) {
    return [frame, 0, 0];
  }
  text = text.toString();
  rotation = rotation ? rotation : ROT.R0;
  let rotated = ![ROT.R0, ROT.R180].includes(rotation);
  // Precalculate the size of the rendered text
  let options = { size: size };
  if (lineHeight) { options.lineHeight = lineHeight };
  let w = measureText(font, text, options);
  let h = measureTextHeight(font, text, maxWidth, options);
  // Calculate offset
  let offset = getOffset(rotation, alignment);
  // Render text
  let textFrame = new Jimp({ width: rotated ? frame.height : frame.width, height: rotated ? frame.width : frame.height, color: 0x0 });
  let params = {
    font: font,
    size: size,
    x: rotated ? offset[1] : offset[0],
    y: rotated ? offset[0] : offset[1],
    text: { text: text, alignmentX: ALIGNMENT[alignment] },
    maxWidth: textFrame.width,
    maxHeight: textFrame.height
  };
  if (maxWidth) { params.maxWidth = maxWidth; }
  if (lineHeight) { params.lineHeight = lineHeight; }
  textFrame.print(params);
  textFrame.color([{ apply: 'xor', params: [color] }]);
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

export function renderTextBox(frame, pos, width, lineHeight, fonts, size, color, text, rotation=ROT.R0) {
  let textFrame = new Jimp({ width: frame.width, height: frame.height, color: 0x0 });
  // Calculate offset
  // We offset by 20px in both directions to account for large characters (will break with non-orthogonal rotations)
  let offset = rotation == ROT.R90 ? [-20,20,-20,-20]
             : rotation == ROT.R180 ? [-20,-20,20,20]
             : rotation == ROT.R270 ? [20,-20,20,20]
             : [20,20,-20,-20];
  // Parse input
  let tokens = tokenise(text);
  // logTokens(tokens);
  let state = tokens.reduce(
    function(state, token) { return token.parse(state); },
    newState(textFrame, [...offset], [...offset], width, lineHeight, fonts, size, color)
  );
  if (rotation) {
    textFrame.rotate(rotation);
  }
  // Render text
  frame.blit({ src: textFrame, x: pos[0]+offset[2], y: pos[1]+offset[3] });
  return [frame, width, state.pos[1]]
}

////////////////////////////////////////////////////////////////////////////////

const WHITESPACE = [" ", "\t", "\n"];
const ICON = {
  credit: "",
  c: "",
  click: "",
  recurring: "",
  mu: "",
  interrupt: "",
  subroutine: "",
  sub: "",
  trash: "",
  link: "",
  points: "",
  point: "",
  hb: "",
  jinteki: "",
  nbn: "",
  weyland: "",
  anarch: "",
  criminal: "",
  shaper: "",
  unique: "◆",
}
const RAW_ICON = {
  "→": "",
  "->": "",
  "=>": "",
}

////////////////////////////////////////////////////////////////////////////////

function tokenise(raw) {
  Object.keys(RAW_ICON).forEach((icon) => {
    raw = raw.replace(icon, RAW_ICON[icon]);
  });
  let tokens = [];
  let str = "";
  let escaped = false;
  let unescape;
  for (let i = 0; i < raw.length;) {
    let nextTokens;
    unescape = true;
    if (escaped) {
      str += raw[i];
      i++;
    } else {
      let matches = raw.slice(i,raw.length).match(/^(\n*)({[^}]*}|\[[^\]]*\]|<[^>]*>)(\n*)/i);
      if (matches && matches[2].length > 2) {
        let content = matches[2].slice(1, matches[2].length - 1).trim().toLowerCase();
        if (content == "b") {
          nextTokens = [new TokenBold()];
        } else if (content == "i") {
          nextTokens = [new TokenItalic()];
        } else if (content == "u") {
          nextTokens = [new TokenUnderline()];
        } else {
          let assign = content.match(/^([a-z]+) *= *(.+)$/);
          if (assign) {
            assign[2] = assign[2][0] == `"` && assign[2][assign[2].length-1] == `"` || assign[2][0] == `'` && assign[2][assign[2].length-1] == `'`
              ? assign[2].slice(1, assign[2].length - 1).trim() : assign[2].trim();
            if (["s", "size", "fontsize"].includes(assign[1])) {
              nextTokens = [new TokenFontSize(assign[2])];
            } else if (["h", "lh", "lineheight"].includes(assign[1])) {
              nextTokens = [new TokenLineHeight(assign[2])];
            } else if (["v", "vspace"].includes(assign[1])) {
              nextTokens = [new TokenVSpace(assign[2])];
              matches[1] = "";
              matches[3] = "";
            } else if (["c", "color", "colour"].includes(assign[1])) {
              nextTokens = [new TokenColor(assign[2])];
            }
          }
        }
        if (nextTokens) {
          nextTokens = [...matches[1]].map(_ => new TokenNewLine()).concat(nextTokens).concat([...matches[3]].map(_ => new TokenNewLine()));
        } else if (ICON[content]) {
          nextTokens = [...matches[1]].map(_ => new TokenNewLine()).concat([new TokenContent(ICON[content])]).concat([...matches[3]].map(_ => new TokenNewLine()));
        } else {
          str += matches[0];
        }
        i += matches[0].length;
      } else if (raw[i] == "\n") {
        nextTokens = [new TokenNewLine()];
        i++;
      } else if (WHITESPACE.includes(raw[i])) {
        nextTokens = [new TokenContent(raw[i])];
        i++;
      } else if (raw[i] == "\\") {
        escaped = true;
        unescape = false;
        i++;
      } else if (raw.slice(i,2) == "\\n") {
        nextTokens = [new TokenNewLine()];
        i += 2;
      } else if (["\\b", "**"].includes(raw.slice(i,i+2))) {
        nextTokens = [new TokenBold()];
        i += 2;
      } else if (["\\u", "__"].includes(raw.slice(i,i+2))) {
        nextTokens = [new TokenUnderline()];
        i += 2;
      } else if (["\\i"].includes(raw.slice(i,i+2))) {
        nextTokens = [new TokenItalic()];
        i += 2;
      } else if (["*", "_"].includes(raw.slice(i,i+1))) {
        nextTokens = [new TokenItalic()];
        i++;
      } else {
        str += raw[i];
        i++;
      }
    }
    escaped = unescape ? false : escaped;
    if (str.length > 0 && (nextTokens || i >= raw.length)) {
      tokens.push(new TokenContent(str));
      str = "";
    }
    if (nextTokens) {
      tokens = tokens.concat(nextTokens);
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

function newState(frame, startPos, pos, width, lineHeight, fonts, size, color) {
  return {
    bold: false,
    italic: false,
    underline: false,
    frame: frame,
    startPos: startPos,
    pos: pos,
    width: width,
    lineHeight: lineHeight,
    defaultLineHeight: lineHeight,
    fonts: fonts,
    size: size,
    defaultSize: size,
    color: color,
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
      color: state.color,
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
class TokenUnderline extends Token {
  parse(state) {
    state.underline = !state.underline;
    return state;
  }
  toString() {
    return `<u>`;
  }
}
class TokenNumber extends Token {
  constructor(value) {
    super();
    this.value = parseInt(value);
    this.value = isNaN(this.value) ? null : this.value;
  }
}
class TokenString extends Token {
  constructor(value) {
    super();
    this.value = value.toString();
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
class TokenLineHeight extends TokenNumber {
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
class TokenColor extends TokenString {
  parse(state) {
    let match = this.value.match(/^#([a-z0-9]{3,4}|[a-z0-9]{6}|[a-z0-9]{8})$/i)
    let color = match ? this.value : cssColorToHex(this.value);
    state.color = color ? color : "black";
    return state;
  }
  toString() {
    return `<color=${this.value}>`;
  }
}
