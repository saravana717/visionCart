package com.visioncart.dto.catalog;

public record CategoryDto(
        Long id,
        String name,
        String slug,
        String description
) {}
