"""Run with Python Playwright and Chrome. Optionally pass a published URL."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from threading import Thread
from playwright.sync_api import expect, sync_playwright


def check(browser, base, width, scale=1, blocked=False):
    page = browser.new_page(viewport={"width": width, "height": 850}, service_workers="block")
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def intercept(route):
        request = route.request
        if not request.url.startswith(base) or request.method != "GET":
            errors.append("Unexpected external request or write")
            return route.abort()
        route.continue_()

    if blocked:
        page.add_init_script("""Object.defineProperty(window, "sessionStorage", {
          get() { throw Error("disabled"); }
        });""")
    page.route("**/*", intercept)
    assert page.goto(base, timeout=25000).status == 200
    page.evaluate("factor => document.documentElement.style.zoom = String(factor)", scale)
    button = lambda name: page.get_by_role("button", name=name, exact=True)
    label = page.get_by_label("What are you testing?")
    label.fill("Sample checkout")
    page.get_by_label("Browser and display").fill("Example layout")
    page.keyboard.press("Tab")
    first = page.locator('input[name="reach"][value="unchecked"]')
    expect(first).to_be_focused()
    page.keyboard.press("ArrowRight")
    expect(page.locator('input[name="reach"][value="pass"]')).to_be_checked()
    button("Next unchecked").press("Enter")
    expect(page.locator('input[name="focus"][value="unchecked"]')).to_be_focused()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Tab")
    note = page.locator("#focus-notes")
    expect(note).to_be_focused()
    note.fill("Focus blocked by a footer.\n```\n<test>")
    expect(page.locator("#counts")).to_contain_text("2 of 5 marked")
    if blocked:
        expect(page.locator("#storage")).to_contain_text("Storage unavailable")
    else:
        page.reload()
        page.evaluate("factor => document.documentElement.style.zoom = String(factor)", scale)
        expect(label).to_have_value("Sample checkout")
        expect(note).to_have_value("Focus blocked by a footer.\n```\n<test>")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    for name in ["activate", "zoom", "reflow"]:
        page.locator(f'input[name="{name}"][value="na"]').check()
    expect(button("Next unchecked")).to_be_disabled()
    with page.expect_download() as download:
        button("Download Markdown").press("Enter")
    file = download.value
    assert file.suggested_filename == "keyboard-zoom-review.md"
    text = Path(file.path()).read_text(encoding="utf8")
    assert "Sample checkout" in text and "3 skipped" in text and "0 unchecked" in text
    assert "\n````\nFocus blocked by a footer.\n```\n<test>\n````" in text
    button("Clear worksheet").press("Enter")
    expect(button("Keep working")).to_be_focused()
    page.keyboard.press("Escape")
    expect(button("Clear worksheet")).to_be_focused()
    expect(label).to_have_value("Sample checkout")
    button("Clear worksheet").press("Enter")
    button("Clear all").press("Enter")
    expect(label).to_be_focused()
    expect(label).to_have_value("")
    expect(page.locator("#counts")).to_contain_text("0 of 5 marked")
    if not blocked:
        page.reload()
        expect(note).to_have_value("")
    assert not errors, errors
    page.close()
    print(width, "scale", scale, "blocked storage", blocked, "passed")


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


if __name__ == "__main__":
    server = None
    if len(sys.argv) == 2:
        url = sys.argv[1].rstrip("/") + "/"
    else:
        root = Path(__file__).resolve().parents[1]
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(root)))
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as pw:
            chrome = pw.chromium.launch(channel="chrome")
            for width in [320, 768, 1366]:
                check(chrome, url, width)
            check(chrome, url, 1280, 2, True)
            chrome.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()
