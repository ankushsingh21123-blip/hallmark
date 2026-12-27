import { checks, count, labels, readDraft, report } from "./model.js";

const key = "hallmark-review-lab:v1";
const get = id => document.getElementById(id);
const dialog = document.querySelector("dialog");
const make = (name, text = "") => {
  const node = document.createElement(name);
  node.textContent = text;
  return node;
};
let data;
try { data = readDraft(sessionStorage.getItem(key)); }
catch { data = readDraft(null); }

function update() {
  const c = count(data);
  const marked = checks.length - c.unchecked;
  get("meter").max = checks.length;
  get("meter").value = marked;
  const summary = `${marked} of ${checks.length} marked · ${c.issue} ${c.issue === 1 ? "issue" : "issues"} · ${c.na} skipped`;
  if (get("counts").textContent !== summary) get("counts").textContent = summary;
  get("resume").disabled = !c.unchecked;
  get("reset").disabled = get("download").disabled = false;
  get("notice").textContent = "";
}

function save() {
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
    get("storage").textContent = "Draft saved in this tab. Download a copy before closing it.";
  } catch {
    get("storage").textContent = "Storage unavailable. Download your review before leaving this page.";
  }
  update();
}

function render() {
  for (const field of ["task", "setup"]) {
    const input = get(field);
    input.value = data[field];
    input.oninput = () => { data[field] = input.value; save(); };
  }
  get("checks").replaceChildren();
  checks.forEach(({ id, title, prompt }, index) => {
    const field = make("fieldset");
    const legend = make("legend");
    legend.append(make("span", "0" + (index + 1)), title);
    const instruction = make("p", prompt);
    instruction.id = id + "-prompt";
    field.setAttribute("aria-describedby", instruction.id);
    const group = make("div");
    group.className = "choices";
    for (const [value, label] of Object.entries(labels)) {
      const choice = make("label");
      choice.className = "choice";
      const radio = make("input");
      radio.type = "radio";
      radio.name = id;
      radio.value = value;
      radio.checked = value === data.rows[id].status;
      radio.onchange = () => { data.rows[id].status = value; save(); };
      choice.append(radio, label);
      group.append(choice);
    }
    const notes = make("textarea");
    notes.id = id + "-notes";
    notes.rows = 2;
    notes.maxLength = 2000;
    notes.autocomplete = "off";
    notes.value = data.rows[id].note;
    notes.oninput = () => { data.rows[id].note = notes.value; save(); };
    const label = make("label", "Notes");
    label.htmlFor = notes.id;
    field.append(legend, instruction, group, label, notes);
    get("checks").append(field);
  });
  update();
}

get("resume").onclick = () => {
  const next = checks.find(({ id }) => data.rows[id].status === "unchecked");
  if (!next) return;
  const radio = document.querySelector(`input[name="${next.id}"]:checked`);
  radio.closest("fieldset").scrollIntoView({ block: "start" });
  radio.focus({ preventScroll: true });
};

get("download").onclick = () => {
  const file = new Blob([report(data)], { type: "text/markdown;charset=utf-8" });
  const link = make("a");
  link.href = URL.createObjectURL(file);
  link.download = "keyboard-zoom-review.md";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  get("notice").textContent = "Markdown download requested.";
};

get("reset").onclick = () => {
  dialog.returnValue = "cancel";
  dialog.showModal();
};
dialog.onclose = () => {
  if (dialog.returnValue !== "clear") return;
  data = readDraft(null);
  render();
  try {
    sessionStorage.removeItem(key);
    get("storage").textContent = "This worksheet uses tab storage only.";
  } catch {
    get("storage").textContent = "Page cleared. Could not clear browser storage.";
  }
  get("task").focus();
};

render();
get("storage").textContent = "Drafts stay in this tab when storage is available.";
