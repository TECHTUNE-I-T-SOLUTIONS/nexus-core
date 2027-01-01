package com.techtune.nexus.schedule.api;

import com.techtune.nexus.schedule.domain.Schedule;

import java.time.Instant;
import java.util.UUID;

public record ScheduleResponse(
        UUID id,
        UUID tenantId,
        String jobType,
        String title,
        String cronExpression,
        String timezone,
        Instant nextExecutionAt,
        Boolean enabled,
        Integer jobPriority,
        Integer jobMaxAttempts,
        Integer jobTimeoutSeconds,
        Boolean emailNotificationsEnabled,
        Instant createdAt,
        Instant updatedAt
) {
    public static ScheduleResponse from(Schedule schedule) {
        return new ScheduleResponse(
                schedule.getId(),
                schedule.getTenantId(),
                schedule.getJobType(),
                schedule.getTitle(),
                schedule.getCronExpression(),
                schedule.getTimezone(),
                schedule.getNextExecutionAt(),
                schedule.isEnabled(),
                schedule.getJobPriority(),
                schedule.getJobMaxAttempts(),
                schedule.getJobTimeoutSeconds(),
                schedule.getEmailNotificationsEnabled(),
                schedule.getCreatedAt(),
                schedule.getUpdatedAt()
        );
    }
}
