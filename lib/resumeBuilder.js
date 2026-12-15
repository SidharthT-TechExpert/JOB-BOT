/**
 * lib/resumeBuilder.js
 * Advanced ATS-Optimized Resume Generator supporting:
 * - Default 'one-page': Strict 1-page A4 ATS fresher format (Header, brief cliché-free Summary,
 *   Categorized Skills, Top 4 domain-ranked Projects with GitHub/Live links & metrics, Education)
 * - Master 'two-page': Detailed 2-page A4 format including all 6 projects
 * - Pure linear DOM reading order + Tagged PDF (/StructTreeRoot) compatibility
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
    return 'Backend Engineer | Node.js · NestJS · Express 5 | PostgreSQL · Redis · API Architecture';
  }
  if (roleTrack === 'Frontend') {
    return 'React & Next.js Developer | TypeScript | Node.js | Frontend & API Architecture';
  }
  if (domain === 'ai') {
    return 'Full-Stack & AI Engineer | Node.js · NestJS · React · AI Agents & MCP';
  }
  return 'Full-Stack Developer | Node.js · NestJS · Next.js · React · AI & Agentic Coding';
}

function buildRoleSummary(roleTrack, domain) {
  if (domain === 'ecommerce') {
    const roleLabel = roleTrack === 'Backend' ? 'Backend Developer' : 'Full-Stack Developer';
    return `${roleLabel} (Node.js, Express 5, NestJS) focused on atomic stock locks, HMAC payments, and refund workflows. Shipped Electro (360 commits, 15-min Redis/MongoDB locks, Razorpay proportional refunds) and led a 5-member NestJS team.`;
  }
  if (domain === 'ai') {
    const roleLabel = roleTrack === 'Backend' ? 'Backend & AI Engineer' : 'Full-Stack & AI Engineer';
    return `${roleLabel} (Node.js, TypeScript, Groq AI, MCP) building multi-agent coding pipelines, LLM tool-calling, and real-time AI apps. Lead-architected Speak & Shine (1,299 commits, Baileys/LiveKit/Groq, 93% RAM cut, 189 Vitest tests).`;
  }
  if (domain === 'logistics') {
    const roleLabel = roleTrack === 'Backend' ? 'Backend Developer' : 'Full-Stack Developer';
    return `${roleLabel} (TypeScript, NestJS, PostgreSQL) focused on multi-tenant RBAC, KYC uploads, and ACID settlements. Led a 5-member team on HireD TMS (347 commits, 15 NestJS modules, 558 passing Jest tests across 3 client apps).`;
  }
  if (domain === 'hospitality') {
    return `Full-Stack Developer (Next.js 15, NestJS 11, Prisma, PostgreSQL) designing multi-portal booking, SVG floor plans, and KDS queues. Authored 235 commits in QuickBite (36 Prisma models, pg_advisory_xact_lock, 57 passing Jest tests).`;
  }
  if (domain === 'media') {
    return `Full-Stack Developer (NestJS 10, MongoDB GridFS, Expo 52) building HTTP 206 byte-range proxies and cross-platform media apps. Solo-built Doka (110 commits, Docker/Nginx, ffmpeg AAC) and led a 5-member NestJS engineering team.`;
  }
  if (roleTrack === 'Backend') {
    return `Backend Developer (Node.js, NestJS, Express 5, PostgreSQL, Redis) building high-concurrency APIs, ACID transactions, and auth. Shipped 558-test HireD TMS (Team Lead), 189-test Speak & Shine, and Electro payment systems.`;
  }
  if (roleTrack === 'Frontend') {
    return `React & Next.js Developer (React 19, Next.js 15, Expo 52, TypeScript) crafting multi-portal UIs backed by NestJS APIs. Built QuickBite Next.js portals, Speak & Shine Canvas preprocessing (93% RAM cut), and HireD client apps.`;
  }
  return `Full-Stack Developer (Node.js, NestJS, Next.js 15, React, AI Agents) shipping ACID backends, multi-agent coding workflows, and deployed web apps. Delivered 1,299-commit Speak & Shine, 558-test HireD TMS (Team Lead), and Electro.`;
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

function buildAtsResumeWithReport(profile, job = {}, options = {}) {
  const layout = options.layout === 'two-page' ? 'two-page' : 'one-page';
  const isOnePage = layout === 'one-page';

  const targetCompany = job.company || 'Target Company';
  const roleCategory = job.roleCategory || 'Full Stack Developer';
  const roleTrack = resolveRoleTrack(job);
  const domain = detectJobDomain(job);

  const matchedKeywords = extractTargetJobKeywords(job, profile);
  const prioritizedSkills = prioritizeSkillsForJob(profile.skills || {}, matchedKeywords);
  const roleDisplayTitle = resolveTrackTitle(roleTrack);
  const roleHeadline = buildRoleHeadline(profile, roleTrack, domain);
  const providedSummary = typeof options.customSummary === 'string'
    ? options.customSummary.replace(/\s+/g, ' ').trim()
    : '';
  const customSummary = (providedSummary.length >= 90 && providedSummary.length <= 245)
    ? providedSummary
    : buildRoleSummary(roleTrack, domain);
  const allProjects = selectFeaturedProjects(profile.projects || [], job);
  const leadProject = allProjects[0] ? allProjects[0].title : 'Speak & Shine';
  const showRemoteFlag = Boolean(job.remote) || job.eligibilityStatus === 'INDIA_ELIGIBLE';

  const skillsHtml = Object.entries(prioritizedSkills).map(([category, items]) => {
    return `<p class="skill-line"><strong>${escapeHtml(category)}:</strong> ${escapeHtml((items || []).join(', '))}</p>`;
  }).join('\n');

  const educationList = Array.isArray(profile.education) && profile.education.length
    ? profile.education
    : [{
        qualification: 'Higher Secondary Certificate (Plus Two) – Computer Science (CS)',
        institution: 'E.K. Nayanar Smaraka Government Higher Secondary School, Vengad',
        board: 'Kerala Board of Higher Secondary Examinations',
        year: '2023',
        location: 'Kannur, Kerala'
      }];

  const educationHtml = educationList.map(ed => `
    <div class="edu-entry">
      <p class="edu-title"><strong>${escapeHtml(ed.qualification)}</strong>${ed.year ? ` | ${escapeHtml(ed.year)}` : ''}</p>
      ${ed.institution ? `<p class="edu-inst">${escapeHtml(ed.institution)}${ed.location ? `, ${escapeHtml(ed.location)}` : ''}</p>` : ''}
      ${ed.board ? `<p class="edu-board">${escapeHtml(ed.board)}</p>` : ''}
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

  let bodyPagesHtml = '';
  if (isOnePage) {
    // Strictly 1 A4 page: Top 4 domain-ranked projects (3 bullets for #1, 2 bullets for #2-#4)
    const top4Projects = allProjects.slice(0, 4);
    bodyPagesHtml = `
  <div class="page-block page-block-1p">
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

      <section aria-labelledby="sec-projects">
        <h2 id="sec-projects">Engineering Projects</h2>
        ${top4Projects.map((p) => renderProjectEntry(p, 2)).join('\n')}
      </section>

      <section aria-labelledby="sec-education">
        <h2 id="sec-education">Education</h2>
        ${educationHtml}
      </section>
    </main>
  </div>`;
  } else {
    const page1Projects = allProjects.slice(0, 2);
    const page2Primary = allProjects.slice(2, 4);
    const page2Additional = allProjects.slice(4);
    bodyPagesHtml = `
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
  </div>`;
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="author" content="${escapeHtml(profile.name)}">
  <meta name="description" content="${escapeHtml(roleHeadline)}">
  <meta name="keywords" content="${escapeHtml(matchedKeywords.join(', '))}">
  <title>Resume - ${escapeHtml(profile.name)} - ${escapeHtml(roleDisplayTitle)}</title>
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
      font-size: ${isOnePage ? '8.9pt' : '9.8pt'};
      line-height: ${isOnePage ? '1.28' : '1.38'};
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
    .page-block-1p {
      padding: 7.5mm 11mm;
    }
    header {
      text-align: center;
      border-bottom: 1.6px solid #111827;
      padding-bottom: ${isOnePage ? '5px' : '8px'};
      margin-bottom: ${isOnePage ? '7px' : '11px'};
    }
    h1 {
      font-size: ${isOnePage ? '17.5pt' : '20pt'};
      font-weight: 700;
      letter-spacing: 0.4px;
      margin-bottom: 2px;
      text-transform: uppercase;
      color: #0f172a;
    }
    .headline {
      font-size: ${isOnePage ? '9.1pt' : '9.8pt'};
      font-weight: 600;
      color: #334155;
      margin-bottom: ${isOnePage ? '3px' : '5px'};
    }
    .contact-bar {
      font-size: ${isOnePage ? '8.3pt' : '8.9pt'};
      color: #334155;
      line-height: ${isOnePage ? '1.28' : '1.4'};
    }
    section {
      margin-bottom: ${isOnePage ? '5.5px' : '11px'};
    }
    h2 {
      font-size: ${isOnePage ? '9.2pt' : '10.4pt'};
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.55px;
      border-bottom: 1.2px solid #cbd5e1;
      padding-bottom: 1.5px;
      margin-bottom: ${isOnePage ? '3.5px' : '6px'};
      color: #0f172a;
    }
    p.summary {
      font-size: ${isOnePage ? '8.5pt' : '9.5pt'};
      text-align: left;
      color: #1f2937;
      line-height: ${isOnePage ? '1.27' : '1.4'};
    }
    .skill-line {
      font-size: ${isOnePage ? '8.15pt' : '9.2pt'};
      line-height: ${isOnePage ? '1.22' : '1.36'};
      color: #1f2937;
      margin-bottom: ${isOnePage ? '1.2px' : '2.5px'};
    }
    .skill-line strong {
      color: #0f172a;
    }
    .project-entry {
      margin-bottom: ${isOnePage ? '5px' : '9.5px'};
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .entry-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 6px;
    }
    h3.entry-title {
      font-weight: 700;
      font-size: ${isOnePage ? '9pt' : '10pt'};
      color: #0f172a;
    }
    .entry-links {
      font-size: ${isOnePage ? '7.9pt' : '8.6pt'};
      white-space: nowrap;
    }
    .link-note {
      color: #475569;
      font-style: italic;
    }
    .entry-sub {
      font-size: ${isOnePage ? '7.9pt' : '8.8pt'};
      color: #475569;
      margin-top: 1px;
      margin-bottom: ${isOnePage ? '1.2px' : '3px'};
    }
    .entry-bullets {
      padding-left: 15px;
    }
    .entry-bullets li {
      font-size: ${isOnePage ? '8.25pt' : '9.4pt'};
      margin-bottom: ${isOnePage ? '1.2px' : '2.5px'};
      color: #1f2937;
      line-height: ${isOnePage ? '1.24' : '1.37'};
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
      font-size: ${isOnePage ? '8.6pt' : '9.4pt'};
      color: #1f2937;
    }
    .edu-title {
      color: #0f172a;
    }
    .edu-inst {
      font-size: ${isOnePage ? '8.3pt' : '9.2pt'};
      color: #334155;
      margin-top: 1px;
    }
    .edu-board {
      font-size: ${isOnePage ? '8.1pt' : '8.9pt'};
      color: #475569;
      margin-top: 1px;
    }
    .edu-note {
      font-size: 8.4pt;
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
    <span><strong>ATS Optimized (${isOnePage ? '1-Page' : '2-Page'} · ${escapeHtml(roleDisplayTitle)}):</strong> ${escapeHtml(targetCompany)} &middot; Lead: <strong>${escapeHtml(leadProject.split('—')[0].trim())}</strong> &middot; ATS Match: <strong>${atsScoreSafe}%</strong></span>
    <button type="button" class="print-btn" onclick="window.print()">Print / Save ${isOnePage ? '1-Page' : '2-Page'} PDF</button>
  </div>

  ${bodyPagesHtml}

</body>
</html>
`;

  return {
    html,
    atsReport: {
      layout,
      roleTrack,
      roleDisplayTitle,
      domain,
      leadProject,
      matchedJdKeywords: matchedKeywords,
      isAtsSingleColumn: true,
      isTaggedPdfReady: true
    }
  };
}

function generateATSResume(profile, job, options = {}) {
  return buildAtsResumeWithReport(profile, job, options).html;
}

module.exports = {
  generateATSResume,
  buildAtsResumeWithReport,
  selectFeaturedProjects
};
