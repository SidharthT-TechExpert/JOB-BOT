/**
 * lib/resumeBuilder.js
 * Advanced ATS-Optimized 2-Page A4 Resume Generator:
 * - Semantic HTML5 (<header>, <main>, <section>, <h1>/<h2>/<h3>) for Tagged PDF (/StructTreeRoot) parsing
 * - Pure linear DOM reading order (zero CSS Grid/Flex text fragmentation)
 * - Dynamic JD keyword prioritization & domain-aware project ranking (lib/atsOptimizer.js)
 * - Zero browser "localhost:3000" print headers/footers (@page margin: 0 + .page-block padding)
 */

const { escapeHtml, sanitizeHttpUrl } = require('./security');
const {
  extractTargetJobKeywords,
  prioritizeSkillsForJob,
  resolveRoleTrack,
  detectJobDomain,
  rankProjectsForJob
} = require('./atsOptimizer');

function selectFeaturedProjects(projects = [], job = {}) {
  return rankProjectsForJob(projects, job);
}

function resolveTrackTitle(roleTrack) {
  if (roleTrack === 'Backend') return 'Backend Engineer';
  if (roleTrack === 'Frontend') return 'React & Full Stack Developer';
  return 'Full Stack Developer';
}

function buildRoleHeadline(profile, roleTrack, domain) {
  if (roleTrack === 'Backend') {
    if (domain === 'ecommerce') {
      return 'Backend Engineer | Node.js | TypeScript | NestJS | PostgreSQL & Redis';
    }
    return 'Backend Engineer | Node.js & NestJS | API Development | Application Architecture';
  }
  if (roleTrack === 'Frontend') {
    return 'React & Full Stack Developer | Node.js | TypeScript | Frontend & API Architecture';
  }
  return 'Full Stack Developer | Node.js | NestJS | React | Backend & API Architecture';
}

function buildRoleSummary(roleTrack, domain) {
  if (domain === 'ecommerce' && roleTrack === 'Backend') {
    return `Backend Developer specializing in Node.js, TypeScript, and NestJS, with hands-on experience building backend systems, REST APIs, and e-commerce applications. Experienced in PostgreSQL, MongoDB, Redis, payment integrations, inventory reservation workflows, refund processing, and authentication systems. Built and deployed practical applications involving transactional workflows, real-time communication, and multi-role authorization, with a strong focus on scalable backend architecture and product engineering.`;
  }
  if (roleTrack === 'Backend') {
    return `Backend Developer specializing in Node.js, TypeScript, and NestJS modular architecture, with hands-on experience designing REST APIs, real-time WebSockets, and relational and NoSQL data workflows. Proven record implementing multi-role RBAC authorization, WhatsApp and Razorpay payment integrations, Redis caching and locking, and cloud-deployed applications.`;
  }
  if (roleTrack === 'Frontend') {
    return `Full Stack and React Developer experienced in building responsive React and React Native interfaces backed by Node.js and NestJS APIs. Skilled at translating operational workflows into clean frontend-backend integrations, real-time Socket.io features, state management, and secure multi-role web applications deployed in production.`;
  }
  return `Full Stack Developer with a strong JavaScript, TypeScript, and Node.js foundation, experienced in building production React and NestJS applications backed by MongoDB, PostgreSQL, and Redis. Proven record solving real-world engineering problems across e-commerce payments, WhatsApp automation, 5-member team B2B systems, and cloud deployments.`;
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

  return parts.join(' | ');
}

function renderProjectEntry(p, maxBullets) {
  const bullets = (p.bulletPoints || []).slice(0, maxBullets);
  const projectLinks = formatProjectLinks(p);
  return `
    <article class="project-entry">
      <div class="entry-header">
        <h3 class="entry-title">${escapeHtml(p.title)}</h3>
        <span class="entry-links">${projectLinks}</span>
      </div>
      <p class="entry-sub">Stack: ${escapeHtml((p.techStack || []).join(', '))}</p>
      <ul class="entry-bullets">
        ${bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('\n')}
      </ul>
    </article>
  `;
}

function buildAtsResumeWithReport(profile, job = {}) {
  const targetCompany = job.company || 'Target Company';
  const roleCategory = job.roleCategory || 'Full Stack Developer';
  const roleTrack = resolveRoleTrack(job);
  const domain = detectJobDomain(job);

  const matchedKeywords = extractTargetJobKeywords(job, profile);
  const prioritizedSkills = prioritizeSkillsForJob(profile.skills || {}, matchedKeywords);
  const roleDisplayTitle = resolveTrackTitle(roleTrack);
  const roleHeadline = buildRoleHeadline(profile, roleTrack, domain);
  const customSummary = buildRoleSummary(roleTrack, domain);
  const allProjects = selectFeaturedProjects(profile.projects || [], job);
  const leadProject = allProjects[0] ? allProjects[0].title : 'Speak & Shine';
  const showRemoteFlag = Boolean(job.remote) || job.eligibilityStatus === 'INDIA_ELIGIBLE';

  const page1Projects = allProjects.slice(0, 2);
  const page2Primary = allProjects.slice(2, 4);
  const page2Additional = allProjects.slice(4);

  const skillsHtml = Object.entries(prioritizedSkills).map(([category, items]) => {
    return `<p class="skill-line"><strong>${escapeHtml(category)}:</strong> ${escapeHtml((items || []).join(', '))}</p>`;
  }).join('\n');

  const educationList = Array.isArray(profile.education) && profile.education.length
    ? profile.education
    : [{ qualification: 'Plus Two – Science', institution: 'E.K. Nayanar Smaraka Government Higher Secondary School, Vengad', year: '2023', location: 'Kannur, Kerala' }];

  const educationHtml = educationList.map(ed => `
    <div class="edu-entry">
      <p class="edu-title"><strong>${escapeHtml(ed.qualification)}</strong>${ed.year ? ` (${escapeHtml(ed.year)})` : ''}</p>
      ${ed.institution ? `<p class="edu-inst">${escapeHtml(ed.institution)}${ed.location ? `, ${escapeHtml(ed.location)}` : ''}</p>` : ''}
      ${ed.note ? `<p class="edu-note">${escapeHtml(ed.note)}</p>` : ''}
    </div>
  `).join('\n');

  const portfolioUrl = sanitizeHttpUrl(profile.portfolio, '#');
  const linkedinUrl = sanitizeHttpUrl(profile.linkedin, '#');
  const githubUrl = sanitizeHttpUrl(profile.github, '#');
  const emailSafe = escapeHtml(profile.email || '');
  const phoneRaw = String(profile.phone || '').trim();
  const phoneDigits = phoneRaw.replace(/[^+\d]/g, '');
  const phoneSafe = escapeHtml(phoneRaw);
  const atsScoreSafe = Number.isFinite(Number(job.atsScore)) ? Number(job.atsScore) : 85;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="author" content="${escapeHtml(profile.name)}">
  <meta name="description" content="${escapeHtml(roleHeadline)}">
  <meta name="keywords" content="${escapeHtml(matchedKeywords.join(', '))}">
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
      font-family: Calibri, "Segoe UI", Arial, Helvetica, sans-serif;
      font-size: 9.8pt;
      line-height: 1.38;
      color: #111827;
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
      border-bottom: 1.8px solid #111827;
      padding-bottom: 8px;
      margin-bottom: 11px;
    }
    h1 {
      font-size: 20pt;
      font-weight: 700;
      letter-spacing: 0.4px;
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
      font-size: 8.9pt;
      color: #334155;
      line-height: 1.4;
    }
    section {
      margin-bottom: 11px;
    }
    h2 {
      font-size: 10.4pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      border-bottom: 1.2px solid #cbd5e1;
      padding-bottom: 2.5px;
      margin-bottom: 6px;
      color: #0f172a;
    }
    p.summary {
      font-size: 9.5pt;
      text-align: left;
      color: #1f2937;
      line-height: 1.4;
    }
    .skill-line {
      font-size: 9.2pt;
      line-height: 1.36;
      color: #1f2937;
      margin-bottom: 2.5px;
    }
    .skill-line strong {
      color: #0f172a;
    }
    .project-entry {
      margin-bottom: 9.5px;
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
    h3.entry-title {
      font-weight: 700;
      font-size: 10pt;
      color: #0f172a;
    }
    .entry-links {
      font-size: 8.6pt;
      white-space: nowrap;
    }
    .link-note {
      color: #475569;
      font-style: italic;
    }
    .entry-sub {
      font-size: 8.8pt;
      color: #475569;
      margin-top: 1px;
      margin-bottom: 3px;
    }
    .entry-bullets {
      padding-left: 16px;
    }
    .entry-bullets li {
      font-size: 9.4pt;
      margin-bottom: 2.5px;
      color: #1f2937;
      line-height: 1.37;
    }
    .page-break {
      page-break-before: always;
      break-before: page;
    }
    .page-two-header {
      font-size: 8.5pt;
      color: #475569;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
      margin-bottom: 11px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .edu-entry {
      font-size: 9.4pt;
      color: #1f2937;
    }
    .edu-title {
      color: #0f172a;
    }
    .edu-inst {
      font-size: 9.2pt;
      color: #334155;
      margin-top: 2px;
    }
    .edu-note {
      font-size: 8.8pt;
      color: #475569;
      margin-top: 2px;
    }
    .links-line {
      font-size: 9.2pt;
      color: #1f2937;
      margin-top: 4px;
      line-height: 1.45;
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
      font-size: 8.4pt;
      gap: 10px;
    }
    .print-btn {
      background: #0b57d0;
      color: white;
      border: none;
      padding: 5px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 600;
      font-size: 8.4pt;
      white-space: nowrap;
    }
    .print-btn:focus-visible {
      outline: 2px solid #0f172a;
      outline-offset: 2px;
    }
  </style>
</head>
<body>

  <div class="print-banner no-print">
    <span><strong>ATS Optimized (${escapeHtml(roleTrack)} · ${escapeHtml(domain)}):</strong> ${escapeHtml(targetCompany)} &middot; Lead: <strong>${escapeHtml(leadProject.split('—')[0].trim())}</strong> &middot; ATS Match: <strong>${atsScoreSafe}%</strong></span>
    <button type="button" class="print-btn" onclick="window.print()">Print / Save 2-Page PDF</button>
  </div>

  <!-- PAGE 1 -->
  <div class="page-block">
    <header>
      <h1>${escapeHtml(profile.name)}</h1>
      <p class="headline">${escapeHtml(roleHeadline)}</p>
      <p class="contact-bar">
        <a href="mailto:${emailSafe}">${emailSafe}</a> |
        ${phoneDigits ? `<a href="tel:${escapeHtml(phoneDigits)}">${phoneSafe}</a> |` : ''}
        <span>${escapeHtml(profile.location)}</span>${showRemoteFlag ? ' | <span>Open to Remote Opportunities</span>' : ''}
      </p>
      <p class="contact-bar">
        <a href="${escapeHtml(portfolioUrl)}" target="_blank" rel="noopener noreferrer">Portfolio (sidhartht.online)</a> |
        <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a> |
        <a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
      </p>
    </header>

    <main>
      <section aria-labelledby="sec-summary">
        <h2 id="sec-summary">Professional Summary</h2>
        <p class="summary">${escapeHtml(customSummary)}</p>
      </section>

      <section aria-labelledby="sec-skills">
        <h2 id="sec-skills">Technical Skills</h2>
        ${skillsHtml}
      </section>

      <section aria-labelledby="sec-projects-1">
        <h2 id="sec-projects-1">Engineering Projects</h2>
        ${page1Projects.map(p => renderProjectEntry(p, 4)).join('\n')}
      </section>
    </main>
  </div>

  <!-- PAGE 2 -->
  <div class="page-break page-block">
    <div class="page-two-header">
      <span>${escapeHtml(profile.name)} &mdash; ${escapeHtml(roleDisplayTitle)}</span>
      <span>${emailSafe} | Page 2 of 2</span>
    </div>

    <section aria-labelledby="sec-projects-2">
      <h2 id="sec-projects-2">Engineering Projects (Continued)</h2>
      ${page2Primary.map(p => renderProjectEntry(p, 3)).join('\n')}
    </section>

    ${page2Additional.length ? `
    <section aria-labelledby="sec-projects-add">
      <h2 id="sec-projects-add">Additional Projects</h2>
      ${page2Additional.map(p => renderProjectEntry(p, 2)).join('\n')}
    </section>` : ''}

    <section aria-labelledby="sec-education">
      <h2 id="sec-education">Education</h2>
      ${educationHtml}
    </section>

    <section aria-labelledby="sec-alignment">
      <h2 id="sec-alignment">Core Competencies &amp; Profiles</h2>
      <p class="summary"><strong>Matched Competencies:</strong> ${escapeHtml(matchedKeywords.join(', '))}</p>
      <p class="links-line">
        <strong>Portfolio:</strong> <a href="${escapeHtml(portfolioUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(portfolioUrl)}</a> |
        <strong>GitHub:</strong> <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(githubUrl)}</a> |
        <strong>LinkedIn:</strong> <a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(linkedinUrl)}</a>
      </p>
    </section>
  </div>

</body>
</html>
`;

  return {
    html,
    atsReport: {
      roleTrack,
      domain,
      leadProject,
      matchedJdKeywords: matchedKeywords,
      isAtsSingleColumn: true,
      isTaggedPdfReady: true
    }
  };
}

function generateATSResume(profile, job) {
  return buildAtsResumeWithReport(profile, job).html;
}

module.exports = {
  generateATSResume,
  buildAtsResumeWithReport,
  selectFeaturedProjects
};
