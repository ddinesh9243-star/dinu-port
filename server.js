import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname));

// For TESTING: Create a mock transporter that logs emails to a file
const createMockTransporter = () => {
  return {
    sendMail: async (mailOptions) => {
      const logEntry = {
        timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        from: mailOptions.from,
        to: mailOptions.to,
        subject: mailOptions.subject,
        html: mailOptions.html
      };
      
      const logsDir = path.join(__dirname, 'email-logs');
      if (!fs.existsSync(logsDir)) {
        fs.mkdirSync(logsDir, { recursive: true });
      }
      
      const logFile = path.join(logsDir, `emails-${new Date().toISOString().split('T')[0]}.json`);
      let logs = [];
      if (fs.existsSync(logFile)) {
        logs = JSON.parse(fs.readFileSync(logFile, 'utf8'));
      }
      logs.push(logEntry);
      fs.writeFileSync(logFile, JSON.stringify(logs, null, 2));
      
      console.log(`✅ Email logged to file: ${mailOptions.to}`);
      return true;
    },
    verify: (callback) => {
      callback(null, true);
    }
  };
};

// Try real Gmail first, fallback to mock
let transporter;
let emailMode = 'MOCK'; // Default to mock mode

const realTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'd.dinesh12974@gmail.com',
    pass: 'evrj txmy rbgb vksl' // This will fail - falls back to mock
  }
});

realTransporter.verify((error, success) => {
  if (error) {
    console.log('⚠️  Gmail not configured, using TEST MODE (emails logged to file)');
    console.log('📝 Check email-logs folder to see test emails');
    console.log('📖 Read GMAIL_SETUP.md to configure real Gmail\n');
    transporter = createMockTransporter();
    emailMode = 'TEST';
  } else {
    console.log('✅ Gmail configured and ready!');
    transporter = realTransporter;
    emailMode = 'LIVE';
  }
});

// Contact Form Handler
app.post('/api/contact', async (req, res) => {
  const { name, email, phone, message } = req.body;

  // Validation
  if (!name || !email || !phone || !message) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Invalid email format' });
  }

  if (!/^\d{10}$/.test(phone.replace(/\D/g, ''))) {
    return res.status(400).json({ message: 'Phone number must be 10 digits' });
  }

  try {
    // Email to Dinesh (Portfolio Owner)
    const dineshEmailOptions = {
      from: 'd.dinesh12974@gmail.com',
      to: 'd.dinesh12974@gmail.com',
      subject: `🚀 New Lead from ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
          <div style="background: white; padding: 30px; border-radius: 10px; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #7b61ff;">New Contact Form Submission</h2>
            <hr style="border: none; border-top: 2px solid #7b61ff;">
            
            <p><strong style="color: #333;">Client Name:</strong> ${name}</p>
            <p><strong style="color: #333;">Email:</strong> <a href="mailto:${email}">${email}</a></p>
            <p><strong style="color: #333;">Phone:</strong> <a href="tel:${phone}">+91 ${phone}</a></p>
            
            <div style="background: #f9f9f9; padding: 15px; border-left: 4px solid #7b61ff; margin: 20px 0;">
              <strong style="color: #333;">Message:</strong>
              <p style="color: #555; margin-top: 10px;">${message.replace(/\n/g, '<br>')}</p>
            </div>
            
            <div style="background: #e0e7ff; padding: 15px; border-radius: 8px; margin-top: 20px;">
              <p style="margin: 0; color: #333;"><strong>⏰ Received:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
              <p style="margin: 5px 0 0 0; color: #666; font-size: 12px;">Mode: ${emailMode}</p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">This is an automated email from your portfolio contact form.</p>
          </div>
        </div>
      `
    };

    // Confirmation email to Client
    const clientEmailOptions = {
      from: 'd.dinesh12974@gmail.com',
      to: email,
      subject: '✅ Thank you for reaching out! - Dinesh Portfolio',
      html: `
        <div style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
          <div style="background: white; padding: 30px; border-radius: 10px; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #7b61ff;">Thank You, ${name}! 🙏</h2>
            <hr style="border: none; border-top: 2px solid #7b61ff;">
            
            <p style="color: #333; font-size: 16px;">I received your message and I'm excited to connect with you!</p>
            
            <div style="background: #f0f4ff; padding: 20px; border-left: 4px solid #00e0ff; margin: 20px 0; border-radius: 5px;">
              <p style="margin: 0; color: #333;"><strong>What happens next?</strong></p>
              <ul style="color: #555; margin: 15px 0 0 20px;">
                <li>I'll review your message within 24 hours</li>
                <li>I'll contact you via WhatsApp at <strong>${phone}</strong></li>
                <li>We'll discuss your project and goals</li>
                <li>I'll provide you with a custom proposal</li>
              </ul>
            </div>
            
            <div style="background: #fff0f0; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0; color: #333;"><strong>📞 Quick Contact:</strong></p>
              <p style="margin: 8px 0; color: #555;">WhatsApp: <a href="https://wa.me/917824004667" style="color: #7b61ff; text-decoration: none;">+91 7824004667</a></p>
              <p style="margin: 8px 0; color: #555;">Email: <a href="mailto:d.dinesh12974@gmail.com" style="color: #7b61ff; text-decoration: none;">d.dinesh12974@gmail.com</a></p>
            </div>
            
            <p style="color: #666; margin-top: 30px;">Looking forward to working with you!</p>
            <p style="color: #7b61ff; font-weight: bold; font-size: 18px;">- Dinesh</p>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">© 2026 Dinesh | Premium Digital Marketing Portfolio</p>
          </div>
        </div>
      `
    };

    // Send both emails
    await Promise.all([
      transporter.sendMail(dineshEmailOptions),
      transporter.sendMail(clientEmailOptions)
    ]);

    console.log(`✅ Message from ${name} (${email}) - Mode: ${emailMode}`);

    return res.status(200).json({
      message: emailMode === 'LIVE' 
        ? 'Message sent successfully!' 
        : 'Message received! (Test Mode - logged to file)',
      mode: emailMode,
      success: true
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    return res.status(500).json({
      message: 'Error processing message. Please try again.',
      error: error.message
    });
  }
});

// View logged emails
app.get('/emails', (req, res) => {
  try {
    const logsDir = path.join(__dirname, 'email-logs');
    if (!fs.existsSync(logsDir)) {
      return res.json({ message: 'No emails logged yet', emails: [] });
    }
    
    const files = fs.readdirSync(logsDir).sort().reverse();
    const latestFile = files[0];
    
    if (!latestFile) {
      return res.json({ message: 'No emails logged yet', emails: [] });
    }
    
    const content = fs.readFileSync(path.join(logsDir, latestFile), 'utf8');
    const emails = JSON.parse(content);
    
    res.json({ 
      message: `Found ${emails.length} emails`,
      file: latestFile,
      emails: emails.reverse() 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Test email endpoint
app.get('/test-email', async (req, res) => {
  try {
    await transporter.sendMail({
      from: 'd.dinesh12974@gmail.com',
      to: 'd.dinesh12974@gmail.com',
      subject: '📧 Test Email from Portfolio',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5;">
          <div style="background: white; padding: 30px; border-radius: 10px;">
            <h2 style="color: #7b61ff;">✅ Portfolio Email System Working!</h2>
            <p>This is a test email to verify the contact form email functionality.</p>
            <p><strong>Time:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
            <p>Mode: <strong>${emailMode}</strong></p>
            <p>You can now receive contact form submissions from your portfolio.</p>
            ${emailMode === 'TEST' ? '<p style="color: #d97706;"><strong>⚠️ TEST MODE:</strong> Emails are logged to a file, not actually sent. Set up Gmail for production.</p>' : ''}
          </div>
        </div>
      `
    });
    res.send(`✅ Test email ${emailMode === 'LIVE' ? 'sent' : 'logged'} successfully! Mode: ${emailMode}`);
  } catch (error) {
    res.status(500).send('❌ Error: ' + error.message);
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: '✅ Server is running', 
    emailMode: emailMode,
    timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
  });
});

// Serve index.html for root path
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║          🚀 PORTFOLIO SERVER STARTED 🚀               ║
╠════════════════════════════════════════════════════════╣
║  URL: http://localhost:${PORT}                          ║
║  Name: Dinesh Portfolio                                ║
║  Email: d.dinesh12974@gmail.com                       ║
║  Phone: +91 7824004667                                 ║
║  Mode: ${emailMode === 'LIVE' ? '📧 LIVE (Gmail)' : '🧪 TEST (File Logging)'}
╠════════════════════════════════════════════════════════╣
║  Features Enabled:                                     ║
║  ✅ Contact Form                                        ║
║  ✅ Email Notifications                                 ║
║  ✅ WhatsApp Integration                                ║
║  ✅ Mobile Responsive                                   ║
║  ✅ Professional Design                                 ║
╚════════════════════════════════════════════════════════╝
  `);
  
  if (emailMode === 'TEST') {
    console.log('📝 TEST MODE: Emails are logged to: email-logs/');
    console.log('📖 To enable LIVE Gmail emails, read: GMAIL_SETUP.md\n');
  } else {
    console.log('📧 LIVE MODE: Emails are sent via Gmail\n');
  }
  
  console.log('🔗 Quick Links:');
  console.log(`   Portfolio:  http://localhost:${PORT}`);
  console.log(`   Test Email: http://localhost:${PORT}/test-email`);
  console.log(`   View Emails: http://localhost:${PORT}/emails`);
  console.log(`   Health:     http://localhost:${PORT}/health\n`);
});
