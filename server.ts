import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";

import { Resend } from 'resend';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Email route
  app.post("/api/send-attendance-email", async (req, res) => {
    const { studentName, studentEmail, status, date, teacherName } = req.body;
    
    const RESEND_API_KEY = process.env.RESEND_API_KEY;

    if (!RESEND_API_KEY) {
      console.error("RESEND_API_KEY is not configured");
      return res.status(500).json({ error: "Email service not configured" });
    }

    const resend = new Resend(RESEND_API_KEY);

    try {
      const { data, error } = await resend.emails.send({
        from: 'AttendPro <notifications@resend.dev>',
        to: [studentEmail],
        subject: `[ATTENDPRO] Attendance Notification: ${status} on ${date}`,
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&display=swap');
                body { font-family: 'Inter', sans-serif; -webkit-font-smoothing: antialiased; margin: 0; padding: 0; background-color: #f9fafb; }
                .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #f3f4f6; }
                .header { background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); padding: 40px; text-align: center; }
                .logo { font-size: 28px; font-weight: 800; color: #ffffff; letter-spacing: -0.05em; margin: 0; }
                .content { padding: 40px; text-align: left; }
                .greeting { font-size: 18px; color: #111827; margin-bottom: 8px; }
                .message { font-size: 16px; color: #4b5563; line-height: 1.6; margin-bottom: 32px; }
                .status-card { background-color: #f3f4f6; border-radius: 20px; padding: 32px; text-align: center; border: 1px solid #e5e7eb; position: relative; }
                .status-label { font-size: 12px; font-weight: 800; color: #6b7280; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 12px; }
                .status-value { font-size: 40px; font-weight: 800; margin: 0; letter-spacing: -0.02em; }
                .status-present { color: #059669; }
                .status-absent { color: #dc2626; }
                .meta { margin-top: 32px; padding-top: 32px; border-top: 1px solid #f3f4f6; display: flex; justify-content: space-between; align-items: center; }
                .meta-item { text-align: left; }
                .meta-label { font-size: 10px; font-weight: 800; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.05em; }
                .meta-value { font-size: 14px; font-weight: 700; color: #374151; margin-top: 4px; }
                .footer { padding: 32px; background-color: #f9fafb; text-align: center; font-size: 12px; color: #9ca3af; }
                .pulse { width: 8px; height: 8px; background-color: #10b981; border-radius: 50%; display: inline-block; margin-right: 6px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1 class="logo">AttendPro</h1>
                </div>
                <div class="content">
                  <p class="greeting">Hello ${studentName},</p>
                  <p class="message">This is a real-time notification regarding your attendance session. A new record has been successfully logged into the system.</p>
                  
                  <div class="status-card">
                    <div class="status-label">Recorded Status</div>
                    <h2 class="status-value ${status.toLowerCase() === 'present' ? 'status-present' : 'status-absent'}">
                      ${status}
                    </h2>
                  </div>

                  <div class="meta">
                    <div class="meta-item">
                      <div class="meta-label">Date</div>
                      <div class="meta-value">${date}</div>
                    </div>
                    <div class="meta-item" style="text-align: right;">
                      <div class="meta-label">Verified By</div>
                      <div class="meta-value">${teacherName}</div>
                    </div>
                  </div>
                </div>
                <div class="footer">
                  <p><span class="pulse"></span> Secure Transaction • Verified by AttendPro</p>
                  <p style="margin-top: 12px;">© 2026 AttendPro Management Systems. All rights reserved.</p>
                </div>
              </div>
            </body>
          </html>
        `,
      });

      if (error) {
        console.error("Resend error:", error);
        return res.status(400).json({ error: error.message });
      }

      res.json({ success: true, id: data?.id });
    } catch (err) {
      console.error("Server error sending email:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
