require('dotenv').config();
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const path = require('path');
const { sequelize } = require('./models');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'development-secret-change-me',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(flash());
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.success = req.flash('success')[0];
  res.locals.error = req.flash('error')[0];
  next();
});
app.use(require('./routes/authRoutes'));
app.use(require('./routes/adminRoutes'));
app.use(require('./routes/projectRoutes'));
app.get('/', (req, res) => res.redirect(req.session.user ? '/dashboard' : '/login'));
app.use((req, res) => res.status(404).send('Page not found'));

const port = process.env.PORT || 3000;
sequelize.authenticate().then(() => {
  app.listen(port, () => console.log(`FYP Portal running at http://localhost:${port}`));
}).catch(err => {
  console.error('Database connection failed:', err.message);
  process.exit(1);
});
