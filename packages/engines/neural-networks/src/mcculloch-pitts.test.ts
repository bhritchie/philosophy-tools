import { describe, expect, it } from "vitest";
import {
  NETS,
  UNIT_PRESETS,
  type Net,
  assignments,
  fires,
  hasCircle,
  nameOf,
  net,
  realisable,
  runNet,
  signature,
  truthTable,
} from "./mcculloch-pitts";

const preset = (id: string) => UNIT_PRESETS.find((p) => p.id === id)!.unit;

describe("a single unit", () => {
  it("fires when enough excitatory synapses are active", () => {
    const and = preset("and");
    expect(fires(and, [true, true])).toBe(true);
    expect(fires(and, [true, false])).toBe(false);
    expect(fires(preset("or"), [false, true])).toBe(true);
  });

  it("is silenced by any active inhibitory synapse, however much it is excited (absolute inhibition)", () => {
    const unit = { connections: ["excitatory", "excitatory", "inhibitory"] as const, threshold: 1 };
    expect(fires({ ...unit, connections: [...unit.connections] }, [true, true, true])).toBe(false);
    expect(fires({ ...unit, connections: [...unit.connections] }, [true, true, false])).toBe(true);
  });

  it("ignores inputs that are not connected", () => {
    expect(fires({ connections: ["none", "excitatory"], threshold: 1 }, [true, false])).toBe(false);
  });

  it("lists assignments in truth-table order", () => {
    expect(assignments(2)).toEqual([
      [false, false],
      [false, true],
      [true, false],
      [true, true],
    ]);
    expect(assignments(3)).toHaveLength(8);
  });

  it("names the presets’ truth tables", () => {
    expect(signature(truthTable(preset("and")))).toBe("0001");
    expect(nameOf(truthTable(preset("and")))?.name).toBe("and");
    expect(nameOf(truthTable(preset("or")))?.formula).toBe("A ∨ B");
    expect(nameOf(truthTable(preset("a-not-b")))?.formula).toBe("A ∧ ¬B");
    expect(nameOf(truthTable(preset("not")))?.name).toBe("not A");
    expect(nameOf(truthTable(preset("majority")))?.name).toBe("at least two of three");
  });

  it("has no name for an unfamiliar three-input table", () => {
    expect(nameOf(truthTable({ connections: ["excitatory", "inhibitory", "excitatory"], threshold: 2 }))).toBeUndefined();
  });
});

describe("which two-input functions one unit computes", () => {
  const r = realisable();
  const by = (s: string) => r.find((x) => x.fn.signature === s)!;

  it("covers all sixteen functions", () => {
    expect(r).toHaveLength(16);
  });

  it("can’t do exclusive or, if and only if, not both, or either conditional", () => {
    const impossible = r.filter((x) => !x.unit).map((x) => x.fn.name);
    expect(impossible.sort()).toEqual(["exclusive or", "if A then B", "if B then A", "if and only if", "not both"].sort());
  });

  it("does and, or and the conjoined negations with a positive threshold", () => {
    for (const s of ["0001", "0111", "0010", "0100", "0011", "0101", "0000"]) {
      expect(by(s).unit, s).toBeDefined();
      expect(by(s).needsThresholdZero, s).toBe(false);
    }
  });

  it("needs threshold 0 for the negations and for always", () => {
    for (const s of ["1100", "1010", "1000", "1111"]) {
      expect(by(s).needsThresholdZero, s).toBe(true);
      expect(signature(truthTable(by(s).unit!))).toBe(s);
    }
  });

  it("finds a unit that really computes each function it claims", () => {
    for (const x of r) if (x.unit) expect(signature(truthTable(x.unit))).toBe(x.fn.signature);
  });
});

describe("nets in time", () => {
  const column = (history: ReturnType<typeof runNet>, id: string) => history.map((a) => (a[id] ? "1" : "0")).join("");

  it("computes exclusive or two steps after the inputs", () => {
    const xor = net("xor") as Net;
    const h = runNet(xor, xor.schedule, 9);
    // A: 0101100, B: 0011100 → A⊕B: 0110000, shifted by two steps.
    expect(column(h, "A")).toBe("010110000");
    expect(column(h, "out")).toBe("000110000");
    for (let t = 2; t < h.length; t++) {
      const a = h[t - 2]!.A;
      const b = h[t - 2]!.B;
      expect(h[t]!.out, `t=${t}`).toBe(a !== b);
    }
  });

  it("feels heat, not cold, from a brief cold touch, and only cold from a long one", () => {
    const heat = net("heat") as Net;
    const h = runNet(heat, heat.schedule, 16);
    // N2 fires at t=1 alone, then at 6–9.
    expect(column(h, "N3")).toBe("0000100000001000");
    expect(column(h, "N4")).toBe("0000000011100000");
  });

  it("matches the paper’s formulas for heat and cold at every step", () => {
    const heat = net("heat") as Net;
    const schedule = { N1: [false, false, true, false, false, false, false], N2: [true, true, false, true, false, true, true] };
    const h = runNet(heat, schedule, 12);
    const n = (id: string, t: number) => (t >= 0 ? (h[t]?.[id] ?? false) : false);
    for (let t = 3; t < h.length; t++) {
      expect(h[t]!.N3, `N3 t=${t}`).toBe(n("N1", t - 1) || (n("N2", t - 3) && !n("N2", t - 2)));
      expect(h[t]!.N4, `N4 t=${t}`).toBe(n("N2", t - 2) && n("N2", t - 1));
    }
  });

  it("remembers through a circle until reset", () => {
    const memory = net("memory") as Net;
    const h = runNet(memory, memory.schedule, 10);
    // Set at t=1, reset at t=6.
    expect(column(h, "m")).toBe("0011111000");
  });

  it("knows which nets have circles", () => {
    expect(hasCircle(net("memory")!)).toBe(true);
    expect(hasCircle(net("xor")!)).toBe(false);
    expect(hasCircle(net("heat")!)).toBe(false);
  });

  it("counts two synapses from one source twice", () => {
    const double: Net = {
      ...NETS[0]!,
      neurons: [
        {
          id: "d",
          label: "d",
          threshold: 2,
          synapses: [
            { from: "A", kind: "excitatory" },
            { from: "A", kind: "excitatory" },
          ],
          x: 0,
          y: 0,
        },
      ],
    };
    expect(column(runNet(double, { A: [true] }, 2), "d")).toBe("01");
  });

  it("finds nets by id", () => {
    expect(net("nope")).toBeUndefined();
    expect(NETS.every((n) => n.outputs.every((o) => n.neurons.some((x) => x.id === o)))).toBe(true);
  });
});
