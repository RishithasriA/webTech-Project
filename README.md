# Campus Lost and Found Portal

A full-stack academic project that helps campus users report lost/found belongings, search listings and submit ownership claims.

## Technology stack
- Frontend: HTML5, CSS3, JavaScript (ES6)
- Backend: Node.js and Express.js
- Database: MongoDB with Mongoose
- Authentication: JWT and bcryptjs
- Image upload: Multer
- API testing: Postman

## Main features
1. User registration, login and logout.
2. Password hashing and JWT-protected routes.
3. Create lost/found item reports with optional image uploads.
4. Browse and search by keyword, category, location and listing type.
5. Submit claim requests for reported items.
6. Administrator endpoints to review claims (approve/reject) and update item status.
7. Responsive browser interface.
8. Personal dashboard for reports and claims.
9. Administrator dashboard with claim controls and statistics.
10. Incident-date sorting as an additional feature.

## Requirements
- Node.js (LTS recommended)
- MongoDB local installation or MongoDB Atlas account
- npm

## Setup
1. Extract the ZIP file.
2. Open the extracted `Campus_Lost_and_Found_Portal` folder in VS Code.
3. Open a terminal in that folder and run:

   ```bash
   npm install
   ```

4. Copy `.env.example` to a new file named `.env`.
5. Update `MONGO_URI` and `JWT_SECRET` in `.env`. Never upload `.env` or share database credentials.
6. Start the server:

   ```bash
   npm run dev
   ```

   Or use `npm start`.

7. Open `http://localhost:5000` in your browser.
8. Optional: run `npm run seed` to load an administrator, demo student and 10 sample item records.

## API reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register user |
| POST | `/auth/login` | Public | Login and receive JWT |
| GET | `/auth/me` | User | Get logged-in user |
| GET | `/items` | Public | List/search items |
| GET | `/items/:id` | Public | Get one item |
| GET | `/items/mine` | User | List own reports |
| POST | `/items` | User | Create report (multipart form) |
| DELETE | `/items/:id` | Owner/Admin | Delete report |
| PATCH | `/items/:id/status` | Admin | Update item status |
| POST | `/claims/:itemId` | User | Submit claim |
| GET | `/claims/mine/list` | User | View own claims |
| GET | `/claims` | Admin | View all claims |
| PATCH | `/claims/:claimId/review` | Admin | Approve/reject claim |

For protected endpoints, add this request header:

`Authorization: Bearer YOUR_JWT_TOKEN`

### Example registration JSON
```json
{
  "name": "Student Name",
  "email": "student@example.com",
  "password": "password123"
}
```

### Example login JSON
```json
{
  "email": "student@example.com",
  "password": "password123"
}
```

### Example item report
Use Postman `form-data` with keys:
- `title`
- `category`
- `description`
- `location`
- `date`
- `listingType` (`lost` or `found`)
- `image` (optional file)

### Example claim JSON
```json
{
  "message": "I lost a similar item near the library. I can provide identifying details."
}
```

### Example claim review JSON
```json
{
  "decision": "approved"
}
```

## Administrator setup
For safety, public registration always creates a normal `user` account. To promote a trusted account to admin, update that user's `role` field to `admin` in MongoDB Compass or the MongoDB shell. Do not expose an admin-registration route.

## Submission checklist
- [ ] Add your name, student ID, class and academic year to the report cover page if required by your instructor.
- [ ] Add screenshots of registration and login in Postman.
- [ ] Add screenshots of item creation, item listing/search and image upload.
- [ ] Add screenshots of claim submission and admin approval/rejection.
- [ ] Add screenshots of MongoDB collections/documents.
- [ ] Include a short project report: introduction, objectives, technology stack, modules, database design, testing and conclusion.
- [ ] Verify the project on the computer where it will be demonstrated.
- [ ] Do not include `.env`, passwords, JWT tokens, or `node_modules` in the submitted ZIP.

## Important notes
- This is a clean, runnable project package prepared from the project requirements. If your existing local project contains additional routes or changes, compare and merge them before replacing your working folder.
- Test the admin-only endpoints after promoting a test account to admin.
- Uploaded images are stored in `uploads/`. For a production deployment, use managed object storage and add stricter validation/rate limiting.
