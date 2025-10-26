const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs-extra');
const multer = require('multer');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

const upload = multer({ dest: 'uploads/' });
const dataFile = './data/loans.json';

if (!fs.existsSync(dataFile)) fs.writeJsonSync(dataFile, []);

// Register/Login
app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  const users = await fs.readJson(dataFile);

  if (users.find(u => u.email === email))
    return res.status(400).json({ message: 'Email already exists' });

  users.push({ name, email, password, status: 'Not Applied', documents: [] });
  await fs.writeJson(dataFile, users);
  res.json({ message: 'Registered successfully' });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const users = await fs.readJson(dataFile);

  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  res.json({ message: 'Login successful', user });
});

// Apply for Loan
app.post('/api/apply-loan', async (req, res) => {
  const { email, amount, type, tenure } = req.body;
  const users = await fs.readJson(dataFile);

  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: 'User not found' });

  user.loan = { amount, type, tenure, status: 'Submitted' };
  user.status = 'Submitted';
  await fs.writeJson(dataFile, users);
  res.json({ message: 'Loan application submitted' });
});

// Upload Documents
app.post('/api/upload-docs', upload.single('document'), async (req, res) => {
  const { email } = req.body;
  const users = await fs.readJson(dataFile);

  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: 'User not found' });

  user.documents.push(req.file.filename);
  await fs.writeJson(dataFile, users);
  res.json({ message: 'Document uploaded' });
});

// Track Loan Status
app.get('/api/status/:email', async (req, res) => {
  const users = await fs.readJson(dataFile);
  const user = users.find(u => u.email === req.params.email);
  if (!user || !user.loan)
    return res.status(404).json({ message: 'No loan found' });

  res.json({ status: user.loan.status });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
