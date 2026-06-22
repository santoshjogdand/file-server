// index.js
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import uploadRoutes from './routes/upload.js';
import fileRoutes from './routes/files.js';
import path from 'path';
import fs from 'fs';
import https from 'https';

const app = express();

const sslOptions = {
  key: fs.readFileSync('./server.key'),
  cert: fs.readFileSync('./server.crt')
};

// Basic Middleware
app.use(express.json()); 
app.use(cors({ origin: '*' }));
app.use(express.static('dist'));

// Mount the Routes
app.use('/', authRoutes);   // This will handle the /login path
app.use('/', uploadRoutes); // This will handle the /upload path
app.use('/', fileRoutes);
app.get('*', (req, res) => {
    res.sendFile(path.resolve('dist', 'index.html'));
});

// Read your SSL certificate files

const PORT = 5000;
https.createServer(sslOptions, app).listen(PORT, () => {
    console.log(`Secure server running on https://YOUR_IP:${PORT}`);
});
// app.listen(PORT, () => console.log(`Server running on port ${PORT}`));