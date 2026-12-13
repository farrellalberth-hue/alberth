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
        expect(p.locator("article.project")).to_have_count(8)
        p.locator('[data-filter="ai"]').click()
        expect(p.locator("article.project:visible")).to_have_count(3)
        expect(p.locator("article.project:visible h3")).to_have_text(["ALBERTH.AI", "ALBERTH CAREER AI — CV Checker", "Alberth Workflow AI"])
        cv_card = p.locator("article.project").filter(has_text="ALBERTH CAREER AI — CV Checker")
        expect(cv_card).to_contain_text("12 MB")
        expect(cv_card.locator('a[href="https://alberth-career-ai-f6d2924e.base44.app"]').first).to_be_visible()
        p.locator('[data-filter="all"]').click()
        expect(p.locator("article.project:visible")).to_have_count(8)
        expect(p.locator('a[href="resume/"]')).to_be_visible()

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
        p.locator('a[href="#projects"]').first.click()
        expect(p.locator("#projects-title")).to_be_visible()
        expect(p.locator("article.project").first).to_be_visible()

if __name__ == "__main__":
    unittest.main(verbosity=2)
