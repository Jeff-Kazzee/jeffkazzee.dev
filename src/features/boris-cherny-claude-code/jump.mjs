/** "number 4" in the copy becomes a link to that section.
 * @param {string} html */
export const jump = (html) => html.replace(/number 4\b/g, '<a href="#verify">number&nbsp;4</a>');
/** Long paths may wrap after a slash, so a file name never breaks in the middle.
 * @param {string} html */
export const paths = (html) => html.replace(/([\w])\/(?=\w)(?![^<]*>)/g, '$1/<wbr>');
