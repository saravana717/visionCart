package com.visioncart.dto.catalog;

import com.visioncart.entity.enums.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record ProductResponse(
        Long id,
        String sku,
        String name,
        String brand,
        String description,
        BigDecimal price,
        BigDecimal discountPrice,
        BigDecimal effectivePrice,
        Integer stockQuantity,
        boolean inStock,
        Long categoryId,
        String categoryName,
        String categorySlug,
        FrameShape frameShape,
        FrameMaterial frameMaterial,
        String frameColor,
        LensType lensType,
        Gender gender,
        FrameSize frameSize,
        String imageUrl,
        List<String> galleryImages,
        Double rating,
        Integer reviewCount,
        Boolean active,
        Boolean featured,
        Instant createdAt
) {}
