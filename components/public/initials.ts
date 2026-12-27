export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w));
  return [words[0], words.length > 1 ? words[words.length - 1] : ""].map((w) => (w ? [...w][0] : "")).join("").toUpperCase() || "?";
};
