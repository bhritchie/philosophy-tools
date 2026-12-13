import { describe, expect, it } from "vitest";
import { EXAMPLES, HISTORIES, VIEWS, diodorus, philo } from "./index";

describe("conditionals", () => {
  it("Philo: false only with a true antecedent and false consequent", () => {
    expect(philo({ ante: true, cons: false })).toBe(false);
    expect(philo({ ante: true, cons: true })).toBe(true);
    expect(philo({ ante: false, cons: false })).toBe(true);
    expect(philo({ ante: false, cons: true })).toBe(true);
  });

  it("Diodorus: false if any moment has a true antecedent and false consequent", () => {
    const talking = HISTORIES.find((h) => h.id === "talking");
    expect(talking && diodorus(talking.moments)).toEqual({ true: false, failures: [3] });
    const light = HISTORIES.find((h) => h.id === "light");
    expect(light && diodorus(light.moments)).toEqual({ true: true, failures: [] });
  });

  it("“If it is day, it is day” is true on all views but inclusion", () => {
    const dup = EXAMPLES.find((e) => e.text === "If it is day, it is day.");
    expect(dup?.verdicts).toEqual({ philo: true, diodorus: true, chrysippus: true, emphasis: false });
    expect(VIEWS.map((v) => v.id)).toEqual(["philo", "diodorus", "chrysippus", "emphasis"]);
  });
});
