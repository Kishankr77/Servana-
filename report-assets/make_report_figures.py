from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"E:\Servana1\report-assets")
OUT.mkdir(parents=True, exist_ok=True)

REGULAR = r"C:\Windows\Fonts\arial.ttf"
BOLD = r"C:\Windows\Fonts\arialbd.ttf"


def font(size, bold=False):
    return ImageFont.truetype(BOLD if bold else REGULAR, size)


def wrap(draw, text, fnt, max_width):
    words = text.split()
    lines = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if draw.textbbox((0, 0), candidate, font=fnt)[2] <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def box(draw, xy, text, fill, outline, fnt, text_color=(20, 28, 45)):
    x1, y1, x2, y2 = xy
    draw.rounded_rectangle(xy, radius=18, fill=fill, outline=outline, width=3)
    lines = wrap(draw, text, fnt, x2 - x1 - 28)
    line_h = fnt.size + 8
    total = len(lines) * line_h
    y = (y1 + y2 - total) / 2
    for line in lines:
        w = draw.textbbox((0, 0), line, font=fnt)[2]
        draw.text(((x1 + x2 - w) / 2, y), line, font=fnt, fill=text_color)
        y += line_h


def arrow(draw, start, end, color=(71, 85, 105)):
    draw.line([start, end], fill=color, width=5)
    dx, dy = end[0] - start[0], end[1] - start[1]
    if abs(dx) >= abs(dy):
        tip = (end[0] - 16 if dx > 0 else end[0] + 16, end[1])
        pts = [end, (tip[0], tip[1] - 10), (tip[0], tip[1] + 10)]
    else:
        tip = (end[0], end[1] - 16 if dy > 0 else end[1] + 16)
        pts = [end, (tip[0] - 10, tip[1]), (tip[0] + 10, tip[1])]
    draw.polygon(pts, fill=color)


def label(draw, xy, text, fnt=None, color=(71, 85, 105)):
    fnt = fnt or font(20)
    draw.text(xy, text, font=fnt, fill=color)


def title(draw, canvas, text, subtitle=None):
    f = font(34, True)
    w = draw.textbbox((0, 0), text, font=f)[2]
    draw.text(((canvas.width - w) / 2, 28), text, font=f, fill=(15, 23, 42))
    if subtitle:
        fs = font(20)
        ws = draw.textbbox((0, 0), subtitle, font=fs)[2]
        draw.text(((canvas.width - ws) / 2, 76), subtitle, font=fs, fill=(71, 85, 105))


def architecture():
    img = Image.new("RGB", (1600, 900), "white")
    d = ImageDraw.Draw(img)
    title(d, img, "SERVANA — System Architecture", "Role-based React SPA over a PostgreSQL-backed Django REST API")

    boxes = [
        ((90, 190, 360, 340), "Browser\nReact 18 SPA\nReact Router + Tailwind", (222, 242, 241), (13, 148, 136)),
        ((440, 190, 710, 340), "API Client\nAxios withCredentials\nJWT access in memory", (224, 231, 255), (59, 78, 216)),
        ((790, 190, 1060, 340), "Django REST Framework\nSerializers + Permissions\nJWT auth + CORS", (255, 244, 214), (194, 120, 3)),
        ((1130, 190, 1400, 340), "Six Django Apps\naccounts · jobs · services\nbookings · rentals · payments", (243, 232, 255), (124, 45, 205)),
        ((480, 510, 1010, 650), "PostgreSQL\nusers · profiles · jobs · applications · bookings\nlistings · rentals · payments · messages · notifications", (232, 240, 254), (30, 64, 175)),
    ]
    for xy, text, fill, outline in boxes:
        box(d, xy, text, fill, outline, font(19, True))

    for i in range(4):
        arrow(d, (boxes[i][0][2] + 6, 265), (boxes[i + 1][0][0] - 6, 265))
    arrow(d, (1265, 350), (750, 500))
    label(d, (1275, 405), "ORM queries", font(18))
    label(d, (110, 400), "HTTP/JSON on localhost", font(18))
    label(d, (430, 400), "httpOnly refresh cookie", font(18))
    label(d, (790, 400), "Server-authoritative roles", font(18))

    side = [
        ((90, 700, 470, 790), "Security boundary:\naccess token in memory; refresh cookie httpOnly", (255, 235, 235), (220, 38, 38)),
        ((560, 700, 940, 790), "Business rules:\ncompleted bookings only for reviews; TEST payments only", (235, 255, 240), (22, 163, 74)),
        ((1030, 700, 1410, 790), "Operations:\n/admin/, /api/health/, /api/ discovery", (240, 245, 255), (79, 70, 229)),
    ]
    for xy, text, fill, outline in side:
        box(d, xy, text, fill, outline, font(18, True))
    img.save(OUT / "system_architecture.png")


def workflow():
    img = Image.new("RGB", (1600, 1000), "white")
    d = ImageDraw.Draw(img)
    title(d, img, "SERVANA — Core Interaction Workflow", "A real interaction creates the context for booking, payment records and private messaging")

    steps = [
        ((650, 140, 950, 220), "User logs in\nJWT access + httpOnly refresh cookie", (224, 242, 255), (30, 64, 175)),
        ((120, 280, 470, 360), "Employer\nposts job / service request / rental request", (255, 244, 214), (194, 120, 3)),
        ((1130, 280, 1480, 360), "Employee\napplies / accepts / publishes listing", (222, 242, 241), (13, 148, 136)),
        ((480, 420, 1120, 510), "Real interaction is stored in PostgreSQL\napplication · hiring request · booking · rental request", (232, 240, 254), (79, 70, 229)),
        ((120, 580, 470, 670), "Conversation allowed\nonly for verified participants", (243, 232, 255), (124, 45, 205)),
        ((560, 580, 1040, 670), "Booking lifecycle\nPENDING → CONFIRMED → IN_PROGRESS → COMPLETED", (235, 255, 240), (22, 163, 74)),
        ((1090, 580, 1480, 670), "Payment record\nTEST_MODE draft; no real success claimed", (255, 235, 235), (220, 38, 38)),
        ((480, 760, 1120, 850), "Review permitted only after COMPLETED booking\nrating 1–5 updates reputation totals", (255, 249, 224), (194, 120, 3)),
    ]
    for xy, text, fill, outline in steps:
        box(d, xy, text, fill, outline, font(18, True))

    arrow(d, (800, 225), (295, 270))
    arrow(d, (800, 225), (1305, 270))
    arrow(d, (295, 365), (650, 410))
    arrow(d, (1305, 365), (950, 410))
    arrow(d, (800, 515), (295, 570))
    arrow(d, (800, 515), (800, 570))
    arrow(d, (800, 515), (1285, 570))
    arrow(d, (800, 675), (800, 750))
    label(d, (620, 370), "stored interaction", font(18))
    label(d, (700, 525), "opens scoped messaging", font(18))
    label(d, (840, 700), "completion gates review", font(18))
    img.save(OUT / "workflow_flowchart.png")


def er_overview():
    img = Image.new("RGB", (1600, 1050), "white")
    d = ImageDraw.Draw(img)
    title(d, img, "SERVANA — Database Overview", "All records are persisted in PostgreSQL through Django models and migrations")

    nodes = [
        ((60, 150, 330, 240), "User\nUUID · email · phone\nrole · is_verified", (224, 242, 255), (30, 64, 175)),
        ((60, 300, 330, 390), "EmployerProfile\nbusiness · location\nrating · review_count", (255, 244, 214), (194, 120, 3)),
        ((60, 450, 330, 540), "EmployeeProfile\nskills · category · pay\nrating · completed_jobs", (222, 242, 241), (13, 148, 136)),
        ((410, 150, 700, 240), "JobPost\nstatus · pay · location", (232, 240, 254), (79, 70, 229)),
        ((410, 300, 700, 390), "Application\nstatus · resume · cover", (243, 232, 255), (124, 45, 205)),
        ((410, 450, 700, 540), "HiringRequest\nstatus · salary · booking link", (255, 235, 235), (220, 38, 38)),
        ((780, 150, 1070, 240), "ServiceListing\ncategory · price · rating", (235, 255, 240), (22, 163, 74)),
        ((780, 300, 1070, 390), "Booking\nstatus · agreed amount", (255, 249, 224), (194, 120, 3)),
        ((780, 450, 1070, 540), "Review\nrating 1–5 · booking FK", (224, 242, 255), (30, 64, 175)),
        ((1150, 150, 1540, 240), "RentalListing / RentalRequest\ncategory · dates · quoted amount", (243, 232, 255), (124, 45, 205)),
        ((1150, 300, 1540, 390), "Payment / Transaction\nstatus · mode · event log", (255, 235, 235), (220, 38, 38)),
        ((1150, 450, 1540, 540), "Conversation / Message\nparticipant-scoped thread", (222, 242, 241), (13, 148, 136)),
    ]
    for xy, text, fill, outline in nodes:
        box(d, xy, text, fill, outline, font(17, True))

    connections = [
        ((330, 195), (405, 195)),
        ((330, 345), (405, 345)),
        ((330, 495), (405, 495)),
        ((700, 195), (775, 195)),
        ((700, 345), (775, 345)),
        ((700, 495), (775, 495)),
        ((1070, 195), (1145, 195)),
        ((1070, 345), (1145, 345)),
        ((1070, 495), (1145, 495)),
        ((925, 245), (925, 292)),
        ((925, 395), (925, 442)),
        ((1345, 245), (1345, 292)),
        ((1345, 395), (1345, 442)),
    ]
    for start, end in connections:
        arrow(d, start, end, color=(148, 163, 184))

    note = ((60, 660, 1540, 770), "Integrity rules: one conversation per employer–employee pair · one application per job–worker pair · one review per reviewer per booking · one payment per booking · immutable transaction log")
    box(d, *note, fill=(248, 250, 252), outline=(100, 116, 139), fnt=font(20, True))
    label(d, (60, 820), "Enums: JobStatus, ApplicationStatus, HiringStatus, BookingStatus, RentalStatus, PaymentStatus, PaymentMode", font(20))
    label(d, (60, 860), "Exact service and rental categories are enforced by migrations and API validation.", font(20))
    img.save(OUT / "database_er_overview.png")


if __name__ == "__main__":
    architecture()
    workflow()
    er_overview()
    print("Generated system_architecture.png, workflow_flowchart.png, database_er_overview.png")
