// routes/files.js
import express from 'express';
import fs from 'fs';
import path from 'path';
import { verifyToken } from '../middleware/auth.js';
import { TARGET_DRIVE_PATH } from '../config.js';

const router = express.Router();

// 1. Route to list all files in the directory
router.get('/files', verifyToken, (req, res) => {
    fs.readdir(TARGET_DRIVE_PATH, (err, items) => {
        if (err) return res.status(500).send('Unable to scan directory');

        // Filter out folders and get file sizes
        const files = items.map(item => {
            const itemPath = path.join(TARGET_DRIVE_PATH, item);
            const stats = fs.statSync(itemPath);
            return {
                name: item,
                size: stats.size,
                isDirectory: stats.isDirectory()
            };
        }).filter(item => !item.isDirectory); // Only send actual files

        res.json(files);
    });
});

// 2. Route to download a specific file
router.get('/download/:filename', verifyToken, (req, res) => {
    const fileName = req.params.filename;
    const filePath = path.join(TARGET_DRIVE_PATH, fileName);

    // Security check: Prevent path traversal attacks (e.g., trying to download ../../../etc/passwd)
    if (!filePath.startsWith(TARGET_DRIVE_PATH)) {
        return res.status(403).send('Invalid file path.');
    }

    if (fs.existsSync(filePath)) {
        res.download(filePath); // Express handles the file streaming automatically!
    } else {
        res.status(404).send('File not found.');
    }
});
// 3. Route to delete a specific file
router.delete('/files/:filename', verifyToken, (req, res) => {
    const fileName = req.params.filename;
    const filePath = path.join(TARGET_DRIVE_PATH, fileName);

    // CRITICAL SECURITY: Prevent path traversal attacks so users can't delete outside the folder
    if (!filePath.startsWith(TARGET_DRIVE_PATH)) {
        return res.status(403).send('Invalid file path.');
    }

    if (fs.existsSync(filePath)) {
        try {
            fs.unlinkSync(filePath); // This physically deletes the file from Fedora
            res.status(200).send('File deleted successfully.');
        } catch (err) {
            console.error('Delete error:', err);
            res.status(500).send('Failed to delete file from disk.');
        }
    } else {
        res.status(404).send('File not found.');
    }
});
export default router;