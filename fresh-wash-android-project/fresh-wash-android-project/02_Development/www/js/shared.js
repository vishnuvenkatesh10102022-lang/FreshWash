const STORAGE_KEYS = {
  students: "hlt_students_v1",
  staff: "hlt_staff_v1",
  admins: "hlt_admins_v1",
  records: "hlt_records_v1",
  session: "hlt_session_v1"
};

const STATUS_SEQUENCE = [
  "Dirty",
  "Washing",
  "Drying",
  "Ironing",
  "Ready to Deliver",
  "Collected"
];

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

function attachUppercasePasswordListeners() {
  document.querySelectorAll(".uppercase-pass").forEach((input) => {
    input.addEventListener("input", () => {
      const s = input.selectionStart;
      const e = input.selectionEnd;
      const u = input.value.toUpperCase();
      if (input.value !== u) {
        input.value = u;
        input.setSelectionRange(s, e);
      }
    });
  });
}

function attachMobileListeners() {
  document.querySelectorAll('input[type="tel"][inputmode="numeric"]').forEach((input) => {
    input.addEventListener("input", () => {
      const digits = input.value.replace(/\D/g, "").slice(0, 10);
      if (input.value !== digits) input.value = digits;
    });
  });
}

function isValidMobile(val) {
  return /^\d{10}$/.test(val);
}

function runLoadingSequence(steps, onComplete) {
  const overlay = document.getElementById("loadingOverlay");
  const stepText = document.getElementById("loadingStepText");
  const bar = document.getElementById("loadingProgressBar");
  if (!overlay) {
    if (onComplete) onComplete();
    return;
  }
  overlay.classList.remove("hidden");
  let idx = 0;
  function next() {
    if (idx >= steps.length) {
      overlay.classList.add("hidden");
      if (onComplete) onComplete();
      return;
    }
    stepText.textContent = steps[idx];
    bar.style.width = Math.round(((idx + 1) / steps.length) * 100) + "%";
    idx++;
    setTimeout(next, 420);
  }
  next();
}

function logoutToHome() {
  localStorage.removeItem(STORAGE_KEYS.session);
  window.location.href = "index.html";
}

document.addEventListener("DOMContentLoaded", () => {
  attachUppercasePasswordListeners();
  attachMobileListeners();
  document.querySelectorAll(".logout-btn").forEach((btn) => {
    btn.addEventListener("click", logoutToHome);
  });
});
