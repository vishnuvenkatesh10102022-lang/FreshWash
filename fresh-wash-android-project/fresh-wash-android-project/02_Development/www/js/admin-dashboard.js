const session = readStore(STORAGE_KEYS.session, null);
    if (!session || session.role !== "admin") {
      window.location.href = "index.html";
    }

    function switchAdminTab(tab) {
      document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
      const view = document.getElementById("admin-tab-" + tab);
      if (view) view.classList.add("active");
      document.querySelectorAll(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.adminNav === tab));
      renderAdminDashboard();
    }

    document.querySelectorAll("[data-admin-nav]").forEach((el) => {
      el.addEventListener("click", () => switchAdminTab(el.dataset.adminNav));
    });

    function renderAdminSearch(records, staffMap) {
      const q = (document.getElementById("adminSearchInput").value || "").trim().toLowerCase();
      const wrap = document.getElementById("adminSearchResults");
      const filtered = records.filter((r) => !q || r.studentName.toLowerCase().includes(q) || String(r.room).includes(q) || r.id.toLowerCase().includes(q) || r.date.includes(q));
      if (!filtered.length) {
        wrap.innerHTML = `<div class="card-panel"><p class="helper-text">No matching laundry records found.</p></div>`;
        return;
      }
      wrap.innerHTML = [...filtered].reverse().map((r) => {
        const staffMob = (r.assignedStaffKey && staffMap[r.assignedStaffKey]) ? staffMap[r.assignedStaffKey].mobile : (r.staffMobile || "Pending");
        return `
          <div class="record-card">
            <div class="record-top"><span class="record-id">${r.id}</span><span class="record-badge ${r.collected ? "collected" : ""}">${r.status}</span></div>
            <div class="record-meta">
              <div><strong>Student Name:</strong> ${r.studentName}</div>
              <div><strong>Room Number:</strong> ${r.room}</div>
              <div><strong>Total Clothes:</strong> ${r.totalClothes}</div>
              <div><strong>Date:</strong> ${r.date}</div>
              <div><strong>Collected:</strong> ${r.collected ? "Yes" : "No"}</div>
              <div><strong>Assigned Staff:</strong> ${r.assignedStaff}</div>
              <div><strong>Staff Mobile:</strong> ${staffMob}</div>
            </div>
          </div>`;
      }).join("");
    }

    function renderAdminReports(records, students) {
      const monthSelect = document.getElementById("adminMonthSelect");
      const months = Array.from(new Set(records.map((r) => (r.date || "").slice(0, 7)).filter(Boolean))).sort().reverse();
      const curM = new Date().toISOString().slice(0, 7);
      if (!months.includes(curM)) months.unshift(curM);
      const prev = monthSelect.value;
      monthSelect.innerHTML = `<option value="ALL">All Months</option>` + months.map((m) => `<option value="${m}">${m}</option>`).join("");
      if (prev && Array.from(monthSelect.options).some((o) => o.value === prev)) monthSelect.value = prev;

      const chosen = monthSelect.value || "ALL";
      const subset = chosen === "ALL" ? records : records.filter((r) => (r.date || "").startsWith(chosen));
      const completed = subset.filter((r) => r.status === "Collected" || r.collected).length;
      const activeKeys = new Set(subset.map((r) => r.studentKey || `${r.hostelName}__${r.room}`));

      document.getElementById("repRequests").textContent = subset.length;
      document.getElementById("repClothes").textContent = subset.reduce((s, r) => s + (r.totalClothes || 0), 0);
      document.getElementById("repCompleted").textContent = completed;
      document.getElementById("repPending").textContent = subset.length - completed;
      document.getElementById("repStudents").textContent = activeKeys.size || students.length;

      const roomMap = {};
      subset.forEach((r) => { roomMap[r.room] = (roomMap[r.room] || 0) + (r.totalClothes || 0); });
      const roomEntries = Object.entries(roomMap).sort((a, b) => b[1] - a[1]);
      const maxRoom = roomEntries.length ? roomEntries[0][1] : 1;
      document.getElementById("roomUsageChart").innerHTML = roomEntries.length
        ? roomEntries.map(([room, count]) => `<div><div class="bar-row-label"><span>Room ${room}</span><span>${count} clothes</span></div><div class="bar-track"><div class="bar-fill" style="width:${Math.max(8, Math.round((count / maxRoom) * 100))}%"></div></div></div>`).join("")
        : `<p class="helper-text">No room usage data for this selection.</p>`;

      const stuMap = {};
      subset.forEach((r) => {
        const k = `${r.studentName} (Room ${r.room})`;
        if (!stuMap[k]) stuMap[k] = { count: 0, clothes: 0 };
        stuMap[k].count += 1;
        stuMap[k].clothes += r.totalClothes || 0;
      });
      const stuEntries = Object.entries(stuMap);
      document.getElementById("studentWiseList").innerHTML = stuEntries.length
        ? stuEntries.map(([label, info]) => `<div class="profile-row"><span>${label}</span><strong>${info.count} req • ${info.clothes} clothes</strong></div>`).join("")
        : `<p class="helper-text">No student records for this selection.</p>`;
    }

    function renderAdminDashboard() {
      const admins = readStore(STORAGE_KEYS.admins, {});
      const admin = admins[session.adminKey];
      if (!admin) { window.location.href = "index.html"; return; }

      const records = readStore(STORAGE_KEYS.records, []);
      const students = Object.values(readStore(STORAGE_KEYS.students, {}));
      const staffMap = readStore(STORAGE_KEYS.staff, {});

      document.getElementById("adminWelcomeHeading").textContent = `Welcome, ${admin.name} 👋`;
      document.getElementById("admProfName").textContent = admin.name;
      document.getElementById("admProfMobile").textContent = admin.mobile;

      document.getElementById("admStatTotalReq").textContent = records.length;
      document.getElementById("admStatTotalClothes").textContent = records.reduce((s, r) => s + (r.totalClothes || 0), 0);
      document.getElementById("admStatDirty").textContent = records.filter((r) => r.status === "Dirty" || r.status === "Dirty Clothes Submitted").length;
      document.getElementById("admStatWashing").textContent = records.filter((r) => r.status === "Washing").length;
      document.getElementById("admStatDrying").textContent = records.filter((r) => r.status === "Drying").length;
      document.getElementById("admStatIroning").textContent = records.filter((r) => r.status === "Ironing").length;
      document.getElementById("admStatReady").textContent = records.filter((r) => r.status === "Ready to Deliver").length;
      document.getElementById("admStatCollected").textContent = records.filter((r) => r.status === "Collected" || r.collected).length;
      document.getElementById("admStatStudents").textContent = students.length;

      renderAdminSearch(records, staffMap);
      renderAdminReports(records, students);
    }

    document.getElementById("adminSearchInput").addEventListener("input", () => {
      renderAdminSearch(readStore(STORAGE_KEYS.records, []), readStore(STORAGE_KEYS.staff, {}));
    });

    document.getElementById("adminMonthSelect").addEventListener("change", () => {
      renderAdminReports(readStore(STORAGE_KEYS.records, []), Object.values(readStore(STORAGE_KEYS.students, {})));
    });

    document.getElementById("adminChangePassForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = document.getElementById("adminCurPass").value.trim().toUpperCase();
      const next = document.getElementById("adminNewPass").value.trim().toUpperCase();
      const conf = document.getElementById("adminConfirmPass").value.trim().toUpperCase();
      const fb = document.getElementById("adminPassFeedback");
      fb.className = "feedback-msg hidden";

      const admins = readStore(STORAGE_KEYS.admins, {});
      const admin = admins[session.adminKey];
      if (!cur || !next || !conf) {
        fb.textContent = "All password fields are required.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      if (cur !== admin.password) {
        fb.textContent = "Current password is incorrect.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      if (next !== conf) {
        fb.textContent = "New passwords do not match.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      admin.password = next;
      admins[admin.key] = admin;
      writeStore(STORAGE_KEYS.admins, admins);
      document.getElementById("adminCurPass").value = "";
      document.getElementById("adminNewPass").value = "";
      document.getElementById("adminConfirmPass").value = "";
      fb.textContent = "✅ Admin password updated successfully.";
      fb.classList.add("success"); fb.classList.remove("hidden");
      showToast("🔐 Admin password updated");
    });

    const confirmModal = document.getElementById("confirmModal");
    document.getElementById("openResetModalBtn").addEventListener("click", () => confirmModal.classList.remove("hidden"));
    document.getElementById("cancelResetBtn").addEventListener("click", () => confirmModal.classList.add("hidden"));
    document.getElementById("confirmResetBtn").addEventListener("click", () => {
      Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
      confirmModal.classList.add("hidden");
      showToast("✅ Stored data has been reset successfully.");
      setTimeout(() => { window.location.href = "index.html"; }, 700);
    });

    renderAdminDashboard();
