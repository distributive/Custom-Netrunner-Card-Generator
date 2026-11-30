import { Jimp, HorizontalAlign, ResizeStrategy, loadFont, measureText, measureTextHeight } from "jimp";
import { loadTTF } from "jimp/load-ttf";

////////////////////////////////////////////////////////////////////////////////

let fMinionPro;
let fMinionProItalic;
let fMonkirta;
let fKimberley;
let fKimberleyBook;

const trashCan = "generator/img/trash-cost.png";
const trashCanIce = "generator/img/trash-cost-ice.png";

const rInf1 = `generator/img/RunnerInf1.png`;
const rInf2 = `generator/img/RunnerInf2.png`;
const rInf3 = `generator/img/RunnerInf3.png`;
const rInf4 = `generator/img/RunnerInf4.png`;
const rInf5 = `generator/img/RunnerInf5.png`;
const rInf = [null,rInf1,rInf2,rInf3,rInf4,rInf5];
const cInf1 = `generator/img/CorpInf1.png`;
const cInf2 = `generator/img/CorpInf2.png`;
const cInf3 = `generator/img/CorpInf3.png`;
const cInf4 = `generator/img/CorpInf4.png`;
const cInf5 = `generator/img/CorpInf5.png`;
const cInf = [null,cInf1,cInf2,cInf3,cInf4,cInf5];
const iInf1 = `generator/img/CorpIceInf1.png`;
const iInf2 = `generator/img/CorpIceInf2.png`;
const iInf3 = `generator/img/CorpIceInf3.png`;
const iInf4 = `generator/img/CorpIceInf4.png`;
const iInf5 = `generator/img/CorpIceInf5.png`;
const iInf = [null,iInf1,iInf2,iInf3,iInf4,iInf5];

const diamond = "generator/img/unique.png"

////////////////////////////////////////////////////////////////////////////////

export async function generate(
  fileName,
  faction,
  cardType,
  cost,
  mu,
  strength,
  agendaPoints,
  advancementRequirement,
  trashCost,
  influence,
  minDeckSize,
  baseLink,
  unique,
  title,
  subtypes,
  text,
  flavourText,
  illustrator,
  artLink,
  artX,
  artY,
  artW,
  artR
) {
  let error = null;
  // Load fonts
  fMinionPro = await loadTTF("generator/font/MinionPro-NSG-Regular.ttf");
  fMinionProItalic = await loadTTF("generator/font/Minion Pro Italic.ttf");
  fMonkirta = await loadTTF("generator/font/Monkirta Pursuit NC.ttf");
  fKimberley = await loadTTF("generator/font/Kimberley Regular.otf");
  fKimberleyBook = await loadTTF("generator/font/Kimberley Book.ttf");
  // Load base image
  console.log("Generating frame...");
  const frame = await Jimp.read(`generator/img/${faction.toLowerCase()}-${cardType.toLowerCase()}.png`, {
    "image/png": { maxResolutionInMP: 100, maxMemoryUsageInMB: 64 },
    "image/jpeg": { maxResolutionInMP: 100, maxMemoryUsageInMB: 64 },
    "image/gif": { maxResolutionInMP: 100 },
    "image/tiff": { maxResolutionInMP: 100 },
    "image/bmp": { maxResolutionInMP: 100 },
  });
  let out = new Jimp({ width: frame.width, height: frame.height, color: 0x0 });
  if (artLink) {
    try {
      let art = await Jimp.read(artLink);
      // artW can be a percentage, defaults to frame width
      let newWidth = artW ? typeof artW == "number" ? artW : artW.match(/\d+/)[0] / 100 * frame.width : out.width;
      let newHeight = (newWidth * art.height) / art.width;
      art.resize({
        w: newWidth,
        h: newHeight,
        mode: ResizeStrategy.bezierInterpolation,
        premultiplyAlpha: true
      });
      art.rotate(-artR);
      let offsetX = (newWidth - art.width) / 2;
      let offsetY = (newHeight - art.height) / 2;
      out = out.blit({ src: art, x: artX + offsetX, y: artY + offsetY });
    } catch(err) {
      console.error("Failed to load art");
      console.error(err);
      error = "Could not read art file";
    }
  }
  out = out.blit({ src: frame, x: 0, y: 0 });
  // Render details
  console.log(`Rendering cost: ${cost}`);
  renderCost(out, cardType, cost);
  console.log(`Rendering MU cost: ${mu}`);
  renderMU(out, cardType, mu);
  console.log(`Rendering strength: ${strength}`);
  renderStrength(out, cardType, strength);
  console.log(`Rendering influence cost: ${influence}`);
  await renderInfluence(out, cardType, influence);
  if (trashCost != null) {
    console.log(`Rendering trash cost: ${trashCost}`);
    await renderTrashCost(out, cardType, trashCost);
  }
  console.log(`Rendering agenda stats: ${advancementRequirement}, ${agendaPoints}`);
  renderAgendaStats(out, cardType, advancementRequirement, agendaPoints);
  if (title) {
    console.log(`Rendering title: ${title}`);
    if (["runner-identity", "corp-identity"].includes(cardType)) {
      let data = title.includes(": ") ? title.split(": ") : [title, ""];
      title = data[0];
      let subtitle = data.slice(1).join(": ");
      await renderTitle(out, cardType, unique, title, subtitle);
    } else {
      await renderTitle(out, cardType, unique, title);
    }
  }
  console.log(`Rendering identity stats: ${minDeckSize}, ${influence}, ${baseLink}, ${mu}`);
  if (["runner-identity", "corp-identity"].includes(cardType)) {
    renderIdentityStats(out, cardType, minDeckSize, influence, baseLink, mu);
  }
  console.log(`Rendering typeline: ${subtypes}`);
  renderTypeLine(out, cardType, subtypes);
  console.log(`Rendering card text: ${text}, ${flavourText}`);
  renderCardText(out, cardType, text, flavourText);
  if (illustrator) {
    console.log(`Rendering illustrator: ${illustrator}`);
    renderIllustrator(out, cardType, illustrator);
  }
  // Crop
  out = out.crop({ x: 39, y: 37, w: 742, h: 1040 });
  // Save
  console.log("Saving...");
  // await out.write(`./generator/out/${fileName}.png`);
  await out.write(`./static/generated/${fileName}`);
  console.log(`Saved to ${fileName}`);
  return { fileName: fileName, error: error };
}

////////////////////////////////////////////////////////////////////////////////

function renderCost(frame, cardType, cost) {
  if (["event", "hardware", "program", "resource", "operation"].includes(cardType)) {
    let pos = cost == 1 ? [-289,56] : [-285,56];
    renderText(frame, pos, fMonkirta, 100, "white", cost, null, "c");
  } else if (["asset", "ice", "upgrade"].includes(cardType)) {
    let pos = cost == 1 ? [-290,67] : [-287,67];
    renderText(frame, pos, fMonkirta, 80, "white", cost, null, "c");
  }
  return frame;
}

function renderMU(frame, cardType, cost) {
  if (cardType == "program") {
    let pos = cost == 1 ? [-314,187] : cost == 4 ? [-313,187] : [-312,187];
    renderText(frame, pos, fMonkirta, 50, "white", cost, null, "c");
  }
  return frame;
}

function renderStrength(frame, cardType, strength) {
  strength = strength == null ? "-" : strength;
  if (cardType == "program") {
    renderText(frame, [-288,976], fMonkirta, 70, "black", strength, null, "c");
  }
  if (cardType == "ice") {
    renderText(frame, [52,585], fMonkirta, 70, "black", strength, 90, "c");
  }
  return frame;
}

async function renderTrashCost(frame, cardType, trashCost) {
  if (["asset", "operation", "upgrade"].includes(cardType)) {
    let iTrashCan = await Jimp.read(trashCan);
    frame.composite(iTrashCan, 0, 0);
    let pos = trashCost == 1 ? [310,979] : [311,979];
    renderText(frame, pos, fMonkirta, 50, "black", trashCost, null, "c");
  } else if (cardType == "ice") {
    let iTrashCan = await Jimp.read(trashCanIce);
    frame.composite(iTrashCan, 0, 0);
    let pos = trashCost == 1 ? [248,467] : [249,467];
    renderText(frame, pos, fMonkirta, 50, "black", trashCost, null, "c");
  }
  return frame;
}

function renderAgendaStats(frame, cardType, advancementRequirement, agendaPoints) {
  if (cardType == "agenda") {
    advancementRequirement = advancementRequirement ? advancementRequirement : 3;
    agendaPoints = agendaPoints ? agendaPoints : 2;
    let pos = advancementRequirement == 1 ? [296,58] : [299,58];
    renderText(frame, pos, fMonkirta, 90, "black", advancementRequirement, null, "c");
    pos = agendaPoints == 1 ? [-280,486] : [-277,486];
    renderText(frame, pos, fMonkirta, 90, "black", agendaPoints, null, "c");
  }
  return frame;
}

async function renderInfluence(frame, cardType, influence) {
  if (!influence || influence <= 0) {
    return frame;
  }
  if (["event", "hardware", "program", "resource"].includes(cardType)) {
    let iInfluence = await Jimp.read(rInf[influence]);
    frame.composite(iInfluence, 0, 0);
  } else if (["asset", "operation", "upgrade"].includes(cardType)) {
    let iInfluence = await Jimp.read(cInf[influence]);
    frame.composite(iInfluence, 0, 0);
  } else if (cardType == "ice") {
    let iInfluence = await Jimp.read(iInf[influence]);
    frame.composite(iInfluence, 0, 0);
  }
  return frame;
}

async function renderTitle(frame, cardType, unique, title, subtitle) {
  let iDiamond = unique ? await Jimp.read(diamond) : null;
  unique = ["event", "operation"].includes(cardType) ? false : unique;
  if (cardType == "runner-identity") {
    renderText(frame, [240,73], fMinionPro, 50, "black", title);
    renderText(frame, [250,136], fMinionPro, 27, "black", subtitle);
  } else if (cardType == "corp-identity") {
    renderText(frame, [250,73], fMinionPro, 50, "black", title);
    renderText(frame, [375,136], fMinionPro, 27, "black", subtitle);
  } else if (["event", "program", "operation"].includes(cardType)) {
    if (unique) {
      frame.composite(iDiamond, 200, 88);
    }
    let pos = unique ? [230,73] : [200,73];
    renderText(frame, pos, fMinionPro, 50, "black", title);
  } else if (["hardware", "resource"].includes(cardType)) {
    if (unique) {
      frame.composite(iDiamond, 245, 88);
    }
    let pos = unique ? [275,73] : [245,73];
    renderText(frame, pos, fMinionPro, 50, "black", title);
  } else if (cardType == "agenda") {
    if (unique) {
      frame.composite(iDiamond, 70, 88);
    }
    let pos = unique ? [100,73] : [70,73];
    renderText(frame, pos, fMinionPro, 50, "black", title);
  } else if (["asset", "ice", "upgrade"].includes(cardType)) {
    if (unique) {
      frame.composite(iDiamond, 240, 88);
    }
    let pos = unique ? [270,73] : [240,73];
    renderText(frame, pos, fMinionPro, 50, "black", title);
  }
  return frame;
}

function renderIdentityStats(frame, cardType, decksize, influence, link, mu) {
  if (cardType == "runner-identity") {
    decksize = decksize ? decksize : "45";
    influence = influence ? influence : "15";
    link = link == null ? 0 : link;
    mu = mu == null ? 4 : mu;
    let offset = decksize == 1 ? -3 : decksize == 4 ? -2 : decksize < 10 ? 0 : decksize < 20 ? -2 : decksize > 39 && decksize < 50 ? -3 : -1;
    let pos = [-300+offset,978];
    renderText(frame, pos, fMonkirta, 55, "black", decksize, null, "c");
    pos = [308+offset,978];
    renderText(frame, pos, fMonkirta, 55, "white", influence, null, "c");
    renderText(frame, [-290,75], fMonkirta, 80, "white", link, null, "c");
    pos = mu == 1 ? [-314,187] : [-313,187];
    renderText(frame, pos, fMonkirta, 50, "white", mu, null, "c");
  } else if (cardType == "corp-identity") {
    decksize = decksize ? decksize : "45";
    influence = influence ? influence : "15";
    let offset = decksize == 1 ? -3 : decksize == 4 ? -2 : decksize < 10 ? 0 : decksize < 20 ? -2 : decksize > 39 && decksize < 50 ? -3 : -1;
    let pos = [-299+offset,682];
    renderText(frame, pos, fMonkirta, 55, "black", decksize, null, "c");
    pos = [307+offset,682];
    renderText(frame, pos, fMonkirta, 55, "white", influence, null, "c");
  }
  return frame;
}

function renderTypeLine(frame, cardType, subtypes) {
  let cType = ["runner-identity", "corp-identity"].includes(cardType) ? "IDENTITY" : cardType.toUpperCase();
  cType = subtypes ? `${cType}: ` : cType;
  if (cardType == "runner-identity") {
    let [_, w, h] = renderText(frame, [150,765], fKimberley, 32, "black", cType);
    renderText(frame, [150+w,765], fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "corp-identity") {
    let [_, w, h] = renderText(frame, [170,765], fKimberley, 32, "black", cType);
    renderText(frame, [170+w,765], fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "event") {
    let [_, w, h] = renderText(frame, [128,619], fKimberley, 32, "black", cType);
    renderText(frame, [128+w,619], fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "hardware") {
    let [_, w, h] = renderText(frame, [128,615], fKimberley, 32, "black", cType);
    renderText(frame, [128+w,615], fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "program") {
    let [_, w, h] = renderText(frame, [128,616], fKimberley, 32, "black", cType);
    renderText(frame, [128+w,616], fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "resource") {
    let [_, w, h] = renderText(frame, [128,617], fKimberley, 32, "black", cType);
    renderText(frame, [128+w,617], fKimberleyBook, 32, "black", subtypes);
  } else if (["agenda", "asset", "upgrade"].includes(cardType)) {
    let [_, w, h] = renderText(frame, [130,616], fKimberley, 32, "black", cType);
    renderText(frame, [130+w,616], fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "ice") {
    let [_, w, h] = renderText(frame, [77,242], fKimberleyBook, 32, "black", subtypes, 90, "r");
    renderText(frame, [77,242+w], fKimberley, 32, "black", cType, 90, "r");
  } else if (cardType == "operation") {
    let [_, w, h] = renderText(frame, [130,616], fKimberley, 32, "black", cType);
    renderText(frame, [130+w,616], fKimberleyBook, 32, "black", subtypes);
  }
  return frame;
}

function renderCardText(frame, cardType, text, flavourText) {
  text = text ? text : "";
  flavourText = flavourText ? flavourText : "";
  if (cardType == "runner-identity") {
    let [_, w, h] = text ? renderText(frame, [110,835], fMinionPro, 32, "black", text, null, "l", 600, 32) : [null, 0, -14];
    renderText(frame, [110, 835+14+h], fMinionProItalic, 28, "black", flavourText, null, "l", 600, 28);
  }
  else if (cardType == "corp-identity") {
    let [_, w, h] = text ? renderText(frame, [70,835], fMinionPro, 32, "black", text, null, "l", 690, 32) : [null, 0, -14];
    renderText(frame, [70, 835+14+h], fMinionProItalic, 28, "black", flavourText, null, "l", 690, 28);
  }
  else if (["event", "hardware", "program", "resource"].includes(cardType)) {
    let [_, w, h] = text ? renderText(frame, [128,687], fMinionPro, 32, "black", text, null, "l", 574, 32) : [null, 0, -14];
    renderText(frame, [128, 687+14+h], fMinionProItalic, 28, "black", flavourText, null, "l", 574, 28);
  }
  else if (["agenda", "asset", "upgrade"].includes(cardType)) {
    let [_, w, h] = text ? renderText(frame, [130,690], fMinionPro, 32, "black", text, null, "l", 574, 32) : [null, 0, -14];
    renderText(frame, [130, 690+14+h], fMinionProItalic, 28, "black", flavourText, null, "l", 574, 28);
  }
  else if (cardType == "operation") {
    let [_, w, h] = text ? renderText(frame, [130,692], fMinionPro, 32, "black", text, null, "l", 574, 32) : [null, 0, -14];
    renderText(frame, [130, 692+14+h], fMinionProItalic, 28, "black", flavourText, null, "l", 574, 28);
  }
  else if (cardType == "ice") {
    let [_, w, h] = text ? renderText(frame, [179,179], fMinionPro, 32, "black", text, null, "l", 500, 32) : [null, 0, -14];
    renderText(frame, [179, 179+14+h], fMinionProItalic, 28, "black", flavourText, null, "l", 500, 28);
  }
  return frame;
}

function renderIllustrator(frame, cardType, illustrator) {
  if (cardType == "runner-identity") {
    renderText(frame, [170,1032], fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (cardType == "corp-identity") {
    renderText(frame, [70,1032], fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (["event", "hardware", "resource"].includes(cardType)) {
    renderText(frame, [128,1032], fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (cardType == "program") {
    renderText(frame, [215,1032], fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (["agenda", "asset", "operation", "upgrade"].includes(cardType)) {
    renderText(frame, [128,1032], fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (cardType == "ice") {
    renderText(frame, [735,-75], fMonkirta, 20, "white", `Illus. ${illustrator}`, 90, "r", 600, 28);
  }
  return frame;
}

////////////////////////////////////////////////////////////////////////////////

const ALIGNMENTS = {
  "l": HorizontalAlign.LEFT,
  "c": HorizontalAlign.CENTER,
  "r": HorizontalAlign.RIGHT,
}
const ROT = {
  "R0": 0,
  "R90": 90,
  "R180": 180,
  "R270": 270,
}
function renderText(frame, pos, font, size, colour, text, rotation=ROT.R0, alignment="l", maxWidth=null, lineHeight=null) {
  rotation = rotation ? rotation : ROT.R0;
  // Insert special chars
  text = text == null ? "" : text;
  text = text.toString()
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
  // Precalculate the size of the rendered text
  let options = { size: size };
  if (lineHeight) { options.lineHeight = lineHeight };
  let w = measureText(font, text, options);
  let h = measureTextHeight(font, text, maxWidth, options);
  // Calculate offset
  // We offset by 10px in both directions to account for large characters (will break with non-orthogonal rotations)
  let offset = rotation == ROT.R90 ? [-20,20,-20,-20]
             : rotation == ROT.R180 ? [-20,-20,20,20]
             : rotation == ROT.R270 ? [20,-20,20,20]
             : [20,20,-20,-20];
  // Render text
  let textFrame = new Jimp({ width: frame.width, height: frame.height, color: 0x0 });
  let params = {
    font: font,
    size: size,
    x: offset[0],
    y: offset[1],
    text: { text: text, alignmentX: ALIGNMENTS[alignment] },
    maxWidth: frame.width,
    maxHeight: frame.height
  };
  if (maxWidth) { params.maxWidth = maxWidth; }
  if (lineHeight) { params.lineHeight = lineHeight; }
  textFrame.print(params);
  textFrame.color([{ apply: 'xor', params: [colour] }]);
  if (rotation) {
    textFrame.rotate(rotation);
  }
  frame.blit({ src: textFrame, x: pos[0]+offset[2], y: pos[1]+offset[3] });
  // Return frame and textbox size
  return [frame, maxWidth ? Math.min(maxWidth, w) : w, h];
}

////////////////////////////////////////////////////////////////////////////////
