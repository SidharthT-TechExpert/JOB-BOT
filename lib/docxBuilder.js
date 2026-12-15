/**
 * lib/docxBuilder.js
 * Zero-dependency OpenXML (.docx) generator using Node built-in zlib (deflateRaw + crc32).
 * Produces editable Word resumes synchronized with the 1-page / 2-page ATS content.
 */

const fs = require('fs');
const zlib = require('zlib');
const { sanitizeHttpUrl } = require('./security');

function escapeXml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const dataBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    const compressed = zlib.deflateRawSync(dataBuf);
    const crc = zlib.crc32(dataBuf) >>> 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(dataBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    localParts.push(localHeader, nameBuf, compressed);
    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function wRun(text, opts = {}) {
  const rPr = [];
  rPr.push('<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>');
  if (opts.bold) rPr.push('<w:b/>');
  if (opts.italic) rPr.push('<w:i/>');
  if (opts.color) rPr.push(`<w:color w:val="${opts.color}"/>`);
  if (opts.underline) rPr.push('<w:u w:val="single"/>');
  if (opts.size) rPr.push(`<w:sz w:val="${opts.size}"/><w:szCs w:val="${opts.size}"/>`);
  return `<w:r><w:rPr>${rPr.join('')}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
}

function wParagraph(runsXml, opts = {}) {
  const pPr = [];
  if (opts.align) pPr.push(`<w:jc w:val="${opts.align}"/>`);
  if (opts.bottomBorder) {
    pPr.push(`<w:pBdr><w:bottom w:val="single" w:sz="${opts.bottomBorder}" w:space="2" w:color="${opts.borderColor || 'CBD5E1'}"/></w:pBdr>`);
  }
  const before = opts.before != null ? opts.before : 0;
  const after = opts.after != null ? opts.after : 40;
  const line = opts.line != null ? opts.line : 250;
  pPr.push(`<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>`);
  if (opts.indentLeft) {
    pPr.push(`<w:ind w:left="${opts.indentLeft}" w:hanging="${opts.hanging || 0}"/>`);
  }
  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${runsXml}</w:p>`;
}

function generateResumeDocx(profile, job = {}, atsData = {}, outputPath) {
  const rels = [];
  function addLink(url, label, size = 17) {
    const safe = url && (url.startsWith('mailto:') || url.startsWith('tel:'))
      ? url
      : sanitizeHttpUrl(url, '');
    if (!safe) return wRun(label, { size, color: '0B57D0' });
    const rId = `rId${rels.length + 1}`;
    rels.push({ rId, target: safe });
    return `<w:hyperlink r:id="${rId}" w:history="1">${wRun(label, { size, color: '0B57D0', underline: true })}</w:hyperlink>`;
  }

  const isOnePage = (atsData.atsReport && atsData.atsReport.layout) !== 'two-page';
  const projects = (atsData.orderedProjects || profile.projects || []).slice(0, isOnePage ? 4 : 6);
  const skills = atsData.prioritizedSkills || profile.skills || {};
  const education = atsData.educationList || profile.education || [];
  const summary = atsData.resolvedSummary || profile.summary || '';
  const headline = atsData.resolvedHeadline || profile.headline || 'Full-Stack Developer';
  const showRemote = Boolean(job.remote) || job.eligibilityStatus === 'INDIA_ELIGIBLE';

  const paragraphs = [];

  // Header
  paragraphs.push(wParagraph(wRun((profile.name || '').toUpperCase(), { bold: true, size: 32, color: '0F172A' }), { align: 'center', after: 20, line: 240 }));
  paragraphs.push(wParagraph(wRun(headline, { bold: true, size: 19, color: '334155' }), { align: 'center', after: 30, line: 240 }));

  const phoneRaw = String(profile.phone || '').trim();
  const phoneDigits = phoneRaw.replace(/[^+\d]/g, '');
  const contactRuns = [
    addLink(`mailto:${profile.email || ''}`, profile.email || '', 17),
    wRun(' | ', { size: 17, color: '334155' }),
    addLink(`tel:${phoneDigits}`, phoneRaw, 17),
    wRun(` | ${profile.location || ''}${showRemote ? ' | Open to Remote Opportunities' : ''}`, { size: 17, color: '334155' })
  ].join('');
  paragraphs.push(wParagraph(contactRuns, { align: 'center', after: 20, line: 240 }));

  const linksRuns = [
    addLink(profile.portfolio, 'Portfolio', 17),
    wRun(' | ', { size: 17, color: '334155' }),
    addLink(profile.github, 'GitHub', 17),
    wRun(' | ', { size: 17, color: '334155' }),
    addLink(profile.linkedin, 'LinkedIn', 17)
  ].join('');
  paragraphs.push(wParagraph(linksRuns, { align: 'center', bottomBorder: 10, borderColor: '111827', after: 90, line: 240 }));

  // Summary
  paragraphs.push(wParagraph(wRun('PROFESSIONAL SUMMARY', { bold: true, size: 19, color: '0F172A' }), { before: 40, after: 40, bottomBorder: 6 }));
  paragraphs.push(wParagraph(wRun(summary, { size: 18, color: '1F2937' }), { after: 80, line: 255 }));

  // Technical Skills
  paragraphs.push(wParagraph(wRun('TECHNICAL SKILLS', { bold: true, size: 19, color: '0F172A' }), { before: 30, after: 40, bottomBorder: 6 }));
  for (const [cat, items] of Object.entries(skills)) {
    const runs = wRun(`${cat}: `, { bold: true, size: 17.5, color: '0F172A' }) + wRun((items || []).join(', '), { size: 17.5, color: '1F2937' });
    paragraphs.push(wParagraph(runs, { after: 25, line: 245 }));
  }

  // Projects
  paragraphs.push(wParagraph(wRun('ENGINEERING PROJECTS', { bold: true, size: 19, color: '0F172A' }), { before: 60, after: 45, bottomBorder: 6 }));
  for (const p of projects) {
    const linkParts = [];
    if (p.liveUrl) {
      linkParts.push(addLink(p.liveUrl, p.liveNote ? `Live (${p.liveNote})` : 'Live Demo', 16));
    } else if (p.liveNote) {
      linkParts.push(wRun(p.liveNote, { italic: true, size: 16, color: '475569' }));
    }
    if (p.githubUrl) {
      if (linkParts.length) linkParts.push(wRun(' · ', { size: 16, color: '475569' }));
      linkParts.push(addLink(p.githubUrl, p.githubLabel || 'GitHub', 16));
    } else if (p.repoNote) {
      if (linkParts.length) linkParts.push(wRun(' · ', { size: 16, color: '475569' }));
      linkParts.push(wRun(p.repoNote, { italic: true, size: 16, color: '475569' }));
    }

    const titleRuns = wRun(p.title, { bold: true, size: 18.5, color: '0F172A' })
      + (linkParts.length ? wRun('   ', { size: 16 }) + linkParts.join('') : '');
    paragraphs.push(wParagraph(titleRuns, { before: 35, after: 15, line: 245 }));
    paragraphs.push(wParagraph(wRun(`Stack: ${(p.techStack || []).join(', ')}`, { italic: true, size: 16.5, color: '475569' }), { after: 25, line: 235 }));

    const bullets = (p.bulletPoints || []).slice(0, 2);
    for (const b of bullets) {
      paragraphs.push(wParagraph(wRun(`•  ${b}`, { size: 17.5, color: '1F2937' }), { indentLeft: 260, hanging: 160, after: 25, line: 250 }));
    }
  }

  // Education
  paragraphs.push(wParagraph(wRun('EDUCATION', { bold: true, size: 19, color: '0F172A' }), { before: 50, after: 40, bottomBorder: 6 }));
  for (const ed of education) {
    paragraphs.push(wParagraph(
      wRun(ed.qualification || '', { bold: true, size: 17.5, color: '0F172A' }) + wRun(ed.year ? ` | ${ed.year}` : '', { size: 17.5, color: '0F172A' }),
      { after: 15, line: 240 }
    ));
    if (ed.institution) {
      paragraphs.push(wParagraph(wRun(`${ed.institution}${ed.location ? `, ${ed.location}` : ''}`, { size: 17, color: '334155' }), { after: 15, line: 235 }));
    }
    if (ed.board) {
      paragraphs.push(wParagraph(wRun(ed.board, { size: 16.5, color: '475569' }), { after: 25, line: 235 }));
    }
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${paragraphs.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="540" w:right="680" w:bottom="540" w:left="680" w:header="360" w:footer="360" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${rels.map(r => `  <Relationship Id="${r.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${escapeXml(r.target)}" TargetMode="External"/>`).join('\n')}
</Relationships>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const zipBuffer = buildZipBuffer([
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: rootRelsXml },
    { name: 'word/_rels/document.xml.rels', data: docRelsXml },
    { name: 'word/document.xml', data: documentXml }
  ]);

  fs.writeFileSync(outputPath, zipBuffer);
  return outputPath;
}

module.exports = { generateResumeDocx };
