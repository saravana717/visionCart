package com.visioncart.service;

import com.visioncart.dto.cart.*;
import com.visioncart.entity.CartItem;
import com.visioncart.entity.Product;
import com.visioncart.entity.User;
import com.visioncart.exception.BadRequestException;
import com.visioncart.exception.InsufficientStockException;
import com.visioncart.exception.ResourceNotFoundException;
import com.visioncart.repository.CartItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CartService {

    private final CartItemRepository cartItemRepository;
    private final AuthService authService;
    private final ProductService productService;

    @Transactional(readOnly = true)
    public CartResponse getCart(String email) {
        User user = authService.getByEmail(email);
        return buildCartResponse(cartItemRepository.findByUserIdWithProduct(user.getId()));
    }

    @Transactional
    public CartResponse addItem(String email, CartItemRequest request) {
        User user = authService.getByEmail(email);
        Product product = productService.getEntityById(request.productId());

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new BadRequestException("Product is no longer available");
        }

        String lensOption = (request.selectedLensOption() == null || request.selectedLensOption().isBlank())
                ? "STANDARD" : request.selectedLensOption().trim().toUpperCase();

        CartItem existing = cartItemRepository
                .findByUserIdAndProductIdAndSelectedLensOption(user.getId(), product.getId(), lensOption)
                .orElse(null);

        int newQty = request.quantity() + (existing != null ? existing.getQuantity() : 0);
        if (product.getStockQuantity() < newQty) {
            throw new InsufficientStockException("Only " + product.getStockQuantity() + " units available for " + product.getName());
        }

        if (existing != null) {
            existing.setQuantity(newQty);
            cartItemRepository.save(existing);
        } else {
            CartItem item = CartItem.builder()
                    .user(user)
                    .product(product)
                    .quantity(request.quantity())
                    .selectedLensOption(lensOption)
                    .build();
            cartItemRepository.save(item);
        }

        return buildCartResponse(cartItemRepository.findByUserIdWithProduct(user.getId()));
    }

    @Transactional
    public CartResponse updateItemQuantity(String email, Long itemId, int quantity) {
        User user = authService.getByEmail(email);
        CartItem item = cartItemRepository.findByIdAndUserId(itemId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));

        if (item.getProduct().getStockQuantity() < quantity) {
            throw new InsufficientStockException("Only " + item.getProduct().getStockQuantity() + " units available");
        }

        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return buildCartResponse(cartItemRepository.findByUserIdWithProduct(user.getId()));
    }

    @Transactional
    public CartResponse removeItem(String email, Long itemId) {
        User user = authService.getByEmail(email);
        CartItem item = cartItemRepository.findByIdAndUserId(itemId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));
        cartItemRepository.delete(item);
        return buildCartResponse(cartItemRepository.findByUserIdWithProduct(user.getId()));
    }

    @Transactional
    public void clearCart(String email) {
        User user = authService.getByEmail(email);
        cartItemRepository.deleteAllByUserId(user.getId());
    }

    private CartResponse buildCartResponse(List<CartItem> items) {
        List<CartItemResponse> dtoItems = items.stream().map(item -> {
            Product p = item.getProduct();
            BigDecimal unitPrice = p.getEffectivePrice();
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
            return new CartItemResponse(
                    item.getId(),
                    p.getId(),
                    p.getSku(),
                    p.getName(),
                    p.getBrand(),
                    p.getImageUrl(),
                    unitPrice,
                    item.getQuantity(),
                    subtotal,
                    item.getSelectedLensOption(),
                    p.getStockQuantity()
            );
        }).toList();

        int totalItems = dtoItems.stream().mapToInt(CartItemResponse::quantity).sum();
        BigDecimal totalAmount = dtoItems.stream()
                .map(CartItemResponse::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new CartResponse(dtoItems, totalItems, totalAmount);
    }
}
