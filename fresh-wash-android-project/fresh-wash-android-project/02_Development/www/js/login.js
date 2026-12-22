// Unified Role Transition & Login Handler (Student / Staff / Admin)

function switchLoginRole(role) {
  const switcher = document.getElementById("roleSwitcher");
  if (!switcher) return;
  switcher.dataset.activeRole = role;

  document.querySelectorAll(".role-switch-btn").forEach((btn) => {
    const isActive = btn.dataset.role === role;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", isActive ? "true" : "false");
  });

  document.querySelectorAll(".login-role-panel").forEach((panel) => {
    panel.classList.remove("active");
  });
  const activePanel = document.getElementById("panel-" + role);
  if (activePanel) {
    // Force reflow so transition animation replays smoothly every switch
    void activePanel.offsetWidth;
    activePanel.classList.add("active");
  }
}

document.querySelectorAll(".role-switch-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchLoginRole(btn.dataset.role));
});

// Digits-only room input
const stuRoomInput = document.getElementById("stuRoom");
if (stuRoomInput) {
  stuRoomInput.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
  });
}

// STUDENT LOGIN
document.getElementById("studentLoginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const hostelName = document.getElementById("stuHostelName").value.trim();
  const name = document.getElementById("stuName").value.trim();
  const room = document.getElementById("stuRoom").value.trim();
  const password = document.getElementById("stuPassword").value.trim().toUpperCase();
  const errEl = document.getElementById("studentLoginError");
  errEl.classList.add("hidden");

  if (!hostelName || !name || !room || !password) {
    errEl.textContent = "Please fill Hostel Name, Student Name, Room Number, and Password.";
    errEl.classList.remove("hidden");
    return;
  }
  if (!/^\d+$/.test(room)) {
    errEl.textContent = "Room Number must contain digits only.";
    errEl.classList.remove("hidden");
    return;
  }

  const students = readStore(STORAGE_KEYS.students, {});
  const key = `${hostelName.toLowerCase()}__${room}`;
  const defaultPass = (hostelName.replace(/[^a-zA-Z0-9]/g, "") + room).toUpperCase();

  let student = students[key];
  if (!student) {
    student = { key, name, room, hostelName, password: defaultPass };
  } else {
    student.name = name;
    student.hostelName = hostelName;
  }
  students[key] = student;
  writeStore(STORAGE_KEYS.students, students);

  if (password !== student.password) {
    errEl.textContent = "Invalid password. Use your saved password or default (HOSTELNAME + ROOM).";
    errEl.classList.remove("hidden");
    return;
  }

  writeStore(STORAGE_KEYS.session, { role: "student", studentKey: key });
  runLoadingSequence(
    ["Verifying student details...", "Loading your laundry profile...", "Preparing dashboard...", "Student Login Successful"],
    () => { window.location.href = "student-dashboard.html"; }
  );
});

// STAFF LOGIN
document.getElementById("staffLoginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("staffName").value.trim();
  const mobile = document.getElementById("staffMobile").value.trim();
  const password = document.getElementById("staffPassword").value.trim().toUpperCase();
  const errEl = document.getElementById("staffLoginError");
  errEl.classList.add("hidden");

  if (!name || !mobile || !password) {
    errEl.textContent = "Please fill Staff Name, 10-digit Mobile Number, and Password.";
    errEl.classList.remove("hidden");
    return;
  }
  if (!isValidMobile(mobile)) {
    errEl.textContent = "Mobile Number must be exactly 10 digits (0-9).";
    errEl.classList.remove("hidden");
    return;
  }

  const staffMap = readStore(STORAGE_KEYS.staff, {});
  const staffKey = `staff_${mobile}`;
  let member = staffMap[staffKey];
  if (!member) {
    member = { key: staffKey, name, mobile, password: "STAFF123" };
  } else {
    member.name = name;
  }
  staffMap[staffKey] = member;
  writeStore(STORAGE_KEYS.staff, staffMap);

  if (password !== member.password) {
    errEl.textContent = "Incorrect staff password. Default password is STAFF123.";
    errEl.classList.remove("hidden");
    return;
  }

  writeStore(STORAGE_KEYS.session, { role: "staff", staffKey });
  runLoadingSequence(
    ["Verifying staff access...", "Loading laundry requests...", "Preparing staff dashboard...", "Staff Login Successful"],
    () => { window.location.href = "staff-dashboard.html"; }
  );
});

// ADMIN LOGIN
document.getElementById("adminLoginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("adminName").value.trim();
  const mobile = document.getElementById("adminMobile").value.trim();
  const password = document.getElementById("adminPassword").value.trim().toUpperCase();
  const errEl = document.getElementById("adminLoginError");
  errEl.classList.add("hidden");

  if (!name || !mobile || !password) {
    errEl.textContent = "Please fill Admin Name, 10-digit Mobile Number, and Password.";
    errEl.classList.remove("hidden");
    return;
  }
  if (!isValidMobile(mobile)) {
    errEl.textContent = "Mobile Number must be exactly 10 digits (0-9).";
    errEl.classList.remove("hidden");
    return;
  }

  const admins = readStore(STORAGE_KEYS.admins, {});
  const adminKey = `admin_${mobile}`;
  let admin = admins[adminKey];
  if (!admin) {
    admin = { key: adminKey, name, mobile, password: "ADMIN123" };
  } else {
    admin.name = name;
  }
  admins[adminKey] = admin;
  writeStore(STORAGE_KEYS.admins, admins);

  if (password !== admin.password) {
    errEl.textContent = "Incorrect admin password. Default password is ADMIN123.";
    errEl.classList.remove("hidden");
    return;
  }

  writeStore(STORAGE_KEYS.session, { role: "admin", adminKey });
  runLoadingSequence(
    ["Verifying administration access...", "Loading laundry statistics...", "Preparing monitoring dashboard...", "Administration Login Successful"],
    () => { window.location.href = "admin-dashboard.html"; }
  );
});
