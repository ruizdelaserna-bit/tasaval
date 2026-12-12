const sections = ["datos", "descripcion", "comparables", "valoracion", "documentacion"];
const draftKey = "tasaval-draft-v1";
let currentSection = 0;

const stepButtons = [...document.querySelectorAll(".step")];
const sectionElements = [...document.querySelectorAll(".form-section")];

function showSection(index) {
  currentSection = Math.max(0, Math.min(index, sections.length - 1));
  sectionElements.forEach((section, i) => section.classList.toggle("active-section", i === currentSection));
  stepButtons.forEach((step, i) => step.classList.toggle("active", i === currentSection));
  const percent = (currentSection + 1) * 20;
  document.getElementById("progressValue").textContent = `${percent}%`;
  document.getElementById("progressBar").style.width = `${percent}%`;
  document.getElementById("backButton").disabled = currentSection === 0;
  document.getElementById("nextButton").textContent = currentSection === sections.length - 1 ? "Finalizar informe ✓" : "Guardar y continuar →";
}

stepButtons.forEach((button, i) => button.addEventListener("click", () => showSection(i)));
document.getElementById("nextButton").addEventListener("click", () => {
  if (currentSection < sections.length - 1) showSection(currentSection + 1);
  else showToast("Informe completado");
});
document.getElementById("backButton").addEventListener("click", () => showSection(currentSection - 1));

function calculateValue() {
  const unit = Number(document.getElementById("unitPrice").value) || 0;
  const area = Number(document.getElementById("valuationArea").value) || 0;
  const adjustment = Number(document.getElementById("adjustments").value) || 0;
  const total = unit * area + adjustment;
  document.getElementById("marketValue").value = `${total.toLocaleString("es-ES", { maximumFractionDigits: 0 })} €`;
}
["unitPrice", "valuationArea", "adjustments"].forEach(id => {
  document.getElementById(id).addEventListener("input", calculateValue);
});

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function saveDraft(showConfirmation = false) {
  const values = {};
  document.querySelectorAll("#reportForm input:not([type=file]), #reportForm select, #reportForm textarea").forEach(field => {
    if (field.id) values[field.id] = field.value;
  });
  values.comparables = [...document.querySelectorAll("#comparablesTable tbody tr")].map(row =>
    [...row.cells].map(cell => cell.textContent)
  );
  try {
    localStorage.setItem(draftKey, JSON.stringify(values));
    if (showConfirmation) showToast("Informe guardado en este navegador");
  } catch (error) {
    showToast("No se pudo guardar el informe en este navegador");
  }
}

function restoreDraft() {
  const saved = localStorage.getItem(draftKey);
  if (!saved) return;
  try {
    const values = JSON.parse(saved);
    Object.entries(values).forEach(([id, value]) => {
      const field = document.getElementById(id);
      if (field && typeof value === "string") field.value = value;
    });
    if (Array.isArray(values.comparables)) {
      const body = document.querySelector("#comparablesTable tbody");
      body.replaceChildren(...values.comparables.map(values => {
        const row = document.createElement("tr");
        values.forEach(value => {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.appendChild(cell);
        });
        return row;
      }));
    }
  } catch (error) {
    localStorage.removeItem(draftKey);
    showToast("No se pudo restaurar el borrador guardado");
  }
}

document.getElementById("saveButton").addEventListener("click", () => saveDraft(true));
document.getElementById("reportForm").addEventListener("input", () => {
  calculateValue();
  saveDraft();
});
document.getElementById("reportForm").addEventListener("change", () => saveDraft());

document.getElementById("addComparable").addEventListener("click", () => {
  const table = document.getElementById("comparablesTable").querySelector("tbody");
  const row = table.insertRow();
  ["Nueva dirección", "0 m²", "0 €", "0", "0%"].forEach(value => {
    const cell = row.insertCell();
    cell.textContent = value;
  });
  saveDraft();
});

document.getElementById("fileInput").addEventListener("change", event => {
  const list = document.getElementById("fileList");
  [...event.target.files].forEach(file => {
    const item = document.createElement("div");
    item.className = "file-item";
    item.textContent = `◫  ${file.name} · ${(file.size / 1024).toFixed(0)} KB`;
    list.appendChild(item);
  });
});

document.getElementById("newReport").addEventListener("click", () => {
  document.getElementById("reportForm").reset();
  localStorage.removeItem(draftKey);
  document.querySelector("#comparablesTable tbody").innerHTML = `
    <tr><td>Castelló 128</td><td>112 m²</td><td>1.120.000 €</td><td>10.000</td><td>-2%</td></tr>
    <tr><td>Goya 86</td><td>105 m²</td><td>1.050.000 €</td><td>10.000</td><td>+1%</td></tr>
    <tr><td>Núñez de Balboa 74</td><td>120 m²</td><td>1.248.000 €</td><td>10.400</td><td>-1%</td></tr>`;
  document.getElementById("fileList").replaceChildren();
  showSection(0);
  calculateValue();
  showToast("Nuevo borrador creado");
});

function buildPreview() {
  const value = document.getElementById("marketValue").value;
  const address = document.getElementById("address").value;
  const type = document.getElementById("propertyType").value;
  const area = document.getElementById("builtArea").value;
  const useful = document.getElementById("usefulArea").value;
  document.getElementById("reportPreview").innerHTML = `
    <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1f5745;padding-bottom:18px">
      <div><strong style="font-size:22px;color:#1f5745">TASAVAL</strong><div style="font-size:10px;margin-top:4px;color:#68736e">SERVICIOS DE VALORACIÓN INMOBILIARIA</div></div>
      <div style="text-align:right;font-size:10px;color:#68736e">Informe <strong style="color:#19231f">${escapeHtml(document.getElementById("reference").value)}</strong></div>
    </div>
    <h1 style="font-size:26px;margin:38px 0 8px">Informe de valoración</h1>
    <p style="color:#68736e;font-size:12px;margin:0 0 32px">${escapeHtml(address)}</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1px;background:#dde5e1;border:1px solid #dde5e1;margin-bottom:28px">
      ${previewRow("Tipo de inmueble", type)}${previewRow("Superficie construida", `${area} m²`)}
      ${previewRow("Superficie útil", `${useful} m²`)}${previewRow("Estado", document.getElementById("condition").value)}
      ${previewRow("Finalidad", document.getElementById("purpose").value)}${previewRow("Fecha", document.getElementById("valuationDate").value)}
    </div>
    <h2 style="font-size:14px;border-bottom:1px solid #dde5e1;padding-bottom:8px">Descripción</h2>
    <p style="font-size:11px;line-height:1.7;color:#45524d">${escapeHtml(document.getElementById("description").value)}</p>
    <h2 style="font-size:14px;border-bottom:1px solid #dde5e1;padding-bottom:8px;margin-top:24px">Conclusión</h2>
    <p style="font-size:11px;line-height:1.7;color:#45524d">${escapeHtml(document.getElementById("conclusion").value)}</p>
    <div style="margin-top:36px;background:#edf3ef;padding:20px;border-left:4px solid #1f5745">
      <div style="font-size:10px;text-transform:uppercase;color:#68736e">Valor de mercado estimado</div>
      <div style="font-size:30px;font-weight:800;color:#1f5745;margin-top:6px">${escapeHtml(value)}</div>
    </div>
    <div style="margin-top:48px;border-top:1px solid #dde5e1;padding-top:12px;display:flex;justify-content:space-between;font-size:9px;color:#87918d">
      <span>Documento generado con Tasaval</span><span>Página 1 de 1</span>
    </div>
  `;
}

function previewRow(label, value) {
  return `<div style="background:white;padding:12px"><span style="display:block;font-size:9px;color:#87918d;margin-bottom:4px">${escapeHtml(label)}</span><strong style="font-size:11px">${escapeHtml(value)}</strong></div>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

document.getElementById("previewButton").addEventListener("click", () => {
  buildPreview();
  document.getElementById("previewOverlay").classList.add("open");
  document.getElementById("previewOverlay").setAttribute("aria-hidden", "false");
});
document.getElementById("closePreview").addEventListener("click", () => {
  document.getElementById("previewOverlay").classList.remove("open");
  document.getElementById("previewOverlay").setAttribute("aria-hidden", "true");
});
document.getElementById("pdfButton").addEventListener("click", () => {
  buildPreview();
  document.getElementById("previewOverlay").classList.add("open");
  setTimeout(() => window.print(), 100);
});

restoreDraft();
showSection(0);
calculateValue();
