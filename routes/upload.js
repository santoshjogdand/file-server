// routes/upload.js
import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { verifyToken } from '../middleware/auth.js';
import { TARGET_DRIVE_PATH } from '../config.js';

const router = express.Router();
const upload = multer({ dest: 'temp/' });

// Notice how clean this looks now!
router.post('/upload', verifyToken, upload.array('files', 20), async (req, res) => {
    const files = req.files;
    
    if (!files || files.length === 0) {
        return res.status(400).send('No files uploaded.');
    }

    try {
        // We use Promise.all to wait for EVERY file to finish copying
        const uploadPromises = files.map(file => {
            return new Promise((resolve, reject) => {
                const targetPath = path.join(TARGET_DRIVE_PATH, file.originalname);
                
                fs.copyFile(file.path, targetPath, (err) => {
                    // Always delete the temp file
                    fs.unlinkSync(file.path);

                    if (err) reject(err);
                    else resolve();
                });
            });
        });

        await Promise.all(uploadPromises);
        
        console.log(`User ${req.user.username} uploaded ${files.length} files.`);
        res.status(200).send('All files successfully saved directly to disk!');
    } catch (err) {
        console.error('File system write error:', err);
        return res.status(500).send('Failed to write some files to drive.');
    }
});

export default router;