import { analyzeResume } from "./resumeAnalysis";

const cases = [
  {
    "n": "matches aliases case-insensitively",
    "r": "Built ReactJS apps with Postgres and AWS.",
    "j": "React.js, PostgreSQL, Amazon Web Services",
    "s": 100,
    "m": 3,
    "t": 3
  },
  {
    "n": "does not match Java inside JavaScript",
    "r": "JavaScript",
    "j": "Java",
    "s": 0,
    "m": 0,
    "t": 1
  },
  {
    "n": "does not confuse Docker and Kubernetes",
    "r": "Docker",
    "j": "Docker and K8s",
    "s": 50,
    "m": 1,
    "t": 2
  },
  {
    "n": "preserves punctuation in C++ and C#",
    "r": "C++",
    "j": "C++, C#",
    "s": 50,
    "m": 1,
    "t": 2
  },
  {
    "n": "does not equate React Native and React",
    "r": "React Native",
    "j": "React",
    "s": 0,
    "m": 0,
    "t": 1
  },
  {
    "n": "ignores explicitly negated experience",
    "r": "No experience with Kubernetes or Docker. Built Python tools.",
    "j": "Kubernetes, Docker, Python",
    "s": 33,
    "m": 1,
    "t": 3
  },
  {
    "n": "ignores explicitly not-required skills",
    "r": "Python",
    "j": "Python. Kubernetes is not required.",
    "s": 100,
    "m": 1,
    "t": 1
  },
  {
    "n": "deduplicates repeated requirements",
    "r": "Python",
    "j": "Python, Python, Python",
    "s": 100,
    "m": 1,
    "t": 1
  },
  {
    "n": "returns no score for unsupported job text",
    "r": "Python",
    "j": "Compassionate dental assistant",
    "s": null,
    "m": 0,
    "t": 0
  },
  {
    "n": "does not match Git inside GitHub",
    "r": "GitHub Actions",
    "j": "Git",
    "s": 0,
    "m": 0,
    "t": 1
  },
  {
    "n": "does not infer SQL from PostgreSQL",
    "r": "PostgreSQL",
    "j": "SQL",
    "s": 0,
    "m": 0,
    "t": 1
  },
  {
    "n": "does not confuse Go with ordinary words",
    "r": "Ready to go above and beyond",
    "j": "Golang",
    "s": 0,
    "m": 0,
    "t": 1
  },
  {
    "n": "returns source evidence",
    "r": "Developed services using Python",
    "j": "Python required",
    "s": 100,
    "m": 1,
    "t": 1
  }
];

test.each(cases)("$n", ({r,j,s,m,t}) => {
  const actual = analyzeResume(r,j);
  expect(actual).toMatchObject({score:s,matched:m,total:t});
  actual.rows.filter(row => row.matched).forEach(row => expect(row.resumeEvidence.length).toBeGreaterThan(0));
});

test.each([["","Python"],["Python",""],["x".repeat(50001),"Python"]])("rejects invalid input", (r,j) => {
  expect(() => analyzeResume(r,j)).toThrow();
});

test("identical inputs give identical results", () => {
  expect(analyzeResume("Python","Python Docker")).toEqual(analyzeResume("Python","Python Docker"));
});

test("separates mandatory, preferred and unclear requirements", () => {
  const result = analyzeResume(
    "Built Python services. Skills: Docker.",
    "Required qualifications\nPython\nPreferred qualifications\nDocker\nBonus: AWS\nOther skills\nKubernetes exposure"
  );
  expect(result.coverage.mandatory).toEqual({matched:1,total:1,score:100});
  expect(result.coverage.preferred).toEqual({matched:1,total:2,score:50});
  expect(result.coverage.unclear).toEqual({matched:0,total:1,score:0});
  expect(result.rows.find(row => row.skill === "Kubernetes").priority).toBe("unclear");
});

test("classifies evidence quality without claiming proficiency", () => {
  const result = analyzeResume(
    "Skills: Docker. Built Python services used by 200 users.",
    "Docker and Python are required."
  );
  expect(result.rows.find(row => row.skill === "Docker").evidenceQuality).toBe("mention-only");
  expect(result.rows.find(row => row.skill === "Python").evidenceQuality).toBe("outcome-backed");
  expect(result.recommendations.find(item => item.skill === "Docker").kind).toBe("strengthen-evidence");
});

test("prioritizes truthful recommendations for missing mandatory skills", () => {
  const result = analyzeResume("Built Python tools.", "Docker is required. Python is preferred.");
  expect(result.recommendations[0]).toMatchObject({kind:"missing-mandatory",skill:"Docker"});
  expect(result.recommendations[0].message).toMatch(/only if it truthfully reflects/i);
});
