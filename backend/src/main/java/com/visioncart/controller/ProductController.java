package com.visioncart.controller;

import com.visioncart.dto.catalog.ProductFilterFacets;
import com.visioncart.dto.catalog.ProductResponse;
import com.visioncart.dto.common.PagedResponse;
import com.visioncart.entity.enums.*;
import com.visioncart.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public ResponseEntity<PagedResponse<ProductResponse>> searchProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String categorySlug,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) FrameShape frameShape,
            @RequestParam(required = false) FrameMaterial frameMaterial,
            @RequestParam(required = false) String frameColor,
            @RequestParam(required = false) LensType lensType,
            @RequestParam(required = false) Gender gender,
            @RequestParam(required = false) FrameSize frameSize,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean inStockOnly,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir
    ) {
        return ResponseEntity.ok(productService.searchProducts(
                q, categoryId, categorySlug, brand, frameShape, frameMaterial, frameColor,
                lensType, gender, frameSize, minPrice, maxPrice, inStockOnly, featured,
                false, page, size, sortBy, sortDir
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getProduct(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @GetMapping("/filters")
    public ResponseEntity<ProductFilterFacets> getFilterFacets() {
        return ResponseEntity.ok(productService.getFilterFacets());
    }
}
