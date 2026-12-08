'use strict';

const SILVA_MD_BRANDS = Object.freeze([
    '𝐒𝐈𝐋𝐕𝐀 𝐌𝐃',
    '𝑺𝑰𝑳𝑽𝑨 𝑴𝑫',
    '𝙎𝙄𝙇𝙑𝘼 𝙈𝘿',
    '𝚂𝙸𝙻𝚅𝙰 𝙼𝙳',
    'ＳＩＬＶＡ ＭＤ',
    '꧁༺ SILVA MD ༻꧂',
    '『SILVA MD』',
    '◈ S I L V A  M D ◈',
    '⚡ SILVA MD ⚡',
    '𓆩 SILVA MD 𓆪',
    '乂 SILVA MD 乂',
    '✦ 𝑺𝑰𝑳𝑽𝑨 𝑴𝑫 ✦'
]);

function getSilvaMdBrand() {
    return SILVA_MD_BRANDS[Math.floor(Math.random() * SILVA_MD_BRANDS.length)];
}

module.exports = {
    SILVA_MD_BRANDS,
    getSilvaMdBrand
};
