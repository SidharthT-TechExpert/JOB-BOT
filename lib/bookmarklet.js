/**
 * lib/bookmarklet.js
 * Generates a 1-click Chrome Bookmarklet that auto-fills any job application form
 * directly in your existing Google Chrome browser without any extensions or Puppeteer.
 */

function generateBookmarkletCode(profile) {
  const script = `(function(){
    var prof = ${JSON.stringify({
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      linkedin: profile.linkedin,
      github: profile.github,
      portfolio: profile.portfolio,
      location: profile.location
    })};

    function fill(selectors, val) {
      for (var i = 0; i < selectors.length; i++) {
        var el = document.querySelector(selectors[i]);
        if (el && !el.value) {
          el.focus();
          el.value = val;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
      }
      return false;
    }

    fill(['input[name*="name" i]', 'input[id*="name" i]', 'input[autocomplete="name"]'], prof.name);
    fill(['input[name*="email" i]', 'input[id*="email" i]', 'input[type="email"]'], prof.email);
    fill(['input[name*="phone" i]', 'input[id*="phone" i]', 'input[type="tel"]'], prof.phone);
    fill(['input[name*="linkedin" i]', 'input[id*="linkedin" i]'], prof.linkedin);
    fill(['input[name*="github" i]', 'input[id*="github" i]'], prof.github);
    fill(['input[name*="portfolio" i]', 'input[id*="website" i]', 'input[name*="url" i]'], prof.portfolio);

    var toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.bottom = '20px';
    toast.style.right = '20px';
    toast.style.background = '#0f172a';
    toast.style.color = '#38bdf8';
    toast.style.padding = '12px 18px';
    toast.style.borderRadius = '8px';
    toast.style.border = '1px solid #38bdf8';
    toast.style.zIndex = '9999999';
    toast.style.fontFamily = 'sans-serif';
    toast.style.fontSize = '13px';
    toast.style.boxShadow = '0 8px 24px rgba(0,0,0,0.5)';
    toast.innerText = '⚡ Sidharth T: Form fields auto-filled!';
    document.body.appendChild(toast);
    setTimeout(function(){ toast.remove(); }, 2500);
  })();`;

  return 'javascript:' + encodeURIComponent(script.replace(/\s+/g, ' '));
}

module.exports = { generateBookmarkletCode };
