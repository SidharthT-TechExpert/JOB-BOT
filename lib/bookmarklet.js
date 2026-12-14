/**
 * lib/bookmarklet.js
 * Generates a 1-click Chrome Bookmarklet that auto-fills common job application inputs
 * (including React/Next.js/ATS controlled inputs via native value setter).
 */

function generateBookmarkletCode(profile) {
  const safeProf = {
    name: profile.name || '',
    email: profile.email || '',
    phone: profile.phone || '',
    linkedin: profile.linkedin || '',
    github: profile.github || '',
    portfolio: profile.portfolio || '',
    location: profile.location || ''
  };

  const script = `(function(){
    var prof = ${JSON.stringify(safeProf)};
    var nativeInputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
    function setVal(el, val) {
      if (nativeInputSetter && nativeInputSetter.set) {
        nativeInputSetter.set.call(el, val);
      } else {
        el.value = val;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function fill(selectors, val) {
      if (!val) return false;
      for (var i = 0; i < selectors.length; i++) {
        var el = document.querySelector(selectors[i]);
        if (el && !el.value && !el.disabled && !el.readOnly) {
          el.focus();
          setVal(el, val);
          return true;
        }
      }
      return false;
    }
    fill(['input[autocomplete="name"]', 'input[name*="full_name" i]', 'input[name*="fullname" i]', 'input[id*="fullName" i]', 'input[name="name" i]'], prof.name);
    fill(['input[type="email"]', 'input[autocomplete="email"]', 'input[name*="email" i]', 'input[id*="email" i]'], prof.email);
    fill(['input[type="tel"]', 'input[autocomplete="tel"]', 'input[name*="phone" i]', 'input[id*="phone" i]'], prof.phone);
    fill(['input[name*="linkedin" i]', 'input[id*="linkedin" i]', 'input[placeholder*="linkedin" i]'], prof.linkedin);
    fill(['input[name*="github" i]', 'input[id*="github" i]', 'input[placeholder*="github" i]'], prof.github);
    fill(['input[name*="portfolio" i]', 'input[id*="portfolio" i]', 'input[name*="website" i]', 'input[id*="website" i]'], prof.portfolio);
    fill(['input[name*="location" i]', 'input[id*="location" i]', 'input[name*="city" i]'], prof.location);
    var toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#0f172a;color:#38bdf8;padding:12px 18px;border-radius:8px;border:1px solid #38bdf8;z-index:9999999;font-family:sans-serif;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,0.5)';
    toast.textContent = 'Job Co-Pilot: Application fields auto-filled!';
    document.body.appendChild(toast);
    setTimeout(function(){ toast.remove(); }, 2500);
  })();`;

  return 'javascript:' + encodeURIComponent(script.replace(/\s+/g, ' ').trim());
}

module.exports = { generateBookmarkletCode };
