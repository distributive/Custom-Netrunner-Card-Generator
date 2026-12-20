import { loadTTF } from "jimp/load-ttf";

////////////////////////////////////////////////////////////////////////////////

export const FONT = {}
export const FONT_FAMILY = {}

export async function init() {
  FONT.fMinionPro = await loadTTF("generator/font/MinionPro-NSG-Regular.ttf");
  FONT.fMinionProBold = await loadTTF("generator/font/MinionPro-NSG-Bold.ttf");
  FONT.fMinionProItalic = await loadTTF("generator/font/MinionPro-NSG-It.ttf");
  FONT.fMinionProBoldItalic = await loadTTF("generator/font/MinionPro-NSG-BoldIt.ttf");
  FONT.fMonkirta = await loadTTF("generator/font/Monkirta Pursuit NC.ttf");
  FONT.fKimberley = await loadTTF("generator/font/Kimberley Regular.otf");
  FONT.fKimberleyBook = await loadTTF("generator/font/Kimberley Book.ttf");
  FONT_FAMILY.fMinionPro = {
    regular: FONT.fMinionPro,
    bold: FONT.fMinionProBold,
    italic: FONT.fMinionProItalic,
    boldItalic: FONT.fMinionProBoldItalic,
  };
}

////////////////////////////////////////////////////////////////////////////////
