// dates come from <input type="date"> as YYYY-MM-DD in Cairo time: starts at 00:00, ends at 23:59:59
export const startOfDay = (d: unknown) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00+02:00`) : null);
export const endOfDay = (d: unknown) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T23:59:59+02:00`) : null);
export const pct = (v: unknown) => {
  const n = Math.round(Number(v));
  return n >= 1 && n <= 90 ? n : null;
};
/** fixed discount in EGP: 1 .. 100,000 */
export const money = (v: unknown) => {
  const n = Math.round(Number(v));
  return n >= 1 && n <= 100000 ? n : null;
};
/** product ids / platform keys from the picker, stored as a JSON array */
export const idList = (v: unknown) => JSON.stringify(Array.isArray(v) ? [...new Set(v.map(String).filter((x) => /^[\w-]{1,80}$/.test(x)))].slice(0, 500) : []);
