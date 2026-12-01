from docx import Document

path = r"E:\Servana1\report-assets\Project_Report_Format_Template.docx"
doc = Document(path)
sec = doc.sections[0]
print("sections", len(doc.sections))
print("page", sec.page_width.inches, sec.page_height.inches)
print("margins", sec.top_margin.inches, sec.bottom_margin.inches, sec.left_margin.inches, sec.right_margin.inches)
print("paragraphs", len(doc.paragraphs), "tables", len(doc.tables))
for i, p in enumerate(doc.paragraphs[:25]):
    print(i, repr(p.style.name), repr(p.text[:80]))
for name in ["Normal", "Heading 1", "Heading 2", "Heading 3", "Title", "List Bullet", "Caption"]:
    try:
        st = doc.styles[name]
        print(name, st.font.name, st.font.size.pt if st.font.size else None)
    except Exception as exc:
        print(name, "ERR", exc)
