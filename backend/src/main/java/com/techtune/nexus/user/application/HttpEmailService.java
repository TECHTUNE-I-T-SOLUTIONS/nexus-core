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
    private final String frontendUrl;

    public HttpEmailService(EmailProperties emailProperties, RestTemplate restTemplate) {
        this.emailProperties = emailProperties;
        this.restTemplate = restTemplate;
        // Read frontend URL from environment or default to localhost
        String url = System.getenv("FRONTEND_URL");
        // Remove trailing slash if present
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

        if (frontendUrl == null || frontendUrl.isBlank()) {
            logger.warn("FRONTEND_URL not configured, skipping email to: {}", to);
            return;
        }

        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("to", to);
            payload.put("subject", "Verify Your NEXUS CORE Account");
            payload.put("type", "verification");
            payload.put("token", verificationToken);

            sendEmail(payload);
            logger.info("Verification email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send verification email to: {}", to, e);
            throw new RuntimeException("Failed to send verification email", e);
        }
    }

    public void sendPasswordResetEmail(String to, String resetToken) {
        if (!emailProperties.isEnabled() || !emailProperties.isPasswordResetEnabled()) {
            logger.info("Password reset email disabled, skipping email to: {}", to);
            return;
        }

        if (frontendUrl == null || frontendUrl.isBlank()) {
            logger.warn("FRONTEND_URL not configured, skipping email to: {}", to);
            return;
        }

        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("to", to);
            payload.put("subject", "Reset Your NEXUS CORE Password");
            payload.put("type", "password-reset");
            payload.put("token", resetToken);

            sendEmail(payload);
            logger.info("Password reset email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send password reset email to: {}", to, e);
            throw new RuntimeException("Failed to send password reset email", e);
        }
    }

    private void sendEmail(Map<String, Object> payload) {
        String emailApiUrl = String.format("%s/api/send-email", frontendUrl);

        logger.info("Sending email to API: {}", emailApiUrl);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);

        try {
            ResponseEntity<String> response = restTemplate.postForEntity(emailApiUrl, request, String.class);

            logger.info("Email API response status: {}", response.getStatusCode());

            if (response.getStatusCode().is2xxSuccessful()) {
                logger.info("Email sent successfully");
            } else {
                logger.error("Email API returned status: {}, body: {}", response.getStatusCode(), response.getBody());
                throw new RuntimeException("Email API returned status: " + response.getStatusCode());
            }
        } catch (Exception e) {
            logger.error("Failed to send email via API to: {}", emailApiUrl, e);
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

    public boolean isEmailConfigured() {
        return emailProperties.isEnabled() && frontendUrl != null && !frontendUrl.isBlank();
    }
}
