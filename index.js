/**
 * index.js
 * Master Autonomous Pipeline:
 * - Aggregates jobs from Y Combinator, HN Who is Hiring, Infopark Kerala, Hasjob India, RemoteOK & Remotive
 * - Scores & shortlists for:
 *   1. Full Stack Developer / Software Engineer – Full Stack
 *   2. Node.js Developer
 *   3. Backend Developer
 *   4. React Developer
 * - Generates XSS-safe Tailored ATS Resumes & compiles A4 PDFs via single Chrome instance
 * - Generates AI Screening Answers, Cold Pitch, LinkedIn/Recruiter links & full Kanban CRM Dashboard
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { fetchAllJobs, enrichShortlistedJobs } = require('./lib/fetcher');
const { shortlistTopJobs } = require('./lib/matcher');
const { buildAtsResumeWithReport } = require('./lib/resumeBuilder');
const { generateColdPitch, generateRemoteEligibilityInquiry } = require('./lib/coverLetterBuilder');
const { compileAllResumes } = require('./lib/pdfCompiler');
const { generateResumeDocx } = require('./lib/docxBuilder');
const { generateDeepTailoring } = require('./lib/groqTailor');
const { generateRecruiterOutreach, generatePlatformLinks } = require('./lib/recruiterFinder');
const { sendTelegramAlert } = require('./lib/notifier');
const { generateBookmarkletCode } = require('./lib/bookmarklet');
const { escapeHtml, sanitizeHttpUrl } = require('./lib/security');
const { generateDashboardClientScript } = require('./lib/dashboardCrm');

async function main() {
  console.log('====================================================');
  console.log('🚀 AI JOB CO-PILOT: FULL STACK · NODE.JS · NEXT.JS · AI AGENTS');
  console.log('🎯 Target Roles (₹7–10 LPA | Goal: 5 Quality Apps/Day):');
  console.log('   • Full Stack Developer / Software Engineer – Full Stack');
  console.log('   • Node.js Developer & Backend Developer');
  console.log('   • React / Next.js Developer & AI / Agentic Systems');
  console.log('🌐 Platforms: LinkedIn, Naukri, Wellfound, Indeed, YC & Infopark');
  console.log('====================================================\n');

  const profilePath = path.join(__dirname, 'profile.json');
  if (!fs.existsSync(profilePath)) {
    console.error('❌ Error: profile.json not found!');
    process.exit(1);
  }
  const profile = JSON.parse(fs.readFileSync(profilePath, 'utf8'));
  console.log(`👤 Candidate: ${profile.name} (${profile.headline})`);
  console.log(`🌐 Portfolio: ${profile.portfolio} | GitHub: ${profile.github}\n`);

  const rawJobs = await fetchAllJobs();
  console.log('\n🔍 Scoring and ranking against target developer roles & India-remote eligibility...');

  const initialPool = shortlistTopJobs(rawJobs, profile, 18);
  console.log(`🔎 Enriching ${initialPool.length} candidate roles with full job descriptions & eligibility metadata...`);
  const enrichedRaw = await enrichShortlistedJobs(initialPool);
  const top10 = shortlistTopJobs(enrichedRaw, profile, 10);

  console.log(`✨ Shortlisted Top ${top10.length} High-Match Opportunities:\n`);

  top10.forEach((job, idx) => {
    const platformLabel = job.isYC ? '🚀 YC Startup' : job.isKerala ? '🌴 Kerala Hub' : job.isIndiaRemote ? '🇮🇳 India Startup' : '🌐 Remote';
    console.log(`   ${idx + 1}. [${job.atsScore}% ATS] ${job.title} @ ${job.company}`);
    console.log(`      Role: [${job.roleCategory}] | ${job.eligibilityLabel || 'Check Eligibility'}${job.salary ? ` | Salary: ${job.salary}` : ''}`);
    console.log(`      Platform: ${platformLabel} | Location: ${job.location}`);
    console.log(`      Link: ${job.url}\n`);
  });

  const outputDir = path.join(__dirname, 'output');
  const resumesDir = path.join(outputDir, 'resumes');
  fs.mkdirSync(resumesDir, { recursive: true });

  // Remove stale resumes from previous runs so output/resumes stays clean
  for (const entry of fs.readdirSync(resumesDir, { withFileTypes: true })) {
    if (entry.isFile() && (entry.name.endsWith('.html') || entry.name.endsWith('.pdf') || entry.name.endsWith('.docx'))) {
      fs.unlinkSync(path.join(resumesDir, entry.name));
    }
  }

  console.log('⚙️ Generating Tailored ATS HTML Resumes & Outreach Assets...');
  const resumeBatch = [];
  const enhancedTop10 = [];
  let groqSuccessCount = 0;
  const groqModelsUsed = new Set();
  let lastGroqError = '';

  for (let idx = 0; idx < top10.length; idx++) {
    const job = top10[idx];
    const safeCompany = (job.company || 'Company').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const resumeBaseName = `Resume_${(profile.name || 'Candidate').replace(/\s+/g, '_')}_${safeCompany}`;
    const resumeHtmlPath = path.join(resumesDir, `${resumeBaseName}.html`);
    const resumePdfPath = path.join(resumesDir, `${resumeBaseName}.pdf`);
    const resumeDocxPath = path.join(resumesDir, `${resumeBaseName}.docx`);

    if (idx > 0 && process.env.GROQ_API_KEY) {
      await new Promise(r => setTimeout(r, 700));
    }
    const aiTailoring = await generateDeepTailoring(profile, job);
    if (aiTailoring && aiTailoring.source === 'groq') {
      groqSuccessCount++;
      if (aiTailoring.model) groqModelsUsed.add(aiTailoring.model);
    } else if (aiTailoring && aiTailoring.groqError) {
      lastGroqError = aiTailoring.groqError;
    }

    const atsData = buildAtsResumeWithReport(profile, job, {
      layout: 'one-page',
      customSummary: aiTailoring && aiTailoring.resumeSummary
    });
    const { html: resumeHtml, atsReport } = atsData;
    fs.writeFileSync(resumeHtmlPath, resumeHtml, 'utf8');
    generateResumeDocx(profile, job, atsData, resumeDocxPath);
    resumeBatch.push({ htmlPath: resumeHtmlPath, pdfPath: resumePdfPath });

    const coldPitch = (aiTailoring && aiTailoring.coldPitch) || generateColdPitch(profile, job);
    const remoteInquiry = job.eligibilityStatus === 'CONFIRM_REMOTE'
      ? generateRemoteEligibilityInquiry(profile, job)
      : '';
    const outreach = generateRecruiterOutreach(profile, { ...job, coldPitch });

    enhancedTop10.push({
      ...job,
      atsReport,
      resumeHtmlFilename: `resumes/${resumeBaseName}.html`,
      resumePdfFilename: `resumes/${resumeBaseName}.pdf`,
      resumeDocxFilename: `resumes/${resumeBaseName}.docx`,
      coldPitch,
      remoteInquiry,
      aiTailoring,
      outreach
    });
  }

  if (process.env.GROQ_API_KEY) {
    const modelSummary = groqModelsUsed.size ? Array.from(groqModelsUsed).join(', ') : 'fallback';
    console.log(`🤖 Groq AI Tailoring: ${groqSuccessCount}/${top10.length} jobs tailored live (${modelSummary})${lastGroqError && groqSuccessCount === 0 ? ` — ${lastGroqError}` : ''}`);
  }

  // Compile both 1-Page ATS and 2-Page Detailed master resumes
  const masterRoles = [
    {
      name: 'Master_Resume_Sidharth_T_1Page_Full_Stack',
      layout: 'one-page',
      job: {
        title: 'Full Stack Developer',
        company: 'General Full Stack',
        roleCategory: 'Full Stack Developer',
        remote: true,
        atsScore: 95,
        description: 'Full Stack Developer building React 19, Next.js 15, Node.js, NestJS, PostgreSQL, MongoDB, Redis, AI Agents, and MCP systems'
      }
    },
    {
      name: 'Master_Resume_Sidharth_T_1Page_Backend',
      layout: 'one-page',
      job: {
        title: 'Backend Engineer',
        company: 'General Backend',
        roleCategory: 'Backend Developer',
        remote: true,
        atsScore: 95,
        description: 'Backend Engineer building Node.js, TypeScript, NestJS, Express 5, PostgreSQL, MongoDB, Redis, REST APIs, e-commerce payment and inventory systems'
      }
    },
    {
      name: 'Master_Resume_Sidharth_T_Full_Stack',
      layout: 'two-page',
      job: {
        title: 'Full Stack Developer',
        company: 'General Full Stack',
        roleCategory: 'Full Stack Developer',
        remote: true,
        atsScore: 95,
        description: 'Full Stack Developer building React 19, Next.js 15, Node.js, NestJS, PostgreSQL, MongoDB, Redis, AI Agents, and MCP systems'
      }
    },
    {
      name: 'Master_Resume_Sidharth_T_Backend_Engineer',
      layout: 'two-page',
      job: {
        title: 'Backend Engineer',
        company: 'General Backend',
        roleCategory: 'Backend Developer',
        remote: true,
        atsScore: 95,
        description: 'Backend Engineer building Node.js, TypeScript, NestJS, Express 5, PostgreSQL, MongoDB, Redis, REST APIs, e-commerce payment and inventory systems'
      }
    }
  ];

  for (const master of masterRoles) {
    const htmlPath = path.join(resumesDir, `${master.name}.html`);
    const pdfPath = path.join(resumesDir, `${master.name}.pdf`);
    const docxPath = path.join(resumesDir, `${master.name}.docx`);
    const masterAtsData = buildAtsResumeWithReport(profile, master.job, { layout: master.layout });
    fs.writeFileSync(htmlPath, masterAtsData.html, 'utf8');
    generateResumeDocx(profile, master.job, masterAtsData, docxPath);
    resumeBatch.push({ htmlPath, pdfPath });
  }

  const compiledPdfs = await compileAllResumes(resumeBatch);
  console.log(`📄 Compiled ${compiledPdfs.length}/${resumeBatch.length} A4 PDF + DOCX resumes.`);

  fs.writeFileSync(
    path.join(outputDir, 'top10_jobs.json'),
    JSON.stringify(enhancedTop10, null, 2),
    'utf8'
  );

  const dashboardHtml = generateKanbanDashboard(profile, enhancedTop10);
  fs.writeFileSync(path.join(outputDir, 'dashboard.html'), dashboardHtml, 'utf8');

  await sendTelegramAlert(enhancedTop10, profile);

  console.log('\n====================================================');
  console.log('✅ Pipeline Completed Successfully!');
  console.log('📁 Interactive Dashboard: ./output/dashboard.html');
  console.log(`📁 Compiled Ready PDFs:   ./output/resumes/*.pdf (${compiledPdfs.length} files)`);
  console.log('====================================================');
}

function generateKanbanDashboard(profile, jobs) {
  const linkedInCount = jobs.filter(j => j.isLinkedIn).length;
  const ycCount = jobs.filter(j => j.isYC).length;
  const keralaCount = jobs.filter(j => j.isKerala).length;
  const indiaRemoteCount = jobs.filter(j => j.isIndiaRemote && !j.isKerala).length;
  const eligibleCount = jobs.filter(j => j.eligibilityStatus === 'INDIA_ELIGIBLE').length;
  const dailyTarget = Number(profile.dailyApplicationTarget) || 5;
  const bookmarkletCode = generateBookmarkletCode(profile);
  const platformLinks = generatePlatformLinks();
  const clientScript = generateDashboardClientScript(jobs, dailyTarget);

  const portfolioUrl = escapeHtml(sanitizeHttpUrl(profile.portfolio, '#'));
  const githubUrl = escapeHtml(sanitizeHttpUrl(profile.github, '#'));
  const linkedinUrl = escapeHtml(sanitizeHttpUrl(profile.linkedin, '#'));

  const jobCards = jobs.map((j, i) => {
    const safeUrl = escapeHtml(sanitizeHttpUrl(j.url, '#'));
    const safeFounderUrl = escapeHtml(sanitizeHttpUrl(j.outreach && j.outreach.founderSearchUrl, '#'));
    const safeRecruiterUrl = escapeHtml(sanitizeHttpUrl(j.outreach && j.outreach.recruiterSearchUrl, '#'));
    const safeCareersUrl = escapeHtml(sanitizeHttpUrl(j.outreach && j.outreach.companyCareersUrl, '#'));
    const safeDiscussionUrl = j.discussionUrl && j.discussionUrl !== j.url
      ? escapeHtml(sanitizeHttpUrl(j.discussionUrl, ''))
      : '';
    const safeMailtoUrl = j.applyEmail && j.outreach && typeof j.outreach.mailtoUrl === 'string' && j.outreach.mailtoUrl.startsWith('mailto:')
      ? escapeHtml(j.outreach.mailtoUrl)
      : '';
    const questions = Array.isArray(j.aiTailoring && j.aiTailoring.interviewQuestions)
      ? j.aiTailoring.interviewQuestions
      : [];

    const leadName = j.atsReport && j.atsReport.leadProject
      ? j.atsReport.leadProject.split('—')[0].trim()
      : 'Speak & Shine';
    const isEligible = j.eligibilityStatus === 'INDIA_ELIGIBLE';

    return `
    <article class="job-card" id="job-card-${i}" data-job-id="${escapeHtml(j.id)}" data-eligible="${isEligible}" data-linkedin="${Boolean(j.isLinkedIn)}" data-yc="${Boolean(j.isYC)}" data-kerala="${Boolean(j.isKerala)}" data-india="${Boolean(j.isIndiaRemote)}">
      <div class="job-header">
        <div class="job-header-main">
          <div class="company-name">${escapeHtml(j.company)}</div>
          <h3 class="job-title">${escapeHtml(j.title)}</h3>
          <div class="job-meta">
            <span class="role-category-tag">${escapeHtml(j.roleCategory || 'Full Stack Developer')}</span>
            <span class="geo-badge ${isEligible ? 'kerala-badge' : 'india-badge'}">${escapeHtml(j.eligibilityLabel || 'Check Eligibility')}</span>
            <span class="junior-tag">🎯 Lead: ${escapeHtml(leadName)}</span>
            <span>📍 ${escapeHtml(j.location)}</span>
            <span>🌐 ${escapeHtml(j.source)}</span>
            ${j.salary ? `<span class="salary-badge">💰 ${escapeHtml(j.salary)}</span>` : ''}
            ${j.isLinkedIn ? '<span class="geo-badge" style="background:rgba(0,119,181,0.2);border:1px solid rgba(56,189,248,0.4);color:#38bdf8;">💼 LinkedIn India</span>' : ''}
            ${j.isYC ? '<span class="geo-badge yc-badge">🚀 Y Combinator</span>' : ''}
            ${j.isKerala ? '<span class="geo-badge kerala-badge">🌴 Kerala Tech Hub</span>' : ''}
            ${j.isIndiaRemote && !j.isKerala && !j.isLinkedIn ? '<span class="geo-badge india-badge">🇮🇳 India / Global Remote</span>' : ''}
            ${j.isExplicitJunior ? '<span class="junior-tag">🌟 Junior / 0–3 yrs</span>' : ''}
            ${j.aiTailoring && j.aiTailoring.source === 'groq' ? `<span class="junior-tag" style="background:rgba(168,85,247,0.15);border:1px solid rgba(168,85,247,0.4);color:#d8b4fe;">🤖 Groq (${escapeHtml(j.aiTailoring.model || 'LLM')})</span>` : ''}
          </div>
        </div>
        <div class="score-badge">
          <div class="score-num">${Number.isFinite(Number(j.atsScore)) ? Number(j.atsScore) : 0}%</div>
          <div class="score-label">ATS MATCH</div>
        </div>
      </div>

      <div class="keywords-list">
        ${(j.matchedKeywords || []).map(k => `<span class="kw-tag">${escapeHtml(k)}</span>`).join('')}
      </div>

      <!-- FULL APPLICATION CRM BAR -->
      <div class="crm-panel">
        <div class="crm-row">
          <label class="crm-field">
            <span class="crm-label">Status</span>
            <select class="crm-select" data-index="${i}">
              <option value="shortlisted">📌 Shortlisted</option>
              <option value="applied">🚀 Applied</option>
              <option value="contacted">💬 Recruiter Contacted</option>
              <option value="interview">🎯 Interview Scheduled</option>
              <option value="archived">❌ Archived</option>
            </select>
          </label>
          <label class="crm-field">
            <span class="crm-label">Salary (if disclosed)</span>
            <input type="text" class="crm-input crm-salary-input" data-index="${i}" placeholder="e.g. ₹8–10 LPA">
          </label>
          <label class="crm-field">
            <span class="crm-label">Application Date</span>
            <input type="date" class="crm-input crm-app-date" data-index="${i}">
          </label>
          <label class="crm-field">
            <span class="crm-label">Follow-Up Date</span>
            <input type="date" class="crm-input crm-followup-date" data-index="${i}">
          </label>
          <span id="applied-timestamp-${i}" class="applied-date"></span>
        </div>
        <label class="crm-field crm-field-full">
          <span class="crm-label">Follow-Up Notes / Referral</span>
          <input type="text" class="crm-input crm-followup-note" data-index="${i}" placeholder="Record recruiter name, referral, or next follow-up step...">
        </label>
      </div>

      <!-- ACTIONS -->
      <div class="actions">
        <button type="button" class="btn btn-chrome" data-action="autofill" data-index="${i}">
          🚀 Open in Chrome Auto-Filler
        </button>
        <button type="button" class="btn btn-primary" data-action="resume" data-index="${i}">
          📄 View Resume & PDF
        </button>
        ${j.resumeDocxFilename ? `<a class="btn btn-apply" href="${escapeHtml(j.resumeDocxFilename)}" download>📝 Editable DOCX</a>` : ''}
        <a class="btn btn-apply" href="${safeUrl}" target="_blank" rel="noopener noreferrer">🔗 ${j.discussionUrl ? 'Company / Apply Page' : 'Open Job Link'}</a>
        ${safeMailtoUrl ? `<a class="btn btn-primary" style="background:#047857;" href="${safeMailtoUrl}">📧 Email Apply (${escapeHtml(j.applyEmail)})</a>` : ''}
        <a class="btn btn-linkedin" href="${safeRecruiterUrl}" target="_blank" rel="noopener noreferrer">🔎 Recruiter</a>
        <a class="btn btn-linkedin" style="background:#0369a1;" href="${safeFounderUrl}" target="_blank" rel="noopener noreferrer">👤 Founder / CTO</a>
        <a class="btn btn-apply" href="${safeCareersUrl}" target="_blank" rel="noopener noreferrer">🏢 Careers Page</a>
        ${safeDiscussionUrl ? `<a class="btn btn-apply" href="${safeDiscussionUrl}" target="_blank" rel="noopener noreferrer">💬 HN Source</a>` : ''}
      </div>

      <!-- ACCORDION -->
      <div class="accordion-group">
        <details class="tool-details">
          <summary>📋 Recruiter Cold Pitch, Remote Check & LinkedIn Note</summary>
          <div class="tool-content">
            ${j.remoteInquiry ? `
            <div class="field-label">
              <span style="color:#fbbf24;">⚠️ Confirm India Remote Eligibility (Send Before Applying):</span>
              <button type="button" class="btn-sm" data-copy-target="remote-inquiry-${i}" data-copy-msg="Remote Inquiry Copied!">Copy Inquiry</button>
            </div>
            <pre id="remote-inquiry-${i}" style="margin-bottom:12px; border:1px solid rgba(245,158,11,0.35);">${escapeHtml(j.remoteInquiry)}</pre>
            ` : ''}
            <div class="field-label">
              <span>Full Recruiter Email Pitch:</span>
              <button type="button" class="btn-sm" data-copy-target="pitch-text-${i}" data-copy-msg="Email Pitch Copied!">Copy Pitch</button>
            </div>
            <pre id="pitch-text-${i}">${escapeHtml(j.coldPitch)}</pre>

            <div class="field-label" style="margin-top:12px;">
              <span>LinkedIn 300-char Connection Note:</span>
              <button type="button" class="btn-sm" data-copy-target="linkedin-note-${i}" data-copy-msg="LinkedIn Note Copied!">Copy Note</button>
            </div>
            <pre id="linkedin-note-${i}">${escapeHtml(j.outreach && j.outreach.connectionNote)}</pre>
          </div>
        </details>

        <details class="tool-details">
          <summary>💡 AI Screening Answers & Technical Interview Tips</summary>
          <div class="tool-content">
            <div class="field-label">
              <span>"Why do you want to join ${escapeHtml(j.company)}?":</span>
              <button type="button" class="btn-sm" data-copy-target="screening-why-${i}" data-copy-msg="Answer Copied!">Copy</button>
            </div>
            <p class="answer-box" id="screening-why-${i}">${escapeHtml(j.aiTailoring && j.aiTailoring.whyUs)}</p>

            <div class="field-label" style="margin-top:10px;">
              <span>"Describe a challenging technical problem you solved":</span>
              <button type="button" class="btn-sm" data-copy-target="screening-bug-${i}" data-copy-msg="Answer Copied!">Copy</button>
            </div>
            <p class="answer-box" id="screening-bug-${i}">${escapeHtml(j.aiTailoring && j.aiTailoring.hardestBug)}</p>

            <div class="field-label" style="margin-top:10px;">
              <span>🎯 Technical Interview Cheat Sheet (${escapeHtml(j.roleCategory)}):</span>
            </div>
            <ul class="interview-tips">
              ${questions.map(q => `
                <li><strong>Q:</strong> ${escapeHtml(q.question)}<br><span style="color:#38bdf8;">Talking Point:</span> ${escapeHtml(q.tip)}</li>
              `).join('')}
            </ul>
          </div>
        </details>
      </div>
    </article>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Job Co-Pilot & Application CRM - ${escapeHtml(profile.name)}</title>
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
      --yc: #ff6600;
      --purple: #a855f7;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 24px;
      line-height: 1.5;
    }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .container { max-width: 1150px; margin: 0 auto; }
    header {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 20px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    h1 { font-size: 23px; font-weight: 700; color: #fff; }
    .profile-pill { color: var(--text-muted); font-size: 14px; margin-top: 4px; }
    .strategy-pill { color: #34d399; font-size: 12px; font-weight: 600; margin-top: 4px; }
    .profile-links { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
    .profile-links a { color: var(--accent); text-decoration: none; font-size: 13px; }
    .profile-links a:hover { text-decoration: underline; }
    .stats { display: flex; gap: 10px; flex-wrap: wrap; }
    .stat-box {
      text-align: center;
      background: rgba(56, 189, 248, 0.08);
      border: 1px solid rgba(56, 189, 248, 0.25);
      padding: 8px 14px;
      border-radius: 8px;
      min-width: 95px;
    }
    .stat-box.yc-box { background: rgba(255, 102, 0, 0.12); border-color: rgba(255, 102, 0, 0.35); }
    .stat-box.yc-box .num { color: #ff8533; }
    .stat-box.kerala-box { background: rgba(16, 185, 129, 0.1); border-color: rgba(16, 185, 129, 0.3); }
    .stat-box.kerala-box .num { color: #34d399; }
    .stat-box .num { font-size: 18px; font-weight: 700; color: var(--accent); }
    .stat-box .lbl { font-size: 10px; color: var(--text-muted); text-transform: uppercase; }
    .goal-track {
      margin-top: 4px;
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: #1e293b;
      overflow: hidden;
    }
    .goal-fill { height: 100%; width: 0%; background: var(--green); transition: width 0.2s; }

    .platform-launch-bar, .bookmarklet-bar, .custom-crm-card {
      background: #0f172a;
      border: 1px solid var(--border);
      padding: 14px 18px;
      border-radius: 10px;
      margin-bottom: 18px;
    }
    .platform-launch-bar, .bookmarklet-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .launch-title { font-size: 13px; color: #cbd5e1; font-weight: 600; }
    .platform-links-group { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn-platform {
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 700;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .btn-yc { background: #ff6600; color: #fff; }
    .btn-linkedin-live { background: #0077b5; color: #fff; }
    .btn-naukri { background: #0284c7; color: #fff; }
    .btn-wellfound { background: #000; border: 1px solid #334155; color: #fff; }
    .btn-indeed { background: #2557a7; color: #fff; }
    .btn-infopark { background: #047857; color: #fff; }

    .custom-crm-card summary { cursor: pointer; font-weight: 700; font-size: 13px; color: var(--accent); }
    .custom-form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
      gap: 10px;
      margin-top: 12px;
    }
    .custom-apps-list { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
    .custom-empty { font-size: 12px; color: var(--text-muted); }
    .custom-app-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      background: #090d16;
      border: 1px solid var(--border);
      padding: 10px 12px;
      border-radius: 8px;
    }
    .custom-app-meta, .custom-app-note { font-size: 12px; color: var(--text-muted); }
    .custom-app-controls { display: flex; align-items: center; gap: 8px; }

    .filter-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 18px;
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
    .filter-btn.active { background: var(--accent); color: #090d16; border-color: var(--accent); }

    .job-list { display: flex; flex-direction: column; gap: 16px; }
    .job-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px;
      min-width: 0;
    }
    .job-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; gap: 12px; }
    .job-header-main { min-width: 0; flex: 1; }
    .company-name { font-size: 13px; color: var(--accent); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
    .job-title { font-size: 18px; font-weight: 700; color: #fff; margin-top: 2px; word-break: break-word; }
    .job-meta { font-size: 13px; color: var(--text-muted); display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; align-items: center; }
    .role-category-tag { background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.4); color: #c084fc; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
    .salary-badge { background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.35); color: #6ee7b7; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
    .geo-badge { padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
    .yc-badge { background: rgba(255, 102, 0, 0.18); border: 1px solid rgba(255, 102, 0, 0.4); color: #ff8533; }
    .kerala-badge { background: rgba(16, 185, 129, 0.18); border: 1px solid rgba(16, 185, 129, 0.4); color: #34d399; }
    .india-badge { background: rgba(245, 158, 11, 0.18); border: 1px solid rgba(245, 158, 11, 0.4); color: #fbbf24; }
    .junior-tag { background: rgba(56, 189, 248, 0.12); border: 1px solid rgba(56, 189, 248, 0.3); color: #38bdf8; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .score-badge { background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); color: #34d399; padding: 6px 14px; border-radius: 8px; text-align: center; min-width: 80px; }
    .score-num { font-size: 20px; font-weight: 800; }
    .score-label { font-size: 9px; font-weight: 700; letter-spacing: 0.5px; }

    .keywords-list { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .kw-tag { background: #1e293b; color: #cbd5e1; font-size: 11px; padding: 3px 8px; border-radius: 4px; border: 1px solid #334155; }

    .crm-panel {
      background: rgba(15, 23, 42, 0.65);
      border: 1px solid var(--border);
      padding: 10px 12px;
      border-radius: 8px;
      margin-bottom: 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .crm-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px; }
    .crm-field { display: flex; flex-direction: column; gap: 3px; min-width: 140px; flex: 1; }
    .crm-field-full { width: 100%; }
    .crm-label { color: var(--text-muted); font-weight: 600; font-size: 11px; }
    .crm-select, .crm-input {
      background: #090d16;
      color: var(--text);
      border: 1px solid #334155;
      padding: 5px 8px;
      border-radius: 4px;
      font-size: 12px;
      width: 100%;
    }
    .applied-date { font-size: 11px; color: #34d399; font-weight: 600; white-space: nowrap; }

    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .btn {
      padding: 8px 13px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: none;
    }
    .btn-chrome { background: #c2410c; color: #fff; }
    .btn-primary { background: #0369a1; color: #fff; }
    .btn-apply { background: #334155; color: #e2e8f0; }
    .btn-linkedin { background: #0077b5; color: #fff; }

    .accordion-group { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
    .tool-details { background: #0a0f1d; border: 1px solid #1e293b; border-radius: 6px; padding: 10px 14px; font-size: 13px; }
    .tool-details summary { cursor: pointer; color: var(--text-muted); font-weight: 600; user-select: none; }
    .tool-content { margin-top: 10px; padding-top: 8px; border-top: 1px solid #1e293b; }
    .field-label { display: flex; justify-content: space-between; align-items: center; gap: 8px; color: var(--text-muted); font-size: 12px; margin-bottom: 4px; font-weight: 600; }
    .btn-sm { background: #1e293b; color: var(--accent); border: 1px solid #334155; padding: 3px 8px; border-radius: 4px; font-size: 11px; cursor: pointer; font-weight: 600; text-decoration: none; }
    .tool-content pre, .answer-box {
      white-space: pre-wrap;
      word-break: break-word;
      font-family: inherit;
      color: #cbd5e1;
      background: #070a13;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 12px;
      line-height: 1.45;
    }
    .interview-tips { padding-left: 18px; margin-top: 6px; font-size: 12px; color: #cbd5e1; }
    .interview-tips li { margin-bottom: 6px; }

    .modal-overlay {
      position: fixed;
      top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(4, 7, 13, 0.85);
      display: none;
      justify-content: center;
      align-items: center;
      z-index: 1000;
      padding: 20px;
    }
    .modal-content { background: #fff; width: 100%; max-width: 900px; height: 90vh; border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; }
    .modal-header { background: #0f172a; color: #fff; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .modal-title { font-size: 14px; font-weight: 700; }
    .modal-actions { display: flex; align-items: center; gap: 8px; }
    .btn-modal-pdf { background: #047857; color: #fff; text-decoration: none; padding: 6px 12px; border-radius: 4px; font-size: 12px; font-weight: 600; }
    .btn-modal-print { background: #0369a1; color: #fff; border: none; padding: 6px 12px; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .btn-modal-close { background: #334155; color: #fff; border: none; padding: 6px 12px; border-radius: 4px; font-size: 14px; font-weight: 700; cursor: pointer; }
    .modal-iframe { flex: 1; width: 100%; border: none; background: #fff; }

    .toast {
      position: fixed; bottom: 20px; right: 20px;
      background: #047857; color: #fff; padding: 10px 18px;
      border-radius: 6px; font-size: 13px; font-weight: 600;
      display: none; z-index: 2000;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>🎯 Full Stack & Backend Job Co-Pilot</h1>
        <div class="profile-pill">Candidate: <strong>${escapeHtml(profile.name)}</strong> &middot; ${escapeHtml(profile.headline)}</div>
        <div class="strategy-pill">Target: ${escapeHtml(profile.salaryTarget || '₹7–10 LPA')} &middot; Domain-Adaptive Resumes: Speak &amp; Shine &middot; HireD TMS (Team Lead, 5-Member) &middot; QuickBite (WIP) &middot; Electro &middot; Doka</div>
        <div class="profile-links">
          <a href="${portfolioUrl}" target="_blank" rel="noopener noreferrer">Portfolio</a> &middot;
          <a href="${githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a> &middot;
          <a href="${linkedinUrl}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </div>
      <div class="stats">
        <div class="stat-box kerala-box">
          <div class="num" id="stat-daily-goal">0 / ${dailyTarget}</div>
          <div class="lbl">Quality Apps Today</div>
          <div class="goal-track"><div class="goal-fill" id="daily-goal-fill"></div></div>
        </div>
        <div class="stat-box yc-box">
          <div class="num">${ycCount}</div>
          <div class="lbl">YC Startups</div>
        </div>
        <div class="stat-box kerala-box">
          <div class="num">${keralaCount}</div>
          <div class="lbl">Kerala Hubs</div>
        </div>
        <div class="stat-box">
          <div class="num">${indiaRemoteCount}</div>
          <div class="lbl">India Remote</div>
        </div>
        <div class="stat-box">
          <div class="num" id="stat-applied">0</div>
          <div class="lbl">Total Applied</div>
        </div>
      </div>
    </header>

    <div class="platform-launch-bar">
      <div>
        <div class="launch-title">🔍 Live Job Search Platforms (Target Titles):</div>
        <span style="font-size:11px; color:#94a3b8;">Full Stack &middot; Node.js &middot; Backend &middot; React &middot; Software Engineer – Full Stack</span>
      </div>
      <div class="platform-links-group">
        <a class="btn-platform btn-linkedin-live" href="${escapeHtml(sanitizeHttpUrl(platformLinks.linkedInJobsUrl))}" target="_blank" rel="noopener noreferrer">💼 LinkedIn Jobs</a>
        <a class="btn-platform btn-naukri" href="${escapeHtml(sanitizeHttpUrl(platformLinks.naukriJobsUrl))}" target="_blank" rel="noopener noreferrer">🇮🇳 Naukri</a>
        <a class="btn-platform btn-wellfound" href="${escapeHtml(sanitizeHttpUrl(platformLinks.wellfoundJobsUrl))}" target="_blank" rel="noopener noreferrer">⚡ Wellfound</a>
        <a class="btn-platform btn-indeed" href="${escapeHtml(sanitizeHttpUrl(platformLinks.indeedJobsUrl))}" target="_blank" rel="noopener noreferrer">🔎 Indeed India</a>
        <a class="btn-platform btn-yc" href="${escapeHtml(sanitizeHttpUrl(platformLinks.ycJobsUrl))}" target="_blank" rel="noopener noreferrer">🚀 YC Jobs</a>
        <a class="btn-platform btn-infopark" href="${escapeHtml(sanitizeHttpUrl(platformLinks.infoparkJobsUrl))}" target="_blank" rel="noopener noreferrer">🌴 Infopark</a>
      </div>
    </div>

    <div class="bookmarklet-bar">
      <div>
        <strong style="color:#38bdf8; font-size:13px;">⚡ 1-Click Chrome Auto-Fill Tool:</strong>
        <span style="font-size:12px; color:#94a3b8; margin-left:6px;">Drag this button to your Chrome Bookmarks Bar:</span>
      </div>
      <a id="bookmarklet-link" href="${escapeHtml(bookmarkletCode)}" class="btn-chrome" style="text-decoration:none; padding:7px 16px; border-radius:6px; font-size:12px; font-weight:700;">
        ⚡ Auto-Fill Application (Drag to Bookmarks)
      </a>
    </div>

    <details class="custom-crm-card">
      <summary>➕ Direct Career Page / Referral Application Tracker (Log & Track Custom Applications)</summary>
      <form id="custom-app-form">
        <div class="custom-form-grid">
          <input id="custom-company" class="crm-input" type="text" placeholder="Company *" required>
          <input id="custom-position" class="crm-input" type="text" placeholder="Position *" required>
          <input id="custom-location" class="crm-input" type="text" placeholder="Location">
          <input id="custom-salary" class="crm-input" type="text" placeholder="Salary (if disclosed)">
          <input id="custom-link" class="crm-input" type="url" placeholder="Application URL (https://...)">
          <select id="custom-status" class="crm-select">
            <option value="applied">🚀 Applied</option>
            <option value="shortlisted">📌 Shortlisted</option>
            <option value="contacted">💬 Recruiter Contacted</option>
            <option value="interview">🎯 Interview Scheduled</option>
            <option value="archived">❌ Archived</option>
          </select>
          <input id="custom-date" class="crm-input" type="date" title="Application Date">
          <input id="custom-followup-date" class="crm-input" type="date" title="Follow-Up Date">
          <input id="custom-followup-note" class="crm-input" type="text" placeholder="Follow-up / Referral Note">
          <button type="submit" class="btn btn-primary">Save Application</button>
        </div>
      </form>
      <div id="custom-apps-list" class="custom-apps-list"></div>
    </details>

    <div class="filter-tabs">
      <button type="button" class="filter-btn active" data-filter-tag="all">All Top Roles (${jobs.length})</button>
      <button type="button" class="filter-btn" data-filter-tag="eligible">✅ India / Remote Eligible (${eligibleCount})</button>
      <button type="button" class="filter-btn" data-filter-tag="linkedin">💼 LinkedIn India (${linkedInCount})</button>
      <button type="button" class="filter-btn" data-filter-tag="yc">🚀 YC Startups (${ycCount})</button>
      <button type="button" class="filter-btn" data-filter-tag="kerala">🌴 Kerala IT Hubs (${keralaCount})</button>
      <button type="button" class="filter-btn" data-filter-tag="india">🇮🇳 India Startups (${indiaRemoteCount})</button>
      <button type="button" class="filter-btn" data-filter-status="applied">🚀 Applied</button>
      <button type="button" class="filter-btn" data-filter-status="interview">🎯 Interview</button>
    </div>

    <div class="job-list" id="job-container">
      ${jobCards}
    </div>
  </div>

  <div id="resume-modal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="modal-heading">
    <div class="modal-content">
      <div class="modal-header">
        <div class="modal-title" id="modal-heading">📄 ATS Resume</div>
        <div class="modal-actions">
          <a id="modal-download-pdf" class="btn-modal-pdf" href="#" download>⬇️ Download Ready PDF</a>
          <button type="button" id="modal-print-btn" class="btn-modal-print">🖨️ Print</button>
          <button type="button" id="modal-close-btn" class="btn-modal-close">✕ Close</button>
        </div>
      </div>
      <iframe id="modal-resume-frame" class="modal-iframe" title="Tailored ATS Resume Preview"></iframe>
    </div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>${clientScript}</script>
</body>
</html>`;
}

if (require.main === module) {
  main().catch(err => {
    console.error('Fatal execution error:', err);
    process.exit(1);
  });
}

module.exports = { generateKanbanDashboard };
