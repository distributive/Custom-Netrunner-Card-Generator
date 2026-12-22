import { Jimp, ResizeStrategy } from "jimp";
import { loadTTF } from "jimp/load-ttf";
import { ALIGNMENTS, ROT, renderText, renderTextBox } from "./text.js";
import { FONT, FONT_FAMILY } from "./fonts.js";

////////////////////////////////////////////////////////////////////////////////

const trashCan = "generator/img/netrunner/trash-cost.png";
const trashCanIce = "generator/img/netrunner/trash-cost-ice.png";

const rInf1 = `generator/img/netrunner/RunnerInf1.png`;
const rInf2 = `generator/img/netrunner/RunnerInf2.png`;
const rInf3 = `generator/img/netrunner/RunnerInf3.png`;
const rInf4 = `generator/img/netrunner/RunnerInf4.png`;
const rInf5 = `generator/img/netrunner/RunnerInf5.png`;
const rInf = [null,rInf1,rInf2,rInf3,rInf4,rInf5];
const cInf1 = `generator/img/netrunner/CorpInf1.png`;
const cInf2 = `generator/img/netrunner/CorpInf2.png`;
const cInf3 = `generator/img/netrunner/CorpInf3.png`;
const cInf4 = `generator/img/netrunner/CorpInf4.png`;
const cInf5 = `generator/img/netrunner/CorpInf5.png`;
const cInf = [null,cInf1,cInf2,cInf3,cInf4,cInf5];
const iInf1 = `generator/img/netrunner/CorpIceInf1.png`;
const iInf2 = `generator/img/netrunner/CorpIceInf2.png`;
const iInf3 = `generator/img/netrunner/CorpIceInf3.png`;
const iInf4 = `generator/img/netrunner/CorpIceInf4.png`;
const iInf5 = `generator/img/netrunner/CorpIceInf5.png`;
const iInf = [null,iInf1,iInf2,iInf3,iInf4,iInf5];

const diamond = "generator/img/netrunner/unique.png"

////////////////////////////////////////////////////////////////////////////////

function parse(params) {
  params.faction = params.faction ? params.faction.toString().slice(0,32) : "";
  params.cardType = params.cardType ? params.cardType.toString().slice(0,32) : null;
  params.cost = params.cost ? params.cost.toString().slice(0,4) : "0";
  params.mu = params.mu ? params.mu.toString().slice(0,4) : params.cardType == "runner-identity" ? "4" : "1";
  params.strength = params.strength ? params.strength.toString().slice(0,4) : "0";
  params.agendaPoints = params.agendaPoints ? params.agendaPoints.toString().slice(0,4) : "0";
  params.advancementRequirement = params.advancementRequirement ? params.advancementRequirement.toString().slice(0,4) : "0";
  params.trashCost = params.trashCost ? params.trashCost.toString().slice(0,4) : null;
  params.influence = params.influence ? params.influence.toString().slice(0,4) : 0;
  params.minDeckSize = params.minDeckSize ? params.minDeckSize.toString().slice(0,4) : "";
  params.baseLink = params.baseLink ? params.baseLink.toString().slice(0,4) : "0";
  params.uniqueness = params.uniqueness ? params.uniqueness.toString().trim().slice(0,4).toLowerCase() == "true" : false;
  params.subtypes = params.subtypes ? params.subtypes.toString().slice(0,256) : "";
  params.text = params.text ? params.text.toString().slice(0,2048) : "";
  params.flavourText = params.flavourText ? params.flavourText.toString().slice(0,1024) : "";
  params.defaultSize = params.defaultSize ? parseInt(params.defaultSize.toString().slice(0,4)) : null;
  params.defaultLineHeight = params.defaultLineHeight ? parseInt(params.defaultLineHeight.toString().slice(0,4)) : null;
  params.leadingVSpace = params.leadingVSpace ? parseInt(params.leadingVSpace.toString().slice(0,4)) : null;
  params.defaultSizeFT = params.defaultSizeFT ? parseInt(params.defaultSizeFT.toString().slice(0,4)) : null;
  params.defaultLineHeightFT = params.defaultLineHeightFT ? parseInt(params.defaultLineHeightFT.toString().slice(0,4)) : null;
  params.leadingVSpaceFT = params.leadingVSpaceFT ? parseInt(params.leadingVSpaceFT.toString().slice(0,4)) : null;
  params.illustrator = params.illustrator ? params.illustrator.toString().slice(0,1024) : "";
  params.artLink = params.artLink ? params.artLink.toString().slice(0,2048) : "";
  let artW = params.artW ? params.artW.toString().trim().slice(0,16) : null;
  params.artW = artW ? artW.match(/\d+ *% *$/) ? `${artW.match(/\d+/)[0]}%` : parseInt(artW) : null;
  params.artX = params.artX ? parseInt(params.artX.toString().slice(0,16)) : 0;
  params.artY = params.artY ? parseInt(params.artY.toString().slice(0,16)) : 0;
  params.artR = params.artR ? parseInt(params.artR.toString().slice(0,16)) : 0;
  return params;
}

export async function generate(params, fileName) {
  params = parse(params);
  let error = null;
  // Load base image
  console.log("Generating frame...");
  const frame = await Jimp.read(`generator/img/netrunner/${params.faction.toLowerCase()}-${params.cardType.toLowerCase()}.png`);
  let out = new Jimp({ width: frame.width, height: frame.height, color: 0x0 });
  if (params.artLink) {
    try {
      let art = await Jimp.read(params.artLink, {
        "image/png": { maxResolutionInMP: 100, maxMemoryUsageInMB: 64 },
        "image/jpeg": { maxResolutionInMP: 100, maxMemoryUsageInMB: 64 },
        "image/gif": { maxResolutionInMP: 100 },
        "image/tiff": { maxResolutionInMP: 100 },
        "image/bmp": { maxResolutionInMP: 100 },
      });
      // artW can be a percentage, defaults to frame width
      let newWidth = params.artW ? typeof params.artW == "number"
        ? params.artW
        : params.artW.match(/\d+/)[0] / 100 * frame.width : out.width;
      let newHeight = (newWidth * art.height) / art.width;
      art.resize({
        w: newWidth,
        h: newHeight,
        mode: ResizeStrategy.bezierInterpolation,
        premultiplyAlpha: true
      });
      art.rotate(-params.artR);
      let offsetX = (newWidth - art.width) / 2;
      let offsetY = (newHeight - art.height) / 2;
      out = out.blit({ src: art, x: params.artX + offsetX, y: params.artY + offsetY });
    } catch(err) {
      console.error("Failed to load art");
      console.error(err);
      error = "Could not read art file";
    }
  }
  out = out.blit({ src: frame, x: 0, y: 0 });
  // Render details
  console.log(`Rendering cost: ${params.cost}`);
  renderCost(out, params.cardType, params.cost);
  console.log(`Rendering MU cost: ${params.mu}`);
  renderMU(out, params.cardType, params.mu);
  console.log(`Rendering strength: ${params.strength}`);
  renderStrength(out, params.cardType, params.strength);
  console.log(`Rendering influence cost: ${params.influence}`);
  await renderInfluence(out, params.cardType, params.influence);
  if (params.trashCost != null) {
    console.log(`Rendering trash cost: ${params.trashCost}`);
    await renderTrashCost(out, params.cardType, params.trashCost);
  }
  console.log(`Rendering agenda stats: ${params.advancementRequirement}, ${params.agendaPoints}`);
  renderAgendaStats(out, params.cardType, params.advancementRequirement, params.agendaPoints);
  if (params.title) {
    console.log(`Rendering title: ${params.title}`);
    if (["runner-identity", "corp-identity"].includes(params.cardType)) {
      let data = params.title.includes(": ")
        ? params.title.split(": ")
        : [params.title, ""];
      const title = data[0];
      const subtitle = data.slice(1).join(": ");
      await renderTitle(out, params.cardType, params.uniqueness, params.title, params.subtitle);
    } else {
      await renderTitle(out, params.cardType, params.uniqueness, params.title);
    }
  }
  console.log(`Rendering identity stats: ${params.minDeckSize}, ${params.influence}, ${params.baseLink}, ${params.mu}`);
  if (["runner-identity", "corp-identity"].includes(params.cardType)) {
    renderIdentityStats(out, params.cardType, params.minDeckSize, params.influence, params.baseLink, params.mu);
  }
  console.log(`Rendering typeline: ${params.subtypes}`);
  renderTypeLine(out, params.cardType, params.subtypes);
  console.log(`Rendering card text: ${params.text}, ${params.flavourText}`);
  renderCardText(
    out, params.cardType, params.text, params.flavourText,
    params.defaultLineHeight, params.defaultLineHeightFT,
    params.defaultSize, params.defaultSizeFT,
    params.leadingVSpace, params.leadingVSpaceFT
  );
  if (params.illustrator) {
    console.log(`Rendering illustrator: ${params.illustrator}`);
    renderIllustrator(out, params.cardType, params.illustrator);
  }
  // Save
  console.log("Saving...");
  await out.write(`./static/generated/${fileName}`);
  out = out.crop({ x: 39, y: 37, w: 742, h: 1040 });
  await out.write(`./static/generated/cropped-${fileName}`);
  console.log(`Saved to ${fileName}`);
  return { fileName: fileName, croppedFileName: `cropped-${fileName}`, error: error };
}

////////////////////////////////////////////////////////////////////////////////

function renderCost(frame, cardType, cost) {
  if (["event", "hardware", "program", "resource", "operation"].includes(cardType)) {
    let pos = cost == 1 ? [-289,56] : [-285,56];
    renderText(frame, pos, FONT.fMonkirta, 100, "white", cost, null, "c");
  } else if (["asset", "ice", "upgrade"].includes(cardType)) {
    let pos = cost == 1 ? [-290,67] : [-287,67];
    renderText(frame, pos, FONT.fMonkirta, 80, "white", cost, null, "c");
  }
  return frame;
}

function renderMU(frame, cardType, cost) {
  if (cardType == "program") {
    let pos = cost == 1 ? [-315,187] : [-313,187];
    renderText(frame, pos, FONT.fMonkirta, 50, "white", cost, null, "c");
  }
  return frame;
}

function renderStrength(frame, cardType, strength) {
  strength = strength == null ? "-" : strength;
  if (cardType == "program") {
    renderText(frame, [-288,976], FONT.fMonkirta, 70, "black", strength, null, "c");
  }
  if (cardType == "ice") {
    renderText(frame, [52,434], FONT.fMonkirta, 70, "black", strength, 90, "c");
  }
  return frame;
}

async function renderTrashCost(frame, cardType, trashCost) {
  if (["asset", "operation", "upgrade"].includes(cardType)) {
    let iTrashCan = await Jimp.read(trashCan);
    frame.composite(iTrashCan, 0, 0);
    let pos = trashCost == 1 ? [310,979] : [311,979];
    renderText(frame, pos, FONT.fMonkirta, 50, "black", trashCost, null, "c");
  } else if (cardType == "ice") {
    let iTrashCan = await Jimp.read(trashCanIce);
    frame.composite(iTrashCan, 0, 0);
    let pos = trashCost == 1 ? [248,467] : [249,467];
    renderText(frame, pos, FONT.fMonkirta, 50, "black", trashCost, null, "c");
  }
  return frame;
}

function renderAgendaStats(frame, cardType, advancementRequirement, agendaPoints) {
  if (cardType == "agenda") {
    advancementRequirement = advancementRequirement ? advancementRequirement : 3;
    agendaPoints = agendaPoints ? agendaPoints : 2;
    let pos = advancementRequirement == 1 ? [296,58] : [299,58];
    renderText(frame, pos, FONT.fMonkirta, 90, "black", advancementRequirement, null, "c");
    pos = agendaPoints == 1 ? [-280,486] : [-277,486];
    renderText(frame, pos, FONT.fMonkirta, 90, "black", agendaPoints, null, "c");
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
    renderText(frame, [240,73], FONT.fMinionPro, 50, "black", title);
    renderText(frame, [250,136], FONT.fMinionPro, 27, "black", subtitle);
  } else if (cardType == "corp-identity") {
    renderText(frame, [250,73], FONT.fMinionPro, 50, "black", title);
    renderText(frame, [375,136], FONT.fMinionPro, 27, "black", subtitle);
  } else if (["event", "program", "operation"].includes(cardType)) {
    if (unique) {
      frame.composite(iDiamond, 200, 88);
    }
    let pos = unique ? [230,73] : [200,73];
    renderText(frame, pos, FONT.fMinionPro, 50, "black", title);
  } else if (["hardware", "resource"].includes(cardType)) {
    if (unique) {
      frame.composite(iDiamond, 245, 88);
    }
    let pos = unique ? [275,73] : [245,73];
    renderText(frame, pos, FONT.fMinionPro, 50, "black", title);
  } else if (cardType == "agenda") {
    if (unique) {
      frame.composite(iDiamond, 70, 88);
    }
    let pos = unique ? [100,73] : [70,73];
    renderText(frame, pos, FONT.fMinionPro, 50, "black", title);
  } else if (["asset", "ice", "upgrade"].includes(cardType)) {
    if (unique) {
      frame.composite(iDiamond, 240, 88);
    }
    let pos = unique ? [270,73] : [240,73];
    renderText(frame, pos, FONT.fMinionPro, 50, "black", title);
  }
  return frame;
}

function renderIdentityStats(frame, cardType, decksize, influence, link, mu) {
  if (cardType == "runner-identity") {
    decksize = decksize ? decksize : 45;
    influence = influence ? influence : 15;
    link = link == null ? 4 : link;
    mu = mu == null ? 4 : mu;
    let offset = decksize == 1 ? -3 : decksize == 4 ? -2 : decksize < 10 ? 0 : decksize < 20 ? -2 : decksize > 39 && decksize < 50 ? -3 : -1;
    let pos = [-300+offset,978];
    renderText(frame, pos, FONT.fMonkirta, 55, "black", decksize, null, "c");
    pos = [308+offset,978];
    renderText(frame, pos, FONT.fMonkirta, 55, "white", influence, null, "c");
    renderText(frame, [-290,75], FONT.fMonkirta, 80, "white", link, null, "c");
    pos = mu == 1 ? [-314,187] : [-313,187];
    renderText(frame, pos, FONT.fMonkirta, 50, "white", mu, null, "c");
  } else if (cardType == "corp-identity") {
    decksize = decksize ? decksize : 45;
    influence = influence ? influence : 15;
    let offset = decksize == 1 ? -3 : decksize == 4 ? -2 : decksize < 10 ? 0 : decksize < 20 ? -2 : decksize > 39 && decksize < 50 ? -3 : -1;
    let pos = [-299+offset,682];
    renderText(frame, pos, FONT.fMonkirta, 55, "black", decksize, null, "c");
    pos = [307+offset,682];
    renderText(frame, pos, FONT.fMonkirta, 55, "white", influence, null, "c");
  }
  return frame;
}

function renderTypeLine(frame, cardType, subtypes) {
  let cType = ["runner-identity", "corp-identity"].includes(cardType) ? "IDENTITY" : cardType.toUpperCase();
  cType = subtypes ? `${cType}: ` : cType;
  if (cardType == "runner-identity") {
    let [_, w, h] = renderText(frame, [150,765], FONT.fKimberley, 32, "black", cType);
    renderText(frame, [150+w,765], FONT.fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "corp-identity") {
    let [_, w, h] = renderText(frame, [170,765], FONT.fKimberley, 32, "black", cType);
    renderText(frame, [170+w,765], FONT.fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "event") {
    let [_, w, h] = renderText(frame, [128,619], FONT.fKimberley, 32, "black", cType);
    renderText(frame, [128+w,619], FONT.fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "hardware") {
    let [_, w, h] = renderText(frame, [128,615], FONT.fKimberley, 32, "black", cType);
    renderText(frame, [128+w,615], FONT.fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "program") {
    let [_, w, h] = renderText(frame, [128,616], FONT.fKimberley, 32, "black", cType);
    renderText(frame, [128+w,616], FONT.fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "resource") {
    let [_, w, h] = renderText(frame, [128,617], FONT.fKimberley, 32, "black", cType);
    renderText(frame, [128+w,617], FONT.fKimberleyBook, 32, "black", subtypes);
  } else if (["agenda", "asset", "upgrade"].includes(cardType)) {
    let [_, w, h] = renderText(frame, [130,616], FONT.fKimberley, 32, "black", cType);
    renderText(frame, [130+w,616], FONT.fKimberleyBook, 32, "black", subtypes);
  } else if (cardType == "ice") {
    let [_, w, h] = renderText(frame, [77,242], FONT.fKimberleyBook, 32, "black", subtypes, ROT.R90, "r");
    renderText(frame, [77,242+w], FONT.fKimberley, 32, "black", cType, ROT.R90, "r");
  } else if (cardType == "operation") {
    let [_, w, h] = renderText(frame, [130,616], FONT.fKimberley, 32, "black", cType);
    renderText(frame, [130+w,616], FONT.fKimberleyBook, 32, "black", subtypes);
  }
  return frame;
}

function renderCardText(frame, cardType, text, flavourText, lineHeight, ftLineHeight, size, ftSize, leadingVSpace, ftLeadingVSpace) {
  text = text ? text : "";
  flavourText = flavourText ? `{i}${flavourText}` : "";
  lineHeight = lineHeight != null ? lineHeight : 32;
  ftLineHeight = ftLineHeight != null ? ftLineHeight : 28;
  size = size != null ? size : 32;
  ftSize = ftSize != null ? ftSize : 28;
  leadingVSpace = leadingVSpace ? leadingVSpace : 0;
  ftLeadingVSpace = ftLeadingVSpace ? ftLeadingVSpace : 0;
  let layout =
      cardType == "runner-identity" ? [110, 835, 600]
    : cardType == "corp-identity" ? [ 70, 835, 690]
    : ["event", "hardware", "program", "resource"].includes(cardType) ? [128, 687, 574]
    : ["agenda", "asset", "upgrade"].includes(cardType) ? [130, 690, 574]
    : cardType == "operation" ? [130, 692, 574]
    : /* cardType == "ice" */ [179, 179, 500];
  let [_, w, h] = text ? renderTextBox(frame, [layout[0], layout[1]+leadingVSpace], layout[2], lineHeight, FONT_FAMILY.fMinionPro, size, "black", text) : [null, 0, -14];
  renderTextBox(frame, [layout[0], layout[1]+14+h+leadingVSpace+ftLeadingVSpace], layout[2], ftLineHeight, FONT_FAMILY.fMinionPro, ftSize, "black", flavourText);
  return frame;
}

function renderIllustrator(frame, cardType, illustrator) {
  if (cardType == "runner-identity") {
    renderText(frame, [170,1032], FONT.fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (cardType == "corp-identity") {
    renderText(frame, [70,1032], FONT.fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (["event", "hardware", "resource"].includes(cardType)) {
    renderText(frame, [128,1032], FONT.fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (cardType == "program") {
    renderText(frame, [215,1032], FONT.fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (["agenda", "asset", "operation", "upgrade"].includes(cardType)) {
    renderText(frame, [128,1032], FONT.fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  } else if (cardType == "ice") {
    renderText(frame, [735,-370], FONT.fMonkirta, 20, "white", `Illus. ${illustrator}`, 90, "r", 600, 28);
  }
  return frame;
}
