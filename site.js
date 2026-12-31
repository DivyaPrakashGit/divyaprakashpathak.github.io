/* HissaPay Static Website Interactions
   - 12-Language Switcher synced with live HissaPay App localStorage + ?lang= URL param
   - Mobile navigation drawer
   - Interactive segmented tabs
   - Copy URL buttons
   - FAQ accordions
   - Validated Contact Us form
*/

(function () {
  'use strict';

  var APP_LANG_KEY = 'hissapay_app_language_v1';
  var APP_LANG_SELECTED_KEY = 'hissapay_app_language_selected_v1';
  var SUPPORTED_CODES = ['en', 'hi', 'mr', 'gu', 'pa', 'bn', 'or', 'as', 'ta', 'te', 'kn', 'ml'];

  function normalizeLang(code) {
    if (!code) return 'en';
    var clean = String(code).trim().toLowerCase();
    return SUPPORTED_CODES.indexOf(clean) !== -1 ? clean : 'en';
  }

  function getInitialLanguage() {
    try {
      var params = new URLSearchParams(window.location.search);
      var fromUrl = params.get('lang');
      if (fromUrl && SUPPORTED_CODES.indexOf(fromUrl.toLowerCase()) !== -1) {
        return fromUrl.toLowerCase();
      }
    } catch (_) {
      // Ignore URL parse error
    }
    try {
      var stored = window.localStorage.getItem(APP_LANG_KEY);
      if (stored && SUPPORTED_CODES.indexOf(stored) !== -1) {
        return stored;
      }
    } catch (_) {
      // Ignore storage error
    }
    return 'en';
  }

  function persistLanguage(code) {
    try {
      window.localStorage.setItem(APP_LANG_KEY, code);
      window.localStorage.setItem(APP_LANG_SELECTED_KEY, '1');
    } catch (_) {
      // Ignore storage error
    }
  }

  function applyLanguage(rawCode, shouldPersist) {
    var code = normalizeLang(rawCode);
    var dictMap = window.HISSAPAY_I18N || {};
    var fallbackDict = dictMap.en || {};
    var activeDict = dictMap[code] || fallbackDict;

    if (shouldPersist) {
      persistLanguage(code);
    }

    document.documentElement.setAttribute('lang', code);

    // Update all text elements with data-i18n
    var nodes = document.querySelectorAll('[data-i18n]');
    nodes.forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (!key) return;
      var val = activeDict[key] || fallbackDict[key];
      if (val) {
        el.textContent = val;
      }
    });

    // Update placeholders if present
    var placeholders = document.querySelectorAll('[data-i18n-placeholder]');
    placeholders.forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      var val = activeDict[key] || fallbackDict[key];
      if (val) {
        el.setAttribute('placeholder', val);
      }
    });

    // Sync all language <select> dropdowns (top bar & mobile drawer)
    var selects = document.querySelectorAll('[data-lang-select]');
    selects.forEach(function (sel) {
      if (sel.value !== code) {
        sel.value = code;
      }
      var ariaLabel = activeDict.lang_aria || fallbackDict.lang_aria;
      if (ariaLabel) {
        sel.setAttribute('aria-label', ariaLabel);
      }
    });

    // Highlight active language card on Home page
    var langCards = document.querySelectorAll('[data-set-lang]');
    langCards.forEach(function (card) {
      var cardLang = card.getAttribute('data-set-lang');
      card.classList.toggle('active-lang', cardLang === code);
      card.setAttribute('aria-pressed', cardLang === code ? 'true' : 'false');
    });

    // Append ?lang=<code> to direct live-app links so opening the app always preserves chosen language
    var appLinks = document.querySelectorAll('a[href="/"], a[href^="/?lang="]');
    appLinks.forEach(function (link) {
      link.setAttribute('href', code === 'en' ? '/' : '/?lang=' + encodeURIComponent(code));
    });
  }

  // Populate language dropdown options dynamically from HISSAPAY_LANGUAGES
  function initLanguagePickers() {
    var langs = window.HISSAPAY_LANGUAGES || [];
    var selects = document.querySelectorAll('[data-lang-select]');
    selects.forEach(function (sel) {
      if (sel.options.length === 0 && langs.length > 0) {
        langs.forEach(function (lang) {
          var opt = document.createElement('option');
          opt.value = lang.code;
          opt.textContent = lang.code === 'en' ? 'English' : lang.native + ' (' + lang.label + ')';
          sel.appendChild(opt);
        });
      }
      sel.addEventListener('change', function () {
        applyLanguage(sel.value, true);
      });
    });

    // Interactive language grid cards on Home page
    var langCards = document.querySelectorAll('[data-set-lang]');
    langCards.forEach(function (card) {
      card.addEventListener('click', function () {
        var target = card.getAttribute('data-set-lang');
        if (target) {
          applyLanguage(target, true);
        }
      });
    });

    var initial = getInitialLanguage();
    applyLanguage(initial, false);
  }

  initLanguagePickers();

  // 1. Mobile Navigation Drawer
  var menuBtn = document.querySelector('[data-mobile-menu-toggle]');
  var drawer = document.querySelector('[data-mobile-drawer]');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var isOpen = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    // Close drawer on Escape or when resizing to desktop
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        drawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && drawer.classList.contains('open')) {
        drawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 2. Interactive Segmented Tabs
  var tabGroups = document.querySelectorAll('[data-tab-group]');
  tabGroups.forEach(function (group) {
    var buttons = group.querySelectorAll('[role="tab"]');
    var panels = group.querySelectorAll('[role="tabpanel"]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('aria-controls');
        buttons.forEach(function (b) {
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        panels.forEach(function (panel) {
          panel.classList.toggle('active', panel.id === targetId);
        });
      });
    });
  });

  // 3. Copy URL / Code Buttons
  var copyButtons = document.querySelectorAll('[data-copy-text]');
  copyButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy-text') || '';
      if (!text) return;
      var originalLabel = btn.textContent;
      var markCopied = function () {
        btn.textContent = 'Copied';
        setTimeout(function () {
          btn.textContent = originalLabel;
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markCopied).catch(function () {
          fallbackCopy(text, markCopied);
        });
      } else {
        fallbackCopy(text, markCopied);
      }
    });
  });

  function fallbackCopy(text, onSuccess) {
    var temp = document.createElement('textarea');
    temp.value = text;
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand('copy');
      onSuccess();
    } catch (_) {
      // Ignore clipboard failure
    }
    document.body.removeChild(temp);
  }

  // 4. FAQ Accordions
  var faqTriggers = document.querySelectorAll('.faq-trigger');
  faqTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      var item = trigger.closest('.faq-item');
      if (!item) return;
      var willOpen = !item.classList.contains('open');
      item.classList.toggle('open', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  });

  // 5. Contact Form Validation & Submission
  var contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    var feedbackBox = contactForm.querySelector('[data-form-feedback]');
    var mailtoTrigger = contactForm.querySelector('[data-mailto-fallback]');

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (contactForm.querySelector('#contact-name') || {}).value || '';
      var email = (contactForm.querySelector('#contact-email') || {}).value || '';
      var phone = (contactForm.querySelector('#contact-phone') || {}).value || '';
      var topic = (contactForm.querySelector('#contact-topic') || {}).value || 'General Support';
      var message = (contactForm.querySelector('#contact-message') || {}).value || '';

      name = name.trim();
      email = email.trim();
      phone = phone.trim();
      message = message.trim();

      var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (name.length < 2) {
        showFeedback('Please enter your full name (at least 2 characters).', false);
        return;
      }
      if (!emailRegex.test(email)) {
        showFeedback('Please enter a valid email address so we can reply to you.', false);
        return;
      }
      if (phone) {
        var digits = phone.replace(/\D/g, '');
        if (digits.length < 7 || digits.length > 15) {
          showFeedback('Please enter a valid mobile number (7 to 15 digits) or leave it blank.', false);
          return;
        }
      }
      if (message.length < 10) {
        showFeedback('Please write at least 10 characters explaining how we can help.', false);
        return;
      }

      try {
        var existing = JSON.parse(localStorage.getItem('hissapay_site_inquiries') || '[]');
        existing.unshift({
          id: Date.now(),
          name: name,
          email: email,
          phone: phone,
          topic: topic,
          message: message,
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem('hissapay_site_inquiries', JSON.stringify(existing.slice(0, 20)));
      } catch (_) {
        // Storage unavailable
      }

      var subject = encodeURIComponent('[HissaPay ' + topic + '] Inquiry from ' + name);
      var body = encodeURIComponent(
        'Name: ' +
          name +
          '\nEmail: ' +
          email +
          (phone ? '\nPhone: ' + phone : '') +
          '\nTopic: ' +
          topic +
          '\n\nMessage:\n' +
          message
      );
      var mailtoHref = 'mailto:expensemateinbox@gmail.com?subject=' + subject + '&body=' + body;

      if (mailtoTrigger) {
        mailtoTrigger.setAttribute('href', mailtoHref);
        mailtoTrigger.style.display = 'inline-flex';
      }

      showFeedback(
        'Thank you, ' +
          name +
          '. Your inquiry has been recorded. You can also click "Send via Email App" below to dispatch directly to expensemateinbox@gmail.com.',
        true
      );
      contactForm.reset();
    });

    function showFeedback(text, isSuccess) {
      if (!feedbackBox) return;
      feedbackBox.textContent = text;
      feedbackBox.className = 'form-feedback ' + (isSuccess ? 'show-success' : 'show-error');
      feedbackBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
})();
