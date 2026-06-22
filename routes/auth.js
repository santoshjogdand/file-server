// routes/auth.js
import express from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET, MY_USERNAME, MY_PASSWORD } from '../config.js';

const router = express.Router();

router.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (username === MY_USERNAME && password === MY_PASSWORD) {
        const token = jwt.sign({ username: username }, JWT_SECRET, { expiresIn: '2h' });
        return res.json({ message: 'Login successful', token: token });
    } else {
        return res.status(401).json({ message: 'Invalid credentials' });
    }
});

export default router;