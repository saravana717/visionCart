package com.visioncart.dto.admin;

import java.math.BigDecimal;
import java.util.Map;

public record AdminDashboardStats(
        long totalProducts,
        long lowStockProducts,
        long totalCustomers,
        long totalOrders,
        BigDecimal totalRevenue,
        Map<String, Long> ordersByStatus
) {}
