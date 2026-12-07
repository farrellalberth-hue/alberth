# Alberth Farrell Hartimin

**Independent Web Developer | Business Applications | AI-Assisted Development**

I build web interfaces and business workflow prototypes. I am a student seeking junior, part-time, freelance, or other remote development opportunities. My development work is independent project experience, not prior employment as a software engineer.

## Selected work

| Project | Engineering evidence | Status |
| --- | --- | --- |
| **Transaction Lab** | JavaScript domain logic, inventory validation, invoice generation, local persistence and automated tests | Browser-only demo |
| **Developer Portfolio** | HTML, CSS, JavaScript, responsive layouts and interactive project navigation | Static website |
| **Alberth ERP** | Business workflow and data-model prototype on Base44 | Prototype; public access may require sign-in |
| **Learning Journey** | Structured learning library, information architecture and interactive navigation | [Live project](https://farrellalberth-hue.github.io/alberth/journey/) |
| **Alberth Experiment** | Interactive product visualization and interface controls | Creative UI experiment; external source not included here |

### Start with Transaction Lab

- [Recruiter portfolio](https://alberth-portfolio-one.vercel.app/hire/)
- [Interactive demo](https://alberth-portfolio-one.vercel.app/hire/demo/)
- [Business logic](hire/demo/model.mjs)
- [Unit tests](hire/tests/model.test.mjs)
- [Architecture and run instructions](hire/README.md)
- [Quality report and limitations](hire/QUALITY_REPORT.md)

The demo validates order quantities, prevents overselling, deducts inventory, records audit events and prevents duplicate invoices for an order. It uses browser localStorage and is not a multi-user backend or a production ERP.

## Learning Journey

A personal learning platform that organizes multidisciplinary study materials into a navigable digital library. It demonstrates information architecture, content organization and web interface development, rather than formal certifications or subject mastery.

- [Explore Learning Journey](https://farrellalberth-hue.github.io/alberth/journey/)
- [Browse source](journey/)

## Run locally

```bash
git clone https://github.com/farrellalberth-hue/alberth.git
cd alberth
python -m http.server 8000
```

Open http://localhost:8000/hire/ or http://localhost:8000/hire/demo/.

Run the JavaScript test suite with a modern Node.js version:

```bash
node --test hire/tests/*.test.mjs
```

## Repository structure

```text
hire/              Recruiter portfolio and transaction demo
hire/demo/         Browser application and domain logic
hire/tests/        Automated tests
journey/           Learning Journey pages
learning-data/     Learning content and datasets
docs/              Project case studies and engineering checklist
.github/workflows/ Repository automation
index.html         Original portfolio landing page
```

The original site also contains historical stylesheet and JavaScript iterations, learning pages, and creative experiments. These are not presented as separate production applications. Legacy assets need further consolidation.

## Technical scope

- Demonstrated here: HTML, CSS, JavaScript, browser state, validation and domain-rule tests.
- Tools used across projects: GitHub, Vercel, Cloudflare, Railway, Base44, OpenAI and Claude.
- Next engineering priorities: TypeScript, authenticated APIs, relational persistence, integration tests and deployment observability.

External projects have separate hosting and source availability. This repository does not contain their full implementation. No client outcomes, performance benchmarks or production security guarantees are claimed. AI assistance is used in development; understanding, reviewing and verifying the resulting code remains essential.

## Links

- [GitHub](https://github.com/farrellalberth-hue)
- [Portfolio](https://alberth-portfolio-one.vercel.app/hire/)
- [Project case studies](docs/PROJECT_CASE_STUDIES.md)
- [Engineering evidence checklist](docs/ENGINEERING_EVIDENCE.md)
