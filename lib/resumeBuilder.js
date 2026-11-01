/**
 * lib/resumeBuilder.js
 * Generates ATS-compliant, single-column HTML resumes tailored for each company.
 */

function generateATSResume(profile, job) {
  const matchedTags = job.matchedKeywords || [];
  const targetCompany = job.company || 'Target Company';
  const targetTitle = job.title || 'Software Engineer';

  const customSummary = `Results-driven Full-Stack Software Engineer specializing in ${matchedTags.slice(0, 4).join(', ') || 'Node.js, React, MongoDB, and SQL'}. Proven record architecting scalable web applications, secure backend REST APIs with JWT/RBAC, real-time WebSocket communication pipelines, and idempotent payment workflows (Razorpay). Strong background in clean architecture, database schema design, and shipping production-ready digital products for ${targetCompany}.`;

  const skillsHtml = Object.entries(profile.skills).map(([category, items]) => {
    return `<div class="skill-row">
      <span class="skill-cat">${category}:</span>
      <span class="skill-items">${items.join(', ')}</span>
    </div>`;
  }).join('\n');

  const projectsHtml = profile.projects.map(p => {
    return `
      <div class="project-entry">
        <div class="entry-header">
          <span class="entry-title">${p.title}</span>
          <span class="entry-links">
            ${p.liveUrl ? `<a href="${p.liveUrl}" target="_blank">Live Demo</a> | ` : ''}
            <a href="${p.githubUrl}" target="_blank">GitHub</a>
          </span>
        </div>
        <div class="entry-sub"><strong>Tech Stack:</strong> ${p.techStack.join(' · ')}</div>
        <ul class="entry-bullets">
          ${p.bulletPoints.map(b => `<li>${b}</li>`).join('\n')}
        </ul>
      </div>
    `;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Resume - ${profile.name} - ${targetCompany}</title>
  <style>
    @page {
      size: A4;
      margin: 12mm 15mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.4;
      color: #1a1a1a;
      background: #ffffff;
      padding: 20px;
      max-width: 820px;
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
      border-bottom: 2px solid #222;
      padding-bottom: 8px;
      margin-bottom: 12px;
    }
    h1 {
      font-size: 20pt;
      font-weight: 700;
      letter-spacing: -0.5px;
      margin-bottom: 4px;
      text-transform: uppercase;
    }
    .headline {
      font-size: 11pt;
      font-weight: 600;
      color: #333;
      margin-bottom: 6px;
    }
    .contact-bar {
      font-size: 9pt;
      color: #555;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
    }
    .target-badge {
      display: inline-block;
      margin-top: 5px;
      padding: 2px 8px;
      background: #e8f0fe;
      border: 1px solid #c2e7ff;
      border-radius: 4px;
      font-size: 8.5pt;
      color: #044289;
      font-weight: 500;
    }
    section {
      margin-bottom: 14px;
    }
    h2 {
      font-size: 11.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      border-bottom: 1px solid #bbb;
      padding-bottom: 2px;
      margin-bottom: 6px;
      color: #111;
    }
    p.summary {
      font-size: 9.5pt;
      text-align: justify;
      color: #2b2b2b;
      line-height: 1.45;
    }
    .skill-row {
      font-size: 9pt;
      margin-bottom: 3px;
      line-height: 1.35;
    }
    .skill-cat {
      font-weight: 700;
      color: #222;
      display: inline-block;
      min-width: 170px;
    }
    .skill-items {
      color: #333;
    }
    .project-entry {
      margin-bottom: 10px;
      page-break-inside: avoid;
    }
    .entry-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .entry-title {
      font-weight: 700;
      font-size: 10pt;
      color: #111;
    }
    .entry-links {
      font-size: 8.5pt;
    }
    .entry-sub {
      font-size: 8.5pt;
      color: #555;
      margin-bottom: 3px;
    }
    .entry-bullets {
      padding-left: 18px;
      margin-top: 2px;
    }
    .entry-bullets li {
      font-size: 9pt;
      margin-bottom: 2.5px;
      color: #2b2b2b;
      line-height: 1.35;
    }
    @media print {
      body {
        padding: 0;
        max-width: 100%;
      }
      .no-print {
        display: none !important;
      }
      a {
        color: #1a1a1a;
      }
    }
    .print-banner {
      background: #f1f5f9;
      padding: 10px 14px;
      border-radius: 6px;
      margin-bottom: 15px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9pt;
    }
    .print-btn {
      background: #0b57d0;
      color: white;
      border: none;
      padding: 6px 14px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 600;
    }
  </style>
</head>
<body>

  <div class="print-banner no-print">
    <span>💡 <strong>ATS Resume for:</strong> ${targetCompany} (${targetTitle}) &middot; ATS Match: <strong>${job.atsScore}%</strong></span>
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>

  <header>
    <h1>${profile.name}</h1>
    <div class="headline">Junior Full-Stack Software Engineer (Node.js · NestJS · React · MongoDB · SQL)</div>
    <div class="contact-bar">
      <span>📧 <a href="mailto:${profile.email}">${profile.email}</a></span>
      <span>🌐 <a href="${profile.portfolio}" target="_blank">sidhartht.online</a></span>
      <span>💼 <a href="${profile.linkedin}" target="_blank">LinkedIn</a></span>
      <span>💻 <a href="${profile.github}" target="_blank">GitHub</a></span>
      <span>📍 ${profile.location}</span>
    </div>
    <div class="target-badge">Tailored Application for: ${targetTitle} @ ${targetCompany}</div>
  </header>

  <section>
    <h2>Professional Summary</h2>
    <p class="summary">${customSummary}</p>
  </section>

  <section>
    <h2>Technical Skills & Core Competencies</h2>
    ${skillsHtml}
  </section>

  <section>
    <h2>Featured Engineering Projects</h2>
    ${projectsHtml}
  </section>

  <section>
    <h2>Target Stack & ATS Keyword Alignment</h2>
    <p class="summary">
      <strong>Matched Focus Areas:</strong> ${matchedTags.join(' &middot; ')}<br>
      <strong>Engineering Standards:</strong> Clean Architecture, JWT Rotation, 4-tier RBAC, Idempotent Webhooks, WebSocket Sync, Cloudflare R2 Pre-signed URLs.
    </p>
  </section>

</body>
</html>
`;
}

module.exports = { generateATSResume };
