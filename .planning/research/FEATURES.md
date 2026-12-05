# Feature Research

**Domain:** AI-Powered Professional Digital Twin & Career Readiness Platform
**Researched:** 2026-12-05
**Confidence:** HIGH (grounded in Capabl's 12 core capabilities and 10 Google Stitch reference screens)

## Feature Landscape

### Table Stakes (Core Platform Capabilities)

| Capability | User Expectation | Complexity | Primary Page(s) |
|------------|------------------|------------|-----------------|
| Authentication & Session Persistence | Email/password + Google OAuth sign-in, forgot password, persistent session, 2FA settings | MEDIUM | Authentication, Settings |
| Guided Multi-Step Onboarding | 8-step setup capturing profile, education, target role, core stack, resume upload, GitHub connect, projects/certs, Twin generation | MEDIUM | Onboarding |
| Resume Upload & Parsing | Drag-and-drop PDF/DOCX up to 10MB; extract skills, roles, and experience claims | MEDIUM | Onboarding, Settings |
| GitHub Integration | OAuth connection, repository listing, commit/language indexing, manual resync & disconnect | MEDIUM | Onboarding, Settings, My Digital Twin |
| Project & Certificate Evidence | Attach repos, live deployments, and certificate metadata as evidence backing skills | MEDIUM | Onboarding, My Digital Twin |
| AI-Powered Skill Extraction | Map raw evidence into normalized skill categories with confidence/proficiency scores | HIGH | Onboarding, My Digital Twin |
| Professional Digital Twin Profile | Overview KPIs, Skill Radar + Growth toggle, Skill Categories, Evidence-Backed ledger, Activity feed, Shareable Twin link | HIGH | Main Dashboard, My Digital Twin |
| Practical Coding Assessments | Split-pane Coding Arena with problem prompt, constraints, Monaco Editor, Run/Submit, test cases, time/space & AI feedback | HIGH | Coding Arena |
| Technical Interview Simulation | Adaptive AI interviewer ("Aria"), role/difficulty config, live prompt, voice/text transcription, live rubric telemetry | HIGH | AI Interview |
| Workplace Task Simulations | Scenario-based architecture, debugging, and trade-off assessments integrated into Skill Assessment & Interview flows | HIGH | Skill Assessment / AI Interview / Coding Arena |
| Skill Gap Analysis & Career Readiness | Target role benchmark comparison, Readiness Score ring (`%`), missing vs. partial vs. verified skills | MEDIUM | Main Dashboard, Skill Analytics, Career Roadmap |
| Personalized Learning Roadmap | Interactive expandable week-by-week milestone timeline, task checkboxes, curated resources | MEDIUM | Career Roadmap |
| Continuous Profile Updates | Completing an arena challenge, interview, or GitHub sync automatically updates Twin scores and activity history | HIGH | Cross-cutting |

### Differentiators (Competitive Advantage)

- **Artifact-to-Skill Provenance:** Every skill percentage on `My Digital Twin` links to concrete evidence (`Coding Arena #402`, `GitHub Repo`, `AI Interview`) rather than opaque self-ratings.
- **Unified Multi-Modal Evaluation:** Combines static artifact mining (GitHub + Resume) with live dynamic verification (Coding Arena + AI Interview + Workplace Tasks).
- **Benchmark-Calibrated Readiness:** Compares the user's Twin directly against target role percentiles (e.g., Senior Full-Stack Engineer P75).
- **High-Craft Dark Analytical UX:** Obsidian `#080808`/`#131313` minimalism with electric cobalt `#4055FF` focus and tabular numeric alignment.

### Anti-Features (Explicitly Avoid)

| Anti-Feature | Why Problematic | Capabl Alternative |
|--------------|-----------------|--------------------|
| Claiming AI scores are formally accredited certifications | Misleading, legally risky, undermines trust | Explicitly label all Twin badges & scores as **AI-evaluated, evidence-backed platform assessments** |
| Keyword-only resume matching | Produces generic "AI slop" profiles with no proof | Require artifact/assessment provenance or mark unverified claims clearly |
| Unbounded interview/coding prompts without rubrics | Non-reproducible scoring and hallucinated feedback | Structured rubric dimensions (Technical Accuracy, Communication, Problem Solving, Code Quality) |
| Over-animated dashboard clutter | Hurts readability in dense analytical views | Reserve motion for subtle staggered card reveals, progress rings, and landing hero |

## Feature Dependencies

```
Auth & User Session
  └──► Onboarding (8 steps)
         ├──► Resume Analysis + GitHub Sync + Project/Cert Evidence
         │      └──► AI Skill Extraction ──► Professional Digital Twin (v1)
         │                                       ├──► Main Dashboard
         │                                       ├──► Skill Gap Analysis & Readiness
         │                                       │      └──► Career Roadmap
         │                                       └──► Skill Analytics
         └──► Practical Coding Arena + AI Interview + Workplace Task Sims
                └──► Continuous Digital Twin Score & Activity Updates
```

---
*Researched: 2026-12-05*
