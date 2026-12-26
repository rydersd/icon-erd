/** Small icons are the ones used beside text, at about 16 by 16. Their name ends in -sm. */
const END = '-sm';
export const isSmall = name => String(name ?? '').endsWith(END);
export const smallName = name => `${name}${END}`;
/** the icon as it is used: before a word, and between two words */
export const inText = svg => `<p class="in-text" aria-hidden="true">${svg} Width ${svg} Height</p>`;
