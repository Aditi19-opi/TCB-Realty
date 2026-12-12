// Custom Dropdown Functionality
document.addEventListener("DOMContentLoaded", function () {
  const dropdowns = document.querySelectorAll(".custom-dropdown");

  dropdowns.forEach((dropdown) => {
    const trigger = dropdown.querySelector(".dropdown-trigger");
    const options = dropdown.querySelectorAll(".dropdown-option");
    const hiddenInput = dropdown.querySelector('input[type="hidden"]');
    const displayText = dropdown.querySelector(".dropdown-text");

    if (!trigger || !hiddenInput || !displayText || options.length === 0) {
      return;
    }

    trigger.setAttribute("role", "button");
    trigger.setAttribute("tabindex", "0");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");

    const closeDropdown = () => {
      dropdown.classList.remove("active");
      trigger.setAttribute("aria-expanded", "false");
    };

    const toggleDropdown = (e) => {
      e.stopPropagation();

      dropdowns.forEach((otherDropdown) => {
        if (otherDropdown !== dropdown) {
          otherDropdown.classList.remove("active");
          const otherTrigger = otherDropdown.querySelector(".dropdown-trigger");
          if (otherTrigger) {
            otherTrigger.setAttribute("aria-expanded", "false");
          }
        }
      });

      const isActive = dropdown.classList.toggle("active");
      trigger.setAttribute("aria-expanded", String(isActive));
    };

    const selectOption = (option) => {
      const value = option.getAttribute("data-value");
      const text = option.textContent.trim();

      hiddenInput.value = value;
      displayText.textContent = text;

      options.forEach((opt) => {
        opt.classList.remove("selected");
        opt.setAttribute("aria-selected", "false");
      });
      option.classList.add("selected");
      option.setAttribute("aria-selected", "true");

      closeDropdown();

      const event = new Event("change", { bubbles: true });
      hiddenInput.dispatchEvent(event);
    };

    trigger.addEventListener("click", toggleDropdown);

    trigger.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleDropdown(e);
      } else if (e.key === "Escape") {
        closeDropdown();
      }
    });

    options.forEach((option) => {
      option.setAttribute("role", "option");
      option.setAttribute("tabindex", "0");
      option.addEventListener("click", function (e) {
        e.stopPropagation();
        selectOption(this);
      });
      option.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectOption(this);
        } else if (e.key === "Escape") {
          closeDropdown();
          trigger.focus();
        }
      });
    });

    options[0].classList.add("selected");
    options[0].setAttribute("aria-selected", "true");
  });

  document.addEventListener("click", function () {
    dropdowns.forEach((dropdown) => {
      dropdown.classList.remove("active");
      const trigger = dropdown.querySelector(".dropdown-trigger");
      if (trigger) {
        trigger.setAttribute("aria-expanded", "false");
      }
    });
  });
});
