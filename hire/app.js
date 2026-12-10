(() => {
  'use strict';
  const roles = {
    frontend: { number: '01', title: 'Frontend Developer',
      summary: 'Interactive interfaces backed by clear JavaScript state, input validation and reproducible UI behavior.',
      evidence: ['Working order/inventory browser demo', 'Responsive portfolio interface and accessible controls', 'Native Node.js tests for core JavaScript business rules'],
      url: 'demo/', cta: 'TRY THE JAVASCRIPT DEMO ↗' },
    fullstack: { number: '02', title: 'Full-Stack Intern',
      summary: 'Exploring how product interfaces connect to business-domain rules, APIs, relational data and safe transactions.',
      evidence: ['Business-app prototype with customer, supplier, product, sales and purchase models', 'Public browser demo with visible business rules', 'Database-backed multi-user transactions remain unverified in this repository'],
      url: 'https://github.com/farrellalberth-hue/alberth/blob/main/docs/ENGINEERING_EVIDENCE.md',
      cta: 'REVIEW THE ENGINEERING CHECKLIST ↗' },
    aiapp: { number: '03', title: 'AI Application Developer',
      summary: 'Prototyping document workflows where extracted information is reviewed before consequential actions. This is not yet a publicly verifiable production AI service.',
      evidence: ['Alberth Workflow AI is a private, access-controlled prototype', 'Public source and end-to-end OCR / model extraction are not verified', 'Persistent storage, email delivery and production security remain unverified'],
      url: 'https://github.com/farrellalberth-hue/alberth/blob/main/docs/AI_WORKFLOW_CASE_STUDY.md', cta: 'READ AI WORKFLOW SCOPE ↗' },
  };
  const roleButtons = [...document.querySelectorAll('[data-role]')];
  const $ = (id) => document.getElementById(id);
  for (const button of roleButtons) {
    button.addEventListener('click', () => {
      const role = roles[button.dataset.role];
      if (!role) return;
      roleButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      $('role-panel').querySelector('.label').textContent = `SELECTED HIRING LENS / ${role.number}`;
      $('role-heading').textContent = role.title;
      $('role-summary').textContent = role.summary;
      const list = $('role-evidence');
      list.replaceChildren();
      for (const evidence of role.evidence) {
        const li = document.createElement('li');
        li.textContent = evidence;
        list.appendChild(li);
      }
      $('role-link').setAttribute('href', role.url);
      $('role-link').textContent = role.cta;
      $('role-link').setAttribute('target', role.url.startsWith('https://') ? '_blank' : '_self');
      $('role-link').setAttribute('rel', 'noopener noreferrer');
    });
  }
  const filters = [...document.querySelectorAll('[data-filter]')];
  const projects = [...document.querySelectorAll('[data-kind]')];
  for (const filter of filters) {
    filter.addEventListener('click', () => {
      const selected = filter.dataset.filter;
      filters.forEach((btn) => btn.setAttribute('aria-pressed', String(btn === filter)));
      const visible = projects.filter((project) => selected === 'all' || project.dataset.kind === selected);
      projects.forEach((project) => { project.hidden = !visible.includes(project); });
      $('result-count').textContent = `${visible.length} PROJECT${visible.length === 1 ? '' : 'S'}`;
    });
  }
  $('copy-summary').addEventListener('click', async () => {
    const summary = 'Alberth Farrell Hartimin — independent web developer and student. Portfolio: https://alberth-portfolio-one.vercel.app/hire/ | GitHub: https://github.com/farrellalberth-hue/alberth | Review the JavaScript Transaction Lab, automated tests, business-app prototype and AI workflow project notes. Open to junior developer and internship opportunities.';
    try {
      await navigator.clipboard.writeText(summary);
      $('copy-message').textContent = 'Candidate summary copied.';
    } catch {
      $('copy-message').textContent = 'Clipboard unavailable here. Use the page URL to share the portfolio.';
    }
  });
})();