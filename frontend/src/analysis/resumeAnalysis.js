// Browser-only deterministic comparison. No network, storage, or AI.
export const MAX_INPUT_LENGTH = 50000;

const catalog = [
  ["JavaScript", "javascript", "js", "ecmascript"], ["TypeScript", "typescript", "ts"],
  ["Java", "java"], ["Python", "python"], ["C++", "c++", "cpp"],
  ["C#", "c#", "csharp"], [".NET", ".net", "dotnet"], ["Go", "golang", "go language"],
  ["Rust", "rust"], ["Kotlin", "kotlin"], ["Swift", "swift"], ["Ruby", "ruby"],
  ["PHP", "php"], ["Scala", "scala"], ["React", "react.js", "reactjs", "react"],
  ["React Native", "react native"], ["Angular", "angular", "angularjs"],
  ["Vue", "vue.js", "vuejs", "vue"], ["Next.js", "next.js", "nextjs"],
  ["Node.js", "node.js", "nodejs"], ["Express.js", "express.js", "expressjs"],
  ["FastAPI", "fastapi"], ["Django", "django"], ["Flask", "flask"],
  ["Spring Boot", "spring boot"], ["HTML", "html", "html5"], ["CSS", "css", "css3"],
  ["Tailwind CSS", "tailwind css", "tailwindcss"], ["SQL", "sql"],
  ["PostgreSQL", "postgresql", "postgres"], ["MySQL", "mysql"],
  ["SQLite", "sqlite"], ["MongoDB", "mongodb", "mongo db"], ["Redis", "redis"],
  ["Elasticsearch", "elasticsearch"], ["Docker", "docker"], ["Kubernetes", "kubernetes", "k8s"],
  ["AWS", "amazon web services", "aws"], ["Azure", "microsoft azure", "azure"],
  ["Google Cloud", "google cloud platform", "google cloud", "gcp"],
  ["Terraform", "terraform"], ["Linux", "linux"], ["Git", "git"],
  ["GitHub Actions", "github actions"], ["Jenkins", "jenkins"],
  ["CI/CD", "ci/cd", "continuous integration and delivery", "continuous integration and deployment"],
  ["REST API", "rest api", "rest apis", "restful api", "restful apis"],
  ["GraphQL", "graphql"], ["gRPC", "grpc"], ["Kafka", "apache kafka", "kafka"],
  ["RabbitMQ", "rabbitmq"], ["Jest", "jest"], ["Pytest", "pytest"],
  ["Selenium", "selenium"], ["Playwright", "playwright"],
  ["Machine learning", "machine learning"], ["PyTorch", "pytorch"],
  ["TensorFlow", "tensorflow"], ["Pandas", "pandas"], ["NumPy", "numpy"],
  ["Data structures", "data structures"], ["System design", "system design"],
  ["Microservices", "microservices", "microservice"], ["Agile", "agile"],
  ["Scrum", "scrum"], ["Accessibility", "accessibility", "wcag"],
];

const normalize = value => value.normalize("NFKC").replace(/[\u2010-\u2015]/g, "-").replace(/[ \t]+/g, " ");
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const aliases = catalog.flatMap(([skill, ...names]) => names.map(alias => ({ skill, alias }))).sort((a, b) => b.alias.length - a.alias.length);
const patterns = aliases.map(({ skill, alias }) => ({
  skill,
  re: new RegExp("(^|[^a-z0-9_+#])(" + escape(alias) + ")(?![a-z0-9_+#])", "gi"),
}));
const priorityRank = { mandatory: 3, preferred: 2, unclear: 1 };
const qualityRank = { "outcome-backed": 3, applied: 2, "mention-only": 1, none: 0 };

function sectionPriority(line) {
  if (line.length > 100) return null;
  if (/\b(?:preferred|nice[- ]to[- ]have|bonus|desired|desirable|a plus|advantages?)\b/i.test(line)) return "preferred";
  if (/\b(?:required|requirements|must[- ]have|minimum qualifications?|essential qualifications?)\b/i.test(line)) return "mandatory";
  if (/^(?:other(?: skills?)?|additional(?: skills?)?|responsibilities|skills|qualifications|what you(?:'|’)ll do)\s*:?[\s-]*$/i.test(line)) return "unclear";
  return null;
}

function segments(text) {
  let activePriority = "unclear";
  const result = [];
  for (const rawLine of normalize(text).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const headingPriority = sectionPriority(line);
    if (headingPriority) activePriority = headingPriority;
    for (const clause of line.split(/;\s*|[!?]\s+|\.\s+(?=[A-Z])|\s+\bbut\b\s+/i)) {
      if (clause.trim()) result.push({ text: clause.trim(), sectionPriority: activePriority });
    }
  }
  return result;
}

function isNegated(text, start, end) {
  const before = text.slice(0, start).slice(-110);
  const after = text.slice(end, end + 80);
  return /\b(?:no\s+(?:prior\s+)?(?:experience|knowledge|familiarity)(?:\s+(?:with|in|of))?|not\s+(?:experienced|familiar|proficient)\s+(?:with|in)|never\s+(?:used|worked\s+with)|lack(?:s|ing)?\s+(?:of\s+)?(?:experience|knowledge)(?:\s+(?:with|in|of))?|without\s+(?:prior\s+)?experience\s+(?:with|in))\b[^.;!?]{0,80}$/i.test(before)
    || /\b(?:no\s+|not\s+)$/.test(before.toLowerCase())
    || /^\s*(?:experience\s+)?(?:is\s+)?not\s+(?:required|needed|necessary|used|known)\b/i.test(after);
}

function requirementPriority(text, start, end, inheritedPriority) {
  const around = text.slice(Math.max(0, start - 90), Math.min(text.length, end + 90));
  const after = text.slice(end, Math.min(text.length, end + 60));
  if (/^\s*(?:experience\s+)?(?:is\s+)?not\s+(?:required|needed|necessary|essential)\b/i.test(after)) return "excluded";
  if (/\b(?:preferred|nice[- ]to[- ]have|bonus|desired|desirable|a plus|advantage|optional)\b/i.test(around)) return "preferred";
  if (/\b(?:required|must|need(?:ed)?|minimum|essential|mandatory|shall)\b/i.test(around)) return "mandatory";
  return inheritedPriority || "unclear";
}

function evidenceQuality(text) {
  const action = /\b(?:built|created|developed|implemented|designed|deployed|automated|migrated|optimized|improved|reduced|increased|led|managed|maintained|integrated|delivered|launched|scaled|tested|debugged|secured|used|using|worked\s+with)\b/i.test(text);
  const measurable = /(?:\$|\b\d+(?:\.\d+)?\s*(?:%|x|k|m|million|billion|users?|requests?|seconds?|minutes?|hours?|days?|projects?|services?|applications?|teams?|people)\b)/i.test(text);
  if (action && measurable) return "outcome-backed";
  if (action) return "applied";
  return "mention-only";
}

function scan(text, kind) {
  const found = new Map();
  for (const segment of segments(text)) {
    const hits = [];
    for (const { skill, re } of patterns) {
      re.lastIndex = 0;
      let match;
      while ((match = re.exec(segment.text)) !== null) {
        const start = match.index + match[1].length;
        const end = start + match[2].length;
        if (!hits.some(hit => start < hit.end && end > hit.start)) hits.push({ skill, start, end });
      }
    }
    for (const hit of hits) {
      if (kind === "resume" && isNegated(segment.text, hit.start, hit.end)) continue;
      const priority = kind === "job" ? requirementPriority(segment.text, hit.start, hit.end, segment.sectionPriority) : null;
      if (priority === "excluded") continue;
      const snippet = segment.text.slice(Math.max(0, hit.start - 100), Math.min(segment.text.length, hit.end + 140));
      const existing = found.get(hit.skill) || { evidence: [], priority: "unclear", quality: "none" };
      if (existing.evidence.length < 3 && !existing.evidence.includes(snippet)) existing.evidence.push(snippet);
      if (priority && priorityRank[priority] > priorityRank[existing.priority]) existing.priority = priority;
      if (kind === "resume") {
        const quality = evidenceQuality(segment.text);
        if (qualityRank[quality] > qualityRank[existing.quality]) existing.quality = quality;
      }
      found.set(hit.skill, existing);
    }
  }
  return found;
}

function coverage(rows, priority) {
  const relevant = priority ? rows.filter(row => row.priority === priority) : rows;
  const matched = relevant.filter(row => row.matched).length;
  return { matched, total: relevant.length, score: relevant.length ? Math.round(matched / relevant.length * 100) : null };
}

function recommendationsFor(rows) {
  const recommendations = [];
  for (const row of rows) {
    if (!row.matched) {
      const level = row.priority === "mandatory" ? "required" : row.priority === "preferred" ? "preferred" : "listed";
      recommendations.push({
        kind: `missing-${row.priority}`,
        skill: row.skill,
        rank: row.priority === "mandatory" ? 1 : row.priority === "preferred" ? 3 : 5,
        message: `${row.skill} appears ${level} in this posting, but no recognized resume mention was found. Add it only if it truthfully reflects your experience.`,
      });
    } else if (row.evidenceQuality === "mention-only") {
      recommendations.push({
        kind: "strengthen-evidence",
        skill: row.skill,
        rank: row.priority === "mandatory" ? 2 : 4,
        message: `${row.skill} is mentioned, but the detected evidence does not show how you used it. If accurate, connect it to a real project, action, or responsibility.`,
      });
    } else if (row.evidenceQuality === "applied") {
      recommendations.push({
        kind: "add-outcome",
        skill: row.skill,
        rank: 6,
        message: `${row.skill} has applied evidence. If you know a truthful result, scale, or outcome, adding it could make that evidence clearer.`,
      });
    }
  }
  return recommendations.sort((a, b) => a.rank - b.rank || a.skill.localeCompare(b.skill)).slice(0, 6);
}

export function analyzeResume(resumeText, jobText) {
  if (typeof resumeText !== "string" || typeof jobText !== "string" || !resumeText.trim() || !jobText.trim()) {
    throw new Error("Enter both resume text and a job description.");
  }
  if (resumeText.length > MAX_INPUT_LENGTH || jobText.length > MAX_INPUT_LENGTH) {
    throw new Error("Each input must be at most 50,000 characters.");
  }

  const job = scan(jobText, "job");
  const resume = scan(resumeText, "resume");
  const rows = [...job.entries()].map(([skill, jobMatch]) => {
    const resumeMatch = resume.get(skill);
    return {
      skill,
      matched: Boolean(resumeMatch),
      priority: jobMatch.priority,
      jobEvidence: jobMatch.evidence,
      resumeEvidence: resumeMatch?.evidence || [],
      evidenceQuality: resumeMatch?.quality || "none",
    };
  }).sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority]
    || Number(a.matched) - Number(b.matched)
    || a.skill.localeCompare(b.skill));

  const overall = coverage(rows);
  return {
    score: overall.score,
    matched: overall.matched,
    total: overall.total,
    coverage: {
      mandatory: coverage(rows, "mandatory"),
      preferred: coverage(rows, "preferred"),
      unclear: coverage(rows, "unclear"),
    },
    rows,
    recommendations: recommendationsFor(rows),
  };
}
