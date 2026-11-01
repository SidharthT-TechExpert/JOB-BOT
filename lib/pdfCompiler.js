/**
 * lib/pdfCompiler.js
 * Automatically compiles HTML resumes to clean, standard A4 PDFs using Puppeteer-core + Google Chrome.
 */

const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

function getBrowserExecutablePath() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const possiblePaths = [
    // 1. Google Chrome (Top Priority)
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(localAppData, 'Google\\Chrome\\Application\\chrome.exe'),
    // 2. Microsoft Edge (Fallback)
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    process.env.CHROME_PATH || ''
  ];

  for (const p of possiblePaths) {
    if (p && fs.existsSync(p)) {
      return p;
    }
  }
  return null;
}

async function compileHtmlToPdf(htmlFilePath, pdfOutputPath) {
  const executablePath = getBrowserExecutablePath();
  if (!executablePath) {
    console.warn('⚠️ No Google Chrome or Edge browser found for PDF compilation.');
    return false;
  }

  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
    });

    const page = await browser.newPage();
    const fileUrl = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');
    await page.goto(fileUrl, { waitUntil: 'networkidle0' });

    await page.pdf({
      path: pdfOutputPath,
      format: 'A4',
      printBackground: true,
      margin: {
        top: '10mm',
        right: '12mm',
        bottom: '10mm',
        left: '12mm'
      }
    });

    return true;
  } catch (err) {
    console.error(`Failed to compile ${htmlFilePath} to PDF:`, err.message);
    return false;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function compileAllResumes(resumesList) {
  console.log(`🖨️ Compiling ${resumesList.length} ATS Resumes to PDF via Google Chrome...`);
  const results = [];
  for (const item of resumesList) {
    const pdfPath = item.htmlPath.replace(/\.html$/i, '.pdf');
    const success = await compileHtmlToPdf(item.htmlPath, pdfPath);
    if (success) {
      results.push({ ...item, pdfPath });
    }
  }
  return results;
}

module.exports = { compileHtmlToPdf, compileAllResumes, getBrowserExecutablePath };
