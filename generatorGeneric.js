import { Jimp, HorizontalAlign, ResizeStrategy, loadFont } from "jimp";
import { ALIGNMENTS, ROT, renderText } from "./text.js";
import { FONT } from "./fonts.js";

////////////////////////////////////////////////////////////////////////////////

const frameTop = `generator/img/generic/top.png`;
const frameTopBars = `generator/img/generic/topBars.png`;
const frameTopBarsFlipped = `generator/img/generic/topBarsFlipped.png`;
const frameBottom = `generator/img/generic/bottom.png`;
const frameBottomBars = `generator/img/generic/bottomBars.png`;
const frameBottomBarsFlipped = `generator/img/generic/bottomBarsFlipped.png`;
const frameLeft = `generator/img/generic/left.png`;
const frameLeftBars = `generator/img/generic/leftBars.png`;
const frameLeftBarsFlipped = `generator/img/generic/leftBarsFlipped.png`;
const frameRight = `generator/img/generic/right.png`;
const frameRightBars = `generator/img/generic/rightBars.png`;
const frameRightBarsFlipped = `generator/img/generic/rightBarsFlipped.png`;

////////////////////////////////////////////////////////////////////////////////

function parse(params) {
  params.flipTop = params.flipTop ? params.flipTop.toString().trim().slice(0,4).toLowerCase() == "true" : false;
  params.flipBottom = params.flipBottom ? params.flipBottom.toString().trim().slice(0,4).toLowerCase() == "true" : false;
  params.flipLeft = params.flipLeft ? params.flipLeft.toString().trim().slice(0,4).toLowerCase() == "true" : false;
  params.flipRight = params.flipRight ? params.flipRight.toString().trim().slice(0,4).toLowerCase() == "true" : false;
  params.topText = params.topText ? params.topText.toString().slice(0,256) : "";
  params.topSubtext = params.topSubtext ? params.topSubtext.toString().slice(0,256) : "";
  params.bottomText = params.bottomText ? params.bottomText.toString().slice(0,256) : "";
  params.bottomSubtext = params.bottomSubtext ? params.bottomSubtext.toString().slice(0,256) : "";
  params.leftText = params.leftText ? params.leftText.toString().slice(0,256) : "";
  params.leftSubtext = params.leftSubtext ? params.leftSubtext.toString().slice(0,256) : "";
  params.rightText = params.rightText ? params.rightText.toString().slice(0,256) : "";
  params.rightSubtext = params.rightSubtext ? params.rightSubtext.toString().slice(0,256) : "";
  params.valueTL = params.valueTL ? params.valueTL.toString().slice(0,4) : null;
  params.valueTR = params.valueTR ? params.valueTR.toString().slice(0,4) : null;
  params.valueBL = params.valueBL ? params.valueBL.toString().slice(0,4) : null;
  params.valueBR = params.valueBR ? params.valueBR.toString().slice(0,4) : null;
  params.text = params.text ? params.text.toString().slice(0,2048) : "";
  params.flavourText = params.flavourText ? params.flavourText.toString().slice(0,1024) : "";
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
  console.log(params);
  let error = null;
  // Load base image
  console.log("Generating frame...");
  // Generate frame
  const frame = await Jimp.read(`generator/img/generic/textBox${
    params.leftText || params.leftSubtext ? "L" : ""
  }${
    params.rightText || params.rightSubtext ? "R" : ""
  }${
    params.bottomText || params.bottomSubtext ? "B" : ""
  }.png`);
  let out = new Jimp({ width: frame.width, height: frame.height, color: 0x0 });
  out = out.blit({ src: frame, x: 0, y: 0 });
  if (params.topSubtext) {
    const top = await Jimp.read(`generator/img/generic/${params.flipTop ? "topBarsFlipped.png" : "topBars.png"}`);
    out = out.blit({ src: top, x: 0, y: 0 });
  } else if (params.topText) {
    const top = await Jimp.read(`generator/img/generic/top.png`);
    out = out.blit({ src: top, x: 0, y: 0 });
  }
  if (params.bottomSubtext) {
    const bottom = await Jimp.read(`generator/img/generic/${params.flipBottom ? "bottomBarsFlipped.png" : "bottomBars.png"}`);
    out = out.blit({ src: bottom, x: 0, y: 0 });
  } else if (params.bottomText) {
    const bottom = await Jimp.read(`generator/img/generic/bottom.png`);
    out = out.blit({ src: bottom, x: 0, y: 0 });
  }
  if (params.leftSubtext) {
    const left = await Jimp.read(`generator/img/generic/${params.flipLeft ? "leftBarsFlipped.png" : "leftBars.png"}`);
    out = out.blit({ src: left, x: 0, y: 0 });
  } else if (params.leftText) {
    const left = await Jimp.read(`generator/img/generic/left.png`);
    out = out.blit({ src: left, x: 0, y: 0 });
  }
  if (params.rightSubtext) {
    const right = await Jimp.read(`generator/img/generic/${params.flipRight ? "rightBarsFlipped.png" : "rightBars.png"}`);
    out = out.blit({ src: right, x: 0, y: 0 });
  } else if (params.rightText) {
    const right = await Jimp.read(`generator/img/generic/right.png`);
    out = out.blit({ src: right, x: 0, y: 0 });
  }
  if (params.valueTL) {
    const value = await Jimp.read(`generator/img/generic/valueTL.png`);
    out = out.blit({ src: value, x: 0, y: 0 });
  }
  if (params.valueTR) {
    const value = await Jimp.read(`generator/img/generic/valueTR.png`);
    out = out.blit({ src: value, x: 0, y: 0 });
  }
  if (params.valueBL) {
    const value = await Jimp.read(`generator/img/generic/valueBL.png`);
    out = out.blit({ src: value, x: 0, y: 0 });
  }
  if (params.valueBR) {
    const value = await Jimp.read(`generator/img/generic/valueBR.png`);
    out = out.blit({ src: value, x: 0, y: 0 });
  }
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
      art.rotate(-artR);
      let offsetX = (newWidth - art.width) / 2;
      let offsetY = (newHeight - art.height) / 2;
      out = out.blit({ src: art, x: params.artX + offsetX, y: artY + offsetY });
    } catch(err) {
      console.error("Failed to load art");
      console.error(err);
      error = "Could not read art file";
    }
  }
  // Render details
  console.log(`Rendering top-left value: ${params.valueTL}`);
  renderValueTL(out, params.valueTL);
  console.log(`Rendering top-left value: ${params.valueTR}`);
  renderValueTR(out, params.valueTR);
  console.log(`Rendering top-left value: ${params.valueBL}`);
  renderValueBL(out, params.valueBL);
  console.log(`Rendering top-left value: ${params.valueBR}`);
  renderValueBR(out, params.valueBR);
  // console.log(`Rendering card text: ${params.text}, ${params.flavourText}`);
  // renderCardText(out, params.cardType, params.text, params.flavourText);
  // if (params.illustrator) {
  //   console.log(`Rendering illustrator: ${params.illustrator}`);
  //   renderIllustrator(out, params.cardType, params.illustrator);
  // }
  // Crop
  out = out.crop({ x: 39, y: 37, w: 742, h: 1040 });
  // Save
  console.log("Saving...");
  await out.write(`./static/generated/${fileName}`);
  console.log(`Saved to ${fileName}`);
  return { fileName: fileName, error: error };
}

////////////////////////////////////////////////////////////////////////////////

function renderValueTL(frame, value) {
  let pos = value == 1 ? [-290,55] : value == 11 ? [-290,55] : [-286,55];
  renderText(frame, pos, FONT.fMonkirta, 100, "white", value, null, "c");
  return frame;
}
function renderValueTR(frame, value) {
  let pos = value == 1 ? [292,55] : [296,55];
  renderText(frame, pos, FONT.fMonkirta, 100, "white", value, null, "c");
  return frame;
}
function renderValueBL(frame, value) {
  let pos = value == 1 ? [-290,932] : [-286,932];
  renderText(frame, pos, FONT.fMonkirta, 100, "white", value, null, "c");
  return frame;
}
function renderValueBR(frame, value) {
  let pos = value == 1 ? [292,932] : [296,932];
  renderText(frame, pos, FONT.fMonkirta, 100, "white", value, null, "c");
  return frame;
}

async function renderTitle(frame, cardType, unique, title, subtitle) {
  renderText(frame, [240,73], FONT.fMinionPro, 50, "black", title);
  return frame;
}

function renderCardText(frame, cardType, text, flavourText) {
  text = text ? text : "";
  flavourText = flavourText ? flavourText : "";
  let [_, w, h] = text ? renderText(frame, [110,835], FONT.fMinionPro, 32, "black", text, null, "l", 600, 32) : [null, 0, -14];
  renderText(frame, [110, 835+14+h], FONT.fMinionProItalic, 28, "black", flavourText, null, "l", 600, 28);
  return frame;
}

function renderIllustrator(frame, cardType, illustrator) {
  renderText(frame, [170,1032], FONT.fMonkirta, 20, "white", `Illus. ${illustrator}`, null, "l", 600, 28);
  return frame;
}
