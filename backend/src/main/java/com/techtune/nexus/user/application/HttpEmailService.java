package com.techtune.nexus.user.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.techtune.nexus.config.EmailProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional
@ConditionalOnProperty(prefix = "nexus.auth.email", name = "enabled", havingValue = "true")
public class HttpEmailService {

    private static final Logger logger = LoggerFactory.getLogger(HttpEmailService.class);
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final EmailProperties emailProperties;
    private final RestTemplate restTemplate;
    private final String resendApiKey;
    private final String frontendUrl;

    public HttpEmailService(EmailProperties emailProperties, RestTemplate restTemplate) {
        this.emailProperties = emailProperties;
        this.restTemplate = restTemplate;
        this.resendApiKey = System.getenv("RESEND_API_KEY");
        String url = System.getenv("FRONTEND_URL");
        if (url != null && url.endsWith("/")) {
            url = url.substring(0, url.length() - 1);
        }
        this.frontendUrl = url;
    }

    public void sendVerificationEmail(String to, String verificationToken) {
        if (!emailProperties.isEnabled() || !emailProperties.isVerificationEnabled()) {
            logger.info("Email verification disabled, skipping email to: {}", to);
            return;
        }

        if (resendApiKey == null || resendApiKey.isBlank()) {
            logger.warn("RESEND_API_KEY not configured, skipping email to: {}", to);
            return;
        }

        if (frontendUrl == null || frontendUrl.isBlank()) {
            logger.warn("FRONTEND_URL not configured, skipping email to: {}", to);
            return;
        }

        try {
            String verificationUrl = String.format("%s/verify?token=%s", frontendUrl, verificationToken);
            String html = buildVerificationEmailHtml(verificationUrl, emailProperties.getTokenExpirationMinutes());

            sendEmailViaResend(to, "Verify Your NEXUS CORE Account", html);
            logger.info("Verification email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send verification email to: {}", to, e);
            throw new RuntimeException("Failed to send verification email", e);
        }
    }

    public void sendWelcomeEmail(String to, String name) {
        if (!emailProperties.isEnabled()) {
            logger.info("Email disabled, skipping welcome email to: {}", to);
            return;
        }

        if (resendApiKey == null || resendApiKey.isBlank()) {
            logger.warn("RESEND_API_KEY not configured, skipping welcome email to: {}", to);
            return;
        }

        if (frontendUrl == null || frontendUrl.isBlank()) {
            logger.warn("FRONTEND_URL not configured, skipping welcome email to: {}", to);
            return;
        }

        try {
            String html = buildWelcomeEmailHtml(name);
            sendEmailViaResend(to, "Welcome to NEXUS CORE!", html);
            logger.info("Welcome email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send welcome email to: {}", to, e);
            // Don't throw - welcome email is not critical
        }
    }

    public void sendPasswordResetEmail(String to, String resetToken) {
        if (!emailProperties.isEnabled() || !emailProperties.isPasswordResetEnabled()) {
            logger.info("Password reset email disabled, skipping email to: {}", to);
            return;
        }

        if (resendApiKey == null || resendApiKey.isBlank()) {
            logger.warn("RESEND_API_KEY not configured, skipping email to: {}", to);
            return;
        }

        if (frontendUrl == null || frontendUrl.isBlank()) {
            logger.warn("FRONTEND_URL not configured, skipping email to: {}", to);
            return;
        }

        try {
            String resetUrl = String.format("%s/reset-password?token=%s", frontendUrl, resetToken);
            String html = buildPasswordResetEmailHtml(resetUrl, emailProperties.getTokenExpirationMinutes());

            sendEmailViaResend(to, "Reset Your NEXUS CORE Password", html);
            logger.info("Password reset email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send password reset email to: {}", to, e);
            throw new RuntimeException("Failed to send password reset email", e);
        }
    }

    public void sendJobCompletionEmail(String to, String jobTitle, String status, String jobId) {
        if (!emailProperties.isEnabled()) {
            logger.info("Email disabled, skipping job completion email to: {}", to);
            return;
        }

        if (resendApiKey == null || resendApiKey.isBlank()) {
            logger.warn("RESEND_API_KEY not configured, skipping job completion email to: {}", to);
            return;
        }

        if (frontendUrl == null || frontendUrl.isBlank()) {
            logger.warn("FRONTEND_URL not configured, skipping job completion email to: {}", to);
            return;
        }

        try {
            String jobUrl = String.format("%s/dashboard/jobs/%s", frontendUrl, jobId);
            String html = buildJobCompletionEmailHtml(jobTitle, status, jobUrl);
            String subject = String.format("Job %s: %s", status.toUpperCase(), jobTitle);
            sendEmailViaResend(to, subject, html);
            logger.info("Job completion email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send job completion email to: {}", to, e);
            // Don't throw - notifications are not critical
        }
    }

    public void sendJobFailureEmail(String to, String jobTitle, String errorMessage, String jobId) {
        if (!emailProperties.isEnabled()) {
            logger.info("Email disabled, skipping job failure email to: {}", to);
            return;
        }

        if (resendApiKey == null || resendApiKey.isBlank()) {
            logger.warn("RESEND_API_KEY not configured, skipping job failure email to: {}", to);
            return;
        }

        if (frontendUrl == null || frontendUrl.isBlank()) {
            logger.warn("FRONTEND_URL not configured, skipping job failure email to: {}", to);
            return;
        }

        try {
            String jobUrl = String.format("%s/dashboard/jobs/%s", frontendUrl, jobId);
            String html = buildJobFailureEmailHtml(jobTitle, errorMessage, jobUrl);
            sendEmailViaResend(to, "Job Failed: " + jobTitle, html);
            logger.info("Job failure email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send job failure email to: {}", to, e);
            // Don't throw - notifications are not critical
        }
    }

    public void sendScheduleExecutionEmail(String to, String scheduleTitle, String status, String scheduleId) {
        if (!emailProperties.isEnabled()) {
            logger.info("Email disabled, skipping schedule execution email to: {}", to);
            return;
        }

        if (resendApiKey == null || resendApiKey.isBlank()) {
            logger.warn("RESEND_API_KEY not configured, skipping schedule execution email to: {}", to);
            return;
        }

        if (frontendUrl == null || frontendUrl.isBlank()) {
            logger.warn("FRONTEND_URL not configured, skipping schedule execution email to: {}", to);
            return;
        }

        try {
            String scheduleUrl = String.format("%s/dashboard/schedules/%s", frontendUrl, scheduleId);
            String html = buildScheduleExecutionEmailHtml(scheduleTitle, status, scheduleUrl);
            String subject = String.format("Schedule Execution %s: %s", status.toUpperCase(), scheduleTitle);
            sendEmailViaResend(to, subject, html);
            logger.info("Schedule execution email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send schedule execution email to: {}", to, e);
            // Don't throw - notifications are not critical
        }
    }

    private void sendEmailViaResend(String to, String subject, String html) {
        String resendApiUrl = "https://api.resend.com/emails";

        logger.info("Sending email via Resend to: {}", to);

        Map<String, Object> payload = new HashMap<>();
        payload.put("from", emailProperties.getFrom() != null ? emailProperties.getFrom() : "noreply@resend.dev");
        payload.put("to", to);
        payload.put("subject", subject);
        payload.put("html", html);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Bearer " + resendApiKey);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);

        try {
            ResponseEntity<String> response = restTemplate.postForEntity(resendApiUrl, request, String.class);

            logger.info("Resend API response status: {}", response.getStatusCode());

            if (response.getStatusCode().is2xxSuccessful()) {
                logger.info("Email sent successfully via Resend");
            } else {
                logger.error("Resend API returned status: {}, body: {}", response.getStatusCode(), response.getBody());
                throw new RuntimeException("Resend API returned status: " + response.getStatusCode());
            }
        } catch (Exception e) {
            logger.error("Failed to send email via Resend", e);
            throw new RuntimeException("Failed to send email", e);
        }
    }

    private String buildVerificationEmailHtml(String verificationUrl, int expirationMinutes) {
        return String.format(
            "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "  <meta charset='UTF-8'>" +
            "  <style>" +
            "    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }" +
            "    .container { max-width: 600px; margin: 0 auto; padding: 20px; }" +
            "    .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px; }" +
            "    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }" +
            "  </style>" +
            "</head>" +
            "<body>" +
            "  <div class='container'>" +
            "    <h2>Verify your NEXUS CORE account</h2>" +
            "    <p>Hello,</p>" +
            "    <p>Please verify your email address by clicking the button below:</p>" +
            "    <p><a href='%s' class='button'>Verify Email</a></p>" +
            "    <p>Or copy and paste this link into your browser:</p>" +
            "    <p><code>%s</code></p>" +
            "    <p>This link will expire in %d minutes.</p>" +
            "    <p>If you did not create an account, please ignore this email.</p>" +
            "    <div class='footer'>" +
            "      <p>Best regards,<br>The NEXUS CORE Team</p>" +
            "    </div>" +
            "  </div>" +
            "</body>" +
            "</html>",
            verificationUrl, verificationUrl, expirationMinutes
        );
    }

    private String buildPasswordResetEmailHtml(String resetUrl, int expirationMinutes) {
        return String.format(
            "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "  <meta charset='UTF-8'>" +
            "  <style>" +
            "    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }" +
            "    .container { max-width: 600px; margin: 0 auto; padding: 20px; }" +
            "    .button { display: inline-block; padding: 12px 24px; background-color: #dc3545; color: white; text-decoration: none; border-radius: 4px; }" +
            "    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }" +
            "  </style>" +
            "</head>" +
            "<body>" +
            "  <div class='container'>" +
            "    <h2>Reset your NEXUS CORE password</h2>" +
            "    <p>Hello,</p>" +
            "    <p>You requested a password reset for your NEXUS CORE account.</p>" +
            "    <p>Click the button below to reset your password:</p>" +
            "    <p><a href='%s' class='button'>Reset Password</a></p>" +
            "    <p>Or copy and paste this link into your browser:</p>" +
            "    <p><code>%s</code></p>" +
            "    <p>This link will expire in %d minutes.</p>" +
            "    <p>If you did not request a password reset, please ignore this email.</p>" +
            "    <div class='footer'>" +
            "      <p>Best regards,<br>The NEXUS CORE Team</p>" +
            "    </div>" +
            "  </div>" +
            "</body>" +
            "</html>",
            resetUrl, resetUrl, expirationMinutes
        );
    }

    private String buildWelcomeEmailHtml(String name) {
        String logoUrl = frontendUrl + "/_next/image?url=%2Flogo.png&w=48&q=75";
        return String.format(
            "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "  <meta charset='UTF-8'>" +
            "  <style>" +
            "    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f8f9fa; margin: 0; padding: 20px; }" +
            "    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }" +
            "    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center; }" +
            "    .logo { width: 48px; height: 48px; border-radius: 8px; background: white; margin-bottom: 16px; }" +
            "    .header h1 { color: white; margin: 0; font-size: 24px; font-weight: 600; }" +
            "    .content { padding: 40px 30px; }" +
            "    .content h2 { color: #1a1a1a; margin: 0 0 16px 0; font-size: 20px; }" +
            "    .content p { color: #4a4a4a; margin: 0 0 16px 0; }" +
            "    .button { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 24px 0; }" +
            "    .features { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 24px 0; }" +
            "    .features ul { margin: 0; padding-left: 20px; color: #4a4a4a; }" +
            "    .features li { margin: 8px 0; }" +
            "    .footer { background: #f8f9fa; padding: 30px; text-align: center; color: #6b7280; font-size: 14px; }" +
            "    .footer a { color: #667eea; text-decoration: none; }" +
            "    .divider { height: 1px; background: #e5e7eb; margin: 30px 0; }" +
            "  </style>" +
            "</head>" +
            "<body>" +
            "  <div class='container'>" +
            "    <div class='header'>" +
            "      <img src='%s' alt='NEXUS CORE Logo' class='logo' />" +
            "      <h1>NEXUS CORE</h1>" +
            "    </div>" +
            "    <div class='content'>" +
            "      <h2>Welcome to NEXUS CORE, %s!</h2>" +
            "      <p>We're thrilled to have you on board. You've just joined a powerful platform for building reliable background workflows.</p>" +
            "      <div class='features'>" +
            "        <ul>" +
            "          <li>✓ Schedule automated jobs with ease</li>" +
            "          <li>✓ Monitor execution in real-time</li>" +
            "          <li>✓ Set up recurring tasks with cron expressions</li>" +
            "          <li>✓ Integrate with any HTTP endpoint</li>" +
            "        </ul>" +
            "      </div>" +
            "      <p style='text-align: center;'>" +
            "        <a href='%s/dashboard' class='button'>Get Started</a>" +
            "      </p>" +
            "      <p>If you have any questions, feel free to reach out to our support team. We're here to help you succeed!</p>" +
            "    </div>" +
            "    <div class='footer'>" +
            "      <p>Best regards,<br>The NEXUS CORE Team</p>" +
            "      <div class='divider'></div>" +
            "      <p>Build reliable background workflows with NEXUS CORE</p>" +
            "      <p><a href='%s'>Visit your dashboard</a></p>" +
            "    </div>" +
            "  </div>" +
            "</body>" +
            "</html>",
            logoUrl, name, frontendUrl, frontendUrl
        );
    }

    private String buildJobCompletionEmailHtml(String jobTitle, String status, String jobUrl) {
        String logoUrl = frontendUrl + "/_next/image?url=%2Flogo.png&w=48&q=75";
        String statusColor = status.equalsIgnoreCase("success") ? "#10b981" : "#f59e0b";
        return String.format(
            "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "  <meta charset='UTF-8'>" +
            "  <style>" +
            "    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f8f9fa; margin: 0; padding: 20px; }" +
            "    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }" +
            "    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center; }" +
            "    .logo { width: 48px; height: 48px; border-radius: 8px; background: white; margin-bottom: 16px; }" +
            "    .header h1 { color: white; margin: 0; font-size: 24px; font-weight: 600; }" +
            "    .content { padding: 40px 30px; }" +
            "    .content h2 { color: #1a1a1a; margin: 0 0 16px 0; font-size: 20px; }" +
            "    .content p { color: #4a4a4a; margin: 0 0 16px 0; }" +
            "    .status-badge { display: inline-block; padding: 8px 16px; background: %s; color: white; border-radius: 20px; font-weight: 600; margin: 16px 0; }" +
            "    .button { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 24px 0; }" +
            "    .footer { background: #f8f9fa; padding: 30px; text-align: center; color: #6b7280; font-size: 14px; }" +
            "    .footer a { color: #667eea; text-decoration: none; }" +
            "    .divider { height: 1px; background: #e5e7eb; margin: 30px 0; }" +
            "  </style>" +
            "</head>" +
            "<body>" +
            "  <div class='container'>" +
            "    <div class='header'>" +
            "      <img src='%s' alt='NEXUS CORE Logo' class='logo' />" +
            "      <h1>NEXUS CORE</h1>" +
            "    </div>" +
            "    <div class='content'>" +
            "      <h2>Job Update</h2>" +
            "      <p>Your job <strong>%s</strong> has completed with status:</p>" +
            "      <p style='text-align: center;'><span class='status-badge'>%s</span></p>" +
            "      <p style='text-align: center;'>" +
            "        <a href='%s' class='button'>View Job Details</a>" +
            "      </p>" +
            "      <p>You can view the full execution details and logs on your dashboard.</p>" +
            "    </div>" +
            "    <div class='footer'>" +
            "      <p>Best regards,<br>The NEXUS CORE Team</p>" +
            "      <div class='divider'></div>" +
            "      <p>Build reliable background workflows with NEXUS CORE</p>" +
            "    </div>" +
            "  </div>" +
            "</body>" +
            "</html>",
            statusColor, logoUrl, jobTitle, status.toUpperCase(), jobUrl
        );
    }

    private String buildJobFailureEmailHtml(String jobTitle, String errorMessage, String jobUrl) {
        String logoUrl = frontendUrl + "/_next/image?url=%2Flogo.png&w=48&q=75";
        return String.format(
            "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "  <meta charset='UTF-8'>" +
            "  <style>" +
            "    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f8f9fa; margin: 0; padding: 20px; }" +
            "    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }" +
            "    .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 40px 30px; text-align: center; }" +
            "    .logo { width: 48px; height: 48px; border-radius: 8px; background: white; margin-bottom: 16px; }" +
            "    .header h1 { color: white; margin: 0; font-size: 24px; font-weight: 600; }" +
            "    .content { padding: 40px 30px; }" +
            "    .content h2 { color: #1a1a1a; margin: 0 0 16px 0; font-size: 20px; }" +
            "    .content p { color: #4a4a4a; margin: 0 0 16px 0; }" +
            "    .error-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 24px 0; border-radius: 4px; }" +
            "    .error-box code { background: #fff3cd; padding: 8px; border-radius: 4px; display: block; margin-top: 8px; }" +
            "    .button { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 24px 0; }" +
            "    .footer { background: #f8f9fa; padding: 30px; text-align: center; color: #6b7280; font-size: 14px; }" +
            "    .footer a { color: #f5576c; text-decoration: none; }" +
            "    .divider { height: 1px; background: #e5e7eb; margin: 30px 0; }" +
            "  </style>" +
            "</head>" +
            "<body>" +
            "  <div class='container'>" +
            "    <div class='header'>" +
            "      <img src='%s' alt='NEXUS CORE Logo' class='logo' />" +
            "      <h1>NEXUS CORE</h1>" +
            "    </div>" +
            "    <div class='content'>" +
            "      <h2>Job Failed</h2>" +
            "      <p>Your job <strong>%s</strong> has failed to execute.</p>" +
            "      <div class='error-box'>" +
            "        <p style='margin: 0;'><strong>Error:</strong></p>" +
            "        <code>%s</code>" +
            "      </div>" +
            "      <p style='text-align: center;'>" +
            "        <a href='%s' class='button'>View Job Details</a>" +
            "      </p>" +
            "      <p>Please check the job details for more information and retry if necessary.</p>" +
            "    </div>" +
            "    <div class='footer'>" +
            "      <p>Best regards,<br>The NEXUS CORE Team</p>" +
            "      <div class='divider'></div>" +
            "      <p>Build reliable background workflows with NEXUS CORE</p>" +
            "    </div>" +
            "  </div>" +
            "</body>" +
            "</html>",
            logoUrl, jobTitle, errorMessage, jobUrl
        );
    }

    private String buildScheduleExecutionEmailHtml(String scheduleTitle, String status, String scheduleUrl) {
        String logoUrl = frontendUrl + "/_next/image?url=%2Flogo.png&w=48&q=75";
        String statusColor = status.equalsIgnoreCase("success") ? "#10b981" : "#f59e0b";
        return String.format(
            "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "  <meta charset='UTF-8'>" +
            "  <style>" +
            "    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f8f9fa; margin: 0; padding: 20px; }" +
            "    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }" +
            "    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center; }" +
            "    .logo { width: 48px; height: 48px; border-radius: 8px; background: white; margin-bottom: 16px; }" +
            "    .header h1 { color: white; margin: 0; font-size: 24px; font-weight: 600; }" +
            "    .content { padding: 40px 30px; }" +
            "    .content h2 { color: #1a1a1a; margin: 0 0 16px 0; font-size: 20px; }" +
            "    .content p { color: #4a4a4a; margin: 0 0 16px 0; }" +
            "    .status-badge { display: inline-block; padding: 8px 16px; background: %s; color: white; border-radius: 20px; font-weight: 600; margin: 16px 0; }" +
            "    .button { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 24px 0; }" +
            "    .footer { background: #f8f9fa; padding: 30px; text-align: center; color: #6b7280; font-size: 14px; }" +
            "    .footer a { color: #667eea; text-decoration: none; }" +
            "    .divider { height: 1px; background: #e5e7eb; margin: 30px 0; }" +
            "  </style>" +
            "</head>" +
            "<body>" +
            "  <div class='container'>" +
            "    <div class='header'>" +
            "      <img src='%s' alt='NEXUS CORE Logo' class='logo' />" +
            "      <h1>NEXUS CORE</h1>" +
            "    </div>" +
            "    <div class='content'>" +
            "      <h2>Schedule Execution Update</h2>" +
            "      <p>Your schedule <strong>%s</strong> has executed with status:</p>" +
            "      <p style='text-align: center;'><span class='status-badge'>%s</span></p>" +
            "      <p style='text-align: center;'>" +
            "        <a href='%s' class='button'>View Schedule Details</a>" +
            "      </p>" +
            "      <p>You can view the execution history and details on your dashboard.</p>" +
            "    </div>" +
            "    <div class='footer'>" +
            "      <p>Best regards,<br>The NEXUS CORE Team</p>" +
            "      <div class='divider'></div>" +
            "      <p>Build reliable background workflows with NEXUS CORE</p>" +
            "    </div>" +
            "  </div>" +
            "</body>" +
            "</html>",
            statusColor, logoUrl, scheduleTitle, status.toUpperCase(), scheduleUrl
        );
    }

    public boolean isEmailConfigured() {
        return emailProperties.isEnabled() && resendApiKey != null && !resendApiKey.isBlank();
    }
}
