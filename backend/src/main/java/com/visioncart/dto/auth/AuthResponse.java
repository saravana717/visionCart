package com.visioncart.dto.auth;

public record AuthResponse(
        String token,
        String tokenType,
        UserProfileResponse user
) {}
