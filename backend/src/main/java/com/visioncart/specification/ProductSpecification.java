package com.visioncart.specification;

import com.visioncart.entity.Product;
import com.visioncart.entity.enums.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public final class ProductSpecification {

    private ProductSpecification() {}

    public static Specification<Product> withFilters(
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
            boolean includeInactive
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (!includeInactive) {
                predicates.add(cb.isTrue(root.get("active")));
            }

            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("brand")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("sku")), pattern),
                        cb.like(cb.lower(root.get("frameColor")), pattern)
                ));
            }

            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (categorySlug != null && !categorySlug.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("category").get("slug")), categorySlug.trim().toLowerCase()));
            }
            if (brand != null && !brand.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("brand")), brand.trim().toLowerCase()));
            }
            if (frameShape != null) {
                predicates.add(cb.equal(root.get("frameShape"), frameShape));
            }
            if (frameMaterial != null) {
                predicates.add(cb.equal(root.get("frameMaterial"), frameMaterial));
            }
            if (frameColor != null && !frameColor.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("frameColor")), "%" + frameColor.trim().toLowerCase() + "%"));
            }
            if (lensType != null) {
                predicates.add(cb.equal(root.get("lensType"), lensType));
            }
            if (gender != null) {
                predicates.add(cb.equal(root.get("gender"), gender));
            }
            if (frameSize != null) {
                predicates.add(cb.equal(root.get("frameSize"), frameSize));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            }
            if (Boolean.TRUE.equals(inStockOnly)) {
                predicates.add(cb.greaterThan(root.get("stockQuantity"), 0));
            }
            if (Boolean.TRUE.equals(featured)) {
                predicates.add(cb.isTrue(root.get("featured")));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
