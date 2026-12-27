/**
 * Renumbers citations while text streams in. The model cites documents by their number in the prompt. Readers see sources
 * numbered in the order they are first cited. Numbers that match no document are dropped, so a source cannot be invented.
 */
export function citationFilter(documents: number, onCite: (document: number) => void) {
  const order: number[] = [];
  let held = "";
  const renumber = (s: string) => s.replace(/ ?\[(\d+(?:\s*,\s*\d+)*)\]/g, (_, list: string) => {
    const nums = [...new Set(list.split(",").map(Number))].filter((n) => n >= 1 && n <= documents);
    return nums.map((n) => {
      if (!order.includes(n)) { order.push(n); onCite(n - 1); }
      return `[${order.indexOf(n) + 1}]`;
    }).join("");
  });
  return {
    push(chunk: string) {
      held += chunk;
      // Hold back an unfinished citation such as " [1" until the rest arrives.
      const cut = held.search(/ ?\[[\d,\s]*$| $/);
      const ready = cut < 0 ? held : held.slice(0, cut);
      held = cut < 0 ? "" : held.slice(cut);
      return renumber(ready);
    },
    end() { const rest = renumber(held); held = ""; return rest; },
  };
}
