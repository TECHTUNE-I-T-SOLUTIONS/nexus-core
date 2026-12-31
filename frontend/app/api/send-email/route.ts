import { NextRequest, NextResponse } from 'next/server'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://nexus-core-build.vercel.app'
const LOGO_URL = `${APP_URL}/_next/image?url=%2Flogo.png&w=48&q=75`

export async function POST(request: NextRequest) {
  try {
    const { to, subject, html, text, type, token } = await request.json()

    if (!to || !subject) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const resendApiKey = process.env.RESEND_API_KEY

    if (!resendApiKey) {
      console.error('RESEND_API_KEY not configured')
      return NextResponse.json({ error: 'Email service not configured' }, { status: 500 })
    }

    // Use provided HTML or generate from type
    let emailHtml = html
    if (!emailHtml && type) {
      emailHtml = generateEmailTemplate(type, to, token)
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'noreply@resend.dev',
        to,
        subject,
        html: emailHtml || html,
        text: text || '',
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('Resend API error:', error)
      return NextResponse.json({ error: 'Failed to send email' }, { status: response.status })
    }

    const data = await response.json()
    return NextResponse.json({ success: true, id: data.id })
  } catch (error) {
    console.error('Email sending error:', error)
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }
}

function generateEmailTemplate(type: string, email: string, token?: string): string {
  const baseUrl = APP_URL
  const logoUrl = LOGO_URL

  if (type === 'verification') {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f8f9fa; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center; }
    .logo { width: 48px; height: 48px; border-radius: 8px; background: white; margin-bottom: 16px; }
    .header h1 { color: white; margin: 0; font-size: 24px; font-weight: 600; }
    .content { padding: 40px 30px; }
    .content h2 { color: #1a1a1a; margin: 0 0 16px 0; font-size: 20px; }
    .content p { color: #4a4a4a; margin: 0 0 16px 0; }
    .button { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 24px 0; }
    .footer { background: #f8f9fa; padding: 30px; text-align: center; color: #6b7280; font-size: 14px; }
    .footer a { color: #667eea; text-decoration: none; }
    .divider { height: 1px; background: #e5e7eb; margin: 30px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${logoUrl}" alt="NEXUS CORE Logo" class="logo" />
      <h1>NEXUS CORE</h1>
    </div>
    <div class="content">
      <h2>Verify Your Email Address</h2>
      <p>Hello,</p>
      <p>Thank you for signing up for NEXUS CORE. We're excited to have you on board!</p>
      <p>To complete your registration, please verify your email address by clicking the button below:</p>
      <p style="text-align: center;">
        <a href="${baseUrl}/verify?token=${token}" class="button">Verify Email Address</a>
      </p>
      <p>Or copy and paste this link into your browser:</p>
      <p style="background: #f3f4f6; padding: 12px; border-radius: 6px; font-family: monospace; font-size: 14px; word-break: break-all;">${baseUrl}/verify?token=${token}</p>
      <p><strong>This link will expire in 30 minutes.</strong></p>
      <p>If you did not create an account with NEXUS CORE, please ignore this email.</p>
    </div>
    <div class="footer">
      <p>Best regards,<br>The NEXUS CORE Team</p>
      <div class="divider"></div>
      <p>Build reliable background workflows with NEXUS CORE</p>
      <p><a href="${baseUrl}">Visit our website</a></p>
    </div>
  </div>
</body>
</html>
    `
  }

  if (type === 'password-reset') {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f8f9fa; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 40px 30px; text-align: center; }
    .logo { width: 48px; height: 48px; border-radius: 8px; background: white; margin-bottom: 16px; }
    .header h1 { color: white; margin: 0; font-size: 24px; font-weight: 600; }
    .content { padding: 40px 30px; }
    .content h2 { color: #1a1a1a; margin: 0 0 16px 0; font-size: 20px; }
    .content p { color: #4a4a4a; margin: 0 0 16px 0; }
    .button { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 24px 0; }
    .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 24px 0; border-radius: 4px; }
    .footer { background: #f8f9fa; padding: 30px; text-align: center; color: #6b7280; font-size: 14px; }
    .footer a { color: #f5576c; text-decoration: none; }
    .divider { height: 1px; background: #e5e7eb; margin: 30px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${logoUrl}" alt="NEXUS CORE Logo" class="logo" />
      <h1>NEXUS CORE</h1>
    </div>
    <div class="content">
      <h2>Reset Your Password</h2>
      <p>Hello,</p>
      <p>We received a request to reset the password for your NEXUS CORE account associated with <strong>${email}</strong>.</p>
      <p>Click the button below to reset your password:</p>
      <p style="text-align: center;">
        <a href="${baseUrl}/reset-password?token=${token}" class="button">Reset Password</a>
      </p>
      <p>Or copy and paste this link into your browser:</p>
      <p style="background: #f3f4f6; padding: 12px; border-radius: 6px; font-family: monospace; font-size: 14px; word-break: break-all;">${baseUrl}/reset-password?token=${token}</p>
      <div class="warning">
        <p style="margin: 0;"><strong>This link will expire in 30 minutes.</strong></p>
      </div>
      <p>If you did not request a password reset, please ignore this email. Your password will remain unchanged.</p>
    </div>
    <div class="footer">
      <p>Best regards,<br>The NEXUS CORE Team</p>
      <div class="divider"></div>
      <p>Build reliable background workflows with NEXUS CORE</p>
      <p><a href="${baseUrl}">Visit our website</a></p>
    </div>
  </div>
</body>
</html>
    `
  }

  return html || ''
}

