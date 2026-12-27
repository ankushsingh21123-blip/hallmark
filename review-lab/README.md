# Review Lab

Review Lab is an independent addition to [this fork](https://github.com/ankushsingh21123-blip/hallmark). Together AI and the Hallmark contributors created [the original Hallmark project](https://github.com/Nutlope/hallmark). The original [MIT notice](https://github.com/Nutlope/hallmark/blob/6033bab2a8051b5454552d2e8e6cb8f27c483a42/LICENSE) remains in the repository. This worksheet is separate from the upstream design skill. It uses no upstream themes or screenshots.

## Try a review

1. Open the design you want to review in a second tab. Give the task a short name and note your browser, viewport and zoom.
2. Use Tab to reach each group, then arrow keys to select a result. Describe where the problem appeared and how to repeat it. Mark checks that do not apply as **Skip**.
3. Use **Next unchecked** to resume an incomplete walkthrough. **Download Markdown** works at any point and includes unanswered checks. The summary keeps skipped checks separate from passes.
4. **Clear worksheet** asks for confirmation. Escape keeps the draft.

These are manual observations of one workflow. They do not constitute an accessibility audit or certification.

## Privacy

Drafts use browser session storage when available. Refreshing the same tab restores the draft. Other scripts running on the same origin in this tab can potentially access that storage. Avoid sensitive information. With storage blocked, export before leaving the page. Downloaded files stay on your device until you remove them.

The worksheet does not fetch the reviewed site, upload notes or load third-party assets. Source links open GitHub only when followed.

## Run and verify

Run these commands from the root of the fork. The static page requires no install or build.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory review-lab
```

Open http://127.0.0.1:8080 in a modern browser. For a separate static host, publish only `index.html`, `review.css`, `worksheet.js` and `model.js` together. Keep the root project and upstream site separate.

```sh
node --test review-lab/tests/model.test.mjs
python review-lab/tests/browser_check.py
```

The browser check needs Python Playwright and Chrome. It opens a temporary localhost server by default or accepts a published worksheet URL as its one argument. It checks keyboard behavior, storage, dialog cancellation, reset and Markdown downloads at 320, 768 and 1366 pixels. A separate 1280-pixel run uses 2× CSS zoom with storage blocked. Browser-native zoom, screen readers and physical devices still need manual review.
