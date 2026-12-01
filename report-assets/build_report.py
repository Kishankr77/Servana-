from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

from report_content import CONTENT, GUIDE, HOD, TEAM, TITLE

ROOT = Path(__file__).resolve().parent
TEMPLATE = ROOT / "Project_Report_Format_Template.docx"
OUTPUT = ROOT.parent / "SERVANA_Project_Report.docx"

FONT = "Times New Roman"
BODY_SIZE = 11
LINE_SPACING = 1.1


def parse_team(entry):
    if isinstance(entry, (tuple, list)) and len(entry) >= 2:
        return str(entry[0]).strip(), str(entry[1]).strip().strip("()")
    text = str(entry).strip()
    if "(" in text and text.endswith(")"):
        name, roll = text.rsplit("(", 1)
        return name.strip(), roll[:-1].strip()
    return text, ""


TEAM = [parse_team(entry) for entry in TEAM]
TEAM_LINES = [f"{name} ({roll})" if roll else name for name, roll in TEAM]


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=80, start=100, bottom=80, end=100):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for edge, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{edge}"))
        if node is None:
            node = OxmlElement(f"w:{edge}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def set_run_font(run, size=None, bold=None, italic=None, color=None):
    run.font.name = FONT
    run._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if color is not None:
        run.font.color.rgb = RGBColor(*color)
    return run


def ensure_table_grid(doc):
    try:
        doc.styles["Table Grid"]
        return
    except KeyError:
        pass
    style = doc.styles.add_style("Table Grid", WD_STYLE_TYPE.TABLE)
    try:
        style.base_style = doc.styles["Table Normal"]
    except KeyError:
        pass
    tbl_pr = style.element.find(qn("w:tblPr"))
    if tbl_pr is None:
        tbl_pr = OxmlElement("w:tblPr")
        style.element.append(tbl_pr)
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        node = OxmlElement(f"w:{edge}")
        node.set(qn("w:val"), "single")
        node.set(qn("w:sz"), "6")
        node.set(qn("w:space"), "0")
        node.set(qn("w:color"), "9AA5B1")
        borders.append(node)
    tbl_pr.append(borders)


def configure_styles(doc):
    ensure_table_grid(doc)
    normal = doc.styles["Normal"]
    normal.font.name = FONT
    normal.font.size = Pt(BODY_SIZE)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    pf = normal.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf.line_spacing = LINE_SPACING
    pf.space_after = Pt(3)

    h1 = doc.styles["Heading 1"]
    h1.font.name = FONT
    h1.font.size = Pt(16)
    h1.font.bold = True
    h1.font.color.rgb = RGBColor(15, 23, 42)
    h1._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    h1.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    h1.paragraph_format.space_before = Pt(8)
    h1.paragraph_format.space_after = Pt(8)
    h1.paragraph_format.keep_with_next = True

    h2 = doc.styles["Heading 2"]
    h2.font.name = FONT
    h2.font.size = Pt(14)
    h2.font.bold = True
    h2.font.color.rgb = RGBColor(30, 41, 59)
    h2._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    h2.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    h2.paragraph_format.space_before = Pt(7)
    h2.paragraph_format.space_after = Pt(4)
    h2.paragraph_format.keep_with_next = True

    h3 = doc.styles["Heading 3"]
    h3.font.name = FONT
    h3.font.size = Pt(12)
    h3.font.bold = True
    h3.font.color.rgb = RGBColor(51, 65, 85)
    h3._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    h3.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    h3.paragraph_format.space_before = Pt(5)
    h3.paragraph_format.space_after = Pt(3)
    h3.paragraph_format.keep_with_next = True

    try:
        h4 = doc.styles["Heading 4"]
    except KeyError:
        h4 = doc.styles.add_style("Heading 4", WD_STYLE_TYPE.PARAGRAPH)
    h4.font.name = FONT
    h4.font.size = Pt(11)
    h4.font.bold = True
    h4.font.italic = True
    h4.font.color.rgb = RGBColor(71, 85, 105)
    h4._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    h4.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    h4.paragraph_format.space_before = Pt(4)
    h4.paragraph_format.space_after = Pt(2)
    h4.paragraph_format.keep_with_next = True


def clear_body(doc):
    body = doc.element.body
    for child in list(body):
        if child.tag == qn("w:sectPr"):
            continue
        body.remove(child)


def configure_section(section, roman=False, first=False):
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(0.75)
    section.bottom_margin = Inches(0.65)
    section.left_margin = Inches(0.9)
    section.right_margin = Inches(0.9)
    section.header_distance = Inches(0.4)
    section.footer_distance = Inches(0.4)

    sect_pr = section._sectPr
    pg_num = sect_pr.find(qn("w:pgNumType"))
    if pg_num is None:
        pg_num = OxmlElement("w:pgNumType")
        sect_pr.append(pg_num)
    pg_num.set(qn("w:start"), "1")
    if first:
        pg_num.set(qn("w:fmt"), "decimal")
    elif roman:
        pg_num.set(qn("w:fmt"), "lowerRoman")
    else:
        pg_num.set(qn("w:fmt"), "decimal")

    if first:
        section.footer.is_linked_to_previous = False
        for p in list(section.footer.paragraphs):
            p._element.getparent().remove(p._element)
        return

    section.footer.is_linked_to_previous = False
    for p in list(section.footer.paragraphs):
        p._element.getparent().remove(p._element)
    fp = section.footer.add_paragraph()
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_before = Pt(0)
    fp.paragraph_format.space_after = Pt(0)
    r = fp.add_run()
    set_run_font(r, 10)
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    for node in (begin, instr, separate, text, end):
        r._r.append(node)


def add_field(paragraph, instruction, placeholder=""):
    run = paragraph.add_run()
    set_run_font(run, 12)
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = instruction
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    txt = OxmlElement("w:t")
    txt.text = placeholder
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    for node in (begin, instr, separate, txt, end):
        run._r.append(node)
    return run


def add_heading(doc, text, level):
    p = doc.add_paragraph(style=f"Heading {level}")
    sizes = {1: 16, 2: 14, 3: 12, 4: 11}
    set_run_font(p.add_run(text), sizes.get(level, 12), True, italic=(level == 4))
    return p


def add_body(doc, text, indent=True):
    p = doc.add_paragraph(style="Normal")
    if indent:
        p.paragraph_format.first_line_indent = Inches(0.45)
    p.add_run(text)
    return p


def add_bullet(doc, text):
    p = doc.add_paragraph(style="Normal")
    pf = p.paragraph_format
    pf.left_indent = Inches(0.45)
    pf.first_line_indent = Inches(-0.25)
    pf.space_after = Pt(3)
    p.add_run("•  " + text)
    return p


def add_centered(doc, text, size=12, bold=False, italic=False, before=0, after=6):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(before)
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = 1.15
    set_run_font(p.add_run(text), size, bold, italic)
    return p


def add_page_break(doc):
    p = doc.add_paragraph()
    p.add_run().add_break(WD_BREAK.PAGE)


def add_table(doc, spec):
    caption = spec.get("caption", "")
    headers = spec.get("headers", [])
    rows = spec.get("rows", [])
    if caption:
        cp = doc.add_paragraph()
        cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cp.paragraph_format.space_before = Pt(4)
        cp.paragraph_format.space_after = Pt(4)
        set_run_font(cp.add_run(caption), 10.5, True)

    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.autofit = False
    total = 6.5
    widths = [total / len(headers)] * len(headers)
    if len(headers) == 2:
        widths = [2.2, 4.3]
    elif len(headers) == 3:
        widths = [1.5, 2.5, 2.5]
    elif len(headers) == 4:
        widths = [1.4, 1.7, 1.7, 1.7]

    hdr = table.rows[0]
    set_repeat_table_header(hdr)
    for i, text in enumerate(headers):
        cell = hdr.cells[i]
        cell.width = Inches(widths[i])
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        set_cell_shading(cell, "1E3A5F")
        set_cell_margins(cell)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        set_run_font(p.add_run(str(text)), 10, True, color=(255, 255, 255))

    for row_idx, row in enumerate(rows):
        cells = table.add_row().cells
        for i, value in enumerate(row[: len(headers)]):
            cell = cells[i]
            cell.width = Inches(widths[i])
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            set_cell_margins(cell)
            if row_idx % 2 == 1:
                set_cell_shading(cell, "EEF3F8")
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.0
            set_run_font(p.add_run(str(value)), 10)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return table


def resolve_figure(spec):
    name = spec.get("file", "")
    candidates = [ROOT / name, ROOT / "screenshots" / Path(name).name]
    return next((p for p in candidates if p.exists()), None)


def is_screenshot_path(path):
    return "screenshots" in str(path) or path.name[:2].isdigit()


def add_figure(doc, spec):
    name = spec.get("file", "")
    caption = spec.get("caption", "")
    path = resolve_figure(spec)
    if path is None:
        add_centered(doc, f"[Missing figure: {name}]", 10, italic=True)
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    width = 4.6 if is_screenshot_path(path) else 5.4
    p.add_run().add_picture(str(path), width=Inches(width))
    cp = doc.add_paragraph()
    cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cp.paragraph_format.space_after = Pt(6)
    set_run_font(cp.add_run(caption), 9.5, italic=True)


def set_table_borders_none(table):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.find(qn("w:tblBorders"))
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        node = borders.find(qn(f"w:{edge}"))
        if node is None:
            node = OxmlElement(f"w:{edge}")
            borders.append(node)
        node.set(qn("w:val"), "nil")


def add_screenshot_grid(doc, pairs):
    rows = (len(pairs) + 1) // 2
    table = doc.add_table(rows=rows, cols=2)
    set_table_borders_none(table)
    table.autofit = False
    for idx, (explanation, spec) in enumerate(pairs):
        path = resolve_figure(spec)
        cell = table.rows[idx // 2].cells[idx % 2]
        cell.width = Inches(3.35)
        set_cell_margins(cell, 60, 80, 60, 80)
        if cell.paragraphs:
            p = cell.paragraphs[0]
        else:
            p = cell.add_paragraph()
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.0
        set_run_font(p.add_run(explanation), 8.5)
        if path is None:
            set_run_font(cell.add_paragraph().add_run(f"[Missing figure: {spec.get('file', '')}]"), 8, italic=True)
            continue
        pic = cell.add_paragraph()
        pic.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pic.paragraph_format.space_after = Pt(2)
        pic.add_run().add_picture(str(path), width=Inches(3.05))
        cap = cell.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cap.paragraph_format.space_after = Pt(4)
        set_run_font(cap.add_run(spec.get("caption", "")), 8, italic=True)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def title_page(doc):
    for _ in range(2):
        doc.add_paragraph()
    add_centered(doc, TITLE.upper(), 22, True, after=18)
    add_centered(doc, "A Project Report", 16, True, after=18)
    add_centered(doc, "Submitted in Partial Fulfillment of the Requirement for the Award of the Degree of", 12, after=8)
    add_centered(doc, "BACHELOR OF TECHNOLOGY (COMPUTER SCIENCE AND ENGINEERING)", 13, True, after=14)
    add_centered(doc, "To", 12, after=6)
    add_centered(doc, "Dr. A.P.J. ABDUL KALAM TECHNICAL UNIVERSITY, LUCKNOW", 13, True, after=18)
    add_centered(doc, "Submitted by", 12, after=4)
    for line in TEAM_LINES:
        add_centered(doc, line, 12, after=2)
    doc.add_paragraph()
    add_centered(doc, "Under the Supervision of", 12, after=4)
    add_centered(doc, GUIDE, 13, True, after=18)
    add_centered(doc, "DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING", 12, True, after=2)
    add_centered(doc, "SHAMBHUNATH INSTITUTE OF ENGINEERING AND TECHNOLOGY, PRAYAGRAJ", 12, True, after=16)
    add_centered(doc, "MAY 2026", 12, True)


def declaration(doc):
    add_heading(doc, "CANDIDATE'S DECLARATION", 1)
    doc.add_paragraph()
    text = (
        f"We, {TEAM_LINES[0]}, {TEAM_LINES[1]} and {TEAM_LINES[2]}, students of B.Tech. in Computer Science and Engineering, "
        f"hereby declare that we own the full responsibility for the information, results and other content provided in this project "
        f"titled \"{TITLE}\", submitted to Dr. A.P.J. Abdul Kalam Technical University, Lucknow, for the award of the B.Tech. "
        "(Computer Science and Engineering) degree. We have taken care in all respects to honour intellectual property rights and "
        "have acknowledged the contributions of others wherever such contributions have been used for this academic purpose. "
        "We further declare that in the event of any intellectual property right or copyright violation, we, as the candidates, "
        "shall be fully responsible. Our supervisor and institute shall not be held responsible for any full or partial violation "
        "of copyright at any stage of our degree."
    )
    add_body(doc, text)
    for _ in range(4):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    set_run_font(p.add_run("Date: ____________________      Place: Prayagraj, Uttar Pradesh"), 12)
    for _ in range(3):
        doc.add_paragraph()
    table = doc.add_table(rows=1, cols=3)
    table.autofit = False
    for i, name in enumerate([t[0] for t in TEAM]):
        cell = table.rows[0].cells[i]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_run_font(p.add_run(f"{name}\n({TEAM[i][1]})"), 11)


def certificate(doc):
    add_heading(doc, "CERTIFICATE", 1)
    doc.add_paragraph()
    text = (
        f"This is to certify that the project report entitled \"{TITLE}\", submitted for the degree of Bachelor of Technology "
        f"(Computer Science and Engineering) by {', '.join(name for name, _ in TEAM)}, incorporates the original work carried out "
        f"by them under the supervision of {GUIDE}. To the best of our knowledge and belief, this project report has not formed "
        "the subject matter of any other degree, diploma, fellowship or any other similar title. This project has not been "
        "submitted to any other university or institution for the award of any other degree."
    )
    add_body(doc, text)
    for _ in range(4):
        doc.add_paragraph()
    add_heading(doc, "COMMITTEE ON FINAL EXAMINATION FOR EVALUATION OF THE PROJECT", 2)
    rows = [
        ("External Examiner", "____________________________________________"),
        ("Internal Examiner", "____________________________________________"),
        ("Head of Department", HOD),
        ("Project Guide", GUIDE),
    ]
    table = doc.add_table(rows=0, cols=2)
    table.style = "Table Grid"
    table.autofit = False
    for label, value in rows:
        cells = table.add_row().cells
        cells[0].width = Inches(2.4)
        cells[1].width = Inches(4.1)
        for cell in cells:
            set_cell_margins(cell, 120, 120, 120, 120)
        set_cell_shading(cells[0], "EEF3F8")
        set_run_font(cells[0].paragraphs[0].add_run(label), 11, True)
        set_run_font(cells[1].paragraphs[0].add_run(value), 11)


def acknowledgement(doc):
    add_heading(doc, "ACKNOWLEDGEMENT", 1)
    doc.add_paragraph()
    text = (
        "We, the members of this project team, are grateful to the management of Shambhunath Institute of Engineering & Technology "
        "for providing us the opportunity to undertake this major project in its prestigious institution. We are grateful and "
        f"thankful to {GUIDE}, our project guide, and to all the senior staff of the college, who helped us in every possible way. "
        "Their continuous supervision helped us understand both the domain and the engineering practices required for this project. "
        "They also provided the necessary information, guidance and encouragement throughout the work."
    )
    add_body(doc, text)
    add_body(
        doc,
        f"We take this opportunity to offer our sincere thanks and deep sense of gratitude to {GUIDE} for attending to us "
        f"throughout the course of this project. We make a special mention of {HOD}, Head of the Department, for providing us a "
        "platform and the academic environment required to complete this project successfully. We also thank the lab maintenance "
        "staff for assisting us with the hardware and software issues encountered during the work."
    )
    add_body(
        doc,
        "We are thankful to the respected project coordinator and the faculty members who gave us the opportunity to present this "
        "project and to our classmates for their constructive feedback during the demonstration and review sessions. Finally, we "
        "express our gratitude to our families for their patience and support."
    )
    for _ in range(4):
        doc.add_paragraph()
    for name, roll in TEAM:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        set_run_font(p.add_run(f"{name} ({roll})"), 12)


def abstract(doc):
    add_heading(doc, "ABSTRACT", 1)
    doc.add_paragraph()
    add_body(
        doc,
        "SERVANA is a full-stack local-services marketplace designed to connect employers and workers through a single, role-based "
        "web application. The project addresses the fragmentation of local hiring by bringing job posts, applications, direct "
        "hiring requests, service listings, bookings, equipment rentals, payments, private messaging and notifications into one "
        "workflow. The backend is a Django REST API backed entirely by PostgreSQL, and the frontend is a Vite-based React 18 single-page "
        "application styled with Tailwind CSS."
    )
    add_body(
        doc,
        "The system recognises two authoritative roles, EMPLOYER and EMPLOYEE. Employers can publish jobs, discover workers, review "
        "applications, send hiring requests, create service bookings, manage rentals, track payments and communicate with workers. "
        "Employees can search for work, apply to jobs, respond to hiring requests, publish services and rental listings, maintain "
        "availability, follow their work history and receive reviews. Dashboard statistics are drawn only from the dedicated employer "
        "and employee dashboard APIs, ensuring that the figures shown in the interface come from server-side records."
    )
    add_body(
        doc,
        "Security and data integrity were treated as first-class requirements. A short-lived JWT access token is held in browser memory "
        "only; the long-lived refresh token is stored in an httpOnly cookie named servana_refresh_token. The backend role is "
        "authoritative, client-supplied role fields are ignored, and all marketplace records are persisted in PostgreSQL. Messaging is "
        "private and interaction-scoped: a conversation is created only after an application, hiring request, booking or rental request "
        "exists between a verified employer and a verified employee. Reviews are permitted only against completed bookings."
    )
    add_body(
        doc,
        "Payments are deliberately conservative. Additional code changes are required before live gateway use. In the default TEST mode, "
        "orders are labelled TEST_MODE drafts, verification is disabled and no payment is ever represented as a real-world success. "
        "The project was verified locally with 42 backend tests, Django deployment checks, a production frontend build and browser-level "
        "workflow checks. No production deployment was performed as part of this report. SERVANA therefore stands as a complete local "
        "demonstration of a relational, role-safe marketplace with clearly documented boundaries for future production work."
    )
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    set_run_font(p.add_run("Keywords: "), 12, True)
    p.add_run("Django REST Framework, React, PostgreSQL, JWT, role-based access control, bookings, rentals, TEST-mode payments.")


def abbreviations(doc):
    add_heading(doc, "LIST OF ABBREVIATIONS", 1)
    doc.add_paragraph()
    pairs = [
        ("SERVANA", "A Full-Stack Local Services Marketplace"),
        ("API", "Application Programming Interface"),
        ("B.Tech.", "Bachelor of Technology"),
        ("CSE", "Computer Science and Engineering"),
        ("CRUD", "Create, Read, Update, Delete"),
        ("CSRF", "Cross-Site Request Forgery"),
        ("CSS", "Cascading Style Sheets"),
        ("DFD", "Data Flow Diagram"),
        ("ER", "Entity-Relationship"),
        ("GUI", "Graphical User Interface"),
        ("HTML", "Hypertext Markup Language"),
        ("HTTP", "Hypertext Transfer Protocol"),
        ("HTTPS", "Hypertext Transfer Protocol Secure"),
        ("JWT", "JSON Web Token"),
        ("ORM", "Object-Relational Mapping"),
        ("REST", "Representational State Transfer"),
        ("SQL", "Structured Query Language"),
        ("TDD", "Test-Driven Development"),
        ("BDD", "Behavior-Driven Development"),
        ("UI", "User Interface"),
        ("UX", "User Experience"),
        ("UUID", "Universally Unique Identifier"),
        ("Vite", "Frontend build tool and development server"),
    ]
    table = doc.add_table(rows=1, cols=2)
    table.style = "Table Grid"
    table.autofit = False
    for i, text in enumerate(("Abbreviation", "Expansion")):
        cell = table.rows[0].cells[i]
        cell.width = Inches(2.0 if i == 0 else 4.5)
        set_cell_shading(cell, "1E3A5F")
        set_run_font(cell.paragraphs[0].add_run(text), 10, True, color=(255, 255, 255))
    for abbr, expansion in pairs:
        cells = table.add_row().cells
        cells[0].width = Inches(2.0)
        cells[1].width = Inches(4.5)
        set_run_font(cells[0].paragraphs[0].add_run(abbr), 10, True)
        set_run_font(cells[1].paragraphs[0].add_run(expansion), 10)


def contents(doc):
    add_heading(doc, "CONTENTS", 1)
    doc.add_paragraph()
    p = doc.add_paragraph()
    add_field(p, r' TOC \o "1-3" \h \z \u ', "Right-click and choose Update Field to generate the table of contents.")


def render_content(doc):
    seen_h1 = False
    prev_was_pagebreak = False
    i = 0
    while i < len(CONTENT):
        item = CONTENT[i]
        kind = item[0]

        if (
            kind == "p"
            and i + 1 < len(CONTENT)
            and CONTENT[i + 1][0] == "figure"
            and resolve_figure(CONTENT[i + 1][1]) is not None
            and is_screenshot_path(resolve_figure(CONTENT[i + 1][1]))
        ):
            pairs = []
            while (
                i + 1 < len(CONTENT)
                and CONTENT[i][0] == "p"
                and CONTENT[i + 1][0] == "figure"
                and resolve_figure(CONTENT[i + 1][1]) is not None
                and is_screenshot_path(resolve_figure(CONTENT[i + 1][1]))
            ):
                pairs.append((CONTENT[i][1], CONTENT[i + 1][1]))
                i += 2
            add_screenshot_grid(doc, pairs)
            prev_was_pagebreak = False
            continue

        if kind == "pagebreak":
            add_page_break(doc)
            prev_was_pagebreak = True
            i += 1
            continue
        if kind == "h1":
            text = item[1]
            if seen_h1 and not prev_was_pagebreak:
                add_page_break(doc)
            seen_h1 = True
            add_heading(doc, text, 1)
        elif kind == "h2":
            add_heading(doc, item[1], 2)
        elif kind == "h3":
            add_heading(doc, item[1], 3)
        elif kind == "h4":
            add_heading(doc, item[1], 4)
        elif kind == "p":
            add_body(doc, item[1])
        elif kind == "bullet":
            add_bullet(doc, item[1])
        elif kind == "table":
            add_table(doc, item[1])
        elif kind == "figure":
            add_figure(doc, item[1])
        else:
            raise ValueError(f"Unknown content tuple kind: {kind}")
        prev_was_pagebreak = False
        i += 1


def set_update_fields(doc):
    settings = doc.settings.element
    node = settings.find(qn("w:updateFields"))
    if node is None:
        node = OxmlElement("w:updateFields")
        settings.append(node)
    node.set(qn("w:val"), "true")


def main():
    doc = Document(TEMPLATE)
    clear_body(doc)
    configure_styles(doc)

    doc.core_properties.title = TITLE
    doc.core_properties.subject = "B.Tech CSE Project Report"
    doc.core_properties.author = ", ".join(name for name, _ in TEAM)
    doc.core_properties.keywords = "SERVANA, Django, React, PostgreSQL, local services marketplace"

    configure_section(doc.sections[0], first=True)
    title_page(doc)

    front = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section(front, roman=True)
    declaration(doc)
    add_page_break(doc)
    certificate(doc)
    add_page_break(doc)
    acknowledgement(doc)
    add_page_break(doc)
    abstract(doc)
    add_page_break(doc)
    abbreviations(doc)
    add_page_break(doc)
    contents(doc)

    body = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section(body)
    render_content(doc)

    set_update_fields(doc)
    doc.save(OUTPUT)
    print(f"Saved {OUTPUT}")


if __name__ == "__main__":
    main()
