from pathlib import Path
import re
import zipfile

from docx import Document

OUTPUT = Path(r"E:\Servana1\SERVANA_Project_Report.docx")

required = [
    "SERVANA: A Full-Stack Local Services Marketplace",
    "CANDIDATE'S DECLARATION",
    "CERTIFICATE",
    "ACKNOWLEDGEMENT",
    "ABSTRACT",
    "LIST OF ABBREVIATIONS",
    "CONTENTS",
    "CHAPTER 1 INTRODUCTION",
    "CHAPTER 2 BACKGROUND AND LITERATURE REVIEW",
    "CHAPTER 3 METHODOLOGY",
    "CHAPTER 4 PROBLEM FORMULATION AND PROPOSED WORK",
    "CHAPTER 5 RESULTS AND ANALYSIS",
    "CHAPTER 6 CONCLUSION AND FUTURE WORK REFERENCES",
    "REFERENCES",
    "BIBLIOGRAPHY",
    "Mohammad Imran",
    "Kishan Kumar",
    "Mayank Shukla",
    "2301620100089",
    "2301620100081",
    "2301620100086",
    "Dr. Priyanshu Sinha",
    "Mr. Parikshit Agrawal",
]

forbidden = [
    "E-Placement",
    "deployed successfully",
    "live deployment",
    "real payment was successful",
    "Lorem ipsum",
    "[insert",
    "TBD",
]

doc = Document(OUTPUT)
text = "\n".join(p.text for p in doc.paragraphs)
for table in doc.tables:
    for row in table.rows:
        text += "\n" + " | ".join(cell.text for cell in row.cells)

missing = [item for item in required if item not in text]
bad = [item for item in forbidden if item.lower() in text.lower()]

with zipfile.ZipFile(OUTPUT) as zf:
    media = [n for n in zf.namelist() if n.startswith("word/media/")]
    document_xml = zf.read("word/document.xml").decode("utf-8", "ignore")
    settings_xml = zf.read("word/settings.xml").decode("utf-8", "ignore")

print("paragraphs", len(doc.paragraphs))
print("tables", len(doc.tables))
print("embedded_images", len(media))
print("toc_field", "TOC \\o" in document_xml)
print("update_fields", "updateFields" in settings_xml)
print("missing_required", missing)
print("forbidden_hits", bad)

assert not missing, f"Missing required strings: {missing}"
assert not bad, f"Forbidden strings found: {bad}"
assert len(media) >= 15, f"Expected at least 15 images, found {len(media)}"
assert "TOC \\o" in document_xml, "TOC field missing"
print("VERIFY_OK")
