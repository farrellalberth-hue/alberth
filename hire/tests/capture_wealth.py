from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8000"
OUT = Path("hire/tests/artifacts")
OUT.mkdir(parents=True, exist_ok=True)

page_errors = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1600, "height": 1200}, device_scale_factor=1)
    page.on("pageerror", lambda error: page_errors.append(str(error)))

    # Primary number-heavy screen requested by Soupah.
    page.goto(BASE + "/hire/orbit/", wait_until="networkidle")
    page.wait_for_selector(".readout-strip")
    page.wait_for_selector(".review-banner")
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT / "Alberth-Wealth-Overview.png"), full_page=True)
    page.screenshot(path=str(OUT / "Alberth-Wealth-Overview-Viewport.png"), full_page=False)

    # Source conflict detail and review queue.
    page.locator('#nav [data-go="review"]').click()
    page.wait_for_selector(".review-item")
    page.screenshot(path=str(OUT / "Alberth-Wealth-Valuation-Review.png"), full_page=True)
    page.get_by_role("button", name="Compare sources").click()
    page.wait_for_selector("#detail[open]")
    page.screenshot(path=str(OUT / "Alberth-Wealth-Conflict-Detail.png"), full_page=False)
    page.locator("#close").click()

    # Statement intake after validation, before user approval.
    page.locator('#nav [data-go="statements"]').click()
    page.wait_for_selector(".statement-stepper")
    page.get_by_role("button", name="Try sample statement").click()
    page.wait_for_selector("#preview button[data-action='accept']")
    page.screenshot(path=str(OUT / "Alberth-Wealth-Statement-Comparison.png"), full_page=True)

    # Responsive overview.
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(BASE + "/hire/orbit/", wait_until="networkidle")
    page.wait_for_selector(".review-banner")
    page.screenshot(path=str(OUT / "Alberth-Wealth-Mobile.png"), full_page=True)

    # Recruiter-facing product case study and PDF handoff.
    page.set_viewport_size({"width": 1440, "height": 1100})
    page.goto(BASE + "/hire/orbit/case-study.html", wait_until="networkidle")
    page.wait_for_selector(".live-frame iframe")
    page.frame_locator(".live-frame iframe").locator(".readout-strip").wait_for(timeout=15000)
    page.wait_for_timeout(800)
    page.screenshot(path=str(OUT / "Alberth-Wealth-Case-Study.png"), full_page=True)
    page.pdf(path=str(OUT / "Alberth-Wealth-Design.pdf"), format="A4", print_background=True, prefer_css_page_size=True)

    browser.close()

if page_errors:
    raise AssertionError("Uncaught browser errors during submission capture: " + " | ".join(page_errors))
