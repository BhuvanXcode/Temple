import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-college-project';

// Database Setup
const db = new Database('temple.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'devotee'
  );

  CREATE TABLE IF NOT EXISTS slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    availableSeats INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    slotId INTEGER NOT NULL,
    tickets INTEGER DEFAULT 1,
    paymentStatus TEXT DEFAULT 'PENDING',
    status TEXT DEFAULT 'CONFIRMED',
    qrCode TEXT,
    FOREIGN KEY (userId) REFERENCES users (id),
    FOREIGN KEY (slotId) REFERENCES slots (id)
  );
`);

// Migration: Add tickets column if it doesn't exist
try {
  db.exec('ALTER TABLE bookings ADD COLUMN tickets INTEGER DEFAULT 1');
} catch (e: any) {
  // Ignore error if column already exists
}

// Seed initial admin if not exists
const adminEmail = 'admin@temple.com';
const existingAdmin = db.prepare('SELECT * FROM users WHERE email = ?').get(adminEmail);
if (!existingAdmin) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run('Admin', adminEmail, hashedPassword, 'admin');
}

// Middleware
const authenticate = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const isAdmin = (req: any, res: any, next: any) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  next();
};

// --- API Endpoints ---

// Auth
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  try {
    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(name, email, hashedPassword);
    res.json({ id: result.lastInsertRowid, message: 'User registered successfully' });
  } catch (err: any) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.put('/api/profile', authenticate, (req: any, res: any) => {
  const { name, email, password } = req.body;
  const userId = req.user.id;

  try {
    if (password) {
      const hashedPassword = bcrypt.hashSync(password, 10);
      db.prepare('UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?').run(name, email, hashedPassword, userId);
    } else {
      db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, userId);
    }
    
    const updatedUser: any = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(userId);
    res.json({ message: 'Profile updated successfully', user: updatedUser });
  } catch (err: any) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Database error' });
  }
});

app.delete('/api/profile', authenticate, (req: any, res: any) => {
  const userId = req.user.id;
  try {
    // Delete user's bookings first (foreign key constraint)
    db.prepare('DELETE FROM bookings WHERE userId = ?').run(userId);
    // Delete user
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Slots
app.get('/api/slots', (req: any, res: any) => {
  // Check if user is admin (optional token check)
  const token = req.headers.authorization?.split(' ')[1];
  let isAdmin = false;
  if (token) {
    try {
      const decoded: any = jwt.verify(token, JWT_SECRET);
      if (decoded.role === 'admin') isAdmin = true;
    } catch (e) {}
  }

  let slots;
  if (isAdmin) {
    slots = db.prepare('SELECT * FROM slots ORDER BY date, time').all();
  } else {
    slots = db.prepare('SELECT * FROM slots WHERE availableSeats > 0 ORDER BY date, time').all();
  }
  res.json(slots);
});

app.post('/api/slots', authenticate, isAdmin, (req, res) => {
  const { date, time, availableSeats } = req.body;
  const result = db.prepare('INSERT INTO slots (date, time, availableSeats) VALUES (?, ?, ?)').run(date, time, availableSeats);
  res.json({ id: result.lastInsertRowid, message: 'Slot added successfully' });
});

app.delete('/api/slots/:id', authenticate, isAdmin, (req, res) => {
  const slotId = req.params.id;
  try {
    // Check if there are bookings for this slot
    const bookingsCount: any = db.prepare('SELECT COUNT(*) as count FROM bookings WHERE slotId = ?').get(slotId);
    if (bookingsCount.count > 0) {
      return res.status(400).json({ error: 'Cannot delete slot with existing bookings' });
    }
    
    db.prepare('DELETE FROM slots WHERE id = ?').run(slotId);
    res.json({ message: 'Slot deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Bookings
app.post('/api/book', authenticate, (req: any, res: any) => {
  const { slotId, tickets = 1 } = req.body;
  const userId = req.user.id;
  const numTickets = parseInt(tickets, 10);

  if (isNaN(numTickets) || numTickets <= 0) {
    return res.status(400).json({ error: 'Invalid number of tickets' });
  }

  const slot: any = db.prepare('SELECT * FROM slots WHERE id = ?').get(slotId);
  if (!slot || slot.availableSeats < numTickets) {
    return res.status(400).json({ error: 'Not enough seats available' });
  }

  const result = db.prepare('INSERT INTO bookings (userId, slotId, tickets) VALUES (?, ?, ?)').run(userId, slotId, numTickets);
  
  // Decrease available seats
  db.prepare('UPDATE slots SET availableSeats = availableSeats - ? WHERE id = ?').run(numTickets, slotId);

  res.json({ bookingId: result.lastInsertRowid, message: 'Booking created' });
});

app.get('/api/my-bookings', authenticate, (req: any, res: any) => {
  const userId = req.user.id;
  const bookings = db.prepare(`
    SELECT b.*, s.date, s.time 
    FROM bookings b 
    JOIN slots s ON b.slotId = s.id 
    WHERE b.userId = ?
    ORDER BY b.id DESC
  `).all(userId);
  res.json(bookings);
});

app.get('/api/all-bookings', authenticate, isAdmin, (req, res) => {
  const bookings = db.prepare(`
    SELECT b.*, u.name as userName, u.email as userEmail, s.date, s.time 
    FROM bookings b 
    JOIN users u ON b.userId = u.id
    JOIN slots s ON b.slotId = s.id
    ORDER BY b.id DESC
  `).all();
  res.json(bookings);
});

app.get('/api/bookings/:id', authenticate, (req: any, res: any) => {
  const bookingId = req.params.id;
  const booking: any = db.prepare(`
    SELECT b.*, u.name as userName, s.date, s.time 
    FROM bookings b 
    JOIN users u ON b.userId = u.id
    JOIN slots s ON b.slotId = s.id
    WHERE b.id = ?
  `).get(bookingId);
  
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  
  // Allow admin or the owner to view
  if (req.user.role !== 'admin' && booking.userId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  res.json(booking);
});

app.delete('/api/bookings/:id', authenticate, isAdmin, (req: any, res: any) => {
  const bookingId = req.params.id;
  try {
    const booking: any = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    // Restore available seats when a booking is deleted
    db.prepare('UPDATE slots SET availableSeats = availableSeats + ? WHERE id = ?').run(booking.tickets, booking.slotId);
    
    db.prepare('DELETE FROM bookings WHERE id = ?').run(bookingId);
    res.json({ message: 'Booking deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Payment (Simulated)
app.post('/api/pay', authenticate, async (req: any, res: any) => {
  const { bookingId } = req.body;
  const userId = req.user.id;

  const booking: any = db.prepare('SELECT * FROM bookings WHERE id = ? AND userId = ?').get(bookingId, userId);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (booking.paymentStatus === 'SUCCESS') return res.status(400).json({ error: 'Already paid' });

  // Generate QR Code containing booking ID
  const qrData = JSON.stringify({ bookingId: booking.id, type: 'temple-darshan-ticket' });
  const qrCodeDataUrl = await QRCode.toDataURL(qrData);

  db.prepare('UPDATE bookings SET paymentStatus = ?, qrCode = ? WHERE id = ?').run('SUCCESS', qrCodeDataUrl, bookingId);

  res.json({ message: 'Payment successful', qrCode: qrCodeDataUrl });
});

// Start Server
async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, '..', 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
