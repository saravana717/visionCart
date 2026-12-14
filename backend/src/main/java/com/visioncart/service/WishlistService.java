package com.visioncart.service;

import com.visioncart.dto.wishlist.WishlistItemResponse;
import com.visioncart.entity.Product;
import com.visioncart.entity.User;
import com.visioncart.entity.WishlistItem;
import com.visioncart.repository.WishlistItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WishlistService {

    private final WishlistItemRepository wishlistItemRepository;
    private final AuthService authService;
    private final ProductService productService;

    @Transactional(readOnly = true)
    public List<WishlistItemResponse> getWishlist(String email) {
        User user = authService.getByEmail(email);
        return wishlistItemRepository.findByUserIdWithProduct(user.getId())
                .stream()
                .map(w -> new WishlistItemResponse(w.getId(), productService.toResponse(w.getProduct()), w.getAddedAt()))
                .toList();
    }

    @Transactional
    public List<WishlistItemResponse> addToWishlist(String email, Long productId) {
        User user = authService.getByEmail(email);
        if (!wishlistItemRepository.existsByUserIdAndProductId(user.getId(), productId)) {
            Product product = productService.getEntityById(productId);
            WishlistItem item = WishlistItem.builder()
                    .user(user)
                    .product(product)
                    .build();
            wishlistItemRepository.save(item);
        }
        return getWishlist(email);
    }

    @Transactional
    public List<WishlistItemResponse> removeFromWishlist(String email, Long productId) {
        User user = authService.getByEmail(email);
        wishlistItemRepository.deleteByUserIdAndProductId(user.getId(), productId);
        return getWishlist(email);
    }
}
