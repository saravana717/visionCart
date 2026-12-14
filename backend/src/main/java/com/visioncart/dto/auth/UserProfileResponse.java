package com.visioncart.dto.auth;

import com.visioncart.entity.enums.Role;

import java.time.Instant;

public record UserProfileResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        Role role,
        Instant createdAt
) {}
