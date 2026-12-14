package com.visioncart.dto.catalog;

import com.visioncart.entity.enums.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record ProductRequest(
        @NotBlank @Size(max = 60) String sku,
        @NotBlank @Size(max = 200) String name,
        @NotBlank @Size(max = 100) String brand,
        @NotBlank @Size(max = 2000) String description,
        @NotNull @DecimalMin("0.01") BigDecimal price,
        @DecimalMin("0.00") BigDecimal discountPrice,
        @NotNull @Min(0) Integer stockQuantity,
        @NotNull Long categoryId,
        @NotNull FrameShape frameShape,
        @NotNull FrameMaterial frameMaterial,
        @NotBlank @Size(max = 60) String frameColor,
        @NotNull LensType lensType,
        @NotNull Gender gender,
        @NotNull FrameSize frameSize,
        @NotBlank @Size(max = 500) String imageUrl,
        List<String> galleryImages,
        Boolean active,
        Boolean featured
) {}
