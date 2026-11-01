/**
 * index.js
 * Master Autonomous Pipeline:
 * - Scrapes Kerala IT Parks (Infopark Kochi) & Hasjob India Startups + Remote feeds
 * - Sorts Kerala opportunities first, followed by India-based startup remote roles
 * - Compiles pixel-perfect A4 PDF resumes automatically via Google Chrome
 * - Generates AI screening Q&A & 1-click LinkedIn Recruiter outreach
 * - Interactive Kanban CRM with Kerala / India filter tabs & 1-Click Chrome Auto-Filler
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { fetchAllJobs } = require('./lib/fetcher');
const { shortlistTopJobs } = require('./lib/matcher');
const { generateATSResume } = require('./lib/resumeBuilder');
const { generateColdPitch } = require('./lib/coverLetterBuilder');
const { compileHtmlToPdf } = require('./lib/pdfCompiler');
const { generateDeepTailoring } = require('./lib/groqTailor');
const { generateRecruiterOutreach } = require('./lib/recruiterFinder');
const { sendTelegramAlert } = require('./lib/notifier');
const { generateBookmarkletCode } = require('./lib/bookmarklet');

async function main() {
  console.log('====================================================');
  console.log('🚀 AI JOB CO-PILOT: KERALA & INDIA STARTUPS');
  console.log('🌴 Priority: Kerala IT Hubs (Kochi/Infopark) & India Remote Startups');
  console.log('====================================================\n');

  // 1. Load Profile
  const profilePath = path.join(__dirname, 'profile.json');
  if (!fs.existsSync(profilePath)) {
    console.error('❌ Error: profile.json not found!');
    process.exit(1);
  }
  const profile = JSON.parse(fs.readFileSync(profilePath, 'utf8'));
  console.log(`👤 Candidate: ${profile.name} (${profile.headline})`);
  console.log(`🌐 Portfolio: ${profile.portfolio} | GitHub: ${profile.github}\n`);

  // 2. Fetch Jobs
  const rawJobs = await fetchAllJobs();
  console.log(`\n🔍 Sorting Kerala & India Startup roles (Excluding Seniors)...`);

  // 3. Shortlist Top 10
  const top10 = shortlistTopJobs(rawJobs, profile, 10);
  console.log(`✨ Shortlisted Top ${top10.length} High-Match Opportunities:\n`);

  top10.forEach((job, idx) => {
    const geoLabel = job.isKerala ? '🌴 Kerala (Infopark)' : job.isIndiaRemote ? '🇮🇳 India Startup' : '🌐 Remote';
    console.log(`   ${idx + 1}. [${job.atsScore}% ATS] ${job.title} @ ${job.company}`);
    console.log(`      Tag: ${geoLabel} | Location: ${job.location}`);
    console.log(`      Link: ${job.url}\n`);
  });

  // 4. Output Directories
  const outputDir = path.join(__dirname, 'output');
  const resumesDir = path.join(outputDir, 'resumes');
  fs.mkdirSync(resumesDir, { recursive: true });

  // 5. Generate Tailored Resumes, PDFs, AI Screening Answers, Outreach
  console.log(`⚙️ Generating Tailored Resumes, A4 PDFs & Outreach Assets...`);
  const enhancedTop10 = [];

  for (let idx = 0; idx < top10.length; idx++) {
    const job = top10[idx];
    const safeCompany = job.company.replace(/[^a-zA-Z0-9_-]/g, '_');
    const resumeBaseName = `Resume_${profile.name.replace(/\s+/g, '_')}_${safeCompany}`;
    const resumeHtmlPath = path.join(resumesDir, `${resumeBaseName}.html`);
    const resumePdfPath = path.join(resumesDir, `${resumeBaseName}.pdf`);

    // ATS Resume HTML
    const resumeHtml = generateATSResume(profile, job);
    fs.writeFileSync(resumeHtmlPath, resumeHtml, 'utf8');

    // Compile to PDF via Chrome
    process.stdout.write(`   [${idx + 1}/${top10.length}] Compiling PDF for ${job.company}... `);
    await compileHtmlToPdf(resumeHtmlPath, resumePdfPath);
    console.log('Done.');

    // Cold Pitch
    const coldPitch = generateColdPitch(profile, job);

    // Deep AI Tailoring
    const aiTailoring = await generateDeepTailoring(profile, job);

    // Recruiter Outreach & LinkedIn
    const outreach = generateRecruiterOutreach(profile, { ...job, coldPitch });

    enhancedTop10.push({
      ...job,
      resumeHtmlFilename: `resumes/${resumeBaseName}.html`,
      resumePdfFilename: `resumes/${resumeBaseName}.pdf`,
      coldPitch,
      aiTailoring,
      outreach
    });
  }

  // Save top 10 JSON
  fs.writeFileSync(
    path.join(outputDir, 'top10_jobs.json'),
    JSON.stringify(enhancedTop10, null, 2),
    'utf8'
  );

  // 6. Generate Kanban Dashboard
  const dashboardHtml = generateKanbanDashboard(profile, enhancedTop10);
  fs.writeFileSync(path.join(outputDir, 'dashboard.html'), dashboardHtml, 'utf8');

  // 7. Dispatch Daily Telegram Alert
  await sendTelegramAlert(enhancedTop10, profile);

  console.log('\n====================================================');
  console.log('✅ Pipeline Completed Successfully!');
  console.log(`📁 Interactive Dashboard: ./output/dashboard.html`);
  console.log(`📁 Compiled Ready PDFs:   ./output/resumes/*.pdf (${enhancedTop10.length} files)`);
  console.log('====================================================');
}

function generateKanbanDashboard(profile, jobs) {
  const keralaCount = jobs.filter(j => j.isKerala).length;
  const indiaRemoteCount = jobs.filter(j => j.isIndiaRemote).length;
  const bookmarkletCode = generateBookmarkletCode(profile);

  const jobCards = jobs.map((j, i) => `
    <div class="job-card" id="job-card-${i}" data-job-id="${j.id}" data-geo="${j.isKerala ? 'kerala' : j.isIndiaRemote ? 'india' : 'global'}">
      <div class="job-header">
        <div>
          <div class="company-name">${j.company}</div>
          <h3 class="job-title">${j.title}</h3>
          <div class="job-meta">
            <span>📍 ${j.location}</span>
            <span>🌐 ${j.source}</span>
            ${j.isKerala ? '<span class="geo-badge kerala-badge">🌴 Kerala Tech Hub</span>' : ''}
            ${j.isIndiaRemote ? '<span class="geo-badge india-badge">🇮🇳 India Startup Remote</span>' : ''}
            ${j.isExplicitJunior ? '<span class="junior-tag">🌟 Junior / Associate</span>' : ''}
          </div>
        </div>
        <div class="score-badge">
          <div class="score-num">${j.atsScore}%</div>
          <div class="score-label">ATS MATCH</div>
        </div>
      </div>

      <div class="keywords-list">
        ${j.matchedKeywords.map(k => `<span class="kw-tag">${k}</span>`).join('')}
      </div>

      <!-- CRM STATUS BAR -->
      <div class="crm-bar">
        <span class="crm-label">Status:</span>
        <select class="crm-select" onchange="updateJobStatus('${j.id}', this.value, ${i})">
          <option value="shortlisted">📌 Shortlisted</option>
          <option value="applied">🚀 Applied</option>
          <option value="contacted">💬 Recruiter Contacted</option>
          <option value="interview">🎯 Interview Scheduled</option>
          <option value="archived">❌ Archived</option>
        </select>
        <span id="applied-timestamp-${i}" class="applied-date"></span>
      </div>

      <!-- ACTIONS -->
      <div class="actions">
        <button class="btn btn-chrome" onclick="launchChromeAutofill(${i})">
          🚀 Open in Chrome Auto-Filler
        </button>
        <button class="btn btn-primary" onclick="openResumeModal('${j.resumeHtmlFilename}', '${j.resumePdfFilename}', '${j.company.replace(/'/g, "\\'")}', '${j.title.replace(/'/g, "\\'")}', ${i})">
          📄 View Resume & PDF
        </button>
        <a class="btn btn-apply" href="${j.url}" target="_blank">🔗 Open Application</a>
        <a class="btn btn-linkedin" href="${j.outreach.recruiterSearchUrl}" target="_blank">
          🔎 Recruiter on LinkedIn
        </a>
      </div>

      <!-- ACCORDION -->
      <div class="accordion-group">
        <details class="tool-details">
          <summary>📋 Recruiter Cold Pitch & LinkedIn Note</summary>
          <div class="tool-content">
            <div class="field-label">
              <span>Full Recruiter Email Pitch:</span>
              <button class="btn-sm" onclick="copyText('pitch-text-${i}', 'Email Pitch Copied!')">Copy Pitch</button>
            </div>
            <pre id="pitch-text-${i}">${j.coldPitch}</pre>

            <div class="field-label" style="margin-top:12px;">
              <span>LinkedIn 300-char Connection Note:</span>
              <button class="btn-sm" onclick="copyText('linkedin-note-${i}', 'LinkedIn Note Copied!')">Copy Note</button>
            </div>
            <pre id="linkedin-note-${i}">${j.outreach.connectionNote}</pre>
          </div>
        </details>

        <details class="tool-details">
          <summary>💡 AI Screening Answers & Interview Strategy</summary>
          <div class="tool-content">
            <div class="field-label">
              <span>"Why do you want to join ${j.company}?":</span>
              <button class="btn-sm" onclick="copyText('screening-why-${i}', 'Answer Copied!')">Copy</button>
            </div>
            <p class="answer-box" id="screening-why-${i}">${j.aiTailoring.whyUs}</p>

            <div class="field-label" style="margin-top:10px;">
              <span>"Describe a challenging technical problem you solved":</span>
              <button class="btn-sm" onclick="copyText('screening-bug-${i}', 'Answer Copied!')">Copy</button>
            </div>
            <p class="answer-box" id="screening-bug-${i}">${j.aiTailoring.hardestBug}</p>

            <div class="field-label" style="margin-top:10px;">
              <span>🎯 Technical Interview Cheat Sheet:</span>
            </div>
            <ul class="interview-tips">
              ${(j.aiTailoring.interviewQuestions || []).map(q => `
                <li><strong>Q:</strong> ${q.question}<br><span style="color:#38bdf8;">Tip:</span> ${q.tip}</li>
              `).join('')}
            </ul>
          </div>
        </details>
      </div>

    </div>
  `).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Kerala & India Startups Job Co-Pilot - ${profile.name}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #111726;
      --border: #1e293b;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --accent: #38bdf8;
      --green: #10b981;
      --orange: #f59e0b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 24px;
      line-height: 1.5;
    }
    .container { max-width: 1100px; margin: 0 auto; }
    header {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 24px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    h1 { font-size: 24px; font-weight: 700; color: #fff; }
    .profile-pill { color: var(--text-muted); font-size: 14px; margin-top: 4px; }
    .profile-links { display: flex; gap: 12px; margin-top: 8px; }
    .profile-links a { color: var(--accent); text-decoration: none; font-size: 13px; }
    .profile-links a:hover { text-decoration: underline; }
    .stats { display: flex; gap: 14px; }
    .stat-box {
      text-align: center;
      background: rgba(56, 189, 248, 0.08);
      border: 1px solid rgba(56, 189, 248, 0.2);
      padding: 8px 16px;
      border-radius: 8px;
    }
    .stat-box.kerala-box {
      background: rgba(16, 185, 129, 0.1);
      border-color: rgba(16, 185, 129, 0.3);
    }
    .stat-box.kerala-box .num { color: #34d399; }
    .stat-box .num { font-size: 20px; font-weight: 700; color: var(--accent); }
    .stat-box .lbl { font-size: 10px; color: var(--text-muted); text-transform: uppercase; }

    /* FILTERS */
    .filter-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 20px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 12px;
    }
    .filter-btn {
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text-muted);
      padding: 6px 14px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
    }
    .filter-btn.active {
      background: var(--accent);
      color: #090d16;
      border-color: var(--accent);
    }

    .job-list { display: flex; flex-direction: column; gap: 16px; }
    .job-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px;
      transition: transform 0.15s, border-color 0.15s;
    }
    .job-card:hover {
      border-color: rgba(56, 189, 248, 0.4);
      transform: translateY(-1px);
    }
    .job-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 12px;
      gap: 12px;
    }
    .company-name {
      font-size: 13px;
      color: var(--accent);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .job-title { font-size: 18px; font-weight: 700; color: #fff; margin-top: 2px; }
    .job-meta {
      font-size: 13px;
      color: var(--text-muted);
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 6px;
      align-items: center;
    }
    .geo-badge {
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.3px;
    }
    .kerala-badge {
      background: rgba(16, 185, 129, 0.18);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
    }
    .india-badge {
      background: rgba(245, 158, 11, 0.18);
      border: 1px solid rgba(245, 158, 11, 0.4);
      color: #fbbf24;
    }
    .junior-tag {
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: #38bdf8;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
    }
    .score-badge {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #34d399;
      padding: 6px 14px;
      border-radius: 8px;
      text-align: center;
      min-width: 80px;
    }
    .score-num { font-size: 20px; font-weight: 800; }
    .score-label { font-size: 9px; font-weight: 700; letter-spacing: 0.5px; }

    .keywords-list { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .kw-tag {
      background: #1e293b;
      color: #cbd5e1;
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 4px;
      border: 1px solid #334155;
    }

    .crm-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid var(--border);
      padding: 8px 12px;
      border-radius: 6px;
      margin-bottom: 14px;
      font-size: 13px;
    }
    .crm-label { color: var(--text-muted); font-weight: 600; font-size: 12px; }
    .crm-select {
      background: #090d16;
      color: var(--text);
      border: 1px solid #334155;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      outline: none;
      cursor: pointer;
    }
    .applied-date { font-size: 11px; color: #34d399; margin-left: auto; }

    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
    .btn {
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: none;
      transition: background 0.15s;
    }
    .btn-chrome { background: #ea580c; color: white; }
    .btn-chrome:hover { background: #c2410c; }
    .btn-primary { background: #0284c7; color: white; }
    .btn-primary:hover { background: #0369a1; }
    .btn-apply { background: #334155; color: #e2e8f0; }
    .btn-apply:hover { background: #475569; }
    .btn-linkedin { background: #0077b5; color: white; }
    .btn-linkedin:hover { background: #005582; }

    .accordion-group { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
    .tool-details {
      background: #0a0f1d;
      border: 1px solid #1e293b;
      border-radius: 6px;
      padding: 10px 14px;
      font-size: 13px;
    }
    .tool-details summary {
      cursor: pointer;
      color: var(--text-muted);
      font-weight: 600;
      user-select: none;
    }
    .tool-content { margin-top: 10px; padding-top: 8px; border-top: 1px solid #1e293b; }
    .field-label {
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: var(--text-muted);
      font-size: 12px;
      margin-bottom: 4px;
      font-weight: 600;
    }
    .btn-sm {
      background: #1e293b;
      color: var(--accent);
      border: 1px solid #334155;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      cursor: pointer;
      font-weight: 600;
    }
    .tool-content pre {
      white-space: pre-wrap;
      font-family: inherit;
      color: #cbd5e1;
      background: #070a13;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 12px;
      line-height: 1.45;
    }
    .answer-box {
      background: #070a13;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 12px;
      color: #cbd5e1;
      line-height: 1.4;
    }
    .interview-tips { padding-left: 18px; margin-top: 6px; font-size: 12px; color: #cbd5e1; }
    .interview-tips li { margin-bottom: 6px; }

    /* MODAL */
    .modal-overlay {
      position: fixed;
      top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(4, 7, 13, 0.85);
      backdrop-filter: blur(6px);
      display: none;
      justify-content: center;
      align-items: center;
      z-index: 1000;
      padding: 20px;
    }
    .modal-content {
      background: #ffffff;
      width: 100%;
      max-width: 900px;
      height: 90vh;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 40px rgba(0,0,0,0.6);
      overflow: hidden;
    }
    .modal-header {
      background: #0f172a;
      color: #ffffff;
      padding: 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .modal-title { font-size: 14px; font-weight: 700; }
    .modal-actions { display: flex; align-items: center; gap: 8px; }
    .btn-modal-pdf {
      background: #10b981;
      color: white;
      text-decoration: none;
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .btn-modal-print {
      background: #0284c7;
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-modal-close {
      background: #334155;
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-modal-close:hover { background: #ef4444; }
    .modal-iframe { flex: 1; width: 100%; border: none; background: #ffffff; }

    .toast {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: #10b981;
      color: white;
      padding: 10px 18px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      display: none;
      z-index: 2000;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>🌴 Kerala & India Startups Job Co-Pilot</h1>
        <div class="profile-pill">Candidate: <strong>${profile.name}</strong> &middot; ${profile.headline}</div>
        <div class="profile-links">
          <a href="${profile.portfolio}" target="_blank">Portfolio (sidhartht.online)</a> &middot;
          <a href="${profile.github}" target="_blank">GitHub (@SidharthT-TechExpert)</a> &middot;
          <a href="${profile.linkedin}" target="_blank">LinkedIn</a>
        </div>
      </div>
      <div class="stats">
        <div class="stat-box kerala-box">
          <div class="num">${keralaCount}</div>
          <div class="lbl">🌴 Kerala Hubs</div>
        </div>
        <div class="stat-box">
          <div class="num">${indiaRemoteCount}</div>
          <div class="lbl">🇮🇳 India Remote</div>
        </div>
        <div class="stat-box">
          <div class="num" id="stat-applied">0</div>
          <div class="lbl">Applied</div>
        </div>
      </div>
    </header>

    <!-- 1-CLICK CHROME AUTO-FILL BOOKMARKLET BAR -->
    <div style="background:#0f172a; border:1px solid #1e293b; padding:12px 18px; border-radius:10px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div>
        <strong style="color:#38bdf8; font-size:13px;">⚡ 1-Click Chrome Auto-Fill Tool:</strong>
        <span style="font-size:12px; color:#94a3b8; margin-left:6px;">Drag this button to your Chrome Bookmarks Bar:</span>
      </div>
      <a href="${bookmarkletCode}" style="background:#ea580c; color:white; text-decoration:none; padding:7px 16px; border-radius:6px; font-size:12px; font-weight:700; cursor:grab; display:inline-block;" onclick="alert('Drag this button to your Chrome Bookmarks Bar! When applying on any job form in your open Chrome, click it to auto-fill your details in 1 second.'); return false;">
        ⚡ Auto-Fill Application (Drag to Bookmarks)
      </a>
    </div>

    <!-- GEOGRAPHIC & STATUS FILTER TABS -->
    <div class="filter-tabs">
      <button class="filter-btn active" onclick="filterByGeo('all', this)">All Roles (${jobs.length})</button>
      <button class="filter-btn" onclick="filterByGeo('kerala', this)">🌴 Kerala IT Hubs (${keralaCount})</button>
      <button class="filter-btn" onclick="filterByGeo('india', this)">🇮🇳 India Startups (${indiaRemoteCount})</button>
      <button class="filter-btn" onclick="filterByStatus('applied', this)">🚀 Applied</button>
      <button class="filter-btn" onclick="filterByStatus('interview', this)">🎯 Interview</button>
    </div>

    <!-- JOBS LIST -->
    <div class="job-list" id="job-container">
      ${jobCards}
    </div>
  </div>

  <!-- IN-PAGE RESUME & PDF MODAL -->
  <div id="resume-modal" class="modal-overlay" onclick="handleBackdropClick(event)">
    <div class="modal-content">
      <div class="modal-header">
        <div class="modal-title" id="modal-heading">📄 ATS Resume</div>
        <div class="modal-actions">
          <a id="modal-download-pdf" class="btn-modal-pdf" href="#" download>⬇️ Download Ready PDF</a>
          <button class="btn-modal-print" onclick="printModalResume()">🖨️ Print</button>
          <button class="btn-modal-close" onclick="closeResumeModal()">✕ Close</button>
        </div>
      </div>
      <iframe id="modal-resume-frame" class="modal-iframe"></iframe>
    </div>
  </div>

  <div id="toast" class="toast">Text copied to clipboard!</div>

  <script>
    const CRM_STORAGE_KEY = 'sidharth_job_crm_kerala_state';
    let crmState = JSON.parse(localStorage.getItem(CRM_STORAGE_KEY) || '{}');

    function initCRM() {
      const cards = document.querySelectorAll('.job-card');
      let appliedCount = 0;
      cards.forEach((card, index) => {
        const jobId = card.dataset.jobId;
        const select = card.querySelector('.crm-select');
        const dateEl = document.getElementById('applied-timestamp-' + index);
        
        if (crmState[jobId]) {
          select.value = crmState[jobId].status;
          if (crmState[jobId].date) {
            dateEl.innerText = 'Marked: ' + crmState[jobId].date;
          }
          if (crmState[jobId].status === 'applied') {
            appliedCount++;
          }
        }
      });
      document.getElementById('stat-applied').innerText = appliedCount;
    }

    function updateJobStatus(jobId, status, index) {
      const dateStr = new Date().toLocaleDateString();
      crmState[jobId] = { status, date: dateStr };
      localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(crmState));

      const dateEl = document.getElementById('applied-timestamp-' + index);
      if (dateEl) dateEl.innerText = 'Marked: ' + dateStr;
      initCRM();
      showToast('Status updated to: ' + status);
    }

    function filterByGeo(geo, btn) {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const cards = document.querySelectorAll('.job-card');
      cards.forEach(card => {
        const cardGeo = card.dataset.geo;
        if (geo === 'all' || cardGeo === geo) {
          card.style.display = 'block';
        } else {
          card.style.display = 'none';
        }
      });
    }

    function filterByStatus(status, btn) {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const cards = document.querySelectorAll('.job-card');
      cards.forEach(card => {
        const jobId = card.dataset.jobId;
        const currentStatus = crmState[jobId] ? crmState[jobId].status : 'shortlisted';
        if (currentStatus === status) {
          card.style.display = 'block';
        } else {
          card.style.display = 'none';
        }
      });
    }

    function launchChromeAutofill(index) {
      showToast('🚀 Launching Google Chrome...');
      fetch('/api/autofill?index=' + index)
        .then(r => r.json())
        .then(data => showToast('✓ Chrome Auto-Filler Active!'))
        .catch(() => {
          showToast('Opened via terminal: npm run autofill ' + index);
        });
    }

    function openResumeModal(htmlUrl, pdfUrl, company, title, index) {
      const modal = document.getElementById('resume-modal');
      const frame = document.getElementById('modal-resume-frame');
      const heading = document.getElementById('modal-heading');
      const pdfBtn = document.getElementById('modal-download-pdf');
      
      heading.innerText = '📄 ATS Resume — ' + company + ' (' + title + ')';
      frame.src = htmlUrl;
      pdfBtn.href = pdfUrl;
      modal.style.display = 'flex';
      document.body.style.overflow = 'hidden';
    }

    function closeResumeModal() {
      const modal = document.getElementById('resume-modal');
      const frame = document.getElementById('modal-resume-frame');
      modal.style.display = 'none';
      frame.src = 'about:blank';
      document.body.style.overflow = 'auto';
    }

    function handleBackdropClick(event) {
      if (event.target.id === 'resume-modal') closeResumeModal();
    }

    function printModalResume() {
      const frame = document.getElementById('modal-resume-frame');
      if (frame && frame.contentWindow) {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      }
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeResumeModal();
    });

    function copyText(elementId, successMsg) {
      const el = document.getElementById(elementId);
      if (!el) return;
      navigator.clipboard.writeText(el.innerText).then(() => {
        showToast(successMsg);
      });
    }

    function showToast(msg) {
      const toast = document.getElementById('toast');
      toast.innerText = msg;
      toast.style.display = 'block';
      setTimeout(() => { toast.style.display = 'none'; }, 2200);
    }

    window.onload = initCRM;
  </script>
</body>
</html>
  `;
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
