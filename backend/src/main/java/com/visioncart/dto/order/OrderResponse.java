package com.visioncart.dto.order;

import com.visioncart.entity.enums.OrderStatus;
import com.visioncart.entity.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderNumber,
        OrderStatus status,
        PaymentStatus paymentStatus,
        BigDecimal totalAmount,
        String shippingAddress,
        String shippingCity,
        String shippingState,
        String shippingPostalCode,
        String razorpayOrderId,
        String razorpayKeyId,
        String razorpayPaymentId,
        List<OrderItemResponse> items,
        Instant createdAt,
        Instant updatedAt
) {}
