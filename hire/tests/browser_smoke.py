"""Browser regression tests for the locally served static portfolio.

Run after installing playwright==1.56.0 and its Chromium browser:
python3 -m http.server 8000 --bind 127.0.0.1
python3 hire/tests/browser_smoke.py
"""
import os
import unittest
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("PORTFOLIO_TEST_URL", "http://127.0.0.1:8000").rstrip("/")

class PortfolioSmoke(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.context = self.browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        # Tests must work without external fonts, images, APIs or credentials.
        self.context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE + "/") else route.abort())

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [], "Uncaught browser JavaScript errors")

    def test_portfolio_filter_and_project_links(self):
        p = self.page
        p.goto(BASE + "/hire/")
        expect(p.locator('a[href="resume/"]').first).to_be_visible()
        p.get_by_role("link", name="Explore projects").click()
        expect(p.locator("article.work-card")).to_have_count(14)
        p.locator('[data-filter="ai"]').click()
        expect(p.locator("article.work-card:visible")).to_have_count(5)
        p.locator('[data-filter="finance"]').click()
        expect(p.locator("article.work-card:visible")).to_have_count(6)
        p.locator('#project-search').fill("terminal")
        expect(p.locator('article.work-card:visible')).to_have_count(1)
        terminal_link = p.locator('#alberth-terminal-v6 a')
        expect(terminal_link).to_have_attribute("href", "https://alberth-terminal-crimson.devilth-0001.chatgpt.site/?from=finance")
        expect(terminal_link).to_have_attribute("target", "_blank")
        # The gallery intentionally launches the deployed app in a new tab.
        # Run deterministic interaction assertions against the local archive.
        p.goto(BASE + "/hire/projects/alberth-terminal-v6/")
        expect(p.locator("#balance")).to_have_text("$9,019.85")
        p.locator("#strategy").select_option(label="Breakout")
        expect(p.locator("#balance")).to_have_text("$9,754.22")
        p.locator("#costs").select_option(label="None")
        expect(p.locator("#balance")).to_have_text("$10,010.46")
        p.locator(".trail").click()
        expect(p.locator('[data-filter="finance"]')).to_have_attribute("aria-pressed", "true")
        expect(p.locator("article.work-card:visible")).to_have_count(6)


    def test_wealth_dashboard_review_statement_and_case_study(self):
        p = self.page
        p.goto(BASE + "/hire/orbit/")
        expect(p.locator(".readout-strip")).to_contain_text("READ-ONLY WORKSPACE")
        expect(p.locator(".review-banner")).to_be_visible()

        p.locator('#nav [data-go="review"]').click()
        expect(p.locator("h1")).to_have_text("Valuation review")
        expect(p.locator(".review-item")).to_have_count(3)
        p.get_by_role("button", name="Compare sources").click()
        expect(p.locator("#detail")).to_be_visible()
        expect(p.locator("#dialog-body")).to_contain_text("Harbour Private Bank")
        p.get_by_role("button", name="Use alternate").click()
        expect(p.locator("#dialog-body")).not_to_contain_text("Alternate")
        p.locator("#close").click()
        expect(p.locator(".review-item")).to_have_count(2)

        p.locator('#nav [data-go="statements"]').click()
        expect(p.locator(".statement-stepper li.active b")).to_have_text("Upload")
        p.get_by_role("button", name="Try sample statement").click()
        expect(p.locator("#preview")).to_contain_text("Change to known net worth")
        expect(p.locator("#preview")).to_contain_text("Accept sample updates")
        expect(p.locator(".statement-stepper li.active b")).to_have_text("Compare")
        p.locator('#preview button[data-action="accept"]').click()
        expect(p.locator(".statement-stepper li.active b")).to_have_text("Accept")
        expect(p.locator("#statement-status")).to_contain_text("Sample snapshot updated")
        expect(p.locator("body")).to_contain_text("Sample statement accepted")

        p.locator('#nav [data-go="reports"]').click()
        expect(p.locator("table").first).to_contain_text("Source")
        expect(p.locator("table").first).to_contain_text("Valuation date")

        p.goto(BASE + "/hire/orbit/case-study.html")
        expect(p.locator("h1")).to_contain_text("One view of a family")
        expect(p.locator("iframe")).to_be_visible()
        expect(p.frame_locator("iframe").locator(".readout-strip")).to_contain_text("READ-ONLY WORKSPACE")

    def test_mobile_wealth_navigation_and_no_horizontal_overflow(self):
        p = self.page
        p.set_viewport_size({"width": 390, "height": 844})
        p.goto(BASE + "/hire/orbit/")
        expect(p.locator(".review-banner")).to_be_visible()
        self.assertLessEqual(
            p.evaluate("document.documentElement.scrollWidth"),
            p.evaluate("document.documentElement.clientWidth"),
            "Wealth overview must not create horizontal page overflow on mobile",
        )
        p.locator("#hamburger").click()
        p.locator('#mobile [data-go="review"]').click()
        expect(p.locator("h1")).to_have_text("Valuation review")
        expect(p.locator(".review-item")).to_have_count(3)

    def test_transaction_validation_persistence_and_invoice_idempotency(self):
        p = self.page
        p.goto(BASE + "/hire/demo/")
        expect(p.locator("#metric-orders")).to_have_text("00")
        p.locator("#quantity").fill("19")
        p.locator("#product").select_option("sku-a01")
        p.locator("#add-item").click()
        expect(p.locator("#alert")).to_contain_text("Insufficient stock")
        expect(p.locator("#create-order")).to_be_disabled()
        p.locator("#quantity").fill("2")
        p.locator("#add-item").click()
        p.locator("#create-order").click()
        expect(p.locator("body")).to_be_visible()
        expect(p.locator("#view-orders")).to_be_visible()
        expect(p.locator("#orders-body tr")).to_have_count(1)
        p.locator("#orders-body .invoice-button").click()
        expect(p.locator("#invoice-dialog")).to_be_visible()
        invoice_id = p.locator("#invoice-title").inner_text()
        p.locator("#close-invoice").click()
        p.locator("#orders-body .invoice-button").click()
        expect(p.locator("#invoice-title")).to_have_text(invoice_id)
        p.locator("#close-invoice").click()
        p.locator('[data-tab="inventory"]').click()
        row = p.locator("#inventory-body tr").filter(has_text="AFH-001")
        expect(row.locator("td").last).to_have_text("16")
        p.reload()
        expect(p.locator("#metric-orders")).to_have_text("01")
        expect(p.locator("#metric-invoices")).to_have_text("01")
        p.locator('[data-tab="audit"]').click()
        expect(p.locator("#audit-list .audit-row")).to_have_count(3)

    def test_mobile_portfolio_navigation(self):
        p = self.page
        p.set_viewport_size({"width": 390, "height": 844})
        p.goto(BASE + "/hire/")
        expect(p.locator("#hero-title")).to_be_visible()
        p.get_by_role("link", name="Explore projects").click()
        expect(p.locator("#index-title")).to_be_visible()
        expect(p.locator("article.work-card").first).to_be_visible()

if __name__ == "__main__":
    unittest.main(verbosity=2)
