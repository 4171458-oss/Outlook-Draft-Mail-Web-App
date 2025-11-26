const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { exec } = require("child_process");

const app = express();
const PORT = 3000;

// מאפשר טפסים רגילים
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(__dirname));

// יצירת תיקיית UPLOADS אם לא קיימת
const uploadsDir = path.join(__dirname, "UPLOADS");
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// אחסון זמני של העלאת קבצים
const upload = multer({ dest: "UPLOADS/" });

// נתיב ל־OUTLOOK הקלאסי שמצאת
const OUTLOOK_PATH = `"C:\\Program Files (x86)\\Microsoft Office\\root\\Office16\\OUTLOOK.EXE"`;

// קבלת הטופס
app.post("/send", upload.single("cvFile"), (req, res) => {
    const { subject, body, recipients } = req.body;
    
    // בדיקה שהקובץ קיים
    let filePath = null;
    if (req.file) {
        filePath = path.resolve(req.file.path);
        // בדיקה שהקובץ באמת קיים
        if (!fs.existsSync(filePath)) {
            console.log("❌ קובץ לא נמצא:", filePath);
            return res.status(400).send("שגיאה: הקובץ לא נמצא");
        }
    }

    const recipientList = recipients.split(",").map(r => r.trim());

    recipientList.forEach(email => {
        let command;
        if (filePath) {
            // שימוש בנתיב מוחלט עם escape נכון
            const escapedFilePath = filePath.replace(/\\/g, "\\\\");
            command = `${OUTLOOK_PATH} /a "${escapedFilePath}" /m "${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}"`;
        } else {
            command = `${OUTLOOK_PATH} /m "${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}"`;
        }

        exec(command, (err, stdout, stderr) => {
            if (err) {
                console.log("❌ שגיאה בהרצת Outlook:", err.message);
                console.log("פקודה:", command);
            } else {
                console.log("📧 נפתחה טיוטה עבור", email);
            }
        });
    });

    res.send(`
        <!DOCTYPE html>
        <html lang="he" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <meta http-equiv="refresh" content="2;url=/">
            <title>הצלחה</title>
            <style>
                body {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    min-height: 100vh;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    color: white;
                    text-align: center;
                }
                .message {
                    background: white;
                    color: #333;
                    padding: 30px;
                    border-radius: 10px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
                }
            </style>
        </head>
        <body>
            <div class="message">
                <h2>✅ כל הטיוטות נפתחו ב-Outlook!</h2>
                <p>מעבר חזרה לדף הראשי...</p>
            </div>
        </body>
        </html>
    `);
});

// הפעלת השרת
app.listen(PORT, () => {
    console.log("שרת פועל בכתובת: http://localhost:" + PORT);
});
