import { Jimp, ResizeStrategy } from "jimp";

////////////////////////////////////////////////////////////////////////////////

export function parseArtParams(params) {
  params.artLink = params.artLink ? params.artLink.toString().slice(0,2048) : "";
  let artW = params.artW ? params.artW.toString().trim().slice(0,16) : null;
  params.artW = artW ? artW.match(/\d+ *% *$/) ? `${artW.match(/\d+/)[0]}%` : parseInt(artW) : null;
  params.artX = params.artX ? parseInt(params.artX.toString().slice(0,16)) : 0;
  params.artY = params.artY ? parseInt(params.artY.toString().slice(0,16)) : 0;
  params.artR = params.artR ? parseInt(params.artR.toString().slice(0,16)) : 0;
  return params;
}

export async function generateArt(params, width, height) {
  let out = new Jimp({ width: width, height: height, color: 0x0 });
  try {
    let art = await Jimp.read(params.artLink, {
      "image/png": { maxResolutionInMP: 100, maxMemoryUsageInMB: 64 },
      "image/jpeg": { maxResolutionInMP: 100, maxMemoryUsageInMB: 64 },
      "image/gif": { maxResolutionInMP: 100 },
      "image/tiff": { maxResolutionInMP: 100 },
      "image/bmp": { maxResolutionInMP: 100 },
    });
    art.rotate(-params.artR);
    // artW can be a percentage, defaults to frame width
    let newWidth = params.artW ? typeof params.artW == "number"
      ? params.artW
      : params.artW.match(/\d+/)[0] / 100 * width : out.width;
    let newHeight = (newWidth * art.height) / art.width;
    art.resize({
      w: newWidth,
      h: newHeight,
      mode: ResizeStrategy.bezierInterpolation,
      premultiplyAlpha: true
    });
    let offsetX = (newWidth - art.width) / 2;
    let offsetY = (newHeight - art.height) / 2;
    out = out.blit({ src: art, x: params.artX + offsetX, y: params.artY + offsetY });
    return out;
  } catch(err) {
    console.error("Failed to load art");
    console.error(err);
  }
}

////////////////////////////////////////////////////////////////////////////////
