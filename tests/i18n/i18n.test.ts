import { afterEach, describe, expect, it, vi } from "vitest";
import { C_MAJOR_PENTATONIC, fail, LEVELS } from "../../src/core";
import { currentLocale, detectLocale, failText, levelText, LOCALES, localized, noteText, setLocale, t } from "../../src/i18n";

afterEach(() => setLocale("en"));

describe("détection de la langue", () => {
  it("prend la première langue traduite du navigateur, sans sa région", () => {
    expect(detectLocale(null, ["fr-CA", "en"])).toBe("fr");
    expect(detectLocale(null, ["en-US", "fr"])).toBe("en");
    expect(detectLocale(null, ["de-DE", "FR", "en"])).toBe("fr");
  });

  it("passe en anglais quand aucune langue n'est traduite", () => {
    expect(detectLocale(null, ["de", "ja"])).toBe("en");
    expect(detectLocale(null, [])).toBe("en");
  });

  it("donne la priorité au choix du joueur, s'il est valide", () => {
    expect(detectLocale("en", ["fr"])).toBe("en");
    expect(detectLocale("xx", ["fr"])).toBe("fr");
  });
});

describe("textes", () => {
  for (const locale of LOCALES) {
    it(`${locale} : chaque niveau a un nom et une consigne`, () => {
      expect(Object.keys(t(locale).levels).sort()).toEqual(LEVELS.map((l) => l.id).sort());
      for (const { name, hint } of Object.values(t(locale).levels)) {
        expect(name).not.toBe("");
        expect(hint).not.toBe("");
      }
    });
  }

  it("nomme les notes et les percussions dans la langue courante", () => {
    const names = () => [noteText("circle", 2, C_MAJOR_PENTATONIC), noteText("square", -1, C_MAJOR_PENTATONIC), noteText("square", 5, C_MAJOR_PENTATONIC), noteText("triangle", null, C_MAJOR_PENTATONIC), noteText("bar", 0, C_MAJOR_PENTATONIC)];
    expect(names()).toEqual(["E", "low A", "high C", "Hi-hat", "Bars"]);
    setLocale("fr");
    expect(names()).toEqual(["Mi", "La grave", "Do aigu", "Charleston", "Mesures"]);
  });

  it("traduit les actions refusées avec leurs précisions", () => {
    const occupied = fail("cell-occupied", { x: 3, y: 4 });
    const unavailable = fail("machine-unavailable", { kind: "printer" });
    expect([failText(occupied), failText(unavailable)]).toEqual(["Cell (3, 4) is already occupied", "Printer not available in this level"]);
    setLocale("fr");
    expect([failText(occupied), failText(unavailable)]).toEqual(["Case (3, 4) déjà occupée", "Imprimeur indisponible dans ce niveau"]);
  });

  it("réécrit les textes au changement de langue, jusqu'au désabonnement", () => {
    const write = vi.fn(() => levelText("mesures-charleston").name);
    const stop = localized(write);
    expect(write).toHaveLastReturnedWith("The Bar");
    setLocale("fr");
    expect(write).toHaveLastReturnedWith("La Mesure");
    setLocale("fr");
    expect(write).toHaveBeenCalledTimes(2);
    stop();
    setLocale("en");
    expect(currentLocale()).toBe("en");
    expect(write).toHaveBeenCalledTimes(2);
  });
});
