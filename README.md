# RP Musanze College – Final Year Project Portal

Node.js + Express + Sequelize + MySQL + EJS + Bootstrap starter application.

## Included
- Login using email or student registration number.
- **Student self-registration page** at `/register`, linked from login.
- Password hashing with bcrypt.
- Role-based access for Admin, Student, Supervisor and Program Coordinator.
- Department and academic option selection during registration.
- Student proposal submission and project listing.
- Coordinator/Admin project status review.
- Basic lexical project-title/content overlap check using unique-token Dice coefficient (not NLP, semantic AI or embeddings).
- Sample seed records and demo accounts.

## Requirements
- Node.js 18 or later
- MySQL 8 (or compatible MySQL/MariaDB)
- npm

## Setup on Windows
1. Extract the ZIP.
2. Open the extracted `RP_FYP_PORTAL` folder in VS Code.
3. Create a MySQL database:
   ```sql
   CREATE DATABASE fyp_portal;
   ```
4. Copy `.env.example` to `.env`. Update DB user/password if needed.
5. In PowerShell, from the project folder:
   ```powershell
   npm install
   npm run db:setup
   npm run dev
   ```
6. Open http://localhost:3000

If `npm run db:setup` fails, check that MySQL is running and `.env` database credentials are correct. If you previously had a broken `node_modules`, remove it and reinstall:
```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
npm cache clean --force
npm install
```

## Demo logins
All demo accounts use password: `Password123!`
- Admin: `admin@rpmusanze.rp`
- Program Coordinator: `coordinator@rpmusanze.rp`
- Supervisor: `peter@rpmusanze.rp`
- Student email: `student@rpmusanze.rp`
- Student registration number: `24RP00001`

## Student registration
Visit `/register` or click **Create Student Account** on the login page. A new registration:
- creates a User with the Student role only;
- hashes the password;
- creates the linked Student profile;
- rejects duplicate emails and registration numbers;
- validates that the selected academic option belongs to the selected department.

Run `npm run db:setup` before using registration so the role, department and option seed data exist.

## Important project scope notes
This is a working academic starter project, not a production-ready institution deployment. The current version does not yet implement supervisor assignment screens, private student-supervisor messaging, secure dissertation/source-code upload workflows, full admin user management, or source-code plagiarism analysis. The text overlap check is a basic lexical comparison and must not be treated as proof of plagiarism. Add HTTPS, secure session storage, CSRF protection, upload scanning/access controls, backups and institutional account verification before deployment.
