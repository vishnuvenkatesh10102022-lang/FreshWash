const session = readStore(STORAGE_KEYS.session, null);
    if (!session || session.role !== "staff") {
      window.location.href = "index.html";
    }

    let pendingPhotoDataUrl = "";

    function switchStaffTab(tab) {
      document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
      const view = document.getElementById("staff-tab-" + tab);
      if (view) view.classList.add("active");
      document.querySelectorAll(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.staffNav === tab));
      renderStaffDashboard();
    }

    document.querySelectorAll("[data-staff-nav]").forEach((el) => {
      el.addEventListener("click", () => switchStaffTab(el.dataset.staffNav));
    });

    document.getElementById("staffPhotoInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      const wrap = document.getElementById("staffPhotoPreviewWrap");
      const img = document.getElementById("staffPhotoPreview");
      pendingPhotoDataUrl = "";
      if (!file) { wrap.classList.add("hidden"); return; }
      const reader = new FileReader();
      reader.onload = () => {
        pendingPhotoDataUrl = reader.result;
        img.src = pendingPhotoDataUrl;
        wrap.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });

    function renderStaffDashboard() {
      const staffMap = readStore(STORAGE_KEYS.staff, {});
      const member = staffMap[session.staffKey];
      if (!member) { window.location.href = "index.html"; return; }

      const records = readStore(STORAGE_KEYS.records, []);
      document.getElementById("staffWelcomeHeading").textContent = `Welcome, ${member.name} 👋`;
      document.getElementById("staffDashMobile").textContent = member.mobile;
      document.getElementById("staffProfName").textContent = member.name;
      document.getElementById("staffProfMobile").value = member.mobile;

      document.getElementById("staffStatDirty").textContent = records.filter((r) => r.status === "Dirty" || r.status === "Dirty Clothes Submitted").length;
      document.getElementById("staffStatWashing").textContent = records.filter((r) => r.status === "Washing").length;
      document.getElementById("staffStatDrying").textContent = records.filter((r) => r.status === "Drying").length;
      document.getElementById("staffStatIroning").textContent = records.filter((r) => r.status === "Ironing").length;
      document.getElementById("staffStatReady").textContent = records.filter((r) => r.status === "Ready to Deliver").length;

      const active = records.filter((r) => r.status !== "Collected");
      document.getElementById("staffRequestsList").innerHTML = active.length
        ? [...active].reverse().map((r) => `
            <div class="record-card">
              <div class="record-top"><span class="record-id">${r.id}</span><span class="record-badge">${r.status}</span></div>
              <div class="record-meta">
                <div><strong>Student:</strong> ${r.studentName}</div>
                <div><strong>Room Number:</strong> ${r.room}</div>
                <div><strong>Total Clothes:</strong> ${r.totalClothes}</div>
                <div><strong>Date:</strong> ${r.date}</div>
              </div>
            </div>`).join("")
        : `<div class="card-panel"><p class="helper-text">No active laundry requests right now.</p></div>`;

      const select = document.getElementById("staffSelectRecord");
      const summary = document.getElementById("staffSelectedSummary");
      if (!active.length) {
        select.innerHTML = `<option value="">No active records to update</option>`;
        summary.textContent = "All submitted laundry records have been collected.";
      } else {
        const prev = select.value;
        select.innerHTML = active.map((r) => `<option value="${r.id}">${r.id} — Room ${r.room} (${r.studentName}) [${r.status}]</option>`).join("");
        if (prev && active.some((r) => r.id === prev)) select.value = prev;
        const updateSummary = () => {
          const rec = active.find((r) => r.id === select.value) || active[0];
          summary.innerHTML = `
            <div><strong>Laundry ID:</strong> ${rec.id}</div>
            <div><strong>Student:</strong> ${rec.studentName} (Room ${rec.room})</div>
            <div><strong>Total Clothes:</strong> ${rec.totalClothes}</div>
            <div><strong>Current Status:</strong> ${rec.status}</div>`;
        };
        select.onchange = updateSummary;
        updateSummary();
      }

      document.getElementById("staffHistoryList").innerHTML = records.length
        ? [...records].reverse().map((r) => `
            <div class="record-card">
              <div class="record-top"><span class="record-id">${r.id}</span><span class="record-badge ${r.collected ? "collected" : ""}">${r.status}</span></div>
              <div class="record-meta">
                <div><strong>Student:</strong> ${r.studentName} • Room ${r.room}</div>
                <div><strong>Total Clothes:</strong> ${r.totalClothes} • <strong>Date:</strong> ${r.date}</div>
                ${r.note ? `<div><strong>Note:</strong> ${r.note}</div>` : ""}
              </div>
            </div>`).join("")
        : `<div class="card-panel"><p class="helper-text">No laundry history recorded yet.</p></div>`;
    }

    document.querySelectorAll("[data-target-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetStatus = btn.dataset.targetStatus;
        const recordId = document.getElementById("staffSelectRecord").value;
        const note = document.getElementById("staffNoteInput").value.trim();
        const fb = document.getElementById("staffStatusFeedback");
        fb.className = "feedback-msg hidden";

        const staffMap = readStore(STORAGE_KEYS.staff, {});
        const member = staffMap[session.staffKey];
        if (!member || !recordId) return;

        const records = readStore(STORAGE_KEYS.records, []);
        const idx = records.findIndex((r) => r.id === recordId);
        if (idx === -1) return;

        records[idx].status = targetStatus;
        records[idx].assignedStaffKey = member.key;
        records[idx].assignedStaff = member.name;
        records[idx].staffMobile = member.mobile;
        if (note) records[idx].note = note;
        if (pendingPhotoDataUrl) records[idx].photo = pendingPhotoDataUrl;
        writeStore(STORAGE_KEYS.records, records);

        document.getElementById("staffNoteInput").value = "";
        document.getElementById("staffPhotoInput").value = "";
        document.getElementById("staffPhotoPreviewWrap").classList.add("hidden");
        pendingPhotoDataUrl = "";

        fb.textContent = `✅ Updated ${recordId} to "${targetStatus}".`;
        fb.classList.add("success"); fb.classList.remove("hidden");
        showToast(`Status → ${targetStatus}`);
        renderStaffDashboard();
      });
    });

    document.getElementById("staffMobileForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const mobile = document.getElementById("staffProfMobile").value.trim();
      const fb = document.getElementById("staffMobileFeedback");
      fb.className = "feedback-msg hidden";

      if (!isValidMobile(mobile)) {
        fb.textContent = "Mobile Number must be exactly 10 digits (0-9).";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }

      const staffMap = readStore(STORAGE_KEYS.staff, {});
      const member = staffMap[session.staffKey];
      member.mobile = mobile;
      staffMap[member.key] = member;
      writeStore(STORAGE_KEYS.staff, staffMap);

      const records = readStore(STORAGE_KEYS.records, []);
      records.forEach((r) => { if (r.assignedStaffKey === member.key) r.staffMobile = mobile; });
      writeStore(STORAGE_KEYS.records, records);

      document.getElementById("staffDashMobile").textContent = mobile;
      fb.textContent = "✅ Mobile number updated and synced to assigned students.";
      fb.classList.add("success"); fb.classList.remove("hidden");
      showToast("📱 Staff number updated");
    });

    document.getElementById("staffChangePassForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = document.getElementById("staffCurPass").value.trim().toUpperCase();
      const next = document.getElementById("staffNewPass").value.trim().toUpperCase();
      const conf = document.getElementById("staffConfirmPass").value.trim().toUpperCase();
      const fb = document.getElementById("staffPassFeedback");
      fb.className = "feedback-msg hidden";

      const staffMap = readStore(STORAGE_KEYS.staff, {});
      const member = staffMap[session.staffKey];
      if (!cur || !next || !conf) {
        fb.textContent = "All password fields are required.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      if (cur !== member.password) {
        fb.textContent = "Current password is incorrect.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      if (next !== conf) {
        fb.textContent = "New passwords do not match.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      member.password = next;
      staffMap[member.key] = member;
      writeStore(STORAGE_KEYS.staff, staffMap);
      document.getElementById("staffCurPass").value = "";
      document.getElementById("staffNewPass").value = "";
      document.getElementById("staffConfirmPass").value = "";
      fb.textContent = `✅ Password changed for ${member.name}.`;
      fb.classList.add("success"); fb.classList.remove("hidden");
      showToast("🔐 Staff password updated");
    });

    renderStaffDashboard();
