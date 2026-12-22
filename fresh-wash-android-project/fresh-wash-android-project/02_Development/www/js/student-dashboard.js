const session = readStore(STORAGE_KEYS.session, null);
    if (!session || session.role !== "student") {
      window.location.href = "index.html";
    }

    function switchStudentTab(tabName) {
      document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
      const view = document.getElementById("stu-tab-" + tabName);
      if (view) view.classList.add("active");
      document.querySelectorAll(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.stuNav === tabName));
      renderStudentDashboard();
    }

    document.querySelectorAll("[data-stu-nav]").forEach((el) => {
      el.addEventListener("click", () => switchStudentTab(el.dataset.stuNav));
    });

    function calcClothesTotal() {
      const ids = ["qtyShirts", "qtyPants", "qtyTshirts", "qtyShorts", "qtyOther"];
      const sum = ids.reduce((acc, id) => {
        const n = parseInt(document.getElementById(id).value, 10);
        return acc + (Number.isFinite(n) && n > 0 ? n : 0);
      }, 0);
      document.getElementById("calcTotalClothes").textContent = sum;
      return sum;
    }

    ["qtyShirts", "qtyPants", "qtyTshirts", "qtyShorts", "qtyOther"].forEach((id) => {
      document.getElementById(id).addEventListener("input", calcClothesTotal);
    });

    function renderStudentDashboard() {
      const students = readStore(STORAGE_KEYS.students, {});
      const student = students[session.studentKey];
      if (!student) { window.location.href = "index.html"; return; }

      const records = readStore(STORAGE_KEYS.records, []);
      const staffMap = readStore(STORAGE_KEYS.staff, {});
      const myRecs = records.filter((r) => r.room === student.room && r.hostelName.toLowerCase() === student.hostelName.toLowerCase());
      const latest = myRecs[myRecs.length - 1] || null;

      let staffMobile = "Not Assigned Yet";
      for (let i = myRecs.length - 1; i >= 0; i--) {
        const r = myRecs[i];
        if (r.assignedStaffKey && staffMap[r.assignedStaffKey]) { staffMobile = staffMap[r.assignedStaffKey].mobile; break; }
        if (r.staffMobile && r.staffMobile !== "Pending") { staffMobile = r.staffMobile; break; }
      }

      document.getElementById("stuWelcomeHeading").textContent = `Welcome, ${student.name} 👋`;
      document.getElementById("stuDashRoom").textContent = student.room;
      document.getElementById("stuDashTotalClothes").textContent = latest ? latest.totalClothes : 0;
      document.getElementById("stuDashLatestId").textContent = latest ? `ID: ${latest.id}` : "ID: —";
      document.getElementById("stuDashStatus").textContent = latest ? latest.status : "No Active Laundry";
      document.getElementById("stuDashStatusSub").textContent = latest
        ? `${latest.date} • ${latest.time} • Staff: ${latest.assignedStaff}`
        : "Submit dirty clothes to start tracking";

      document.getElementById("subMetaName").textContent = student.name;
      document.getElementById("subMetaRoom").textContent = student.room;
      document.getElementById("subMetaHostel").textContent = student.hostelName;

      document.getElementById("stuProfName").textContent = student.name;
      document.getElementById("stuProfRoom").textContent = student.room;
      document.getElementById("stuProfHostel").textContent = student.hostelName;
      document.getElementById("stuProfStaffMobile").textContent = staffMobile;

      const myWrap = document.getElementById("myLaundryContainer");
      if (!latest) {
        myWrap.innerHTML = `<div class="card-panel"><h2 class="section-heading">My Laundry</h2><p class="helper-text">No active laundry yet. Submit dirty clothes first.</p></div>`;
      } else {
        const idx = STATUS_SEQUENCE.indexOf(latest.status);
        const stepsHtml = STATUS_SEQUENCE.map((st, i) => {
          const cls = i === idx ? "current" : i < idx ? "done" : "";
          const ic = i < idx ? "✓" : i === idx ? "🫧" : "•";
          return `<div class="timeline-step ${cls}"><span>${ic}</span><span>${st}</span></div>`;
        }).join("");
        const canCollect = latest.status === "Ready to Deliver" && !latest.collected;
        myWrap.innerHTML = `
          <div class="card-panel">
            <div class="record-top">
              <span class="record-id">${latest.id}</span>
              <span class="record-badge ${latest.collected ? "collected" : ""}">${latest.status}</span>
            </div>
            <div class="record-meta">
              <div><strong>Room Number:</strong> ${latest.room}</div>
              <div><strong>Total Clothes:</strong> ${latest.totalClothes}</div>
              <div><strong>Date:</strong> ${latest.date} (${latest.time})</div>
              <div><strong>Assigned Staff:</strong> ${latest.assignedStaff}</div>
              <div><strong>Staff Mobile:</strong> ${staffMobile}</div>
              ${latest.note ? `<div><strong>Staff Note:</strong> ${latest.note}</div>` : ""}
            </div>
            ${latest.photo ? `<div class="photo-preview-wrap"><img src="${latest.photo}" alt="Laundry photo" class="photo-preview" /></div>` : ""}
            <div class="timeline-list">${stepsHtml}</div>
            ${canCollect ? `<button type="button" id="confirmCollectBtn" class="btn btn-collect btn-block">✅ I Collected My Clothes</button>` : ""}
          </div>`;

        const cBtn = document.getElementById("confirmCollectBtn");
        if (cBtn) {
          cBtn.addEventListener("click", () => {
            const all = readStore(STORAGE_KEYS.records, []);
            const pos = all.findIndex((x) => x.id === latest.id);
            if (pos !== -1) {
              all[pos].status = "Collected";
              all[pos].collected = true;
              writeStore(STORAGE_KEYS.records, all);
              showToast("✅ Marked as Collected!");
              renderStudentDashboard();
            }
          });
        }
      }

      const histWrap = document.getElementById("stuHistoryContainer");
      histWrap.innerHTML = myRecs.length
        ? [...myRecs].reverse().map((r) => `
            <div class="record-card">
              <div class="record-top">
                <span class="record-id">${r.id}</span>
                <span class="record-badge ${r.collected ? "collected" : ""}">${r.status}</span>
              </div>
              <div class="record-meta">
                <div><strong>Date:</strong> ${r.date} • ${r.time}</div>
                <div><strong>Total Clothes:</strong> ${r.totalClothes}</div>
                <div><strong>Assigned Staff:</strong> ${r.assignedStaff} (${staffMobile})</div>
              </div>
            </div>`).join("")
        : `<div class="card-panel"><p class="helper-text">No laundry history yet.</p></div>`;
    }

    document.getElementById("submitLaundryForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const students = readStore(STORAGE_KEYS.students, {});
      const student = students[session.studentKey];
      const errEl = document.getElementById("submitLaundryError");
      const okEl = document.getElementById("submitLaundrySuccess");
      errEl.classList.add("hidden");
      okEl.classList.add("hidden");

      const shirts = Math.max(0, parseInt(document.getElementById("qtyShirts").value, 10) || 0);
      const pants = Math.max(0, parseInt(document.getElementById("qtyPants").value, 10) || 0);
      const tshirts = Math.max(0, parseInt(document.getElementById("qtyTshirts").value, 10) || 0);
      const shorts = Math.max(0, parseInt(document.getElementById("qtyShorts").value, 10) || 0);
      const other = Math.max(0, parseInt(document.getElementById("qtyOther").value, 10) || 0);
      const totalClothes = shirts + pants + tshirts + shorts + other;

      if (totalClothes <= 0) {
        errEl.textContent = "Please enter at least 1 cloth item.";
        errEl.classList.remove("hidden");
        return;
      }

      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const laundryId = "HLT-" + Math.floor(100000 + Math.random() * 900000);
      const staffMap = readStore(STORAGE_KEYS.staff, {});
      const firstStaffKey = Object.keys(staffMap)[0] || null;
      const firstStaff = firstStaffKey ? staffMap[firstStaffKey] : null;

      const records = readStore(STORAGE_KEYS.records, []);
      records.push({
        id: laundryId,
        studentKey: student.key,
        studentName: student.name,
        room: student.room,
        hostelName: student.hostelName,
        quantities: { shirts, pants, tshirts, shorts, other },
        totalClothes,
        date: dateStr,
        time: timeStr,
        assignedStaffKey: firstStaffKey,
        assignedStaff: firstStaff ? firstStaff.name : "Assigned on Processing",
        staffMobile: firstStaff ? firstStaff.mobile : "Pending",
        status: "Dirty",
        collected: false,
        note: "",
        photo: ""
      });
      writeStore(STORAGE_KEYS.records, records);

      ["qtyShirts", "qtyPants", "qtyTshirts", "qtyShorts", "qtyOther"].forEach((id) => { document.getElementById(id).value = ""; });
      calcClothesTotal();
      okEl.textContent = `✅ Laundry Submitted Successfully • ID: ${laundryId}`;
      okEl.classList.remove("hidden");
      showToast(`✅ Submitted (${laundryId})`);
      renderStudentDashboard();
    });

    document.getElementById("stuChangePassForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = document.getElementById("stuCurPass").value.trim().toUpperCase();
      const next = document.getElementById("stuNewPass").value.trim().toUpperCase();
      const conf = document.getElementById("stuConfirmPass").value.trim().toUpperCase();
      const fb = document.getElementById("stuPassFeedback");
      fb.className = "feedback-msg hidden";

      const students = readStore(STORAGE_KEYS.students, {});
      const student = students[session.studentKey];
      if (!cur || !next || !conf) {
        fb.textContent = "All password fields are required.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      if (cur !== student.password) {
        fb.textContent = "Current password is incorrect.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      if (next !== conf) {
        fb.textContent = "New passwords do not match.";
        fb.classList.add("error"); fb.classList.remove("hidden"); return;
      }
      student.password = next;
      students[student.key] = student;
      writeStore(STORAGE_KEYS.students, students);
      document.getElementById("stuCurPass").value = "";
      document.getElementById("stuNewPass").value = "";
      document.getElementById("stuConfirmPass").value = "";
      fb.textContent = "✅ Password updated successfully.";
      fb.classList.add("success"); fb.classList.remove("hidden");
      showToast("🔐 Password updated");
    });

    renderStudentDashboard();
