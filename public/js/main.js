/**
 * TCB Realty — Global Navigation, Motion & Micro-Interaction Controller
 * Preserves all existing DOM hooks while adding null safety, keyboard/backdrop
 * controls, scroll-triggered reveals, and presentation-only UI feedback.
 */
(function () {
  const aboutButton = document.querySelector(".aboutUs");
  const dropdownMenu = document.querySelector(".new-dropdown");
  const remove = document.querySelector(".remove");
  const menuToggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".menu");
  const dropIcon = document.querySelector(".open");
  const dropItems = document.querySelector(".dropdown-content");
  const header = document.querySelector("header");

  /* ------------------------------------------------------------------------
     1. Desktop "About Us" Dropdown
     ------------------------------------------------------------------------ */
  function setDropdownState(isOpen) {
    if (!dropdownMenu) return;
    dropdownMenu.classList.toggle("is-open", isOpen);
    dropdownMenu.style.display = isOpen ? "flex" : "none";
    if (aboutButton) {
      aboutButton.setAttribute("aria-expanded", String(isOpen));
    }
  }

  if (aboutButton && dropdownMenu) {
    aboutButton.setAttribute("aria-haspopup", "true");
    aboutButton.setAttribute("aria-expanded", "false");

    aboutButton.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      const currentlyOpen =
        dropdownMenu.classList.contains("is-open") ||
        dropdownMenu.style.display === "flex" ||
        dropdownMenu.style.display === "block";
      setDropdownState(!currentlyOpen);
    });

    document.addEventListener("click", function (e) {
      if (
        !dropdownMenu.contains(e.target) &&
        !aboutButton.contains(e.target)
      ) {
        setDropdownState(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Mobile Slide-Over Drawer & Backdrop
     ------------------------------------------------------------------------ */
  let backdrop = null;
  if (menu) {
    backdrop = document.createElement("div");
    backdrop.className = "menu-backdrop";
    document.body.appendChild(backdrop);
  }

  function setMenuState(isOpen) {
    if (!menu) return;
    menu.classList.toggle("show-menu", isOpen);
    if (backdrop) {
      backdrop.classList.toggle("is-visible", isOpen);
    }
    document.body.style.overflow = isOpen ? "hidden" : "";
    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    }
  }

  if (menuToggle && menu) {
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      setMenuState(!menu.classList.contains("show-menu"));
    });
  }

  if (remove && menu) {
    remove.setAttribute("role", "button");
    remove.setAttribute("aria-label", "Close navigation menu");
    remove.addEventListener("click", function () {
      setMenuState(false);
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", function () {
      setMenuState(false);
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      setDropdownState(false);
      setMenuState(false);
    }
  });

  /* ------------------------------------------------------------------------
     3. Mobile Drawer "About Us" Accordion
     ------------------------------------------------------------------------ */
  if (dropIcon && dropItems) {
    dropIcon.addEventListener("click", function () {
      const hidden = dropItems.classList.toggle("content-show");
      dropIcon.classList.toggle("is-rotated", !hidden);
    });
  }

  /* ------------------------------------------------------------------------
     4. Active Page Highlighting & Scroll Header State
     ------------------------------------------------------------------------ */
  const currentPage =
    window.location.pathname.split("/").pop() || "index.html";
  const navLinks = document.querySelectorAll(
    ".nav.secondnav a, .new-dropdown a, .menu-links a, .nav-contact-pill, .nav-actions .icon"
  );

  navLinks.forEach(function (link) {
    const rawHref = (link.getAttribute("href") || "").split("?")[0];
    const targetPage = rawHref.split("/").pop();
    if (targetPage === currentPage) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
  });

  // Sync navbar login pill when a local user session exists
  try {
    const rawSession = localStorage.getItem("tcb_user_session");
    if (rawSession) {
      const session = JSON.parse(rawSession);
      const navLoginBtn = document.querySelector(".nav-actions .icon");
      if (navLoginBtn && session && session.email) {
        const displayName = session.name ? session.name.split(" ")[0] : "Portal";
        navLoginBtn.href = window.TCBApi
          ? window.TCBApi.resolvePage("dashboard.html")
          : "dashboard.html";
        navLoginBtn.innerHTML =
          '<i class="fa-solid fa-gauge-high"></i> ' + displayName;
      }
    }
  } catch {
    // Ignore storage errors
  }

  const siteNav = document.querySelector(".site-nav");
  if (header || siteNav) {
    const updateHeaderScroll = function () {
      const scrolled = window.scrollY > 36;
      if (header) header.classList.toggle("is-scrolled", scrolled);
      if (siteNav) siteNav.classList.toggle("is-scrolled", scrolled);
    };
    updateHeaderScroll();
    window.addEventListener("scroll", updateHeaderScroll, { passive: true });
  }

  /* ------------------------------------------------------------------------
     4B. Silky Scroll Progress Bar (GPU-Composited)
     ------------------------------------------------------------------------ */
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let progressBar = document.querySelector(".scroll-progress");
  if (!progressBar) {
    progressBar = document.createElement("div");
    progressBar.className = "scroll-progress";
    document.body.appendChild(progressBar);
  }

  let progressRaf = null;
  const updateScrollProgress = function () {
    progressRaf = null;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    progressBar.style.transform = "scaleX(" + ratio + ")";
  };

  window.addEventListener(
    "scroll",
    function () {
      if (!progressRaf) {
        progressRaf = requestAnimationFrame(updateScrollProgress);
      }
    },
    { passive: true }
  );
  updateScrollProgress();

  /* ------------------------------------------------------------------------
     5. Smooth Scroll Reveal & Numeric Counter Animations
     ------------------------------------------------------------------------ */

  const revealTargets = document.querySelectorAll("[data-reveal]");
  if (revealTargets.length > 0) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealTargets.forEach(function (el) {
        el.classList.add("is-revealed");
      });
    } else {
      const revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            const delay = Number(entry.target.getAttribute("data-delay") || 0);
            if (delay > 0) {
              entry.target.style.transitionDelay = delay + "ms";
            }
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
      );

      revealTargets.forEach(function (el) {
        revealObserver.observe(el);
      });
    }
  }

  const counterEls = document.querySelectorAll("[data-counter]");
  if (counterEls.length > 0 && !prefersReducedMotion && "IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = Number(el.getAttribute("data-counter"));
          const prefix = el.getAttribute("data-prefix") || "";
          const suffix = el.getAttribute("data-suffix") || "";
          if (!Number.isFinite(target)) return;

          const duration = 900;
          const start = performance.now();

          function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.round(target * eased).toLocaleString();
            el.textContent = prefix + value + suffix;
            if (progress < 1) {
              requestAnimationFrame(step);
            } else {
              el.textContent = prefix + target.toLocaleString() + suffix;
            }
          }

          requestAnimationFrame(step);
          observer.unobserve(el);
        });
      },
      { threshold: 0.35 }
    );

    counterEls.forEach(function (el) {
      counterObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     6. Presentation Micro-Interactions (Hearts, Sliders, Buttons, Feedback)
     ------------------------------------------------------------------------ */
  // Heart / Favorite toggle on property cards (visual state only)
  document.querySelectorAll(".img-text-flex .fa-heart").forEach(function (heart) {
    heart.setAttribute("role", "button");
    heart.setAttribute("tabindex", "0");
    heart.setAttribute("aria-label", "Save listing");

    const toggleHeart = function (e) {
      e.stopPropagation();
      const liked = heart.classList.toggle("is-liked");
      heart.classList.toggle("fa-solid", liked);
      heart.classList.toggle("fa-regular", !liked);
    };

    heart.addEventListener("click", toggleHeart);
    heart.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleHeart(e);
      }
    });
  });

  // Smooth Explore scroll CTA on index.html
  const exploreBtn = document.querySelector(".explore");
  if (exploreBtn) {
    exploreBtn.addEventListener("click", function () {
      const target = document.querySelector(".second");
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    });
  }

  // Interactive Testimonial Slider (.about)
  const testimonialQuotes = [
    {
      quote:
        '"TCB Realty handled the private sale of our harbourfront residence with extraordinary discretion and achieved a benchmark outcome."',
      author: "Jonathan Mercer, Sydney Australia"
    },
    {
      quote:
        '"From architectural staging to international buyer outreach, their concierge team made a complex relocation effortless."',
      author: "Claire & David Vance, Brisbane Australia"
    },
    {
      quote:
        '"Having live offer visibility through the vendor dashboard gave us complete confidence throughout our campaign."',
      author: "Marcus Sterling, Gold Coast Australia"
    },
    {
      quote:
        '"TCB Studios produced a cinematic property tour that attracted qualified interstate and overseas buyers within days."',
      author: "Elena Rostova, Melbourne Australia"
    },
    {
      quote:
        '"Their advisory team pairs genuine market intelligence with white-glove execution at every stage of negotiation."',
      author: "Alistair Reid, Southern Highlands Australia"
    }
  ];

  const aboutSection = document.querySelector(".about-flex");
  if (aboutSection) {
    const quoteEl = aboutSection.querySelector("p");
    const authorEl = aboutSection.querySelector("h5");
    const counterEl = aboutSection.querySelector(".slider-flex h6");
    const prevArrow = aboutSection.querySelector(".slider-flex .fa-arrow-left");
    const nextArrow = aboutSection.querySelector(".slider-flex .fa-arrow-right");
    let slideIndex = 0;

    const sliderContainer = aboutSection.querySelector(".slider");
    let dotsWrap = aboutSection.querySelector(".slider-dots");
    if (!dotsWrap && sliderContainer) {
      dotsWrap = document.createElement("div");
      dotsWrap.className = "slider-dots";
      testimonialQuotes.forEach(function (_, idx) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "slider-dot" + (idx === 0 ? " is-active" : "");
        dot.setAttribute("aria-label", "View testimonial " + (idx + 1));
        dot.addEventListener("click", function () {
          renderSlide(idx);
        });
        dotsWrap.appendChild(dot);
      });
      sliderContainer.appendChild(dotsWrap);
    }

    const renderSlide = function (nextIndex) {
      slideIndex =
        (nextIndex + testimonialQuotes.length) % testimonialQuotes.length;
      if (dotsWrap) {
        dotsWrap.querySelectorAll(".slider-dot").forEach(function (d, idx) {
          d.classList.toggle("is-active", idx === slideIndex);
        });
      }
      if (quoteEl) {
        quoteEl.style.opacity = "0";
        quoteEl.style.transform = "translateY(6px)";
        setTimeout(function () {
          quoteEl.textContent = testimonialQuotes[slideIndex].quote;
          if (authorEl) {
            authorEl.textContent = testimonialQuotes[slideIndex].author;
          }
          if (counterEl) {
            counterEl.textContent =
              slideIndex + 1 + "/" + testimonialQuotes.length;
          }
          quoteEl.style.opacity = "1";
          quoteEl.style.transform = "translateY(0)";
        }, 160);
      }
    };

    if (counterEl) {
      counterEl.textContent = "1/" + testimonialQuotes.length;
    }
    if (prevArrow) {
      prevArrow.addEventListener("click", function () {
        renderSlide(slideIndex - 1);
      });
    }
    if (nextArrow) {
      nextArrow.addEventListener("click", function () {
        renderSlide(slideIndex + 1);
      });
    }
  }

  // Subtle card-focus cycling on marketplace arrow controls
  document.querySelectorAll(".adore, .trending, .market, .featured").forEach(function (sec) {
    const prev = sec.querySelector(".adore-text-icon .fa-angle-left");
    const next = sec.querySelector(".adore-text-icon .fa-angle-right");
    const track = sec.querySelector(".container-flex, .gallery");
    if (!track || (!prev && !next)) return;

    let offset = 0;
    const cards = Array.from(track.children);
    if (cards.length < 2) return;

    const highlightCard = function (dir) {
      cards.forEach(function (c) {
        c.style.outline = "";
      });
      offset = (offset + dir + cards.length) % cards.length;
      cards[offset].scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "nearest",
        inline: "center"
      });
      cards[offset].style.outline = "2px solid rgba(200, 164, 107, 0.7)";
      setTimeout(function () {
        cards[offset].style.outline = "";
      }, 900);
    };

    if (prev) prev.addEventListener("click", function () { highlightCard(-1); });
    if (next) next.addEventListener("click", function () { highlightCard(1); });
  });

  // TCB Studios Pricing Card selection visual state
  const pricingCards = document.querySelectorAll(".pricing-text");
  pricingCards.forEach(function (card) {
    const selectBtn = card.querySelector(".learn");
    if (!selectBtn) return;
    selectBtn.addEventListener("click", function () {
      pricingCards.forEach(function (c) {
        c.classList.remove("is-selected");
        const b = c.querySelector(".learn");
        if (b) b.textContent = "Select";
      });
      card.classList.add("is-selected");
      selectBtn.textContent = "Selected";
    });
  });

  // Newsletter validation & confirmation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const newsletterBtn = document.querySelector(".learn-last");
  if (newsletterBtn) {
    const centreText = newsletterBtn.closest(".centre-text");
    const emailInput = centreText
      ? centreText.querySelector('input[type="email"]')
      : null;
    newsletterBtn.addEventListener("click", async function (e) {
      e.preventDefault();
      if (!centreText) return;
      let feedback = centreText.querySelector(".newsletter-feedback");
      if (!feedback) {
        feedback = document.createElement("div");
        feedback.className = "newsletter-feedback";
        centreText.appendChild(feedback);
      }
      const val = emailInput ? emailInput.value.trim() : "";
      if (!val || !emailRegex.test(val)) {
        feedback.textContent = "Please enter a valid email address to subscribe.";
        if (emailInput) {
          emailInput.classList.add("is-invalid");
          emailInput.focus();
        }
        return;
      }
      if (window.TCBApi) {
        try {
          await window.TCBApi.subscribeNewsletter(val);
        } catch (err) {
          feedback.textContent = err.message || "Unable to subscribe.";
          return;
        }
      }
      if (emailInput) {
        emailInput.classList.remove("is-invalid");
        emailInput.value = "";
      }
      feedback.textContent = "Subscribed — welcome to our weekly luxury dispatch.";
      if (window.TCBToast) {
        window.TCBToast.show("Subscribed to weekly dispatch.");
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Contact & Inquiry Form Validation + Ticket Persistence
     ------------------------------------------------------------------------ */
  function setFieldError(container, fieldKey, message) {
    const input = container.querySelector('[name="' + fieldKey + '"]');
    const errEl = container.querySelector('[data-error-for="' + fieldKey + '"]');
    if (input) {
      input.classList.toggle("is-invalid", Boolean(message));
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }
    if (errEl) {
      errEl.textContent = message || "";
    }
  }

  document.querySelectorAll(".help").forEach(function (helpBox) {
    const form = helpBox.querySelector("form.inquiry-form");
    const submitBtn = helpBox.querySelector(".learn");
    const selectEl = helpBox.querySelector("select#inquiry");
    const msgEl = helpBox.querySelector("textarea#message");
    const counterEl = helpBox.querySelector("#messageCharCounter");

    if (msgEl && counterEl) {
      const updateCounter = function () {
        counterEl.textContent = msgEl.value.length + " / 500";
      };
      msgEl.addEventListener("input", updateCounter);
      updateCounter();
    }

    const clearOnEdit = function (el) {
      el.addEventListener("input", function () {
        el.classList.remove("is-invalid");
        const err = helpBox.querySelector('[data-error-for="' + el.name + '"]');
        if (err) err.textContent = "";
      });
    };
    helpBox.querySelectorAll("input, select, textarea").forEach(clearOnEdit);

    async function handleInquirySubmit(e) {
      e.preventDefault();
      const firstInput =
        helpBox.querySelector('input[name="firstName"]') ||
        helpBox.querySelector('input[placeholder*="First"]');
      const lastInput =
        helpBox.querySelector('input[name="lastName"]') ||
        helpBox.querySelector('input[placeholder*="Last"]');
      const emailInput =
        helpBox.querySelector('input[name="email"]') ||
        helpBox.querySelector('input[type="email"]');
      const phoneInput =
        helpBox.querySelector('input[name="phone"]') ||
        helpBox.querySelector('input[type="tel"]');
      const officeSelect = helpBox.querySelector('select[name="office"]');
      const methodSelect = helpBox.querySelector('select[name="contactMethod"]');

      let firstInvalid = null;
      const markError = function (el, key, msg) {
        if (form) {
          setFieldError(helpBox, key, msg);
        } else if (el) {
          el.classList.toggle("is-invalid", Boolean(msg));
        }
        if (msg && !firstInvalid && el) firstInvalid = el;
      };

      const inquiryVal = selectEl ? selectEl.value.trim() : "general";
      markError(selectEl, "inquiry", inquiryVal ? "" : "Please select an inquiry type.");

      const fName = firstInput ? firstInput.value.trim() : "";
      markError(
        firstInput,
        "firstName",
        fName.length >= 2 ? "" : "Enter your first name (min 2 characters)."
      );

      const lName = lastInput ? lastInput.value.trim() : "";
      markError(
        lastInput,
        "lastName",
        lName.length >= 2 ? "" : "Enter your last name (min 2 characters)."
      );

      const emailVal = emailInput ? emailInput.value.trim() : "";
      markError(
        emailInput,
        "email",
        emailRegex.test(emailVal) ? "" : "Enter a valid email address."
      );

      const phoneDigits = phoneInput ? phoneInput.value.replace(/\D/g, "") : "";
      markError(
        phoneInput,
        "phone",
        phoneDigits.length >= 8 && phoneDigits.length <= 15
          ? ""
          : "Enter a valid phone number (8+ digits)."
      );

      const msgVal = msgEl ? msgEl.value.trim() : "";
      markError(
        msgEl,
        "message",
        msgVal.length >= 15
          ? ""
          : "Please enter at least 15 characters describing your inquiry."
      );

      let feedback = helpBox.querySelector(".form-feedback");
      if (!feedback) {
        feedback = document.createElement("div");
        feedback.className = "form-feedback";
        helpBox.appendChild(feedback);
      }

      if (firstInvalid) {
        feedback.textContent = "Please review the highlighted fields above.";
        firstInvalid.focus();
        return;
      }

      let record;
      try {
        if (window.TCBApi) {
          record = await window.TCBApi.submitInquiry({
            type: inquiryVal,
            firstName: fName,
            lastName: lName,
            email: emailVal,
            phone: phoneInput ? phoneInput.value.trim() : "",
            office: officeSelect ? officeSelect.value : "Sydney",
            method: methodSelect ? methodSelect.value : "Email & Phone",
            message: msgVal
          });
        } else {
          const refId = "TCB-" + String(Math.floor(1000 + Math.random() * 9000));
          record = {
            id: refId,
            type: inquiryVal,
            name: fName + " " + lName,
            office: officeSelect ? officeSelect.value : "Sydney",
            method: methodSelect ? methodSelect.value : "Email & Phone"
          };
        }
      } catch (err) {
        feedback.textContent = err.message || "Unable to submit inquiry.";
        return;
      }

      if (form) form.reset();
      if (counterEl) counterEl.textContent = "0 / 500";
      feedback.textContent = "";

      const dashUrl = window.TCBApi
        ? window.TCBApi.resolvePage("dashboard.html")
        : "dashboard.html";
      let ticket = helpBox.querySelector(".inquiry-ticket");
      if (!ticket) {
        ticket = document.createElement("div");
        ticket.className = "inquiry-ticket";
        helpBox.appendChild(ticket);
      }
      ticket.innerHTML =
        '<div><strong>Inquiry Confirmed • Ref ' +
        record.id +
        "</strong></div>" +
        '<div style="margin-top:4px;color:var(--ink-secondary);">Thank you, ' +
        fName +
        ". Assigned to our <strong>" +
        record.office +
        "</strong> desk via " +
        record.method +
        '. <a href="' +
        dashUrl +
        '" style="color:var(--bg-oxblood);text-decoration:underline;font-weight:600;">View in Dashboard &rarr;</a></div>';
      if (window.TCBToast) {
        window.TCBToast.show("Inquiry " + record.id + " confirmed.");
      }
    }

    if (form) {
      form.addEventListener("submit", handleInquirySubmit);
    } else if (submitBtn) {
      submitBtn.addEventListener("click", handleInquirySubmit);
    }
  });

  const inquirySelect = document.getElementById("inquiry");
  const topicPills = document.querySelectorAll(".contact-pill-tab");
  if (inquirySelect && topicPills.length > 0) {
    const setTopic = function (val) {
      topicPills.forEach(function (pill) {
        pill.classList.toggle("is-active", pill.getAttribute("data-topic") === val);
      });
      if (val) {
        inquirySelect.value = val;
        inquirySelect.classList.remove("is-invalid");
      }
    };

    topicPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        setTopic(pill.getAttribute("data-topic"));
      });
    });

    inquirySelect.addEventListener("change", function () {
      setTopic(inquirySelect.value);
    });

    const urlParams = new URLSearchParams(window.location.search);
    const initialType = urlParams.get("type");
    if (initialType) {
      setTopic(initialType);
    }
  }

  /* ------------------------------------------------------------------------
     8. Login / Portal Page Validation, Strength Meter, Reset & Session
     ------------------------------------------------------------------------ */
  const authCard = document.querySelector(".auth-card");
  if (authCard) {
    const authTabs = authCard.querySelectorAll(".auth-tab");
    const roleChips = authCard.querySelectorAll(".role-chip");
    const submitBtn = authCard.querySelector(".auth-submit");
    const form = authCard.querySelector("form");
    const feedbackEl = authCard.querySelector(".form-feedback");
    const togglePassBtns = authCard.querySelectorAll(".toggle-pass");
    const nameInput = authCard.querySelector("#authName");
    const emailInput = authCard.querySelector("#authEmail");
    const passInput = authCard.querySelector("#authPassword");
    const confirmInput = authCard.querySelector("#authConfirmPassword");
    const strengthBar = authCard.querySelector("#strengthBar");
    const strengthLabel = authCard.querySelector("#strengthLabel");
    const forgotToggleBtn = authCard.querySelector("#forgotToggleBtn");
    const forgotPanel = authCard.querySelector("#forgotPanel");
    const forgotEmail = authCard.querySelector("#forgotEmail");
    const forgotSendBtn = authCard.querySelector("#forgotSendBtn");
    const forgotFeedback = authCard.querySelector("#forgotFeedback");

    let activeMode = "signin";
    let activeRole = "Private Buyer";

    const updateSubmitLabel = function () {
      if (!submitBtn) return;
      submitBtn.textContent =
        activeMode === "signup"
          ? "Create " + activeRole + " Account"
          : "Sign In as " + activeRole;
    };

    authTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeMode = tab.getAttribute("data-mode") || "signin";
        authTabs.forEach(function (t) {
          t.classList.toggle("is-active", t === tab);
        });
        authCard.classList.toggle("is-signup", activeMode === "signup");
        if (feedbackEl) feedbackEl.textContent = "";
        authCard.querySelectorAll(".is-invalid").forEach(function (el) {
          el.classList.remove("is-invalid");
        });
        authCard.querySelectorAll(".field-error").forEach(function (el) {
          el.textContent = "";
        });
        updateSubmitLabel();
      });
    });

    roleChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        activeRole = chip.getAttribute("data-role") || "Private Buyer";
        roleChips.forEach(function (c) {
          c.classList.toggle("is-active", c === chip);
        });
        updateSubmitLabel();
      });
    });

    togglePassBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const input = btn.parentElement
          ? btn.parentElement.querySelector("input")
          : null;
        if (!input) return;
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        const icon = btn.querySelector("i");
        if (icon) {
          icon.classList.toggle("fa-eye", !isHidden);
          icon.classList.toggle("fa-eye-slash", isHidden);
        }
      });
    });

    if (passInput && strengthBar && strengthLabel) {
      passInput.addEventListener("input", function () {
        const v = passInput.value;
        let score = 0;
        if (v.length >= 8) score++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
        if (/\d/.test(v) || /[^A-Za-z0-9]/.test(v)) score++;

        if (!v) {
          strengthBar.removeAttribute("data-strength");
          strengthBar.style.width = "0%";
          strengthLabel.textContent = "Strength";
        } else if (score <= 1) {
          strengthBar.setAttribute("data-strength", "weak");
          strengthLabel.textContent = "Weak";
        } else if (score === 2) {
          strengthBar.setAttribute("data-strength", "fair");
          strengthLabel.textContent = "Fair";
        } else {
          strengthBar.setAttribute("data-strength", "strong");
          strengthLabel.textContent = "Strong";
        }
      });
    }

    authCard.querySelectorAll("input").forEach(function (el) {
      el.addEventListener("input", function () {
        el.classList.remove("is-invalid");
        const err = authCard.querySelector('[data-error-for="' + el.name + '"]');
        if (err) err.textContent = "";
      });
    });

    if (forgotToggleBtn && forgotPanel) {
      forgotToggleBtn.addEventListener("click", function () {
        forgotPanel.classList.toggle("is-open");
      });
    }

    if (forgotSendBtn && forgotEmail && forgotFeedback) {
      forgotSendBtn.addEventListener("click", async function () {
        const val = forgotEmail.value.trim();
        if (!emailRegex.test(val)) {
          forgotEmail.classList.add("is-invalid");
          forgotFeedback.style.color = "#b91c1c";
          forgotFeedback.textContent = "Enter a valid email address.";
          return;
        }
        forgotEmail.classList.remove("is-invalid");
        try {
          const resp = window.TCBApi
            ? await window.TCBApi.forgotPassword(val)
            : { message: "Reset instructions prepared for " + val + "." };
          forgotFeedback.style.color = "#15803d";
          forgotFeedback.textContent = resp.message;
        } catch (err) {
          forgotFeedback.style.color = "#b91c1c";
          forgotFeedback.textContent = err.message || "Unable to send reset.";
        }
      });
    }

    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        let firstInvalid = null;
        const setErr = function (input, key, msg) {
          setFieldError(authCard, key, msg);
          if (msg && !firstInvalid && input) firstInvalid = input;
        };

        if (activeMode === "signup") {
          const fullName = nameInput ? nameInput.value.trim() : "";
          setErr(
            nameInput,
            "fullName",
            fullName.length >= 3 ? "" : "Enter your full name (min 3 characters)."
          );
        }

        const emailVal = emailInput ? emailInput.value.trim() : "";
        setErr(
          emailInput,
          "email",
          emailRegex.test(emailVal) ? "" : "Enter a valid email address."
        );

        const passVal = passInput ? passInput.value : "";
        if (activeMode === "signup") {
          const strongEnough =
            passVal.length >= 8 && /[A-Z]/.test(passVal) && /\d/.test(passVal);
          setErr(
            passInput,
            "password",
            strongEnough
              ? ""
              : "Use 8+ characters with at least 1 uppercase letter and 1 number."
          );
          const confVal = confirmInput ? confirmInput.value : "";
          setErr(
            confirmInput,
            "confirmPassword",
            confVal && confVal === passVal ? "" : "Passwords do not match."
          );
        } else {
          setErr(
            passInput,
            "password",
            passVal.length >= 6 ? "" : "Password must be at least 6 characters."
          );
        }

        if (firstInvalid) {
          if (feedbackEl) feedbackEl.textContent = "Please fix the highlighted fields.";
          firstInvalid.focus();
          return;
        }

        const sessionName =
          activeMode === "signup" && nameInput && nameInput.value.trim()
            ? nameInput.value.trim()
            : emailVal.split("@")[0];

        let sessionObj;
        try {
          if (window.TCBApi) {
            sessionObj =
              activeMode === "signup"
                ? await window.TCBApi.register({
                    name: sessionName,
                    email: emailVal,
                    password: passVal,
                    role: activeRole
                  })
                : await window.TCBApi.login({
                    email: emailVal,
                    password: passVal,
                    role: activeRole
                  });
          } else {
            sessionObj = { name: sessionName, email: emailVal, role: activeRole };
            localStorage.setItem("tcb_user_session", JSON.stringify(sessionObj));
          }
        } catch (err) {
          if (feedbackEl) feedbackEl.textContent = err.message || "Authentication failed.";
          return;
        }

        const dashUrl = window.TCBApi
          ? window.TCBApi.resolvePage("dashboard.html")
          : "dashboard.html";
        if (feedbackEl) {
          feedbackEl.innerHTML =
            activeMode === "signup"
              ? activeRole +
                " account created for <strong>" +
                sessionObj.name +
                '</strong>. <a href="' +
                dashUrl +
                '" style="color:var(--bg-oxblood);text-decoration:underline;font-weight:700;">Open Portal Dashboard &rarr;</a>'
              : "Welcome back, <strong>" +
                sessionObj.name +
                "</strong> (" +
                sessionObj.role +
                '). <a href="' +
                dashUrl +
                '" style="color:var(--bg-oxblood);text-decoration:underline;font-weight:700;">Open Portal Dashboard &rarr;</a>';
        }
        if (window.TCBToast) {
          window.TCBToast.show("Authenticated as " + sessionObj.name + ".");
        }
      });
    }

    updateSubmitLabel();
  }
})();
