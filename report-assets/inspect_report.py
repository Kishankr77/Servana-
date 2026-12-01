from docx import Document

doc = Document(r"E:\Servana1\SERVANA_Project_Report.docx")
paras = [p.text for p in doc.paragraphs]
print("FIRST 24:")
for i, t in enumerate(paras[:24]):
    print(i, repr(t[:120]))
idx = next(i for i, t in enumerate(paras) if t.strip() == "CONTENTS")
print("\nTOC AREA:")
for i in range(idx, min(idx + 28, len(paras))):
    print(i, repr(paras[i][:140]))
print("\nLAST 12:")
for i, t in enumerate(paras[-12:], start=len(paras) - 12):
    print(i, repr(t[:120]))
