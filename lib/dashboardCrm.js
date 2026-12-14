/**
 * lib/dashboardCrm.js
 * Generates the client-side Kanban CRM, Daily 5-Application Target tracker,
 * custom direct-application logger, resume modal controller, and POST /api/autofill wiring.
 * Uses DOM textContent & safe JSON lookup to prevent client-side XSS.
 */

const { safeJsonForScript } = require('./security');

function generateDashboardClientScript(jobs, dailyTarget = 5) {
  const safeJobsPayload = jobs.map((j, idx) => ({
    index: idx,
    id: String(j.id || `job-${idx}`),
    company: String(j.company || ''),
    title: String(j.title || ''),
    location: String(j.location || ''),
    salary: String(j.salary || ''),
    url: String(j.url || '#'),
    resumeHtmlFilename: String(j.resumeHtmlFilename || ''),
    resumePdfFilename: String(j.resumePdfFilename || '')
  }));

  return `
    const CRM_STORAGE_KEY = 'sidharth_job_crm_fde_state';
    const CUSTOM_APPS_KEY = 'sidharth_job_crm_custom_apps';
    const DAILY_TARGET = ${Number(dailyTarget) || 5};
    const JOBS_DATA = ${safeJsonForScript(safeJobsPayload)};

    function safeReadStorage(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) {
        return fallback;
      }
    }

    let crmState = safeReadStorage(CRM_STORAGE_KEY, {});
    let customApps = safeReadStorage(CUSTOM_APPS_KEY, []);
    if (!Array.isArray(customApps)) customApps = [];

    function getTodayIso() {
      const d = new Date();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return d.getFullYear() + '-' + mm + '-' + dd;
    }

    function ensureEntry(job) {
      const existing = crmState[job.id];
      if (existing && typeof existing === 'object') {
        return {
          company: existing.company || job.company,
          position: existing.position || job.title,
          location: existing.location || job.location,
          salary: existing.salary !== undefined ? existing.salary : (job.salary || ''),
          applicationDate: existing.applicationDate || existing.date || '',
          link: existing.link || job.url,
          status: existing.status || 'shortlisted',
          followUpDate: existing.followUpDate || '',
          followUpNote: existing.followUpNote || ''
        };
      }
      return {
        company: job.company,
        position: job.title,
        location: job.location,
        salary: job.salary || '',
        applicationDate: '',
        link: job.url,
        status: 'shortlisted',
        followUpDate: '',
        followUpNote: ''
      };
    }

    function saveCrmState() {
      localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(crmState));
    }

    function saveCustomApps() {
      localStorage.setItem(CUSTOM_APPS_KEY, JSON.stringify(customApps));
    }

    function updateCounters() {
      const today = getTodayIso();
      let appliedTotal = 0;
      let appliedToday = 0;

      JOBS_DATA.forEach((job) => {
        const entry = crmState[job.id];
        if (entry && entry.status === 'applied') {
          appliedTotal++;
          if ((entry.applicationDate || entry.date) === today) appliedToday++;
        }
      });

      customApps.forEach((app) => {
        if (app && app.status === 'applied') {
          appliedTotal++;
          if (app.applicationDate === today) appliedToday++;
        }
      });

      const appliedEl = document.getElementById('stat-applied');
      const dailyEl = document.getElementById('stat-daily-goal');
      const barEl = document.getElementById('daily-goal-fill');
      if (appliedEl) appliedEl.textContent = String(appliedTotal);
      if (dailyEl) dailyEl.textContent = appliedToday + ' / ' + DAILY_TARGET;
      if (barEl) {
        const pct = Math.min(100, Math.round((appliedToday / DAILY_TARGET) * 100));
        barEl.style.width = pct + '%';
      }
    }

    function initCRM() {
      const cards = document.querySelectorAll('.job-card');
      cards.forEach((card, index) => {
        const job = JOBS_DATA[index];
        if (!job) return;
        const entry = ensureEntry(job);
        const select = card.querySelector('.crm-select');
        const dateInput = card.querySelector('.crm-app-date');
        const salaryInput = card.querySelector('.crm-salary-input');
        const followDateInput = card.querySelector('.crm-followup-date');
        const followNoteInput = card.querySelector('.crm-followup-note');
        const badgeEl = document.getElementById('applied-timestamp-' + index);

        if (select) select.value = entry.status;
        if (dateInput) dateInput.value = entry.applicationDate || '';
        if (salaryInput) salaryInput.value = entry.salary || '';
        if (followDateInput) followDateInput.value = entry.followUpDate || '';
        if (followNoteInput) followNoteInput.value = entry.followUpNote || '';
        if (badgeEl) {
          badgeEl.textContent = entry.applicationDate ? ('Applied: ' + entry.applicationDate) : '';
        }
      });
      renderCustomApps();
      updateCounters();
    }

    function updateJobCrmField(index, field, value) {
      const job = JOBS_DATA[index];
      if (!job) return;
      const entry = ensureEntry(job);
      entry[field] = value;
      if (field === 'status' && value === 'applied' && !entry.applicationDate) {
        entry.applicationDate = getTodayIso();
      }
      crmState[job.id] = entry;
      saveCrmState();
      initCRM();
      showToast('CRM saved (' + field + ')');
    }

    function renderCustomApps() {
      const list = document.getElementById('custom-apps-list');
      if (!list) return;
      list.textContent = '';
      if (customApps.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'custom-empty';
        empty.textContent = 'No direct career-page or referral applications logged yet. Use the form above to log quality applications from LinkedIn, Naukri, Wellfound, Indeed, or referrals.';
        list.appendChild(empty);
        return;
      }

      customApps.forEach((app, idx) => {
        const row = document.createElement('div');
        row.className = 'custom-app-row';

        const main = document.createElement('div');
        main.className = 'custom-app-main';
        const title = document.createElement('strong');
        title.textContent = app.position + ' @ ' + app.company;
        const meta = document.createElement('div');
        meta.className = 'custom-app-meta';
        meta.textContent = [
          app.location || 'Remote/India',
          app.salary ? ('Salary: ' + app.salary) : 'Salary: Not disclosed',
          'Date: ' + (app.applicationDate || '-'),
          app.followUpDate ? ('Follow-up: ' + app.followUpDate) : ''
        ].filter(Boolean).join(' · ');
        main.appendChild(title);
        main.appendChild(meta);
        if (app.followUpNote) {
          const note = document.createElement('div');
          note.className = 'custom-app-note';
          note.textContent = 'Note: ' + app.followUpNote;
          main.appendChild(note);
        }

        const controls = document.createElement('div');
        controls.className = 'custom-app-controls';
        if (app.link && /^https?:\\/\\//i.test(app.link)) {
          const linkEl = document.createElement('a');
          linkEl.className = 'btn-sm';
          linkEl.href = app.link;
          linkEl.target = '_blank';
          linkEl.rel = 'noopener noreferrer';
          linkEl.textContent = 'Link';
          controls.appendChild(linkEl);
        }

        const statusSelect = document.createElement('select');
        statusSelect.className = 'crm-select';
        ['shortlisted', 'applied', 'contacted', 'interview', 'archived'].forEach((s) => {
          const opt = document.createElement('option');
          opt.value = s;
          opt.textContent = s;
          statusSelect.appendChild(opt);
        });
        statusSelect.value = app.status || 'applied';
        statusSelect.addEventListener('change', () => {
          customApps[idx].status = statusSelect.value;
          saveCustomApps();
          updateCounters();
          showToast('Updated custom application status');
        });
        controls.appendChild(statusSelect);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-sm';
        delBtn.textContent = 'Remove';
        delBtn.addEventListener('click', () => {
          customApps.splice(idx, 1);
          saveCustomApps();
          renderCustomApps();
          updateCounters();
        });
        controls.appendChild(delBtn);

        row.appendChild(main);
        row.appendChild(controls);
        list.appendChild(row);
      });
    }

    function handleCustomAppSubmit(event) {
      event.preventDefault();
      const company = (document.getElementById('custom-company').value || '').trim();
      const position = (document.getElementById('custom-position').value || '').trim();
      const location = (document.getElementById('custom-location').value || '').trim();
      const salary = (document.getElementById('custom-salary').value || '').trim();
      const link = (document.getElementById('custom-link').value || '').trim();
      const status = document.getElementById('custom-status').value || 'applied';
      const applicationDate = document.getElementById('custom-date').value || getTodayIso();
      const followUpDate = document.getElementById('custom-followup-date').value || '';
      const followUpNote = (document.getElementById('custom-followup-note').value || '').trim();

      if (!company || !position) {
        showToast('Company and Position are required');
        return;
      }

      customApps.unshift({
        id: 'custom-' + Date.now(),
        company,
        position,
        location,
        salary,
        link,
        status,
        applicationDate,
        followUpDate,
        followUpNote
      });
      saveCustomApps();
      event.target.reset();
      document.getElementById('custom-date').value = getTodayIso();
      renderCustomApps();
      updateCounters();
      showToast('Logged application: ' + company);
    }

    function setActiveFilterBtn(btn) {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
    }

    function filterByTag(tag, btn) {
      setActiveFilterBtn(btn);
      document.querySelectorAll('.job-card').forEach(card => {
        if (tag === 'all') card.style.display = 'block';
        else if (tag === 'eligible') card.style.display = card.dataset.eligible === 'true' ? 'block' : 'none';
        else if (tag === 'linkedin') card.style.display = card.dataset.linkedin === 'true' ? 'block' : 'none';
        else if (tag === 'yc') card.style.display = card.dataset.yc === 'true' ? 'block' : 'none';
        else if (tag === 'kerala') card.style.display = card.dataset.kerala === 'true' ? 'block' : 'none';
        else if (tag === 'india') card.style.display = card.dataset.india === 'true' ? 'block' : 'none';
      });
    }

    function filterByStatus(status, btn) {
      setActiveFilterBtn(btn);
      document.querySelectorAll('.job-card').forEach((card, idx) => {
        const job = JOBS_DATA[idx];
        const currentStatus = (job && crmState[job.id]) ? crmState[job.id].status : 'shortlisted';
        card.style.display = currentStatus === status ? 'block' : 'none';
      });
    }

    function launchChromeAutofill(index) {
      showToast('Launching in Google Chrome...');
      fetch('/api/autofill?index=' + encodeURIComponent(String(index)), { method: 'POST' })
        .then(r => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(() => showToast('Opened in Chrome & pitch copied!'))
        .catch(() => {
          showToast('Start local server (npm run serve) or run: npm run autofill ' + index);
        });
    }

    function openResumeModal(index) {
      const job = JOBS_DATA[index];
      if (!job) return;
      const modal = document.getElementById('resume-modal');
      const frame = document.getElementById('modal-resume-frame');
      const heading = document.getElementById('modal-heading');
      const pdfBtn = document.getElementById('modal-download-pdf');

      heading.textContent = 'ATS Resume — ' + job.company + ' (' + job.title + ')';
      frame.src = job.resumeHtmlFilename;
      pdfBtn.href = job.resumePdfFilename;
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

    function printModalResume() {
      const frame = document.getElementById('modal-resume-frame');
      if (frame && frame.contentWindow) {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      }
    }

    function copyText(elementId, successMsg) {
      const el = document.getElementById(elementId);
      if (!el || !navigator.clipboard) return;
      navigator.clipboard.writeText(el.textContent || '').then(() => showToast(successMsg));
    }

    let toastTimer = null;
    function showToast(msg) {
      const toast = document.getElementById('toast');
      if (!toast) return;
      toast.textContent = msg;
      toast.style.display = 'block';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 2400);
    }

    document.addEventListener('DOMContentLoaded', () => {
      const customDate = document.getElementById('custom-date');
      if (customDate) customDate.value = getTodayIso();

      const customForm = document.getElementById('custom-app-form');
      if (customForm) customForm.addEventListener('submit', handleCustomAppSubmit);

      const modal = document.getElementById('resume-modal');
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeResumeModal();
        });
      }

      document.getElementById('modal-print-btn')?.addEventListener('click', printModalResume);
      document.getElementById('modal-close-btn')?.addEventListener('click', closeResumeModal);
      document.getElementById('bookmarklet-link')?.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('Drag this button to your Chrome Bookmarks Bar!');
      });

      document.querySelectorAll('[data-filter-tag]').forEach(btn => {
        btn.addEventListener('click', () => filterByTag(btn.dataset.filterTag, btn));
      });
      document.querySelectorAll('[data-filter-status]').forEach(btn => {
        btn.addEventListener('click', () => filterByStatus(btn.dataset.filterStatus, btn));
      });

      document.querySelectorAll('[data-action="autofill"]').forEach(btn => {
        btn.addEventListener('click', () => launchChromeAutofill(Number(btn.dataset.index)));
      });
      document.querySelectorAll('[data-action="resume"]').forEach(btn => {
        btn.addEventListener('click', () => openResumeModal(Number(btn.dataset.index)));
      });
      document.querySelectorAll('[data-copy-target]').forEach(btn => {
        btn.addEventListener('click', () => copyText(btn.dataset.copyTarget, btn.dataset.copyMsg || 'Copied!'));
      });

      document.querySelectorAll('.crm-select[data-index]').forEach(el => {
        el.addEventListener('change', () => updateJobCrmField(Number(el.dataset.index), 'status', el.value));
      });
      document.querySelectorAll('.crm-app-date[data-index]').forEach(el => {
        el.addEventListener('change', () => updateJobCrmField(Number(el.dataset.index), 'applicationDate', el.value));
      });
      document.querySelectorAll('.crm-salary-input[data-index]').forEach(el => {
        el.addEventListener('change', () => updateJobCrmField(Number(el.dataset.index), 'salary', el.value.trim()));
      });
      document.querySelectorAll('.crm-followup-date[data-index]').forEach(el => {
        el.addEventListener('change', () => updateJobCrmField(Number(el.dataset.index), 'followUpDate', el.value));
      });
      document.querySelectorAll('.crm-followup-note[data-index]').forEach(el => {
        el.addEventListener('change', () => updateJobCrmField(Number(el.dataset.index), 'followUpNote', el.value.trim()));
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeResumeModal();
      });

      initCRM();
    });
  `;
}

module.exports = { generateDashboardClientScript };
