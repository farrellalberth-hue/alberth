# ALBERTH CAREER AI — CV Checker

**Status:** Public beta · published 14 December 2026  
**Live application:** https://alberth-career-ai-f6d2924e.base44.app  
**Portfolio entry:** https://alberth-portfolio-one.vercel.app/hire/

## Purpose

ALBERTH CAREER AI turns a candidate's PDF resume into structured career evidence. It extracts skills, work experience, education and projects, provides a transparent resume-readiness estimate, and can compare the resulting profile with the application's job catalog.

## Candidate workflow

1. Open the public application and create an account or sign in.
2. Upload a PDF resume (maximum 12 MB).
3. The app stores the original document using Base44 private file storage and creates a temporary signed URL with a five-minute expiry for extraction.
4. An authenticated server function sends the temporary file URL to the Base44 AI Gateway with a structured JSON schema.
5. The parser normalizes the returned fields and calculates a deterministic readiness estimate.
6. The app saves the parsed resume and related profile evidence for the signed-in account.
7. The candidate reviews the extracted data and can proceed to job matching.

## Engineering implementation

- **Frontend:** React 19, TanStack Start, Tailwind CSS and Lucide icons.
- **Application platform:** Base44 SDK and managed data entities.
- **AI extraction:** Base44 AI Gateway invoked from a server-side function with a structured response schema.
- **Input validation:** Zod validation for the server-function payload, PDF type check and 12 MB file-size limit.
- **Privacy controls:** resume upload uses private storage; parsing requires an authenticated user; resume and profile entities use row-level ownership rules tied to the current user.
- **Data model:** Resume, CareerProfile, ProfileSkill, WorkExperience, EducationRecord, PortfolioProject, JobMatch and AiRun.

The extraction prompt instructs the model to use only evidence present in the resume, avoid fabricating employers, dates, degrees, skills or achievements, and not infer protected characteristics.

## How the readiness score works

The displayed score is a structural completeness heuristic. It checks eight conditions:

1. Candidate name is present.
2. Headline is present.
3. Summary contains more than 40 characters.
4. At least five skills are extracted.
5. At least one work-experience entry is extracted.
6. At least one education entry is extracted.
7. At least one project is extracted.
8. At least one experience entry contains achievements.

The score is the percentage of satisfied checks, rounded to the nearest whole number. It is **not** an official score from an ATS vendor, a prediction of interview success, or a measure of a candidate's overall ability.

## Current limitations and disclosure

- PDF only; DOCX parsing is not implemented.
- A user account is required before uploading or reviewing a resume.
- Maximum uploaded PDF size is 12 MB.
- AI-extracted fields may contain errors and must be reviewed by the candidate.
- Job matching depends on the quality and coverage of the job catalog available in the app; it is not a guarantee of a job or interview.
- The public app is a beta and has not been independently penetration-tested or subjected to a formal privacy/security audit.
- The Base44-managed application source is maintained separately and is not included in this GitHub repository.

## Responsible use

Only upload a resume you own or are authorized to process. Review extracted details before using them in applications. Do not treat the readiness estimate or match score as an employment decision.
