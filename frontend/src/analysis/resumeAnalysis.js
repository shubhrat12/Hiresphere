// Browser-only deterministic skills comparison. No network, storage, or AI.
export function analyzeResume(resumeText, jobText) {
  const maxLength = 50000;
  if (typeof resumeText !== "string" || typeof jobText !== "string" || !resumeText.trim() || !jobText.trim()) {
    throw new Error("Enter both resume text and a job description.");
  }
  if (resumeText.length > maxLength || jobText.length > maxLength) {
    throw new Error("Each input must be at most 50,000 characters.");
  }
  // Small, original software-focused vocabulary. Aliases represent equivalent terms only.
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
  // Preserve punctuation important to skill names, including C++, C# and .NET.
  const normalize = (s) => s.normalize("NFKC").replace(/[\u2010-\u2015]/g, "-").replace(/[ \t]+/g, " ");
  const clauses = (s) => normalize(s).split(/\r?\n|;\s*|[!?]\s+|\.\s+(?=[A-Z])|\s+\bbut\b\s+/i).map(x => x.trim()).filter(Boolean);
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Prefer longest aliases at overlapping positions, e.g. React Native is not React.
  const aliases = catalog.flatMap(([skill, ...names]) => names.map(alias => ({skill, alias}))).sort((a,b) => b.alias.length - a.alias.length);
  const patterns = aliases.map(({skill, alias}) => ({
    skill,
    re: new RegExp("(^|[^a-z0-9_+#])(" + escape(alias) + ")(?![a-z0-9_+#])", "gi")
  }));
  function scan(text) {
    const found = new Map();
    for (const clause of clauses(text)) {
      const hits = [];
      for (const {skill, re} of patterns) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(clause)) !== null) {
          const start = m.index + m[1].length, end = start + m[2].length;
          if (!hits.some(h => start < h.end && end > h.start)) hits.push({skill,start,end});
        }
      }
      for (const hit of hits) {
        const before = clause.slice(0,hit.start).slice(-110);
        const after = clause.slice(hit.end,hit.end+70);
        const negated = /\b(?:no\s+(?:prior\s+)?(?:experience|knowledge|familiarity)(?:\s+(?:with|in|of))?|not\s+(?:experienced|familiar|proficient)\s+(?:with|in)|never\s+(?:used|worked\s+with)|lack(?:s|ing)?\s+(?:of\s+)?(?:experience|knowledge)(?:\s+(?:with|in|of))?|without\s+(?:prior\s+)?experience\s+(?:with|in))\b[^.;!?]{0,80}$/i.test(before)
          || /\b(?:no\s+|not\s+)$/.test(before.toLowerCase())
          || /^\s*(?:experience\s+)?(?:is\s+)?not\s+(?:required|needed|necessary|used|known)\b/i.test(after);
        if (negated) continue;
        const snippet = clause.slice(Math.max(0,hit.start-100),Math.min(clause.length,hit.end+140));
        const entries = found.get(hit.skill) || [];
        if (entries.length < 3 && !entries.includes(snippet)) entries.push(snippet);
        found.set(hit.skill, entries);
      }
    }
    return found;
  }
  const job = scan(jobText), resume = scan(resumeText);
  const rows = [...job.entries()].map(([skill,jobEvidence]) => ({
    skill, matched: resume.has(skill), jobEvidence, resumeEvidence: resume.get(skill) || []
  })).sort((a,b) => Number(a.matched)-Number(b.matched) || (a.skill < b.skill ? -1 : a.skill > b.skill ? 1 : 0));
  const matched = rows.filter(row => row.matched).length;
  return {score: rows.length ? Math.round(matched / rows.length * 100) : null, matched, total: rows.length, rows};
}
