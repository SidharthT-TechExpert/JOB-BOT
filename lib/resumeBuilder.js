/**
 * lib/resumeBuilder.js
 * Generates XSS-safe, ATS-compliant, single-column A4 HTML resumes tailored for:
 * - Full Stack Developer / Software Engineer – Full Stack
 * - Node.js Developer & Backend Developer
 * - React Developer
 *
 * Prioritizes: Speak & Shine (primary), HIRED, and QuickBite with impact-oriented bullets.
 */

const { escapeHtml, sanitizeHttpUrl } = require('./security');

function selectFeaturedProjects(projects = []) {
  const ordered = [];
  const seen = new Set();
  for (const rx of [/speak/i, /hired/i, /quickbite/i]) {
    const match = projects.find(p => rx.test(p.title || '') && !seen.has(p.title));
    if (match) {
      seen.add(match.title);
      ordered.push(match);
    }
  }
  for (const p of projects) {
    if (ordered.length >= 3) break;
    if (!seen.has(p.title)) {
      seen.add(p.title);
      ordered.push(p);
    }
  }
  return ordered.slice(0, 3);
}

function buildRoleSummary(profile, targetTitle, roleCategory, targetCompany, matchedTags) {
  const stack = matchedTags.slice(0, 4).join(', ') || 'JavaScript, Node.js, React, NestJS, MongoDB, and SQL';
  const roleContext = `${targetTitle} ${roleCategory}`;

  if (/node|backend/i.test(roleContext)) {
    return `Backend & Node.js Developer with a strong JavaScript/TypeScript foundation, building scalable REST APIs, NestJS modular monoliths, and MongoDB/SQL databases (${stack}). Proven record solving production bottlenecks through WhatsApp & third-party API integrations (Speak & Shine), dual-mode RBAC authentication (HIRED), and ACID multi-role systems (QuickBite) with automated testing and cloud deployment for ${targetCompany}.`;
  }
  if (/react|frontend/i.test(roleContext)) {
    return `Full Stack & React Developer specializing in responsive React 18 interfaces backed by resilient Node.js and NestJS APIs (${stack}). Experienced translating complex operational workflows into clean frontend-backend integrations, real-time WebSocket dashboards, and secure authentication systems across Speak & Shine, HIRED, and QuickBite for ${targetCompany}.`;
  }
  return `Full Stack Software Engineer with strong JavaScript, Node.js, React, and NestJS capabilities paired with MongoDB and SQL (PostgreSQL) database design (${stack}). Proven record delivering end-to-end production systems—solving server memory bottlenecks, automating WhatsApp & payment APIs, implementing multi-role RBAC, and shipping tested cloud deployments across Speak & Shine, HIRED, and QuickBite for ${targetCompany}.`;
}

function generateATSResume(profile, job) {
  const matchedTags = (job.matchedKeywords || []).length
    ? job.matchedKeywords
    : ['JavaScript', 'Node.js', 'React', 'NestJS', 'MongoDB', 'SQL'];
  const targetCompany = job.company || 'Target Company';
  const targetTitle = job.title || 'Full Stack Developer';
  const roleCategory = job.roleCategory || 'Full Stack Developer';

  const customSummary = buildRoleSummary(profile, targetTitle, roleCategory, targetCompany, matchedTags);
  const selectedProjects = selectFeaturedProjects(profile.projects || []);

  const skillsHtml = Object.entries(profile.skills || {}).map(([category, items]) => {
    return `<div class="skill-row">
      <span class="skill-cat">${escapeHtml(category)}:</span>
      <span class="skill-items">${escapeHtml((items || []).join(', '))}</span>
    </div>`;
  }).join('\n');

  const projectsHtml = selectedProjects.map(p => {
    const bullets = (p.bulletPoints || []).slice(0, 3);
    const liveUrl = sanitizeHttpUrl(p.liveUrl, '');
    const githubUrl = sanitizeHttpUrl(p.githubUrl, '');
    const projectLinks = [
      liveUrl ? `<a href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer">Live Demo</a>` : '',
      githubUrl ? `<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a>` : ''
    ].filter(Boolean).join(' &middot; ');
    return `
      <div class="project-entry">
        <div class="entry-header">
          <span class="entry-title">${escapeHtml(p.title)}</span>
          <span class="entry-links">${projectLinks}</span>
        </div>
        <div class="entry-sub"><strong>Tech Stack:</strong> ${escapeHtml((p.techStack || []).join(' · '))}</div>
        <ul class="entry-bullets">
          ${bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('\n')}
        </ul>
      </div>
    `;
  }).join('\n');

  const portfolioUrl = sanitizeHttpUrl(profile.portfolio, '#');
  const linkedinUrl = sanitizeHttpUrl(profile.linkedin, '#');
  const githubUrl = sanitizeHttpUrl(profile.github, '#');
  const emailSafe = escapeHtml(profile.email || '');
  const atsScoreSafe = Number.isFinite(Number(job.atsScore)) ? Number(job.atsScore) : 85;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Resume - ${escapeHtml(profile.name)} - ${escapeHtml(targetCompany)}</title>
  <style>
    @page {
      size: A4;
      margin: 8mm 12mm 8mm 12mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 9pt;
      line-height: 1.32;
      color: #1a1a1a;
      background: #ffffff;
      padding: 0;
      margin: 0 auto;
    }
    a {
      color: #0b57d0;
      text-decoration: none;
    }
    header {
      text-align: center;
      border-bottom: 2px solid #1e293b;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    h1 {
      font-size: 18pt;
      font-weight: 700;
      letter-spacing: -0.3px;
      margin-bottom: 2px;
      text-transform: uppercase;
      color: #0f172a;
    }
    .headline {
      font-size: 9.5pt;
      font-weight: 600;
      color: #334155;
      margin-bottom: 4px;
    }
    .contact-bar {
      font-size: 8.5pt;
      color: #475569;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
    }
    .target-badge {
      display: inline-block;
      margin-top: 4px;
      padding: 2px 10px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 4px;
      font-size: 8pt;
      color: #166534;
      font-weight: 600;
    }
    section {
      margin-bottom: 8px;
    }
    h2 {
      font-size: 10pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 2px;
      margin-bottom: 4px;
      color: #0f172a;
    }
    p.summary {
      font-size: 8.8pt;
      text-align: justify;
      color: #334155;
      line-height: 1.35;
    }
    .skill-row {
      font-size: 8.5pt;
      margin-bottom: 2px;
      line-height: 1.28;
    }
    .skill-cat {
      font-weight: 700;
      color: #0f172a;
      display: inline-block;
      min-width: 175px;
    }
    .skill-items {
      color: #334155;
    }
    .project-entry {
      margin-bottom: 6px;
      page-break-inside: avoid;
    }
    .entry-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .entry-title {
      font-weight: 700;
      font-size: 9.5pt;
      color: #0f172a;
    }
    .entry-links {
      font-size: 8pt;
      white-space: nowrap;
    }
    .entry-sub {
      font-size: 8pt;
      color: #475569;
      margin-bottom: 2px;
    }
    .entry-bullets {
      padding-left: 16px;
      margin-top: 1px;
    }
    .entry-bullets li {
      font-size: 8.4pt;
      margin-bottom: 1.5px;
      color: #334155;
      line-height: 1.28;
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
      margin-bottom: 10px;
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
  </style>
</head>
<body>

  <div class="print-banner no-print">
    <span><strong>Targeted Resume:</strong> ${escapeHtml(targetCompany)} (${escapeHtml(targetTitle)}) &middot; ATS Match: <strong>${atsScoreSafe}%</strong></span>
    <button type="button" class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>

  <header>
    <h1>${escapeHtml(profile.name)}</h1>
    <div class="headline">${escapeHtml(profile.headline)}</div>
    <div class="contact-bar">
      <span><a href="mailto:${emailSafe}">${emailSafe}</a></span>
      <span><a href="${escapeHtml(portfolioUrl)}" target="_blank" rel="noopener noreferrer">Portfolio</a></span>
      <span><a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer">LinkedIn</a></span>
      <span><a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a></span>
      <span>${escapeHtml(profile.location)}</span>
    </div>
    <div class="target-badge">Target Role: ${escapeHtml(targetTitle)} @ ${escapeHtml(targetCompany)} (${escapeHtml(roleCategory)})</div>
  </header>

  <section>
    <h2>Professional Summary</h2>
    <p class="summary">${escapeHtml(customSummary)}</p>
  </section>

  <section>
    <h2>Technical Skills & Core Competencies</h2>
    ${skillsHtml}
  </section>

  <section>
    <h2>Featured Engineering Projects (Problem &rarr; Implementation &rarr; Impact)</h2>
    ${projectsHtml}
  </section>

  <section>
    <h2>API Integration, Testing & Deployment Readiness</h2>
    <p class="summary">
      <strong>Matched Role Skills:</strong> ${escapeHtml(matchedTags.join(' · '))}<br>
      <strong>Engineering Practices:</strong> REST & WhatsApp API Integrations, JWT Rotation & Multi-Role RBAC, PostgreSQL/MongoDB Schema Design, Jest Regression Testing, Docker & Cloud Deployments (R2, AWS, GCP).
    </p>
  </section>

</body>
</html>
`;
}

module.exports = { generateATSResume, selectFeaturedProjects };
