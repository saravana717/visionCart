package com.visioncart.service;

import com.visioncart.dto.admin.AdminDashboardStats;
import com.visioncart.dto.common.PagedResponse;
import com.visioncart.dto.order.*;
import com.visioncart.entity.*;
import com.visioncart.entity.enums.OrderStatus;
import com.visioncart.entity.enums.PaymentStatus;
import com.visioncart.entity.enums.Role;
import com.visioncart.exception.BadRequestException;
import com.visioncart.exception.InsufficientStockException;
import com.visioncart.exception.ResourceNotFoundException;
import com.visioncart.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final AuthService authService;
    private final RazorpayService razorpayService;

    @Transactional
    public OrderResponse checkout(String email, CheckoutRequest request) {
        User user = authService.getByEmail(email);
        List<CartItem> cartItems = cartItemRepository.findByUserIdWithProduct(user.getId());
        if (cartItems.isEmpty()) {
            throw new BadRequestException("Cannot checkout with an empty cart");
        }

        // Lock products in deterministic ID order to prevent deadlocks under concurrent checkouts
        List<CartItem> sortedItems = cartItems.stream()
                .sorted(Comparator.comparing(ci -> ci.getProduct().getId()))
                .toList();

        Order order = Order.builder()
                .orderNumber("VC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .user(user)
                .status(OrderStatus.PENDING_PAYMENT)
                .paymentStatus(PaymentStatus.PENDING)
                .shippingAddress(request.shippingAddress().trim())
                .shippingCity(request.shippingCity().trim())
                .shippingState(request.shippingState().trim())
                .shippingPostalCode(request.shippingPostalCode().trim())
                .totalAmount(BigDecimal.ZERO)
                .build();

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (CartItem cartItem : sortedItems) {
            Product lockedProduct = productRepository.findByIdForUpdate(cartItem.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

            if (!Boolean.TRUE.equals(lockedProduct.getActive())) {
                throw new BadRequestException("Product is unavailable: " + lockedProduct.getName());
            }

            if (lockedProduct.getStockQuantity() < cartItem.getQuantity()) {
                throw new InsufficientStockException(
                        "Insufficient stock for " + lockedProduct.getName()
                                + " (requested " + cartItem.getQuantity()
                                + ", available " + lockedProduct.getStockQuantity() + ")"
                );
            }

            lockedProduct.setStockQuantity(lockedProduct.getStockQuantity() - cartItem.getQuantity());
            productRepository.save(lockedProduct);

            BigDecimal unitPrice = lockedProduct.getEffectivePrice();
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(cartItem.getQuantity()));
            totalAmount = totalAmount.add(subtotal);

            OrderItem orderItem = OrderItem.builder()
                    .product(lockedProduct)
                    .productName(lockedProduct.getName())
                    .productSku(lockedProduct.getSku())
                    .quantity(cartItem.getQuantity())
                    .unitPrice(unitPrice)
                    .subtotal(subtotal)
                    .selectedLensOption(cartItem.getSelectedLensOption())
                    .build();

            order.addItem(orderItem);
        }

        order.setTotalAmount(totalAmount);
        String razorpayOrderId = razorpayService.createRazorpayOrder(order.getOrderNumber(), totalAmount);
        order.setRazorpayOrderId(razorpayOrderId);

        Order saved = orderRepository.save(order);
        cartItemRepository.deleteAllByUserId(user.getId());

        return toResponse(saved);
    }

    @Transactional
    public OrderResponse verifyPayment(String email, VerifyPaymentRequest request) {
        User user = authService.getByEmail(email);
        Order order = orderRepository.findByRazorpayOrderId(request.razorpayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found for Razorpay order ID"));

        if (!order.getUser().getId().equals(user.getId())) {
            throw new BadRequestException("Order does not belong to current user");
        }

        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            return toResponse(order);
        }

        boolean valid = razorpayService.verifyPaymentSignature(
                request.razorpayOrderId(),
                request.razorpayPaymentId(),
                request.razorpaySignature()
        );

        if (!valid) {
            order.setPaymentStatus(PaymentStatus.FAILED);
            orderRepository.save(order);
            throw new BadRequestException("Invalid Razorpay payment signature");
        }

        order.setRazorpayPaymentId(request.razorpayPaymentId());
        order.setRazorpaySignature(request.razorpaySignature());
        order.setPaymentStatus(PaymentStatus.PAID);
        order.setStatus(OrderStatus.CONFIRMED);

        return toResponse(orderRepository.save(order));
    }

    @Transactional
    public OrderResponse cancelOrder(String email, Long orderId) {
        User user = authService.getByEmail(email);
        Order order = orderRepository.findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        if (order.getStatus() == OrderStatus.SHIPPED || order.getStatus() == OrderStatus.DELIVERED) {
            throw new BadRequestException("Cannot cancel an order that is already " + order.getStatus());
        }
        if (order.getStatus() == OrderStatus.CANCELLED) {
            return toResponse(order);
        }

        List<OrderItem> sortedItems = order.getItems().stream()
                .sorted(Comparator.comparing(oi -> oi.getProduct().getId()))
                .toList();

        for (OrderItem item : sortedItems) {
            Product lockedProduct = productRepository.findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
            lockedProduct.setStockQuantity(lockedProduct.getStockQuantity() + item.getQuantity());
            productRepository.save(lockedProduct);
        }

        order.setStatus(OrderStatus.CANCELLED);
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            order.setPaymentStatus(PaymentStatus.REFUNDED);
        }

        return toResponse(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public PagedResponse<OrderResponse> getUserOrders(String email, int page, int size) {
        User user = authService.getByEmail(email);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50));
        return PagedResponse.from(orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId(), pageable).map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public OrderResponse getUserOrder(String email, Long orderId) {
        User user = authService.getByEmail(email);
        Order order = orderRepository.findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        return toResponse(order);
    }

    @Transactional(readOnly = true)
    public PagedResponse<OrderResponse> getAllOrders(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100));
        return PagedResponse.from(orderRepository.findAllByOrderByCreatedAtDesc(pageable).map(this::toResponse));
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, OrderStatus status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        order.setStatus(status);
        return toResponse(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public AdminDashboardStats getDashboardStats() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (OrderStatus st : OrderStatus.values()) {
            byStatus.put(st.name(), orderRepository.countByStatus(st));
        }

        return new AdminDashboardStats(
                productRepository.countByActiveTrue(),
                productRepository.countByActiveTrueAndStockQuantityLessThanEqual(10),
                userRepository.countByRole(Role.CUSTOMER),
                orderRepository.count(),
                orderRepository.sumTotalAmountByPaymentStatus(PaymentStatus.PAID),
                byStatus
        );
    }

    private OrderResponse toResponse(Order order) {
        List<OrderItemResponse> itemResponses = order.getItems().stream()
                .map(i -> new OrderItemResponse(
                        i.getId(),
                        i.getProduct().getId(),
                        i.getProductName(),
                        i.getProductSku(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getSubtotal(),
                        i.getSelectedLensOption()
                ))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getStatus(),
                order.getPaymentStatus(),
                order.getTotalAmount(),
                order.getShippingAddress(),
                order.getShippingCity(),
                order.getShippingState(),
                order.getShippingPostalCode(),
                order.getRazorpayOrderId(),
                razorpayService.getKeyId(),
                order.getRazorpayPaymentId(),
                itemResponses,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
