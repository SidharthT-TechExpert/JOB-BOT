/**
 * lib/recruiterFinder.js
 * Generates direct platform discovery links & customized outreach:
 * - LinkedIn Jobs, Naukri, Wellfound, Indeed India (target titles)
 * - Y Combinator & Infopark Kerala
 * - Direct company career page & recruiter search links per company
 * - <= 300-char LinkedIn Connection Note
 */

function generatePlatformLinks() {
  const titlesQuery = encodeURIComponent('"Full Stack Developer" OR "Node.js Developer" OR "Backend Developer" OR "React Developer" OR "Software Engineer"');

  return {
    linkedInJobsUrl: `https://www.linkedin.com/jobs/search/?keywords=${titlesQuery}&f_E=1,2&location=India&sortBy=DD`,
    naukriJobsUrl: `https://www.naukri.com/full-stack-developer-node-js-developer-backend-developer-react-developer-jobs?experience=0&experience=3`,
    wellfoundJobsUrl: `https://wellfound.com/jobs?keywords=Full%20Stack%20Node.js%20React`,
    indeedJobsUrl: `https://in.indeed.com/jobs?q=${encodeURIComponent('Full Stack Developer OR Node.js Developer OR Backend Developer OR React Developer')}&l=India`,
    ycJobsUrl: `https://www.ycombinator.com/jobs?query=Full+Stack`,
    infoparkJobsUrl: `https://infopark.in/companies-job`
  };
}

function buildConnectionNote(company, role) {
  const shortCompany = (company || 'your team').slice(0, 28);
  const shortRole = (role || 'Full Stack Developer').slice(0, 36);
  const candidate = `Hi [Name], saw ${shortCompany}'s ${shortRole} role. I build production Node.js, NestJS, React & MongoDB/SQL apps (Speak & Shine, HIRED, QuickBite). Would love to connect! - Sidharth`;
  if (candidate.length <= 300) return candidate;
  return candidate.slice(0, 297) + '...';
}

function generateRecruiterOutreach(profile, job) {
  const company = job.company || 'Company';
  const role = job.title || 'Full Stack Developer';

  const founderSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent('Founder OR CTO ' + company)}`;
  const recruiterSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent('Technical Recruiter ' + company)}`;
  const managerSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent('Engineering Manager ' + company)}`;
  const companyCareersUrl = `https://www.google.com/search?q=${encodeURIComponent(company + ' careers ' + role)}`;

  const connectionNote = buildConnectionNote(company, role);
  const emailSubject = `Application: ${role} — ${profile.name || 'Sidharth T'}`;
  const emailBody = encodeURIComponent(job.coldPitch || `Hi ${company} Hiring Team,\n\nI am applying for the ${role} opening...`);
  const safeApplyEmail = (job.applyEmail || '').split('?')[0].replace(/[^a-zA-Z0-9._%+@-]/g, '');
  const mailtoUrl = `mailto:${safeApplyEmail}?subject=${encodeURIComponent(emailSubject)}&body=${emailBody}`;

  return {
    founderSearchUrl,
    recruiterSearchUrl,
    managerSearchUrl,
    companyCareersUrl,
    connectionNote,
    connectionNoteLength: connectionNote.length,
    mailtoUrl,
    platforms: generatePlatformLinks()
  };
}

module.exports = { generateRecruiterOutreach, generatePlatformLinks };
