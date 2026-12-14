package com.visioncart.dto.wishlist;

import com.visioncart.dto.catalog.ProductResponse;

import java.time.Instant;

public record WishlistItemResponse(
        Long id,
        ProductResponse product,
        Instant addedAt
) {}
