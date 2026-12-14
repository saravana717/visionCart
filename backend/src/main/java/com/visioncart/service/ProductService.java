package com.visioncart.service;

import com.visioncart.dto.catalog.*;
import com.visioncart.dto.common.PagedResponse;
import com.visioncart.entity.Category;
import com.visioncart.entity.Product;
import com.visioncart.entity.enums.*;
import com.visioncart.exception.ConflictException;
import com.visioncart.exception.ResourceNotFoundException;
import com.visioncart.repository.ProductRepository;
import com.visioncart.specification.ProductSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryService categoryService;

    @Transactional(readOnly = true)
    public PagedResponse<ProductResponse> searchProducts(
            String q,
            Long categoryId,
            String categorySlug,
            String brand,
            FrameShape frameShape,
            FrameMaterial frameMaterial,
            String frameColor,
            LensType lensType,
            Gender gender,
            FrameSize frameSize,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean inStockOnly,
            Boolean featured,
            boolean includeInactive,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        Sort.Direction direction = "desc".equalsIgnoreCase(sortDir) ? Sort.Direction.DESC : Sort.Direction.ASC;
        String safeSort = switch (sortBy == null ? "" : sortBy) {
            case "price", "name", "rating", "createdAt", "stockQuantity" -> sortBy;
            default -> "id";
        };
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), Sort.by(direction, safeSort));

        Specification<Product> spec = ProductSpecification.withFilters(
                q, categoryId, categorySlug, brand, frameShape, frameMaterial, frameColor,
                lensType, gender, frameSize, minPrice, maxPrice, inStockOnly, featured, includeInactive
        );

        Page<ProductResponse> mapped = productRepository.findAll(spec, pageable).map(this::toResponse);
        return PagedResponse.from(mapped);
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = getEntityById(id);
        return toResponse(product);
    }

    @Transactional(readOnly = true)
    public ProductFilterFacets getFilterFacets() {
        return new ProductFilterFacets(
                productRepository.findDistinctActiveBrands(),
                productRepository.findDistinctActiveColors(),
                Arrays.asList(FrameShape.values()),
                Arrays.asList(FrameMaterial.values()),
                Arrays.asList(LensType.values()),
                Arrays.asList(Gender.values()),
                Arrays.asList(FrameSize.values())
        );
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        if (productRepository.existsBySkuIgnoreCase(request.sku())) {
            throw new ConflictException("Product with SKU " + request.sku() + " already exists");
        }
        Category category = categoryService.getEntityById(request.categoryId());

        Product product = Product.builder()
                .sku(request.sku().trim().toUpperCase())
                .name(request.name().trim())
                .brand(request.brand().trim())
                .description(request.description().trim())
                .price(request.price())
                .discountPrice(request.discountPrice())
                .stockQuantity(request.stockQuantity())
                .category(category)
                .frameShape(request.frameShape())
                .frameMaterial(request.frameMaterial())
                .frameColor(request.frameColor().trim())
                .lensType(request.lensType())
                .gender(request.gender())
                .frameSize(request.frameSize())
                .imageUrl(request.imageUrl().trim())
                .galleryImages(request.galleryImages() != null ? request.galleryImages() : List.of(request.imageUrl().trim()))
                .active(request.active() != null ? request.active() : true)
                .featured(request.featured() != null ? request.featured() : false)
                .build();

        return toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = getEntityById(id);
        if (!product.getSku().equalsIgnoreCase(request.sku()) && productRepository.existsBySkuIgnoreCase(request.sku())) {
            throw new ConflictException("Product with SKU " + request.sku() + " already exists");
        }
        Category category = categoryService.getEntityById(request.categoryId());

        product.setSku(request.sku().trim().toUpperCase());
        product.setName(request.name().trim());
        product.setBrand(request.brand().trim());
        product.setDescription(request.description().trim());
        product.setPrice(request.price());
        product.setDiscountPrice(request.discountPrice());
        product.setStockQuantity(request.stockQuantity());
        product.setCategory(category);
        product.setFrameShape(request.frameShape());
        product.setFrameMaterial(request.frameMaterial());
        product.setFrameColor(request.frameColor().trim());
        product.setLensType(request.lensType());
        product.setGender(request.gender());
        product.setFrameSize(request.frameSize());
        product.setImageUrl(request.imageUrl().trim());
        if (request.galleryImages() != null) {
            product.setGalleryImages(request.galleryImages());
        }
        if (request.active() != null) {
            product.setActive(request.active());
        }
        if (request.featured() != null) {
            product.setFeatured(request.featured());
        }

        return toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateStock(Long id, int stockQuantity) {
        Product product = productRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        product.setStockQuantity(stockQuantity);
        return toResponse(productRepository.save(product));
    }

    @Transactional
    public void deactivateProduct(Long id) {
        Product product = getEntityById(id);
        product.setActive(false);
        productRepository.save(product);
    }

    public Product getEntityById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    public ProductResponse toResponse(Product p) {
        return new ProductResponse(
                p.getId(),
                p.getSku(),
                p.getName(),
                p.getBrand(),
                p.getDescription(),
                p.getPrice(),
                p.getDiscountPrice(),
                p.getEffectivePrice(),
                p.getStockQuantity(),
                p.getStockQuantity() > 0,
                p.getCategory().getId(),
                p.getCategory().getName(),
                p.getCategory().getSlug(),
                p.getFrameShape(),
                p.getFrameMaterial(),
                p.getFrameColor(),
                p.getLensType(),
                p.getGender(),
                p.getFrameSize(),
                p.getImageUrl(),
                List.copyOf(p.getGalleryImages()),
                p.getRating(),
                p.getReviewCount(),
                p.getActive(),
                p.getFeatured(),
                p.getCreatedAt()
        );
    }
}
