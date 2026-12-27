export const checks = [
  {
    id: "reach", title: "Reach each control",
    prompt: "Put the pointer aside. Press Tab through the task, then Shift + Tab back. Check that the order makes sense and every control is reachable.",
  },
  {
    id: "focus", title: "Follow the focus",
    prompt: "Look for a visible focus indicator at every stop. Check that sticky headers, notices and footers never cover the focused control.",
  },
  {
    id: "activate", title: "Use and dismiss",
    prompt: "Use Enter on links and Space on buttons. Open a dialog if available. Try Escape and check that focus returns to the control that opened it.",
  },
  {
    id: "zoom", title: "Enlarge to 200%",
    prompt: "Use browser zoom to reach 200%. Repeat the task and check for missing labels, overlapping text and actions that move out of reach.",
  },
  {
    id: "reflow", title: "Check a narrow view",
    prompt: "Set the viewport to 320 CSS pixels wide. Read a paragraph and use the main action. Note where content forces sideways scrolling. Restore your original view afterwards.",
  },
];

export const labels = { unchecked: "Unchecked", pass: "Pass", issue: "Issue", na: "Skip" };

export function readDraft(raw) {
  let input;
  try { input = JSON.parse(raw); } catch { input = null; }
  const text = (value, limit) => typeof value === "string" ? value.slice(0, limit) : "";
  const data = { task: text(input?.task, 150), setup: text(input?.setup, 150), rows: {} };
  for (const { id } of checks) {
    const row = input?.rows?.[id];
    const status = typeof row?.status === "string" && Object.hasOwn(labels, row.status)
      ? row.status : "unchecked";
    data.rows[id] = { status, note: text(row?.note, 2000) };
  }
  return data;
}

export function count(data) {
  const result = { unchecked: 0, pass: 0, issue: 0, na: 0 };
  for (const { id } of checks) result[data.rows[id].status]++;
  return result;
}

// Keep pasted Markdown and HTML literal, even if notes include code fences.
function literal(text) {
  const content = text.trim() || "(no entry)";
  const longest = Math.max(2, ...(content.match(/`+/g) ?? []).map(run => run.length));
  const fence = "`".repeat(longest + 1);
  return [fence, content, fence].join("\n");
}

export function report(data) {
  const c = count(data);
  const lines = [
    "# Keyboard and zoom review",
    "Manual observations only. This report does not establish compliance.",
    "## Task", literal(data.task), "## Browser and display", literal(data.setup),
    "## Summary",
    `${c.pass} passed · ${c.issue} ${c.issue === 1 ? "issue" : "issues"} · ${c.na} skipped · ${c.unchecked} unchecked`,
  ];
  for (const { id, title } of checks) {
    const row = data.rows[id];
    lines.push("## " + title, "Result — " + labels[row.status], literal(row.note));
  }
  return lines.join("\n\n") + "\n";
}
