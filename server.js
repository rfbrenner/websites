const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Health check
app.get('/health', (req, res) => res.status(200).send('OK'));

// Domain-based routing middleware
app.use((req, res, next) => {
  const host = req.hostname;
  if (host.includes('productsafetyadvisors')) req.site = 'psa';
  else if (host.includes('productsafetyexpert')) req.site = 'expert';
  else if (host.includes('rfbrenner')) req.site = 'rfbrenner';
  else req.site = 'psa'; // default
  next();
});

// Shared static files
app.use('/shared', express.static(path.join(__dirname, 'public', 'shared')));
app.use('/media', express.static(path.join(__dirname, 'media')));

// Site-specific static files
app.use((req, res, next) => {
  const sitePath = path.join(__dirname, 'public', req.site);
  express.static(sitePath)(req, res, next);
});

// Client portal passwords
const CLIENT_PASSWORDS = {
  'innovation-line': 'IL2026',
  'id-me-promotions': 'IDMe2026'
};

const CLIENT_NAMES = {
  'innovation-line': 'Innovation Line',
  'id-me-promotions': 'ID Me Promotions'
};

// Client portal login page
app.get('/portal', (req, res) => {
  if (req.site !== 'psa') {
    return res.redirect('/');
  }
  const error = req.query.error ? 'Invalid password. Please try again.' : '';
  res.sendFile(path.join(__dirname, 'public', 'psa', 'portal.html'));
});

// Client portal authentication
app.post('/portal/login', (req, res) => {
  const { client, password } = req.body;
  if (CLIENT_PASSWORDS[client] && CLIENT_PASSWORDS[client] === password) {
    req.session.portalClient = client;
    return res.redirect('/portal/dashboard');
  }
  res.redirect('/portal?error=1');
});

// Client portal dashboard
app.get('/portal/dashboard', (req, res) => {
  if (!req.session.portalClient) {
    return res.redirect('/portal');
  }
  const clientId = req.session.portalClient;
  const clientName = CLIENT_NAMES[clientId] || clientId;
  const clientDir = path.join(__dirname, 'clients', clientId);

  let files = [];
  try {
    files = fs.readdirSync(clientDir).filter(f => f.endsWith('.html'));
  } catch (e) {
    files = [];
  }

  const fileLinks = files.map(f => {
    const name = f.replace('.html', '').replace(/-/g, ' ');
    return `<li><a href="/portal/files/${f}" class="file-link">${name}</a></li>`;
  }).join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Client Portal - ${clientName} | Product Safety Advisors</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Roboto+Slab:wght@300;400;700&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/shared/css/style.css">
</head>
<body>
  <header class="site-header">
    <div class="container">
      <a href="/" class="logo">Product Safety Advisors</a>
      <nav class="main-nav">
        <button class="nav-toggle" aria-label="Toggle navigation">&#9776;</button>
        <ul class="nav-links">
          <li><a href="/">Home</a></li>
          <li><a href="/about">About</a></li>
          <li><a href="/services">Services</a></li>
          <li><a href="https://brenneronsafety.blog" target="_blank">Blog</a></li>
          <li><a href="/podcast">Podcast</a></li>
          <li><a href="/contact">Contact</a></li>
          <li><a href="/portal" class="active">Client Portal</a></li>
        </ul>
      </nav>
    </div>
  </header>
  <main>
    <section class="portal-dashboard">
      <div class="container">
        <h1>Welcome, ${clientName}</h1>
        <p>Your reports and presentations are available below.</p>
        <div class="card">
          <h2>Reports</h2>
          <ul class="file-list">
            ${fileLinks || '<li>No reports available yet.</li>'}
          </ul>
        </div>
        <p style="margin-top: 2rem;"><a href="/portal/logout" class="btn btn-secondary">Log Out</a></p>
      </div>
    </section>
  </main>
  <footer class="site-footer">
    <div class="container">
      <p>&copy; 2026 Product Safety Advisors. All rights reserved.</p>
      <p>Product Safety Advisors is a d/b/a of RFBrenner LLC</p>
    </div>
  </footer>
  <script src="/shared/js/nav.js"></script>
</body>
</html>`;
  res.send(html);
});

// Serve client files
app.get('/portal/files/:filename', (req, res) => {
  if (!req.session.portalClient) {
    return res.redirect('/portal');
  }
  const clientId = req.session.portalClient;
  const filePath = path.join(__dirname, 'clients', clientId, req.params.filename);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).send('File not found');
  }
});

// Portal logout
app.get('/portal/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/portal');
});

// Contact form handler (PSA)
app.post('/contact', (req, res) => {
  const { name, email, phone, message } = req.body;
  console.log('Contact form submission:', { name, email, phone, message, site: req.site });
  // For now, just log and redirect with thank you
  res.redirect('/contact?sent=1');
});

// Contact form handler (Expert)
app.post('/contact-expert', (req, res) => {
  const { name, email, phone, caseType, message } = req.body;
  console.log('Expert contact form submission:', { name, email, phone, caseType, message });
  res.redirect('/contact?sent=1');
});

// Robots.txt
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send(`User-agent: *
Allow: /
Disallow: /portal/
Disallow: /portal/dashboard
Disallow: /portal/files/

Sitemap: https://${req.hostname}/sitemap.xml`);
});

// Catch-all: serve site-specific HTML pages
app.get('*', (req, res) => {
  const site = req.site;
  let page = req.path === '/' ? 'index' : req.path.replace(/^\//, '').replace(/\/$/, '');

  // Try the exact file
  const filePath = path.join(__dirname, 'public', site, page + '.html');
  if (fs.existsSync(filePath)) {
    return res.sendFile(filePath);
  }

  // Try index.html for the site
  const indexPath = path.join(__dirname, 'public', site, 'index.html');
  if (fs.existsSync(indexPath) && page === 'index') {
    return res.sendFile(indexPath);
  }

  // 404
  res.status(404).sendFile(path.join(__dirname, 'public', site, '404.html'), (err) => {
    if (err) {
      res.status(404).send('<h1>Page not found</h1><p><a href="/">Return to homepage</a></p>');
    }
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT}`);
});
