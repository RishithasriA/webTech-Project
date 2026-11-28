from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.shared import Inches, Pt
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

OUT = "project_report.docx"

doc = Document()
section = doc.sections[0]
section.top_margin = Inches(0.75)
section.bottom_margin = Inches(0.75)
section.left_margin = Inches(0.85)
section.right_margin = Inches(0.85)

styles = doc.styles
styles["Normal"].font.name = "Times New Roman"
styles["Normal"].font.size = Pt(12)
for name in ("Title", "Heading 1", "Heading 2"):
    styles[name].font.name = "Times New Roman"

def heading(text, level=1):
    doc.add_heading(text, level=level)

def para(text="", bold_label=None):
    p = doc.add_paragraph()
    if bold_label:
        r = p.add_run(bold_label)
        r.bold = True
        p.add_run(text)
    else:
        p.add_run(text)
    return p

def bullets(items):
    for item in items:
        doc.add_paragraph(item, style="List Bullet")

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("SAI UNIVERSITY")
r.bold = True
r.font.size = Pt(18)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("School of Computing and Data Science")
r.bold = True
r.font.size = Pt(14)

doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("CAMPUS LOST AND FOUND PORTAL")
r.bold = True
r.font.size = Pt(17)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.add_run("Web Technology and Internet Programming - Individual Project")

doc.add_paragraph()
table = doc.add_table(rows=5, cols=2)
table.alignment = WD_TABLE_ALIGNMENT.CENTER
fields = [
    ("Student Name", "[ENTER YOUR NAME]"),
    ("Student ID / Roll No.", "[ENTER YOUR ID]"),
    ("Class", "B.Tech Computer Science"),
    ("Academic Year", "2026-2027"),
    ("Submission Deadline", "30 November 2026"),
]
for row, (left, right) in zip(table.rows, fields):
    row.cells[0].text = left
    row.cells[1].text = right
    for cell in row.cells:
        for run in cell.paragraphs[0].runs:
            run.font.name = "Times New Roman"

doc.add_page_break()

heading("1. Abstract")
para("The Campus Lost and Found Portal is a responsive database-driven web application for reporting lost and found belongings, discovering listings, submitting ownership claims and managing recovery requests. The system is implemented using HTML5, CSS3, JavaScript ES6+, Node.js, Express.js and MongoDB.")

heading("2. Objectives")
bullets([
    "Provide a centralized platform for campus lost and found reports.",
    "Support secure registration, login and role-based authorization.",
    "Enable keyword and multi-filter item searches.",
    "Implement a claim review workflow for administrators.",
    "Provide personal and administrator dashboards.",
    "Demonstrate date-based sorting as an additional feature.",
])

heading("3. System Analysis")
para("Users register or sign in, report items with optional image uploads, browse the public listing feed and submit claims. Administrators review claims, approve or reject requests and update item status. Passwords are hashed and protected APIs require signed JWT access tokens.")

heading("4. Technology Stack")
table = doc.add_table(rows=1, cols=2)
table.alignment = WD_TABLE_ALIGNMENT.CENTER
table.rows[0].cells[0].text = "Layer"
table.rows[0].cells[1].text = "Technology"
for left, right in [
    ("Frontend", "HTML5, CSS3, JavaScript ES6+, Fetch API"),
    ("Backend", "Node.js, Express.js"),
    ("Database", "MongoDB, Mongoose"),
    ("Authentication", "JWT, bcryptjs"),
    ("Uploads", "Multer"),
    ("Testing", "Postman"),
    ("Version control", "Git and GitHub"),
]:
    row = table.add_row()
    row.cells[0].text = left
    row.cells[1].text = right

heading("5. System Design")
para("Architecture: Browser/Responsive UI -> Express REST API -> Mongoose Models -> MongoDB.")
heading("Database Collections", level=2)
bullets([
    "users: name, email, hashed password, role and timestamps.",
    "items: title, category, description, location, date, listingType, image, status and postedBy.",
    "claims: item, claimedBy, message, status, reviewedBy, reviewedAt and timestamps.",
])

heading("API Design", level=2)
bullets([
    "POST /api/auth/register and /api/auth/login",
    "GET /api/auth/me",
    "GET and POST /api/items",
    "GET /api/items/mine",
    "PATCH /api/items/:id/status",
    "DELETE /api/items/:id",
    "POST /api/claims/:itemId",
    "GET /api/claims/mine/list",
    "GET /api/claims and GET /api/claims/stats",
    "PATCH /api/claims/:claimId/review",
])

heading("6. Implementation")
bullets([
    "Semantic HTML forms provide registration, login, searching and item reporting.",
    "CSS3 media queries provide a responsive layout.",
    "JavaScript uses async/await, the Fetch API, DOM rendering and event handling.",
    "Express middleware provides authentication, authorization and multipart image upload.",
    "Mongoose performs persistent CRUD operations.",
    "Claim approval changes the item status and rejects other pending claims.",
])

heading("7. Additional Feature")
para("Incident Date Sorting: listings can be ordered by the most recent or oldest incident date, in addition to normal recent-report sorting.")

heading("8. Security")
bullets([
    "Passwords are stored only as bcrypt hashes.",
    "JWTs protect private and administrative endpoints.",
    "Admin registration is not publicly available.",
    "Only report owners or administrators can delete reports.",
    "Uploads are limited to image MIME types and 5 MB.",
])

heading("9. Testing")
para("Postman tests cover health, successful registration, invalid registration, unauthorized item creation, item retrieval/search, invalid IDs, item creation, invalid item input, claim submission, unauthorized administration and item status update.")
heading("Postman Evidence", level=2)
para("Insert labeled screenshots from the Postman collection in this section. Capture the request URL, response status and JSON response for each test.")

heading("10. Database and Sample Records")
para("The seed utility creates an administrator, a student account and at least 10 sample item records.")
heading("Database Evidence", level=2)
para("Insert MongoDB Compass screenshots showing the users, items and claims collections and sample documents.")

heading("11. Deployment")
bullets([
    "Run npm install.",
    "Configure MONGO_URI and JWT_SECRET in a local .env file.",
    "Run npm run seed to load demo accounts and sample records.",
    "Run npm start.",
    "Deploy to an approved Node.js hosting platform and configure environment variables.",
])
para("Deployed application URL: [ENTER DEPLOYED APPLICATION URL]")
para("GitHub repository URL: [ENTER GITHUB REPOSITORY URL]")

heading("12. Screenshots")
para("Insert screenshots of the home page, mobile layout, registration/login, item creation, search/filter results, personal dashboard, administrator dashboard, claim review and MongoDB documents.")

heading("13. Results")
para("The application provides complete end-to-end reporting and claim workflows, with public access, protected user operations and role-based administration. It meets the specified full-stack, database, responsive UI and API testing requirements.")

heading("14. Conclusion")
para("The project demonstrates practical use of REST APIs, persistent database storage, authentication, authorization, responsive frontend design and image handling. The modular Express structure supports maintenance and further feature development.")

heading("15. References")
bullets([
    "MDN Web Docs - HTML, CSS and JavaScript documentation.",
    "Express.js Documentation.",
    "Mongoose Documentation.",
    "MongoDB Documentation.",
    "Postman Learning Center.",
])

heading("16. AI Assistance Disclosure")
para("AI assistance was used to help design, implement and review project source code and report structure. The student has reviewed the code, understands its operation and is responsible for the submitted project.")

heading("Declaration")
para("I declare that this is my individual academic project submission and that I can explain the implementation during the demonstration and viva.")
para("Signature: ____________________    Date: ____________________")

doc.save(OUT)
print(OUT)
