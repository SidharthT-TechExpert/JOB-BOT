/**
 * lib/pdfCompiler.js
 * Compiles HTML resumes to clean, single-page A4 PDFs using Puppeteer-core + Chrome/Edge.
 * Supports single-browser reuse across batches for fast pipeline execution.
 */

const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

function getBrowserExecutablePath() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const possiblePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    localAppData ? path.join(localAppData, 'Google\\Chrome\\Application\\chrome.exe') : '',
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

async function writePdfWithRetry(pdfOutputPath, pdfBuffer) {
  const tmpPath = `${pdfOutputPath}.${process.pid}.tmp`;
  for (let i = 1; i <= 4; i++) {
    try {
      fs.writeFileSync(tmpPath, pdfBuffer);
      fs.renameSync(tmpPath, pdfOutputPath);
      return;
    } catch (err) {
      try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch (_) {}
      if (i === 4) throw err;
      await new Promise(r => setTimeout(r, 350 * i));
    }
  }
}

async function renderPageToPdf(browser, htmlFilePath, pdfOutputPath) {
  const htmlContent = fs.readFileSync(htmlFilePath, 'utf8');
  for (let attempt = 1; attempt <= 2; attempt++) {
    const page = await browser.newPage();
    try {
      // Load HTML via setContent to prevent Windows/OneDrive file:/// locking races
      await page.setContent(htmlContent, { waitUntil: 'load' });
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        displayHeaderFooter: false,
        preferCSSPageSize: true,
        tagged: true,
        outline: true,
        margin: {
          top: '0mm',
          right: '0mm',
          bottom: '0mm',
          left: '0mm'
        }
      });
      await writePdfWithRetry(pdfOutputPath, pdfBuffer);
      return true;
    } catch (err) {
      if (attempt === 2) throw err;
      await new Promise(r => setTimeout(r, 350));
    } finally {
      await page.close();
    }
  }
  return false;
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
    return await renderPageToPdf(browser, htmlFilePath, pdfOutputPath);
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
  const executablePath = getBrowserExecutablePath();
  if (!executablePath) {
    console.warn('⚠️ No Google Chrome or Edge browser found for PDF compilation.');
    return [];
  }

  console.log(`🖨️ Compiling ${resumesList.length} ATS Resumes to PDF via single browser instance...`);
  const results = [];
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
    });

    for (const item of resumesList) {
      const pdfPath = item.pdfPath || item.htmlPath.replace(/\.html$/i, '.pdf');
      try {
        const success = await renderPageToPdf(browser, item.htmlPath, pdfPath);
        if (success) {
          results.push({ ...item, pdfPath, success: true });
        }
      } catch (err) {
        console.error(`Failed to compile ${item.htmlPath} to PDF:`, err.message);
      }
    }
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  return results;
}

module.exports = { compileHtmlToPdf, compileAllResumes, getBrowserExecutablePath };
