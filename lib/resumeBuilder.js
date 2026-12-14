/**
 * lib/resumeBuilder.js
 * Generates XSS-safe, ATS-compliant, single-column A4 HTML resumes tailored for:
 * - Full Stack Developer / Software Engineer – Full Stack
 * - Node.js Developer & Backend Developer
 * - React Developer
 *
 * Includes all 6 portfolio projects balanced to fill a single A4 page cleanly:
 * Speak & Shine (primary), HireD TMS (5-member team), QuickBite (WIP),
 * Spotify Clone, Electro, Attendance Tracker.
 */

const { escapeHtml, sanitizeHttpUrl } = require('./security');

function selectFeaturedProjects(projects = []) {
  const ordered = [];
  const seen = new Set();
  const priorityPatterns = [/speak/i, /hired|buildmatrix/i, /quickbite/i, /spotify/i, /electro/i, /attendance/i];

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

function buildRoleSummary(profile, targetTitle, roleCategory, targetCompany, matchedTags) {
  const stack = matchedTags.slice(0, 4).join(', ') || 'JavaScript, TypeScript, Node.js, React, NestJS, MongoDB, PostgreSQL';
  const roleContext = `${targetTitle} ${roleCategory}`;

  if (/node|backend/i.test(roleContext)) {
    return `Backend & Node.js Developer with a strong JavaScript/TypeScript foundation, building scalable REST APIs, NestJS modular monoliths, and PostgreSQL/MongoDB/Redis backends (${stack}). Proven record delivering WhatsApp & third-party API integrations (Speak & Shine), 5-member team RBAC logistics (HireD TMS), HTTP 206 audio streaming (Spotify Clone), and Razorpay payment workflows (Electro) for ${targetCompany}.`;
  }
  if (/react|frontend/i.test(roleContext)) {
    return `Full Stack & React Developer specializing in responsive React, React Native/Expo, and Tailwind UIs backed by resilient Node.js and NestJS APIs (${stack}). Experienced translating operational workflows into clean frontend-backend integrations, real-time WebSocket interfaces, and secure authentication across Speak & Shine, HireD TMS, QuickBite, Spotify Clone, Electro, and Attendance Tracker for ${targetCompany}.`;
  }
  return `Full Stack Software Engineer with strong JavaScript, TypeScript, Node.js, React, and NestJS capabilities paired with PostgreSQL, MongoDB, and Redis (${stack}). Proven record delivering production applications—solving media/API bottlenecks (Speak & Shine), 5-member team B2B logistics (HireD TMS), multi-role dining ops (QuickBite), HTTP 206 streaming (Spotify Clone), e-commerce payments (Electro), and RBAC attendance tracking—for ${targetCompany}.`;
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
    parts.push(`<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a>`);
  } else if (p.repoNote) {
    parts.push(`<span class="link-note">${escapeHtml(p.repoNote)}</span>`);
  }

  if (demoUrl) {
    parts.push(`<a href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener noreferrer">Demo Video</a>`);
  }

  return parts.join(' &middot; ');
}

function generateATSResume(profile, job) {
  const matchedTags = (job.matchedKeywords || []).length
    ? job.matchedKeywords
    : ['JavaScript', 'TypeScript', 'Node.js', 'React', 'NestJS', 'MongoDB', 'PostgreSQL'];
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

  const projectsHtml = selectedProjects.map((p, idx) => {
    const maxBullets = idx < 2 ? 3 : (idx < 5 ? 2 : 1);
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
      margin: 7mm 10mm 7mm 10mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.4pt;
      line-height: 1.28;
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
      border-bottom: 1.5px solid #1e293b;
      padding-bottom: 5px;
      margin-bottom: 6px;
    }
    h1 {
      font-size: 16.5pt;
      font-weight: 700;
      letter-spacing: -0.3px;
      margin-bottom: 2px;
      text-transform: uppercase;
      color: #0f172a;
    }
    .headline {
      font-size: 8.9pt;
      font-weight: 600;
      color: #334155;
      margin-bottom: 2px;
    }
    .contact-bar {
      font-size: 8pt;
      color: #475569;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
    }
    .target-badge {
      display: inline-block;
      margin-top: 3px;
      padding: 1.5px 8px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 4px;
      font-size: 7.6pt;
      color: #166534;
      font-weight: 600;
    }
    section {
      margin-bottom: 6px;
    }
    h2 {
      font-size: 9.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 2px;
      margin-bottom: 3.5px;
      color: #0f172a;
    }
    p.summary {
      font-size: 8.2pt;
      text-align: justify;
      color: #334155;
      line-height: 1.3;
    }
    .skill-row {
      display: flex;
      align-items: baseline;
      gap: 6px;
      font-size: 8pt;
      margin-bottom: 2px;
      line-height: 1.24;
    }
    .skill-cat {
      font-weight: 700;
      color: #0f172a;
      flex: 0 0 135px;
    }
    .skill-items {
      color: #334155;
      flex: 1;
    }
    .project-entry {
      margin-bottom: 5px;
      page-break-inside: avoid;
    }
    .entry-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 6px;
    }
    .entry-title {
      font-weight: 700;
      font-size: 8.8pt;
      color: #0f172a;
    }
    .entry-links {
      font-size: 7.6pt;
      white-space: nowrap;
    }
    .link-note {
      color: #64748b;
      font-style: italic;
    }
    .entry-sub {
      font-size: 7.7pt;
      color: #475569;
      margin-bottom: 1.5px;
    }
    .entry-bullets {
      padding-left: 14px;
      margin-top: 1px;
    }
    .entry-bullets li {
      font-size: 8pt;
      margin-bottom: 1.5px;
      color: #334155;
      line-height: 1.25;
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
      padding: 6px 10px;
      border-radius: 6px;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 8.2pt;
    }
    .print-btn {
      background: #0b57d0;
      color: white;
      border: none;
      padding: 4px 10px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 600;
      font-size: 8.2pt;
    }
    .print-btn:focus-visible {
      outline: 2px solid #0f172a;
      outline-offset: 2px;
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
    <h2>Engineering Projects (Problem &rarr; Implementation &rarr; Impact)</h2>
    ${projectsHtml}
  </section>

  <section>
    <h2>Security, Team Collaboration & Cloud Deployment</h2>
    <p class="summary">
      <strong>Matched Role Skills:</strong> ${escapeHtml(matchedTags.join(' · '))}<br>
      <strong>Production Practices:</strong> 5-Member Team Delivery, JWT Rotation &amp; Reuse Detection, Argon2id, Multi-Role RBAC, Helmet CSP/HSTS, SSRF Protection, Infisical Secret Guarding, Jest Testing, GCP / Railway / Vercel / Cloudflare R2.
    </p>
  </section>

</body>
</html>
`;
}

module.exports = { generateATSResume, selectFeaturedProjects };
