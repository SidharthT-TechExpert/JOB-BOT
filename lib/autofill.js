/**
 * lib/autofill.js
 * Opens the target job application safely in Google Chrome (no shell interpolation)
 * and copies the tailored cold pitch to the clipboard.
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { sanitizeHttpUrl } = require('./security');

function copyToClipboard(text) {
  if (!text) return;
  try {
    const child = spawn('clip', [], { shell: false, stdio: ['pipe', 'ignore', 'ignore'] });
    child.on('error', (err) => {
      console.warn('Clipboard copy warning:', err.message);
    });
    if (child.stdin) {
      child.stdin.write(String(text));
      child.stdin.end();
    }
  } catch (e) {
    console.warn('Clipboard copy warning:', e.message);
  }
}

function openInExistingChrome(rawUrl) {
  const safeUrl = sanitizeHttpUrl(rawUrl, '');
  if (!safeUrl) {
    throw new Error(`Refusing to open unsafe or invalid job URL: ${rawUrl}`);
  }

  const localAppData = process.env.LOCALAPPDATA || '';
  const chromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    localAppData ? path.join(localAppData, 'Google\\Chrome\\Application\\chrome.exe') : ''
  ].filter(Boolean);

  const chromePath = chromePaths.find(p => fs.existsSync(p));
  const launcher = chromePath || 'rundll32.exe';
  const args = chromePath ? [safeUrl] : ['url.dll,FileProtocolHandler', safeUrl];

  const child = spawn(launcher, args, {
    detached: true,
    stdio: 'ignore',
    shell: false
  });
  child.on('error', (err) => {
    console.warn('Browser launch warning:', err.message);
  });
  child.unref();
  return safeUrl;
}

async function launchAutofill(jobIndex = 0) {
  const top10Path = path.join(__dirname, '..', 'output', 'top10_jobs.json');
  const profilePath = path.join(__dirname, '..', 'profile.json');

  if (!fs.existsSync(top10Path) || !fs.existsSync(profilePath)) {
    throw new Error('Missing output/top10_jobs.json or profile.json. Run "npm start" first.');
  }

  const jobs = JSON.parse(fs.readFileSync(top10Path, 'utf8'));
  if (!Array.isArray(jobs) || jobs.length === 0) {
    throw new Error('No shortlisted jobs found in output/top10_jobs.json.');
  }

  if (!Number.isInteger(jobIndex) || jobIndex < 0 || jobIndex >= jobs.length) {
    throw new Error(`Invalid job index ${jobIndex}; expected 0..${jobs.length - 1}.`);
  }
  const job = jobs[jobIndex];
  const pdfPath = path.resolve(__dirname, '..', 'output', job.resumePdfFilename || '');

  console.log('====================================================');
  console.log('🚀 OPENING IN YOUR GOOGLE CHROME BROWSER');
  console.log('====================================================');
  console.log(`🎯 Company:      ${job.company}`);
  console.log(`💼 Position:     ${job.title}`);
  console.log(`📍 Location:     ${job.location}`);

  const openedUrl = openInExistingChrome(job.url);
  console.log(`🔗 Opened URL:   ${openedUrl}`);

  if (job.coldPitch) {
    copyToClipboard(job.coldPitch);
    console.log('📋 Recruiter pitch copied to clipboard!');
  }

  console.log('\n📄 Ready-to-Upload Tailored PDF Resume:');
  console.log(`   ${pdfPath}\n`);
  console.log('====================================================');

  return { company: job.company, title: job.title, url: openedUrl, pdfPath };
}

if (require.main === module) {
  const targetIdx = parseInt(process.argv[2] || '0', 10);
  launchAutofill(Number.isNaN(targetIdx) ? 0 : targetIdx).catch(err => {
    console.error('❌ Autofill error:', err.message);
    process.exit(1);
  });
}

module.exports = { launchAutofill, openInExistingChrome };
