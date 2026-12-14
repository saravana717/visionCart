package com.visioncart.dto.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CheckoutRequest(
        @NotBlank(message = "Shipping address is required")
        @Size(max = 500)
        String shippingAddress,

        @NotBlank(message = "City is required")
        @Size(max = 120)
        String shippingCity,

        @NotBlank(message = "State is required")
        @Size(max = 80)
        String shippingState,

        @NotBlank(message = "Postal code is required")
        @Size(max = 20)
        String shippingPostalCode
) {}
