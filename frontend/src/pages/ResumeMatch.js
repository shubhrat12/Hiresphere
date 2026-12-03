import { useState } from "react";
import { analyzeResume } from "../analysis/resumeAnalysis";
import "./ResumeMatch.css";

const LIMIT = 50000;
const SAMPLE_RESUME = "Skills: ReactJS, TypeScript, Postgres, Docker, JavaScript.\nProjects: Built a React dashboard with PostgreSQL. Automated deployment with Docker.\nNo experience with Kubernetes.";
const SAMPLE_JOB = "Required: React, TypeScript, PostgreSQL, Docker, Kubernetes and AWS.\nExperience building REST APIs is preferred.";

export default function ResumeMatch() {
  const [resume, setResume] = useState("");
  const [job, setJob] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState("system");
  const invalidate = () => { setResult(null); setError(""); };
  const clear = () => { setResume(""); setJob(""); invalidate(); };
  const sample = () => { setResume(SAMPLE_RESUME); setJob(SAMPLE_JOB); invalidate(); };
  const submit = (event) => {
    event.preventDefault();
    invalidate();
    try { setResult(analyzeResume(resume, job)); }
    catch (err) { setError(err.message || "Comparison failed. Please try again."); }
  };
  return (
    <div className="hs-match" data-theme={theme}>
      <header className="hs-header">
        <div className="hs-brand"><span aria-hidden="true" className="hs-mark">H</span> HireSphere</div>
        <label className="hs-theme">Theme
          <select value={theme} onChange={event => setTheme(event.target.value)}>
            <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
      </header>
      <main className="hs-main">
        <section className="hs-hero" aria-labelledby="hs-title">
          <p className="hs-kicker">RESUME TOOLS / SKILL COMPARISON</p>
          <h1 id="hs-title">Know what your resume is missing.</h1>
          <p>Compare your resume with a job description and see which recognized technical skills appear in both, with evidence from your own text.</p>
          <div className="hs-privacy">No account required · No AI API · Text processed in your browser</div>
        </section>
        <form className="hs-form" onSubmit={submit} noValidate>
          <div className="hs-inputs">
            <div className="hs-panel">
              <label htmlFor="hs-resume">Resume text</label>
              <p id="hs-resume-help">Copy and paste the text from your resume.</p>
              <textarea id="hs-resume" aria-describedby="hs-resume-help hs-resume-count" value={resume} maxLength={LIMIT} onChange={event => { setResume(event.target.value); invalidate(); }} placeholder="Paste your resume here..." rows={11} />
              <small id="hs-resume-count">{resume.length.toLocaleString()} / 50,000 characters</small>
            </div>
            <div className="hs-panel">
              <label htmlFor="hs-job">Job description</label>
              <p id="hs-job-help">Paste the posting you want to compare.</p>
              <textarea id="hs-job" aria-describedby="hs-job-help hs-job-count" value={job} maxLength={LIMIT} onChange={event => { setJob(event.target.value); invalidate(); }} placeholder="Paste the job description here..." rows={11} />
              <small id="hs-job-count">{job.length.toLocaleString()} / 50,000 characters</small>
            </div>
          </div>
          <div className="hs-actions">
            <button className="hs-primary" type="submit">Compare skills</button>
            <button className="hs-secondary" type="button" onClick={sample}>Try example</button>
            <button className="hs-secondary" type="button" onClick={clear}>Clear text</button>
          </div>
          {error && <p className="hs-error" role="alert">{error}</p>}
        </form>
        <div aria-live="polite" aria-atomic="true" className="hs-sr">
          {result && (result.score === null ? "No recognized skills detected." : result.matched + " of " + result.total + " detected skills matched.")}
        </div>
        {result && <section className="hs-results" aria-labelledby="hs-results-title">
          <h2 id="hs-results-title">Your comparison</h2>
          {result.score === null ? <div className="hs-panel">
            <h3>No recognized technical skills found</h3>
            <p>This version supports a limited software-engineering vocabulary. No score is calculated when no supported skills appear in the posting.</p>
          </div> : <>
            <div className="hs-summary hs-panel">
              <div><p className="hs-kicker">DETECTED SKILL COVERAGE</p><div className="hs-score">{result.score}%</div>
                <p>{result.matched} of {result.total} detected skills found in your resume.</p></div>
              <div><progress max={result.total} value={result.matched} aria-label="Detected skill coverage" /><p>Equal weight per distinct detected skill. This is not an employer ATS score or a measure of your eligibility.</p></div>
            </div>
            <div className="hs-result-list">
              {result.rows.map(row => <article className="hs-panel hs-result" key={row.skill}>
                <div className="hs-result-heading"><h3>{row.skill}</h3><span className={row.matched ? "hs-found" : "hs-missing"}>{row.matched ? "Mention found" : "Not found"}</span></div>
                <div className="hs-evidence"><div><h4>Job description</h4>{row.jobEvidence.map(text => <blockquote key={text}>{text}</blockquote>)}</div>
                  <div><h4>Resume evidence</h4>{row.matched ? row.resumeEvidence.map(text => <blockquote key={text}>{text}</blockquote>) : <p>No recognized mention. Add it only if you genuinely have this experience.</p>}</div></div>
              </article>)}
            </div>
          </>}
        </section>}
        <aside className="hs-note">
          <h2>How this works</h2>
          <p>The comparison uses a software-focused skill dictionary, equivalent aliases, basic negation rules and direct text matching. A mention does not establish proficiency. Preferred and mandatory skills are not separated yet; unsupported skills and contextual meanings may be missed or misclassified.</p>
          <p>Text is held only in this page's state, not saved or uploaded by this tool. Refreshing or clearing the page removes it from the application state. PDF import and saved resumes are not available yet.</p>
        </aside>
      </main>
      <footer className="hs-footer">HireSphere · Early development preview</footer>
    </div>
  );
}
