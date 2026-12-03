#!/usr/bin/env python3
"""Generate the 1 Dec 2026 commercial report DOCX and financial model XLSX."""
import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs" / "commercial"
MD = DOCS / "2026-12-01-weekly-commercial-report.md"
DOCX = DOCS / "TradingBible-Weekly-Commercial-Report-2026-12-01.docx"
XLSX = DOCS / "TradingBible-Financial-Model-2026-12-01.xlsx"

GOLD = RGBColor(0x8A, 0x6D, 0x1F)
INK = RGBColor(0x1B, 0x22, 0x2B)
MUTED = RGBColor(0x4C, 0x58, 0x65)


def set_cell_shading(cell, hex_color):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tc_pr.append(shd)


def add_page_number(paragraph):
    run = paragraph.add_run()
    fld_char1 = OxmlElement("w:fldChar")
    fld_char1.set(qn("w:fldCharType"), "begin")
    instr_text = OxmlElement("w:instrText")
    instr_text.set(qn("xml:space"), "preserve")
    instr_text.text = "PAGE"
    fld_char2 = OxmlElement("w:fldChar")
    fld_char2.set(qn("w:fldCharType"), "end")
    run._r.append(fld_char1)
    run._r.append(instr_text)
    run._r.append(fld_char2)


def add_runs(paragraph, text, size=10.5, color=INK, bold=False):
    """Handle **bold** and `code` inline markers."""
    tokens = re.split(r"(\*\*[^*]+\*\*|`[^`]+`)", text)
    for token in tokens:
        if not token:
            continue
        is_bold = token.startswith("**") and token.endswith("**")
        is_code = token.startswith("`") and token.endswith("`")
        clean = token[2:-2] if is_bold else token[1:-1] if is_code else token
        run = paragraph.add_run(clean)
        run.font.name = "Consolas" if is_code else "Calibri"
        run.font.size = Pt(size - 0.5 if is_code else size)
        run.font.color.rgb = color
        run.bold = bold or is_bold


def parse_markdown(md_text):
    lines = md_text.splitlines()
    blocks = []
    i = 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line or line == "---":
            i += 1
            continue
        if line.startswith("|") and i + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|$", lines[i + 1].strip()):
            rows = []
            header = [c.strip() for c in line.strip().strip("|").split("|")]
            i += 2
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            blocks.append(("table", header, rows))
            continue
        if line.startswith("### "):
            blocks.append(("h3", line[4:].strip()))
        elif line.startswith("## "):
            blocks.append(("h2", line[3:].strip()))
        elif line.startswith("# "):
            blocks.append(("h1", line[2:].strip()))
        elif re.match(r"^[-*] ", line):
            blocks.append(("bullet", line[2:].strip()))
        elif re.match(r"^\d+\.\s", line):
            blocks.append(("number", line))
        else:
            blocks.append(("p", line.strip()))
        i += 1
    return blocks


def build_docx():
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.75)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.85)
    section.right_margin = Inches(0.85)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = INK
    normal.paragraph_format.space_after = Pt(5)
    normal.paragraph_format.line_spacing = 1.12

    for name, size, color, space_before, space_after in [
        ("Heading 1", 17, GOLD, 18, 6),
        ("Heading 2", 13, INK, 12, 4),
        ("Heading 3", 11.5, GOLD, 10, 3),
    ]:
        style = styles[name]
        style.font.name = "Calibri"
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = color
        style.paragraph_format.space_before = Pt(space_before)
        style.paragraph_format.space_after = Pt(space_after)
        style.paragraph_format.keep_with_next = True

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer_run = footer.add_run("TradingBible Holdings, Inc. · Internal · 1 December 2026 · Page ")
    footer_run.font.size = Pt(8)
    footer_run.font.color.rgb = MUTED
    add_page_number(footer)
    for run in footer.runs:
        run.font.size = Pt(8)
        run.font.color.rgb = MUTED

    blocks = parse_markdown(MD.read_text(encoding="utf-8"))
    first_h1 = True
    for block in blocks:
        kind = block[0]
        if kind == "h1":
            p = doc.add_paragraph(style="Heading 1")
            add_runs(p, block[1], size=18, color=GOLD, bold=True)
            if first_h1:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                first_h1 = False
        elif kind == "h2":
            p = doc.add_paragraph(style="Heading 2")
            add_runs(p, block[1], size=13, color=INK, bold=True)
        elif kind == "h3":
            p = doc.add_paragraph(style="Heading 3")
            add_runs(p, block[1], size=11.5, color=GOLD, bold=True)
        elif kind == "bullet":
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.space_after = Pt(2)
            add_runs(p, block[1])
        elif kind == "number":
            p = doc.add_paragraph(style="List Number")
            p.paragraph_format.space_after = Pt(2)
            add_runs(p, block[1])
        elif kind == "p":
            p = doc.add_paragraph()
            add_runs(p, block[1])
        elif kind == "table":
            header, rows = block[1], block[2]
            table = doc.add_table(rows=1, cols=len(header))
            table.style = "Table Grid"
            table.alignment = WD_TABLE_ALIGNMENT.CENTER
            hdr = table.rows[0].cells
            for idx, value in enumerate(header):
                hdr[idx].text = ""
                p = hdr[idx].paragraphs[0]
                add_runs(p, value, size=8.5, color=RGBColor(0xFF, 0xFF, 0xFF), bold=True)
                set_cell_shading(hdr[idx], "8A6D1F")
            for row in rows:
                cells = table.add_row().cells
                for idx, value in enumerate(row):
                    if idx >= len(cells):
                        break
                    cells[idx].text = ""
                    p = cells[idx].paragraphs[0]
                    add_runs(p, value, size=8.5)
                    p.paragraph_format.space_after = Pt(0)
            doc.add_paragraph().paragraph_format.space_after = Pt(2)

    doc.save(DOCX)
    print("wrote", DOCX.relative_to(ROOT))


def style_sheet(ws, widths):
    header_fill = PatternFill("solid", fgColor="8A6D1F")
    header_font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
    thin = Side(style="thin", color="D9D2C3")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    for col, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(col)].width = width
    for cell in ws[1]:
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(vertical="center", wrap_text=True)
        cell.border = border
    ws.row_dimensions[1].height = 34
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.font = Font(name="Calibri", size=10, color="1B222B")
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            cell.border = border
    ws.freeze_panes = "A2"
    ws.sheet_view.showGridLines = False


def title(ws, text, sub=None):
    ws["A1"] = text
    ws["A1"].font = Font(name="Calibri", size=16, bold=True, color="8A6D1F")
    if sub:
        ws["A2"] = sub
        ws["A2"].font = Font(name="Calibri", size=10, italic=True, color="4C5865")
        ws["A2"].alignment = Alignment(wrap_text=True, vertical="top")
        ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=6)
        ws.row_dimensions[2].height = 42


def build_xlsx():
    wb = Workbook()

    # Read me
    ws = wb.active
    ws.title = "Read me"
    ws.sheet_view.showGridLines = False
    ws.column_dimensions["A"].width = 30
    ws.column_dimensions["B"].width = 95
    ws["A1"] = "TradingBible Holdings, Inc. — Financial model"
    ws["A1"].font = Font(name="Calibri", size=18, bold=True, color="8A6D1F")
    ws["A3"] = "Report date"
    ws["B3"] = "1 December 2026"
    ws["A4"] = "Status"
    ws["B4"] = "Illustrative planning model — not company results, not a forecast, not an offer."
    ws["A5"] = "Scope"
    ws["B5"] = ("Investor pipeline, commercial partners, revenue experiments, subscriber scenarios, "
                "break-even mechanics, missing inputs and source notes.")
    ws["A6"] = "Warning"
    ws["B6"] = ("All revenue and break-even figures are mathematical scenarios built from stated assumptions. "
                "Actual TradingBible revenue, cash, burn, subscribers, churn, CAC and margins must be confirmed "
                "from company records before external use.")
    ws["A7"] = "Not provided"
    ws["B7"] = ("No valuation, fundraising amount, instrument, ticket size, dilution, runway or guaranteed return "
                "has been assigned. Those remain open board decisions.")
    ws["A9"] = "Sheet"
    ws["B9"] = "Purpose"
    for cell in ws[9]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="8A6D1F")
    sheets = [
        ("Assumptions", "Base unit economics used by the editable model."),
        ("Scenarios", "Downside / base / upside break-even, including the figures stated in the report."),
        ("Subscribers", "MRR, ARR and contribution at different paid-subscriber counts."),
        ("Investor pipeline", "Prospects, verified facts and assessment. No contact or commitment."),
        ("Commercial partners", "Affiliate, data and sponsorship options with published economics."),
        ("Revenue lines", "Near-term revenue priorities and the next evidence required."),
        ("Missing inputs", "What must be supplied before the model can be used externally."),
        ("Sources", "Source and verification notes."),
    ]
    for idx, (name, purpose) in enumerate(sheets, start=10):
        ws[f"A{idx}"] = name
        ws[f"B{idx}"] = purpose
        ws[f"A{idx}"].font = Font(bold=True)
    ws["A20"] = "Prepared for internal planning. Not legal, tax or securities advice."
    ws["A20"].font = Font(italic=True, color="4C5865")

    # Assumptions
    ws = wb.create_sheet("Assumptions")
    title(ws, "Base assumptions", "Illustrative only. Change the blue input cells; formulas recalculate.")
    rows = [
        ("Monthly revenue per paid subscriber", 18.97, "USD", "Input"),
        ("Payment processing", 0.045, "% of revenue", "Input"),
        ("Variable delivery cost", 3.00, "USD / subscriber / month", "Input"),
        ("Monthly churn", 0.05, "% of paid subscribers", "Input"),
        ("Customer acquisition cost (CAC)", 35.00, "USD / acquired subscriber", "Input"),
        ("Monthly fixed operating expense", 50000, "USD", "Input"),
        ("Net revenue after payment processing", "=B2*(1-B3)", "USD / subscriber / month", "Formula"),
        ("Contribution before fixed overhead", "=B8-B4", "USD / subscriber / month", "Formula"),
        ("Churn replacement cost", "=B5*B6", "USD / subscriber / month", "Formula"),
        ("Contribution after churn replacement", "=B9-B10", "USD / subscriber / month", "Formula"),
        ("Subscription-only break-even", "=B7/B11", "paid subscribers", "Formula"),
    ]
    ws.append(["Assumption", "Value", "Unit", "Type"])
    for row in rows:
        ws.append(row)
    style_sheet(ws, [48, 16, 30, 12])
    for r in range(2, 13):
        ws[f"B{r}"].number_format = "0.00%" if r in (3, 5) else "#,##0.00"
        if r in (7, 11):
            ws[f"B{r}"].number_format = "#,##0"
    for r in range(2, 8):
        ws[f"B{r}"].fill = PatternFill("solid", fgColor="EAF2FB")
    ws["A14"] = "Contribution check"
    ws["A14"].font = Font(bold=True)
    ws["A15"] = "Reported contribution"
    ws["B15"] = "≈ $15.11 per subscriber before fixed overhead"
    ws["A16"] = "Note"
    ws["B16"] = ("The report's downside and upside break-even figures imply scenario-specific revenue or cost "
                 "inputs that are not itemised in the narrative. The Scenarios sheet shows both the reported "
                 "figures and a formula recalculated from the base assumptions.")

    # Scenarios
    ws = wb.create_sheet("Scenarios")
    title(ws, "Break-even scenarios", "Reported figures are from the 1 Dec 2026 report. Formula columns recalculate from base assumptions.")
    ws.append(["Scenario", "Monthly fixed cost", "Monthly churn", "CAC", "Reported break-even", "Formula break-even (base ARPU)", "Implied ARPU at reported break-even"])
    data = [
        ("Downside", 30000, 0.08, 60, 5038),
        ("Base", 50000, 0.05, 35, 3741),
        ("Upside", 75000, 0.03, 25, 4676),
    ]
    for idx, (name, fixed, churn, cac, reported) in enumerate(data, start=2):
        ws.append([
            name, fixed, churn, cac, reported,
            f"=B{idx}/(Assumptions!$B$8-Assumptions!$B$4-C{idx}*D{idx})",
            f"=(B{idx}/E{idx}+Assumptions!$B$4+C{idx}*D{idx})/(1-Assumptions!$B$3)",
        ])
    style_sheet(ws, [14, 18, 14, 10, 18, 24, 26])
    for r in range(2, 5):
        ws[f"B{r}"].number_format = "#,##0"
        ws[f"C{r}"].number_format = "0.0%"
        ws[f"D{r}"].number_format = "#,##0"
        ws[f"E{r}"].number_format = "#,##0"
        ws[f"F{r}"].number_format = "#,##0"
        ws[f"G{r}"].number_format = "$#,##0.00"
    ws["A7"] = "Method"
    ws["A7"].font = Font(bold=True)
    ws["A8"] = ("Break-even = fixed cost / (net revenue per subscriber − variable delivery cost − churn × CAC). "
                "The formula column holds base ARPU and base variable cost constant, so it differs from the "
                "report's downside and upside figures. The implied ARPU column shows the revenue per subscriber "
                "that would make the reported break-even internally consistent; it is derived, not a stated input.")
    ws.merge_cells("A8:G8")
    ws["A8"].alignment = Alignment(wrap_text=True, vertical="top")
    ws.row_dimensions[8].height = 60

    # Subscribers
    ws = wb.create_sheet("Subscribers")
    title(ws, "Paid-subscriber scenarios", "MRR and ARR use base realised revenue of $18.97 per paid subscriber.")
    ws.append(["Paid subscribers", "Monthly MRR", "Annual ARR run-rate", "Monthly contribution before fixed", "Monthly churn replacement", "Monthly net before fixed"])
    for idx, subs in enumerate([500, 1000, 2000, 3000, 3741, 5000], start=2):
        ws.append([
            subs,
            f"=A{idx}*Assumptions!$B$2",
            f"=B{idx}*12",
            f"=A{idx}*(Assumptions!$B$8-Assumptions!$B$4)",
            f"=A{idx}*Assumptions!$B$10",
            f"=D{idx}-E{idx}",
        ])
    style_sheet(ws, [18, 16, 20, 28, 24, 22])
    for r in range(2, 8):
        for col in "ABCDEF":
            ws[f"{col}{r}"].number_format = "#,##0" if col == "A" else "$#,##0"
    ws["A9"] = "Note"
    ws["A9"].font = Font(bold=True)
    ws["A10"] = ("These are mathematical scenarios, not achieved revenue. The 3,741 row is the base break-even "
                 "subscriber count before any growth acquisition spend or contribution from Academy, evaluations "
                 "or enterprise contracts.")
    ws.merge_cells("A10:F10")
    ws["A10"].alignment = Alignment(wrap_text=True, vertical="top")
    ws.row_dimensions[10].height = 48

    # Investor pipeline
    ws = wb.create_sheet("Investor pipeline")
    title(ws, "Investor and capital pipeline", "No investor has been contacted. No amount, instrument, valuation or commitment is assumed.")
    ws.append(["Prospect", "Stage / focus", "What is verified", "TradingBible assessment", "Next evidence", "Status"])
    investors = [
        ("LoftyInc Capital", "Late seed; financial infrastructure, commerce, logistics, AI-enabled enterprise software (Nigeria / Africa)", "Alpha Fund closed above $60m on 1 Dec 2026. Idris Ayodeji Bello, Mariam Kamel and Alyune-Blondin Diop are publicly named.", "High-priority future prospect if enterprise analytics, financial infrastructure or AI-enabled software gains measurable traction.", "Launch evidence, recurring revenue, enterprise pilots", "Future prospect"),
        ("First Circle Capital", "Pre-seed / seed fintech across Africa", "$26m Africa fintech fund close reported in November; official site confirms mandate and team. Selma Ribica and Agnes Aistleitner Kisuule are Co-Founders and Managing Partners.", "Good thematic fit if TradingBible demonstrates fintech software differentiation and customer adoption.", "Product differentiation, adoption metrics", "Monitor"),
        ("QED Investors", "US fintech VC with Africa and Middle East coverage", "Gbenga Ajayi is Partner and Head of Africa and Middle East.", "Develop around financial workflows, data, analytics and enterprise fintech rather than a generic trading-community pitch.", "Fintech workflow evidence, B2B contracts", "Relationship target"),
        ("TLcom Capital", "Seed and Series A; TIDE Africa Fund II", "Fund II closed at $154m. Public partners include Eloho Omame, Andreata Muforo and Omobola Johnson.", "Strong geographic and technology-sector overlap; actual traction will matter.", "Recurring revenue, retention, team", "Future prospect"),
        ("Speedinvest", "Africa-focused investment vehicle", "EIB committed €40m. Deepali Nangia and Rana Abdel Latif manage the vehicle.", "Possible fit for scalable African software and financial inclusion; confirm vehicle-level stage and allocation.", "Vehicle terms, stage fit", "Verify"),
        ("Partech Africa", "Seed to Series C", "Initial checks from €1m to €15m (official statement).", "Better treated as a later-stage target once recurring revenue and enterprise contracts are demonstrated.", "Revenue scale, enterprise contracts", "Later stage"),
        ("Imara Group", "Family-office-backed; African and MENA fintech / payments", "The Fleming and Wulfsohn families own/manage the group.", "Potential investor, adviser or introduction route; cheque size and early-stage policy are not published.", "Direct policy, cheque size", "Relationship target"),
        ("Endeavor Catalyst", "Fund V; linked to qualifying Endeavor Entrepreneurs", "Fund V closed at $320m; investment model is linked to qualifying Endeavor Entrepreneurs.", "An ecosystem route, not an open general-purpose investor application.", "Endeavor eligibility", "Ecosystem"),
        ("Lagos Angel Network", "Angel network", "Site reports 120+ active angels, average investments of $25,000–$150,000 per startup and more than $5m deployed across 83+ startups.", "Credible route for smaller angel capital and founder support, subject to selection.", "Selection criteria, current process", "Angel route"),
        ("Nigeria Venture Capital Network", "Investor, LP and family-office network", "Site reports 60+ family offices in its community.", "Relationship-building and introductions; not a direct investment commitment.", "Introductions, member profile", "Network"),
    ]
    for row in investors:
        ws.append(row)
    style_sheet(ws, [24, 34, 60, 55, 34, 18])
    ws["A13"] = "Family-office distinction"
    ws["A13"].font = Font(bold=True)
    ws["A14"] = ("First Close Partners is identified as a US family office that invested in LoftyInc's fund. That is a "
                 "fund-level LP relationship, not a direct investment policy toward TradingBible.")
    ws.merge_cells("A14:F14")
    ws["A14"].alignment = Alignment(wrap_text=True, vertical="top")
    ws.row_dimensions[14].height = 34

    # Commercial partners
    ws = wb.create_sheet("Commercial partners")
    title(ws, "Commercial and sponsorship options", "Published terms only. No partner has been contacted or signed.")
    ws.append(["Prospect", "Category", "Published economics / terms", "Recommended use", "Risk / condition", "Status"])
    partners = [
        ("FTMO", "Affiliate", "8%–20% one-time commission on qualifying first purchases; Futures evaluation commissions 10%–18% recurring for up to 12 months.", "Potential affiliate revenue after eligibility and promotional-rule review.", "Promotional rules, audience eligibility, country restrictions.", "Not contacted"),
        ("FundedNext", "Affiliate", "CFD first-purchase commission 10%–15%; Futures lifetime commission 8%–12%, depending on tier.", "Referral channel if TradingBible can demonstrate a relevant trading audience.", "Terms may change; verify dashboard.", "Not contacted"),
        ("The5ers", "Affiliate", "Affiliate programme and first-time customer discount confirmed; exact commission rate not publicly stated in the reviewed FAQ.", "Obtain actual dashboard terms before forecasting income.", "Rate and attribution terms unconfirmed.", "Verify"),
        ("TradingView", "Affiliate", "Fixed one-time commissions of $10–$400 for eligible new web subscribers.", "Possible supplementary referral income, but overlaps with TradingBible's charting proposition.", "Cannibalisation risk.", "Review"),
        ("TraderMade", "Data / affiliate", "10% of referred customer billing for one year; at least 1,000 monthly subscribers or active users required.", "Future data-vendor and affiliate relationship.", "Eligibility not established; no published audience metrics.", "Not eligible yet"),
        ("Twelve Data", "Data vendor", "Business data plans published from $149/month; redistribution requires a separate agreement and some non-US data requires additional approval.", "Properly licensed market-data display in the terminal.", "Redistribution and territorial rights.", "Evaluate"),
        ("Match-Trade Technologies", "White-label infrastructure", "White-label platform licensing advertised from $5,000; actual terms require vendor confirmation.", "Future brokerage/prop infrastructure only, subject to legal and capital approval.", "Regulated activity; capital; vendor diligence.", "Future"),
        ("Visa Africa Accelerator", "Programme", "Free programme; possible investment consideration, not guaranteed.", "Screen Cohort 7 eligibility and timing.", "Post-MVP and market-tested traction required.", "Screen"),
        ("Mastercard Start Path", "Strategic programme", "Strategic engagement; requires live product, revenue and reference customers.", "Later-stage opportunity after commercial proof.", "Not an open application for pre-revenue startups.", "Later stage"),
    ]
    for row in partners:
        ws.append(row)
    style_sheet(ws, [24, 20, 62, 48, 34, 16])

    # Revenue lines
    ws = wb.create_sheet("Revenue lines")
    title(ws, "Near-term revenue priorities", "Recurring software and education revenue first; sponsorship after audience proof.")
    ws.append(["Revenue line", "Public price / terms", "Near-term role", "Next evidence required", "Status"])
    revenue = [
        ("Premium subscription", "$19.99/month or $199/year", "Primary recurring revenue.", "Checkout activation, conversion, churn, annual mix, refunds.", "Live product; billing acceptance pending"),
        ("Academy", "$150 / $199 / $299 / $499 lifetime tiers", "Higher-ticket education revenue.", "Paid seat sales, completion, refunds, support cost by tier.", "Catalogue live; paid redemption not verified"),
        ("Funded evaluations", "16-product catalogue; fees vary", "Potential sales channel.", "Fees, platform cost, pass rates, refunds, rewards, support.", "Catalogue exists; contribution unverified"),
        ("API / SDK / white-label", "Enterprise quote", "B2B software revenue.", "Scoped paid pilots, implementation cost, recurring licence terms.", "Docs exist; no signed contract"),
        ("TradingBible TV", "Sponsor inventory after analytics", "Sponsorship inventory.", "Views, completion, clicks, qualified leads, attributed sales.", "Analytics required"),
        ("Affiliate revenue", "Commission terms vary", "Test channel, not core revenue.", "Clicks, qualified leads, conversions, refunds, net commission.", "Not tested"),
    ]
    for row in revenue:
        ws.append(row)
    style_sheet(ws, [26, 34, 32, 48, 34])

    # Missing inputs
    ws = wb.create_sheet("Missing inputs")
    title(ws, "Missing inputs", "The model cannot be presented externally until these are supplied and verified.")
    ws.append(["Input", "Why it matters", "Owner", "Status"])
    missing = [
        ("Actual MRR / ARR", "Replaces illustrative revenue with company records.", "Finance", "Missing"),
        ("Paid subscriber count and mix", "Drives revenue, churn and support cost.", "Finance / product", "Missing"),
        ("Monthly churn and retention", "Determines replacement CAC and break-even.", "Analytics", "Missing"),
        ("CAC and channel mix", "Determines payback and efficient growth.", "Marketing", "Missing"),
        ("Payment processing cost", "Actual merchant and provider rates.", "Finance", "Missing"),
        ("Variable delivery cost", "Infrastructure, data, support and AI cost per subscriber.", "Finance / engineering", "Missing"),
        ("Monthly fixed operating expense", "Required for break-even and runway.", "Finance", "Missing"),
        ("Unrestricted cash", "Required for runway.", "Finance / bank", "Missing"),
        ("Monthly net burn", "Required for runway.", "Finance", "Missing"),
        ("Fundraising amount, instrument and valuation", "Cannot be assigned without board decision and evidence.", "Board / counsel", "Open"),
        ("Cap table and stock ledger", "Required for any equity or convertible instrument.", "Corporate", "Open"),
        ("Audience and traffic metrics", "Required before sponsorship or CPM pricing.", "Marketing / analytics", "Missing"),
        ("Actual Academy and evaluation economics", "Contribution by tier and product.", "Finance / operations", "Missing"),
        ("Regulatory perimeter memo", "Determines what can be marketed and sold.", "Counsel", "Open"),
    ]
    for row in missing:
        ws.append(row)
    style_sheet(ws, [38, 62, 22, 14])

    # Sources
    ws = wb.create_sheet("Sources")
    title(ws, "Source and verification notes", "Verify every figure at the primary source before external use.")
    ws.append(["Item", "Note"])
    notes = [
        ("Report", "TradingBible Holdings, Inc. — Weekly commercial growth, investor, sponsorship & profitability report, completed 1 December 2026."),
        ("Investor figures", "Fund sizes, mandates, named partners and cheque ranges are as reported in the source material. Confirm at the fund's official site and current filings."),
        ("Affiliate terms", "Commission ranges are published programme terms and may change. Obtain the current dashboard terms before forecasting."),
        ("Payment benchmarks", "Paystack and Flutterwave rates are public benchmarks, not TradingBible's merchant agreement."),
        ("Regulatory figures", "Nigeria SEC capital requirements and deadlines are from the January 2026 circular as cited in the report; counsel must confirm classification and current status."),
        ("Card programme", "No Mastercard or other network partnership is announced. See docs/financial/mastercard-card-program-blueprint.md."),
        ("Model", "All scenarios are illustrative. No valuation, raise amount, runway or guaranteed return is assigned."),
    ]
    for row in notes:
        ws.append(row)
    style_sheet(ws, [26, 110])

    wb.calculation.fullCalcOnLoad = True
    wb.save(XLSX)
    print("wrote", XLSX.relative_to(ROOT))


if __name__ == "__main__":
    build_docx()
    build_xlsx()
