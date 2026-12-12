import { describe, expect, it } from "vitest";
import { fromMood } from "./moods";
import { parseArgument } from "./notations";
import { premisePicture } from "./venn";

// Drawing order S, P, M: bit 1 = S, 2 = P, 4 = M.
const order = ["S", "P", "M"];

describe("Venn pictures of the premises", () => {
  it("Barbara shades M outside P and S outside M", () => {
    const pic = premisePicture(fromMood("AAA", 1), "modern", order);
    // M not P: regions with bit 4 and not 2 -> 4 and 5. S not M: 1 and 3.
    expect(pic.shaded.sort()).toEqual([1, 3, 4, 5]);
    expect(pic.marks).toEqual([]);
  });

  it("Darii puts an × in the one open S-and-M region", () => {
    const pic = premisePicture(fromMood("AII", 1), "modern", order);
    expect(pic.marks).toEqual([{ regions: [7] }]);
  });

  it("an I premise with two open regions puts the × on the line", () => {
    const pic = premisePicture(fromMood("III", 1), "modern", order);
    expect(pic.marks[0]?.regions).toEqual([6, 7]);
  });

  it("non-empty terms add marks or notes", () => {
    const pic = premisePicture(fromMood("AAI", 3), "nonempty", order);
    expect(pic.marks).toContainEqual({ regions: [7] });
    expect(pic.unplaced.length + pic.marks.length).toBeGreaterThan(1);
  });

  it("medieval A asserts its subject exists", () => {
    const pic = premisePicture(fromMood("AAA", 1), "medieval", order);
    expect(pic.marks).toContainEqual({ regions: [7] });
  });

  it("notices inconsistent premises", () => {
    const r = parseArgument("All S are P\nNo S are P\n∴ Some P are S");
    if (!r.ok) throw new Error();
    const pic = premisePicture(r.argument, "nonempty");
    expect(pic.inconsistent).toBe(true);
  });
});
