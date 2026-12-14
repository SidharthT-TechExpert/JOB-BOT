/**
 * lib/resumeBuilder.js
 * Generates XSS-safe, ATS-compliant, 2-page detailed A4 HTML/PDF resumes tailored for:
 * - Full Stack Developer / Software Engineer – Full Stack
 * - Node.js Developer & Backend Developer
 * - React Developer
 *
 * Uses @page { size: A4; margin: 0; } + per-page .page-block padding so Chrome/Edge
 * browser print never injects a "localhost:3000" URL footer/header on exported PDFs.
 */

const { escapeHtml, sanitizeHttpUrl } = require('./security');

function selectFeaturedProjects(projects = []) {
  const ordered = [];
  const seen = new Set();
  const priorityPatterns = [/speak/i, /hired|buildmatrix/i, /quickbite/i, /electro/i, /spotify|doka/i, /attendance/i];

  for (const rx of priorityPatterns) {
    const match = projects.find(p => rx.test(p.title || '') && !seen.has(p.title));
    if (match) {
      seen.add(match.title);
      ordered.push(match);
    }
  }
  for (const p of projects) {
    if (!seen.has(p.title)) {
      seen.add(p.title);
      ordered.push(p);
    }
  }
  return ordered;
}

function buildRoleHeadline(profile, targetTitle, roleCategory) {
  const roleContext = `${targetTitle} ${roleCategory}`;
  if (/node|backend/i.test(roleContext)) {
    return 'Backend Developer | Node.js & NestJS | API Development | Application Architecture';
  }
  if (/react|frontend/i.test(roleContext)) {
    return 'Full Stack & React Developer | Node.js | TypeScript | Frontend & API Architecture';
  }
  return profile.headline || 'Full Stack Developer | Backend Engineering | API Development | Application Architecture';
}

function buildRoleSummary(profile, targetTitle, roleCategory, matchedTags) {
  const stack = matchedTags.slice(0, 5).join(', ') || 'JavaScript, TypeScript, Node.js, NestJS, React, MongoDB, PostgreSQL';
  const roleContext = `${targetTitle} ${roleCategory}`;

  if (/node|backend/i.test(roleContext)) {
    return `Backend & Node.js Developer with a strong JavaScript and TypeScript foundation, specializing in NestJS modular monoliths, RESTful APIs, WebSockets, and PostgreSQL/MongoDB/Redis architecture (${stack}). Proven record designing multi-role RBAC systems, integrating WhatsApp and Razorpay payment webhooks, enforcing Argon2id/JWT rotation security, and deploying production applications across GCP, Railway, and Cloudflare R2.`;
  }
  if (/react|frontend/i.test(roleContext)) {
    return `Full Stack & React Developer experienced building responsive React and React Native (Expo) interfaces backed by resilient Node.js and NestJS APIs (${stack}). Skilled at translating complex operational workflows into clean frontend-backend integrations, real-time Socket.io interfaces, Zustand/TanStack state management, and secure multi-role applications deployed in production.`;
  }
  return `Full Stack Developer with a strong JavaScript/TypeScript and Node.js foundation, specializing in backend engineering, API development, and modular application architecture with React, NestJS, MongoDB, PostgreSQL, and Redis (${stack}). Proven record delivering production-deployed platforms, WhatsApp and Razorpay integrations, Argon2id/JWT rotation security, and 5-member team engineering builds.`;
}

function formatProjectLinks(p) {
  const liveUrl = sanitizeHttpUrl(p.liveUrl, '');
  const githubUrl = sanitizeHttpUrl(p.githubUrl, '');
  const demoUrl = sanitizeHttpUrl(p.demoUrl, '');

  const parts = [];
  if (liveUrl) {
    const liveLabel = p.liveNote ? `Live (${escapeHtml(p.liveNote)})` : 'Live Demo';
    parts.push(`<a href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer">${liveLabel}</a>`);
  } else if (p.liveNote) {
    parts.push(`<span class="link-note">${escapeHtml(p.liveNote)}</span>`);
  }

  if (githubUrl) {
    const ghLabel = p.githubLabel ? escapeHtml(p.githubLabel) : 'GitHub';
    parts.push(`<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">${ghLabel}</a>`);
  } else if (p.repoNote) {
    parts.push(`<span class="link-note">${escapeHtml(p.repoNote)}</span>`);
  }

  if (demoUrl) {
    parts.push(`<a href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener noreferrer">Demo Video</a>`);
  }

  return parts.join(' &middot; ');
}

function renderProjectEntry(p, maxBullets) {
  const bullets = (p.bulletPoints || []).slice(0, maxBullets);
  const projectLinks = formatProjectLinks(p);
  return `
    <div class="project-entry">
      <div class="entry-header">
        <span class="entry-title">${escapeHtml(p.title)}</span>
        <span class="entry-links">${projectLinks}</span>
      </div>
      <div class="entry-sub"><strong>Stack:</strong> ${escapeHtml((p.techStack || []).join(' · '))}</div>
      <ul class="entry-bullets">
        ${bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('\n')}
      </ul>
    </div>
  `;
}

function generateATSResume(profile, job) {
  const matchedTags = (job.matchedKeywords || []).length
    ? job.matchedKeywords
    : ['JavaScript', 'TypeScript', 'Node.js', 'React', 'NestJS', 'MongoDB', 'PostgreSQL'];
  const targetCompany = job.company || 'Target Company';
  const targetTitle = job.title || 'Full Stack Developer';
  const roleCategory = job.roleCategory || 'Full Stack Developer';

  const roleHeadline = buildRoleHeadline(profile, targetTitle, roleCategory);
  const customSummary = buildRoleSummary(profile, targetTitle, roleCategory, matchedTags);
  const allProjects = selectFeaturedProjects(profile.projects || []);

  const page1Projects = allProjects.slice(0, 2); // Speak & Shine, HireD TMS (5-Member Team)
  const page2Primary = allProjects.slice(2, 4);  // QuickBite (WIP), Electro
  const page2Additional = allProjects.slice(4);  // Doka (Spotify Clone), Attendance Tracker

  const skillsHtml = Object.entries(profile.skills || {}).map(([category, items]) => {
    return `<div class="skill-row">
      <span class="skill-cat">${escapeHtml(category)}:</span>
      <span class="skill-items">${escapeHtml((items || []).join(', '))}</span>
    </div>`;
  }).join('\n');

  const educationList = Array.isArray(profile.education) && profile.education.length
    ? profile.education
    : [{ qualification: 'Plus Two – Science', institution: 'E.K. Nayanar Smaraka Government Higher Secondary School, Vengad', year: '2023', location: 'Vengad, Kerala' }];

  const educationHtml = educationList.map(ed => `
    <div class="edu-entry">
      <div class="edu-header">
        <span class="edu-title">${escapeHtml(ed.qualification)}</span>
        ${ed.year ? `<span class="edu-year">${escapeHtml(ed.year)}</span>` : ''}
      </div>
      ${ed.institution ? `<div class="edu-inst">${escapeHtml(ed.institution)}${ed.location ? ` &mdash; ${escapeHtml(ed.location)}` : ''}</div>` : ''}
      ${ed.note ? `<div class="edu-note">${escapeHtml(ed.note)}</div>` : ''}
    </div>
  `).join('\n');

  const portfolioUrl = sanitizeHttpUrl(profile.portfolio, '#');
  const linkedinUrl = sanitizeHttpUrl(profile.linkedin, '#');
  const githubUrl = sanitizeHttpUrl(profile.github, '#');
  const emailSafe = escapeHtml(profile.email || '');
  const atsScoreSafe = Number.isFinite(Number(job.atsScore)) ? Number(job.atsScore) : 85;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Resume - ${escapeHtml(profile.name)} - ${escapeHtml(roleCategory)}</title>
  <style>
    @page {
      size: A4;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 9.8pt;
      line-height: 1.4;
      color: #1e293b;
      background: #ffffff;
      padding: 0;
      margin: 0 auto;
    }
    a {
      color: #0b57d0;
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .page-block {
      padding: 11mm 13mm;
    }
    header {
      text-align: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 8px;
      margin-bottom: 12px;
    }
    h1 {
      font-size: 20pt;
      font-weight: 700;
      letter-spacing: -0.3px;
      margin-bottom: 3px;
      text-transform: uppercase;
      color: #0f172a;
    }
    .headline {
      font-size: 9.8pt;
      font-weight: 600;
      color: #334155;
      margin-bottom: 5px;
    }
    .contact-bar {
      font-size: 8.8pt;
      color: #475569;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
    }
    section {
      margin-bottom: 12px;
    }
    h2 {
      font-size: 10.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      border-bottom: 1.5px solid #cbd5e1;
      padding-bottom: 3px;
      margin-bottom: 7px;
      color: #0f172a;
    }
    p.summary {
      font-size: 9.5pt;
      text-align: left;
      color: #334155;
      line-height: 1.42;
    }
    .skills-grid {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .skill-row {
      display: grid;
      grid-template-columns: 115px 1fr;
      gap: 8px;
      font-size: 9.1pt;
      line-height: 1.36;
      align-items: baseline;
    }
    .skill-cat {
      font-weight: 700;
      color: #0f172a;
    }
    .skill-items {
      color: #334155;
    }
    .project-entry {
      margin-bottom: 10px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .entry-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .entry-title {
      font-weight: 700;
      font-size: 10pt;
      color: #0f172a;
    }
    .entry-links {
      font-size: 8.5pt;
      white-space: nowrap;
    }
    .link-note {
      color: #64748b;
      font-style: italic;
    }
    .entry-sub {
      font-size: 8.7pt;
      color: #475569;
      margin-top: 1px;
      margin-bottom: 3px;
    }
    .entry-bullets {
      padding-left: 17px;
    }
    .entry-bullets li {
      font-size: 9.4pt;
      margin-bottom: 3px;
      color: #334155;
      line-height: 1.38;
    }
    .page-break {
      page-break-before: always;
      break-before: page;
    }
    .page-two-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 8.4pt;
      color: #64748b;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
      margin-bottom: 11px;
    }
    .edu-entry {
      font-size: 9.4pt;
      color: #334155;
    }
    .edu-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .edu-title {
      font-weight: 700;
      color: #0f172a;
    }
    .edu-year {
      font-weight: 600;
      color: #475569;
      font-size: 9pt;
    }
    .edu-inst {
      font-size: 9.1pt;
      color: #334155;
      margin-top: 2px;
    }
    .edu-note {
      font-size: 8.8pt;
      color: #475569;
      margin-top: 2px;
    }
    .links-row {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      font-size: 9.2pt;
      color: #334155;
      margin-top: 4px;
    }
    @media screen {
      .page-break {
        border-top: 2px dashed #cbd5e1;
      }
    }
    @media print {
      body {
        padding: 0;
        margin: 0;
      }
      .no-print {
        display: none !important;
      }
    }
    .print-banner {
      background: #f1f5f9;
      padding: 7px 14px;
      border-bottom: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 8.5pt;
    }
    .print-btn {
      background: #0b57d0;
      color: white;
      border: none;
      padding: 5px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 600;
      font-size: 8.5pt;
    }
    .print-btn:focus-visible {
      outline: 2px solid #0f172a;
      outline-offset: 2px;
    }
  </style>
</head>
<body>

  <div class="print-banner no-print">
    <span><strong>Role Version:</strong> ${escapeHtml(roleCategory)} (Preview for ${escapeHtml(targetCompany)} &middot; ATS Match: <strong>${atsScoreSafe}%</strong>)</span>
    <button type="button" class="print-btn" onclick="window.print()">Print / Save 2-Page PDF</button>
  </div>

  <!-- PAGE 1 -->
  <div class="page-block">
    <header>
      <h1>${escapeHtml(profile.name)}</h1>
      <div class="headline">${escapeHtml(roleHeadline)}</div>
      <div class="contact-bar">
        <span><a href="mailto:${emailSafe}">${emailSafe}</a></span>
        <span><a href="${escapeHtml(portfolioUrl)}" target="_blank" rel="noopener noreferrer">Portfolio (sidhartht.online)</a></span>
        <span><a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer">LinkedIn</a></span>
        <span><a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a></span>
        <span>${escapeHtml(profile.location)}</span>
      </div>
    </header>

    <section>
      <h2>Professional Summary</h2>
      <p class="summary">${escapeHtml(customSummary)}</p>
    </section>

    <section>
      <h2>Technical Skills</h2>
      <div class="skills-grid">
        ${skillsHtml}
      </div>
    </section>

    <section>
      <h2>Featured Engineering Projects</h2>
      ${page1Projects.map(p => renderProjectEntry(p, 4)).join('\n')}
    </section>
  </div>

  <!-- PAGE 2 -->
  <div class="page-break page-block">
    <div class="page-two-header">
      <span><strong>${escapeHtml(profile.name)}</strong> &mdash; ${escapeHtml(roleCategory)}</span>
      <span>${emailSafe} &middot; Page 2 of 2</span>
    </div>

    <section>
      <h2>Featured Engineering Projects (Continued)</h2>
      ${page2Primary.map(p => renderProjectEntry(p, 3)).join('\n')}
    </section>

    ${page2Additional.length ? `
    <section>
      <h2>Additional Engineering Projects</h2>
      ${page2Additional.map(p => renderProjectEntry(p, 2)).join('\n')}
    </section>` : ''}

    <section>
      <h2>Education</h2>
      ${educationHtml}
    </section>

    <section>
      <h2>Role Alignment &amp; Online Profiles</h2>
      <p class="summary"><strong>Matched Role Competencies:</strong> ${escapeHtml(matchedTags.join(' · '))}</p>
      <div class="links-row">
        <span><strong>Portfolio:</strong> <a href="${escapeHtml(portfolioUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(portfolioUrl)}</a></span>
        <span><strong>GitHub:</strong> <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(githubUrl)}</a></span>
        <span><strong>LinkedIn:</strong> <a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(linkedinUrl)}</a></span>
      </div>
    </section>
  </div>

</body>
</html>
`;
}

module.exports = { generateATSResume, selectFeaturedProjects };
