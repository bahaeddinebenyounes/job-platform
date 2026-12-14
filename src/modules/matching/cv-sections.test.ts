import { describe, expect, it } from "vitest";
import {
  parseEducation,
  parseExperiences,
  parseHeader,
  parseLanguages,
  parseSkills,
  splitSections,
} from "./cv-sections";

describe("CV section parsing", () => {
  it("only detects catalog skills inside the skills section", () => {
    const sections = splitSections([
      "Développeuse web · Nabeul",
      "COMPÉTENCES TECHNIQUES",
      "React, Node.js, PostgreSQL, Docker, JavaFX, MySQL",
      "PROJETS ACADÉMIQUES",
      "paiement Stripe, QR codes et API REST sécurisée par JWT",
      "À PROPOS",
      "artificielle. Rigoureuse et organisée avec de solides compétences en équipe",
    ].join("\n"));

    expect(parseSkills(sections.skills)).toEqual(expect.arrayContaining([
      "React", "Node.js", "PostgreSQL", "Docker", "JavaFX", "MySQL",
    ]));
    expect(parseSkills(sections.skills)).not.toEqual(expect.arrayContaining([
      "Stripe", "QR code", "API REST", "JWT", "Communication",
    ]));
  });

  it("resolves accent-insensitive profession and location in the header", () => {
    const result = parseHeader(
      "Développeuse web · Nabeul, Tunisie",
      "Développeuse web rigoureuse avec de l’expérience.",
      [{ nameFr: "Développeur web", slug: "web-developer" }],
      [{ id: "nabeul", name: "Nâbeul" }],
    );

    expect(result.professionName).toBe("Développeur web");
    expect(result.placeId).toBe("nabeul");
    expect(result.bio).toContain("rigoureuse");
  });

  it("does not mistake a profile sentence for a job title", () => {
    const result = parseHeader(
      "Rigoureuse et organisée avec de solides compétences en software engineer et travail d’équipe.",
      "",
      [],
      [],
    );

    expect(result.professionName).toBeNull();
  });

  it("matches exact skill names instead of substrings", () => {
    expect(parseSkills("JavaScript")).toEqual(["JavaScript"]);
  });

  it("parses supported languages and proficiency levels from their section", () => {
    expect(parseLanguages([
      "Arabe (natif)",
      "Français (courant)",
      "Anglais (avancé)",
      "Allemand B1",
    ].join("\n"))).toEqual([
      { languageCode: "ar", level: "NATIVE" },
      { languageCode: "fr", level: "C1" },
      { languageCode: "en", level: "B2" },
      { languageCode: "de", level: "B1" },
    ]);
  });

  it("parses experience date ranges, location, current role, and removes duplicates", () => {
    const experiences = parseExperiences([
      "Développeur full stack chez Acme",
      "Tunis | janv. 2022 – Présent",
      "Missions : développement et maintenance d’API.",
      "Développeur Full Stack chez ACME",
      "TUNIS | janvier 2022 – présent",
    ].join("\n"), [{ id: "tunis", name: "Tunis" }]);

    expect(experiences).toHaveLength(1);
    expect(experiences[0]).toMatchObject({
      title: "Développeur full stack",
      companyName: "Acme",
      location: "Tunis",
      isCurrent: true,
    });
    expect(experiences[0].startDate?.getUTCFullYear()).toBe(2022);
    expect(experiences[0].endDate).toBeNull();
  });

  it("uses a lone graduation year as end date and never marks it current", () => {
    const result = parseEducation("Institut X – Licence en informatique\n2022");

    expect(result.educationLevel).toBe("LICENCE");
    expect(result.educations).toHaveLength(1);
    expect(result.educations[0].startDate).toBeNull();
    expect(result.educations[0].endDate?.getUTCFullYear()).toBe(2022);
    expect(result.educations[0].isCurrent).toBe(false);
  });

  it("selects the highest detected education level", () => {
    const result = parseEducation([
      "ITBS – Études Préparatoires Intégrés",
      "2020 – 2022",
      "Université de Tunis – Master en Informatique",
      "2022 – Présent",
    ].join("\n"));

    expect(result.educationLevel).toBe("MASTER");
    expect(result.educations).toHaveLength(2);
  });
});
