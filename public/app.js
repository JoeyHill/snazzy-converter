const inputEl = document.getElementById("input");
const outputEl = document.getElementById("output");
const convertBtn = document.getElementById("convert");
const copyBtn = document.getElementById("copy");
const statusEl = document.getElementById("status");
const warningsEl = document.getElementById("warnings");

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = type ? `status ${type}` : "status";
}

function showWarnings(warnings) {
  if (!warnings?.length) {
    warningsEl.classList.add("hidden");
    warningsEl.innerHTML = "";
    return;
  }

  warningsEl.classList.remove("hidden");
  warningsEl.innerHTML = `<strong>Warnings</strong><ul>${warnings
    .map((w) => `<li>${escapeHtml(w)}</li>`)
    .join("")}</ul>`;
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function convert() {
  const raw = inputEl.value.trim();
  if (!raw) {
    setStatus("Paste Snazzy Maps JSON first.", "error");
    return;
  }

  convertBtn.disabled = true;
  setStatus("Converting…");
  showWarnings([]);
  outputEl.value = "";
  copyBtn.disabled = true;

  try {
    JSON.parse(raw);
  } catch {
    setStatus("Input is not valid JSON.", "error");
    convertBtn.disabled = false;
    return;
  }

  try {
    const response = await fetch("/api/convert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: raw }),
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
      const errors = data.errors ?? ["Conversion failed."];
      setStatus(errors[0], "error");
      showWarnings(data.warnings ?? []);
      return;
    }

    outputEl.value = JSON.stringify(data.stylesheet, null, 2);
    copyBtn.disabled = false;
    showWarnings(data.warnings ?? []);
    setStatus("Done.", "success");
  } catch {
    setStatus("Could not reach the server.", "error");
  } finally {
    convertBtn.disabled = false;
  }
}

async function copyOutput() {
  const text = outputEl.value;
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    setStatus("Copied to clipboard.", "success");
  } catch {
    outputEl.select();
    document.execCommand("copy");
    setStatus("Copied to clipboard.", "success");
  }
}

convertBtn.addEventListener("click", convert);
copyBtn.addEventListener("click", copyOutput);

inputEl.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    convert();
  }
});
