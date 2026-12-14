/**
 * lib/resumeBuilder.js
 * Generates XSS-safe, ATS-compliant, two-page professional HTML/PDF resumes
 * with two role-specific versions:
 *   1. Full Stack Developer (React, Node.js, NestJS)
 *   2. Backend Developer (Node.js, NestJS, APIs, Databases, Security & Architecture)
 *
 * Page 1: Header, Professional Summary, 7-Category Technical Skills, Speak & Shine, HireD TMS (5-Member Team)
 * Page 2: QuickBite (WIP), Electro, Additional Projects (Spotify Clone, Attendance Tracker), Education, Deployment & Architecture
 */

const { escapeHtml, sanitizeHttpUrl } = require('./security');

function selectFeaturedProjects(projects = []) {
  const ordered = [];
  const seen = new Set();
  const priorityPatterns = [/speak/i, /hired|buildmatrix/i, /quickbite/i, /electro/i, /spotify/i, /attendance/i];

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

function resolveRoleProfile(profile, job) {
  const roleText = `${job.title || ''} ${job.roleCategory || ''}`;
  const isBackendRole = /\b(backend|node\.?js|api)\b/i.test(roleText) && !/full[-\s]?stack/i.test(roleText);

  if (isBackendRole) {
    return {
      variantLabel: 'Backend Developer',
      headline: profile.backendHeadline || 'Backend Developer | Node.js & NestJS | API Development | Database & Security Architecture',
      summary: 'Project-driven Backend Developer specializing in Node.js, Express.js, NestJS, and TypeScript. Experienced in designing PostgreSQL, MongoDB, and Redis data layers, implementing role-based access control (JWT rotation, Argon2id, RBAC guards), integrating third-party webhooks and media workflows, and deploying production APIs to GCP, Railway, and Cloudflare R2.'
    };
  }

  return {
    variantLabel: 'Full Stack Developer',
    headline: profile.headline || 'Full Stack Developer | Backend Engineering | API Development | Application Architecture',
    summary: profile.summary || 'Project-driven Full Stack Developer with a strong foundation in JavaScript, TypeScript, Node.js, Express.js, NestJS, and React. Experienced in designing relational and document databases, building secure REST and WebSocket APIs, integrating third-party services, and deploying full-stack applications to GCP, Railway, and Vercel.'
  };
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
    parts.push(`<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub Repo</a>`);
  } else if (p.repoNote) {
    parts.push(`<span class="link-note">${escapeHtml(p.repoNote)}</span>`);
  }

  if (demoUrl) {
    parts.push(`<a href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener noreferrer">Demo Video</a>`);
  }

  return parts.join(' &nbsp;|&nbsp; ');
}

function renderProjectBlock(p) {
  const bullets = (p.bulletPoints || []).map(b => `<li>${escapeHtml(b)}</li>`).join('\n');
  const projectLinks = formatProjectLinks(p);
  return `
    <article class="project-entry">
      <div class="entry-header">
        <span class="entry-title">${escapeHtml(p.title)}</span>
        <span class="entry-links">${projectLinks}</span>
      </div>
      <div class="entry-sub">Stack: ${escapeHtml((p.techStack || []).join(', '))}</div>
      <ul class="entry-bullets">
        ${bullets}
      </ul>
    </article>
  `;
}

function generateATSResume(profile, job = {}) {
  const targetCompany = job.company || 'Target Company';
  const targetTitle = job.title || 'Full Stack Developer';
  const roleProfile = resolveRoleProfile(profile, job);
  const allProjects = selectFeaturedProjects(profile.projects || []);

  const primaryProjects = allProjects.slice(0, 4);
  const page1Projects = primaryProjects.slice(0, 2);
  const page2Projects = primaryProjects.slice(2, 4);
  const additionalProjects = allProjects.slice(4);

  const skillsHtml = Object.entries(profile.skills || {}).map(([category, items]) => {
    return `<tr>
      <th scope="row" class="skill-cat">${escapeHtml(category)}</th>
      <td class="skill-items">${escapeHtml((items || []).join(', '))}</td>
    </tr>`;
  }).join('\n');

  const portfolioUrl = sanitizeHttpUrl(profile.portfolio, '#');
  const linkedinUrl = sanitizeHttpUrl(profile.linkedin, '#');
  const githubUrl = sanitizeHttpUrl(profile.github, '#');
  const emailSafe = escapeHtml(profile.email || '');
  const phoneSafe = profile.phone ? escapeHtml(profile.phone) : '';
  const atsScoreSafe = Number.isFinite(Number(job.atsScore)) ? Number(job.atsScore) : 85;

  const edu = profile.education || {};
  const eduTitle = edu.qualification || 'Higher Secondary Education (Plus Two)';
  const eduMeta = [edu.institution, edu.graduationYear].filter(Boolean).map(escapeHtml).join(' · ');

  const contactItems = [
    `<a href="mailto:${emailSafe}">${emailSafe}</a>`,
    phoneSafe ? `<span>${phoneSafe}</span>` : '',
    `<span>${escapeHtml(profile.location || 'India')}</span>`,
    `<a href="${escapeHtml(portfolioUrl)}" target="_blank" rel="noopener noreferrer">Portfolio: sidhartht.online</a>`,
    `<a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`,
    `<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub: SidharthT-TechExpert</a>`
  ].filter(Boolean).join(' &nbsp;&middot;&nbsp; ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(profile.name)} - ${escapeHtml(roleProfile.variantLabel)} Resume</title>
  <style>
    @page {
      size: A4;
      margin: 12mm 14mm 12mm 14mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 10pt;
      line-height: 1.42;
      color: #1f2937;
      background: #ffffff;
      margin: 0 auto;
    }
    a {
      color: #0b57d0;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
    header {
      text-align: center;
      border-bottom: 1.5px solid #1e293b;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    h1 {
      font-size: 20pt;
      font-weight: 700;
      letter-spacing: 0.4px;
      color: #0f172a;
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    .headline {
      font-size: 10.5pt;
      font-weight: 600;
      color: #334155;
      margin-bottom: 6px;
    }
    .contact-bar {
      font-size: 9.2pt;
      color: #475569;
      line-height: 1.5;
    }
    section {
      margin-bottom: 14px;
    }
    h2 {
      font-size: 11pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #0f172a;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 3px;
      margin-bottom: 8px;
    }
    p.summary {
      font-size: 10pt;
      color: #334155;
      line-height: 1.45;
    }
    .skills-table {
      width: 100%;
      border-collapse: collapse;
    }
    .skills-table th,
    .skills-table td {
      padding: 3px 0;
      vertical-align: top;
      text-align: left;
      font-size: 9.8pt;
      line-height: 1.38;
    }
    .skill-cat {
      width: 115px;
      font-weight: 600;
      color: #0f172a;
      padding-right: 10px;
    }
    .skill-items {
      color: #334155;
    }
    .project-entry {
      margin-bottom: 12px;
      page-break-inside: avoid;
    }
    .entry-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 2px;
    }
    .entry-title {
      font-weight: 700;
      font-size: 10.5pt;
      color: #0f172a;
    }
    .entry-links {
      font-size: 9pt;
      white-space: nowrap;
    }
    .link-note {
      color: #64748b;
      font-style: italic;
    }
    .entry-sub {
      font-size: 9.2pt;
      color: #475569;
      margin-bottom: 4px;
    }
    .entry-bullets {
      padding-left: 18px;
    }
    .entry-bullets li {
      font-size: 9.8pt;
      color: #334155;
      margin-bottom: 3px;
      line-height: 1.4;
    }
    .page-two-start {
      page-break-before: always;
      break-before: page;
    }
    .edu-title {
      font-weight: 600;
      font-size: 10.2pt;
      color: #0f172a;
    }
    .edu-meta {
      font-size: 9.5pt;
      color: #475569;
      margin-top: 2px;
    }
    .arch-list {
      padding-left: 18px;
    }
    .arch-list li {
      font-size: 9.8pt;
      color: #334155;
      margin-bottom: 4px;
      line-height: 1.4;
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
      padding: 8px 12px;
      border-radius: 6px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9pt;
    }
    .print-btn {
      background: #0b57d0;
      color: #ffffff;
      border: none;
      padding: 5px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 600;
      font-size: 9pt;
    }
    .print-btn:focus-visible {
      outline: 2px solid #0f172a;
      outline-offset: 2px;
    }
  </style>
</head>
<body>

  <div class="print-banner no-print">
    <span><strong>${escapeHtml(roleProfile.variantLabel)} Resume</strong> &middot; Matched for ${escapeHtml(targetCompany)} (${escapeHtml(targetTitle)}) &middot; ${atsScoreSafe}% ATS</span>
    <button type="button" class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>

  <header>
    <h1>${escapeHtml(profile.name)}</h1>
    <div class="headline">${escapeHtml(roleProfile.headline)}</div>
    <div class="contact-bar">${contactItems}</div>
  </header>

  <section>
    <h2>Professional Summary</h2>
    <p class="summary">${escapeHtml(roleProfile.summary)}</p>
  </section>

  <section>
    <h2>Technical Skills</h2>
    <table class="skills-table" aria-label="Technical Skills">
      <tbody>
        ${skillsHtml}
      </tbody>
    </table>
  </section>

  <section>
    <h2>Featured Engineering Projects</h2>
    ${page1Projects.map(renderProjectBlock).join('\n')}
  </section>

  <div class="page-two-start">
    <section>
      <h2>Featured Engineering Projects (Continued)</h2>
      ${page2Projects.map(renderProjectBlock).join('\n')}
    </section>

    ${additionalProjects.length ? `
    <section>
      <h2>Additional Projects</h2>
      ${additionalProjects.map(renderProjectBlock).join('\n')}
    </section>
    ` : ''}

    <section>
      <h2>Education</h2>
      <div class="edu-title">${escapeHtml(eduTitle)}</div>
      ${eduMeta ? `<div class="edu-meta">${eduMeta}</div>` : ''}
      ${edu.notes ? `<div class="edu-meta">${escapeHtml(edu.notes)}</div>` : ''}
    </section>

    <section>
      <h2>Deployment, Security &amp; Engineering Practices</h2>
      <ul class="arch-list">
        <li>Cloud &amp; Hosting: Deployed full-stack and backend services across GCP, Railway, Vercel, Neon PostgreSQL, MongoDB Atlas, and Cloudflare R2 object storage.</li>
        <li>Application Security: Implemented JWT access/refresh rotation with reuse detection, Argon2id hashing, multi-role RBAC guards, Helmet CSP/HSTS, rate limiting, and SSRF-safe media checks.</li>
        <li>API &amp; Real-Time Systems: Built documented REST APIs (Swagger/OpenAPI), Socket.io real-time rooms, Redis caching, idempotent Razorpay payment webhooks, and automated Jest tests.</li>
        <li>Public Portfolio &amp; Repositories: Verified source code and live deployments linked via <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">github.com/SidharthT-TechExpert</a> and <a href="${escapeHtml(portfolioUrl)}" target="_blank" rel="noopener noreferrer">sidhartht.online</a>.</li>
      </ul>
    </section>
  </div>

</body>
</html>
`;
}

module.exports = { generateATSResume, selectFeaturedProjects, resolveRoleProfile };
