/**
 * lib/recruiterFinder.js
 * Builds 1-click recruiter discovery links and customized 300-char LinkedIn connection notes.
 */

function generateRecruiterOutreach(profile, job) {
  const company = job.company || 'Company';
  const role = job.title || 'Software Engineer';
  const stack = (job.matchedKeywords || []).slice(0, 2).join(' & ') || 'Node.js & React';

  const recruiterSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent('Technical Recruiter ' + company)}`;
  const managerSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent('Engineering Manager ' + company)}`;

  // Strict LinkedIn 300-character limit connection note
  const connectionNote = `Hi [Name], I noticed ${company}'s ${role} opening. I build production web apps with ${stack} (QuickBite & Speak & Shine). I'd love to connect and see if my background is a great fit for your engineering team! - Sidharth`;

  // Pre-filled Email Subject & Mailto
  const emailSubject = `Application: ${role} — Sidharth T (Full-Stack Engineer)`;
  const emailBody = encodeURIComponent(job.coldPitch || `Hi ${company} Team,\n\nI am applying for the ${role} opening...`);
  const mailtoUrl = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${emailBody}`;

  return {
    recruiterSearchUrl,
    managerSearchUrl,
    connectionNote,
    connectionNoteLength: connectionNote.length,
    mailtoUrl
  };
}

module.exports = { generateRecruiterOutreach };
