// Synthetic draw/statistics for browser tests only; never execute on production.
if (db.getName() !== "lotodb") throw new Error("Unexpected CI database");
db.historique.replaceOne(
  { _id: "ci-playwright-draw" },
  {
    _id: "ci-playwright-draw", dateDeTirage: ISODate("2024-01-06T12:00:00Z"),
    anneeNumeroDeTirage: 2024001, jourDeTirage: "Samedi",
    boule1: 1, boule2: 12, boule3: 23, boule4: 34, boule5: 45,
    numeroChance: 6, combinaisonGagnante: "1-12-23-34-45"
  },
  { upsert: true }
);
db.predictions.replaceOne(
  { _id: "ci-playwright-statistics" },
  {
    _id: "ci-playwright-statistics", probableNumbers: [1, 12, 23, 34, 45],
    probableChance: 6, sortieRates: {"1": 10, "12": 12, "23": 8, "34": 10, "45": 9}
  },
  { upsert: true }
);
