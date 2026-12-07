/**
 * Mail and texts carry ordinary spaces: Intl puts a no-break one before « € »,
 * and the catalogues and tests of this project never use them.
 */
export const plainSpaces = (text: string): string => text.replace(/[\u00a0\u202f]/g, " ");
