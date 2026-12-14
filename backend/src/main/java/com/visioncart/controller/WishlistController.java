package com.visioncart.controller;

import com.visioncart.dto.wishlist.WishlistItemResponse;
import com.visioncart.service.WishlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
@RequiredArgsConstructor
public class WishlistController {

    private final WishlistService wishlistService;

    @GetMapping
    public ResponseEntity<List<WishlistItemResponse>> getWishlist(Authentication auth) {
        return ResponseEntity.ok(wishlistService.getWishlist(auth.getName()));
    }

    @PostMapping("/{productId}")
    public ResponseEntity<List<WishlistItemResponse>> add(Authentication auth, @PathVariable Long productId) {
        return ResponseEntity.ok(wishlistService.addToWishlist(auth.getName(), productId));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<List<WishlistItemResponse>> remove(Authentication auth, @PathVariable Long productId) {
        return ResponseEntity.ok(wishlistService.removeFromWishlist(auth.getName(), productId));
    }
}
