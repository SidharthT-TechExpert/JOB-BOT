/**
 * lib/autofill.js
 * Opens the target job application directly inside your ALREADY RUNNING Google Chrome window.
 * Copies the tailored cold pitch to your clipboard automatically.
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

function copyToClipboard(text) {
  // Use PowerShell Set-Clipboard on Windows
  const safeText = text.replace(/'/g, "''");
  exec(`powershell -command "Set-Clipboard -Value '${safeText}'"`, (err) => {
    if (!err) {
      console.log('📋 Recruiter pitch automatically copied to your clipboard!');
    }
  });
}

function openInExistingChrome(url) {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chromeCmd = fs.existsSync(chromePath)
    ? `start "" "${chromePath}" "${url}"`
    : `start "" "${url}"`;

  exec(chromeCmd, (err) => {
    if (err) {
      console.warn('Fallback to default browser launcher:', err.message);
      exec(`start "" "${url}"`);
    }
  });
}

function launchAutofill(jobIndex = 0) {
  const top10Path = path.join(__dirname, '..', 'output', 'top10_jobs.json');
  const profilePath = path.join(__dirname, '..', 'profile.json');

  if (!fs.existsSync(top10Path) || !fs.existsSync(profilePath)) {
    console.error('❌ Run "node index.js" first to generate shortlisted jobs!');
    process.exit(1);
  }

  const jobs = JSON.parse(fs.readFileSync(top10Path, 'utf8'));
  const profile = JSON.parse(fs.readFileSync(profilePath, 'utf8'));

  const job = jobs[jobIndex] || jobs[0];
  const pdfPath = path.resolve(__dirname, '..', 'output', job.resumePdfFilename || '');

  console.log('====================================================');
  console.log(`🚀 OPENING IN YOUR ALREADY OPEN GOOGLE CHROME`);
  console.log('====================================================');
  console.log(`🎯 Company:      ${job.company}`);
  console.log(`💼 Position:     ${job.title}`);
  console.log(`📍 Location:     ${job.location}`);
  console.log(`🔗 Opening URL:  ${job.url}\n`);

  // 1. Open in existing Chrome session
  openInExistingChrome(job.url);
  console.log(`🌐 Opened as a new tab in your existing Chrome browser!`);

  // 2. Copy Pitch to Clipboard
  if (job.coldPitch) {
    copyToClipboard(job.coldPitch);
  }

  // 3. Print Quick Candidate Reference
  console.log('\n📄 Ready-to-Upload Tailored PDF Resume:');
  console.log(`   ${pdfPath}\n`);

  console.log('⚡ 1-Click Form Fill Tip:');
  console.log('   In your open Chrome tab, if there is an application form, use the');
  console.log('   "Auto-Fill Bookmarklet" from the dashboard to fill all fields instantly!\n');
  console.log('====================================================');
}

if (require.main === module) {
  const targetIdx = parseInt(process.argv[2] || '0', 10);
  launchAutofill(targetIdx);
}

module.exports = { launchAutofill };
