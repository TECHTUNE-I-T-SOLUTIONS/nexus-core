package com.techtune.nexus.user.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techtune.nexus.config.EmailProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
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
        this.frontendUrl = System.getenv("FRONTEND_URL");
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
            String verificationUrl = String.format("%s/verify?token=%s", frontendUrl, verificationToken);
            String html = buildVerificationEmailHtml(verificationUrl, emailProperties.getTokenExpirationMinutes());

            sendEmail(to, "Verify your NEXUS CORE account", html);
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
            String resetUrl = String.format("%s/reset-password?token=%s", frontendUrl, resetToken);
            String html = buildPasswordResetEmailHtml(resetUrl, emailProperties.getTokenExpirationMinutes());

            sendEmail(to, "Reset your NEXUS CORE password", html);
            logger.info("Password reset email sent to: {}", to);
        } catch (Exception e) {
            logger.error("Failed to send password reset email to: {}", to, e);
            throw new RuntimeException("Failed to send password reset email", e);
        }
    }

    private void sendEmail(String to, String subject, String html) {
        String emailApiUrl = String.format("%s/api/send-email", frontendUrl);

        Map<String, Object> payload = new HashMap<>();
        payload.put("to", to);
        payload.put("subject", subject);
        payload.put("html", html);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);

        JsonNode response = restTemplate.postForObject(emailApiUrl, request, JsonNode.class);

        if (response == null || !response.has("success") || !response.get("success").asBoolean()) {
            throw new RuntimeException("Email API returned unsuccessful response");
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
