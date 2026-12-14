package com.visioncart.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.visioncart.entity.Category;
import com.visioncart.entity.Product;
import com.visioncart.entity.User;
import com.visioncart.entity.enums.*;
import com.visioncart.repository.CategoryRepository;
import com.visioncart.repository.ProductRepository;
import com.visioncart.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    @Value("${app.seed-demo-users:true}")
    private boolean seedDemoUsers;

    @Value("${app.seed-catalog:true}")
    private boolean seedCatalog;

    @Value("${app.initial-admin.email:}")
    private String initialAdminEmail;

    @Value("${app.initial-admin.password:}")
    private String initialAdminPassword;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (seedDemoUsers) {
            seedUsers();
        } else {
            seedInitialAdmin();
        }
        if (!seedCatalog) {
            return;
        }
        Map<String, Category> categories = seedCategories();
        seedProducts(categories);
    }

    private void seedInitialAdmin() {
        if (initialAdminEmail.isBlank() && initialAdminPassword.isBlank()) {
            return;
        }
        if (initialAdminEmail.isBlank() || initialAdminPassword.isBlank()) {
            throw new IllegalStateException("Set both INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD to create the initial admin");
        }
        if (initialAdminPassword.length() < 12 || initialAdminPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException("The initial admin password must be at least 12 characters and at most 72 UTF-8 bytes");
        }
        String email = initialAdminEmail.trim().toLowerCase(Locale.ROOT);
        if (!userRepository.existsByEmailIgnoreCase(email)) {
            userRepository.save(User.builder()
                    .fullName("VisionCart Admin")
                    .email(email)
                    .passwordHash(passwordEncoder.encode(initialAdminPassword))
                    .role(Role.ADMIN)
                    .build());
            log.info("Created the configured initial admin account.");
        }
    }

    private void seedUsers() {
        if (!userRepository.existsByEmailIgnoreCase("admin@visioncart.com")) {
            userRepository.save(User.builder()
                    .fullName("VisionCart Admin")
                    .email("admin@visioncart.com")
                    .passwordHash(passwordEncoder.encode("Admin@123"))
                    .phone("+91-9000000001")
                    .role(Role.ADMIN)
                    .build());
        }
        if (!userRepository.existsByEmailIgnoreCase("customer@visioncart.com")) {
            userRepository.save(User.builder()
                    .fullName("Aarav Sharma")
                    .email("customer@visioncart.com")
                    .passwordHash(passwordEncoder.encode("Customer@123"))
                    .phone("+91-9000000002")
                    .role(Role.CUSTOMER)
                    .build());
        }
    }

    private Map<String, Category> seedCategories() {
        List<Category> defaults = List.of(
                Category.builder().name("Eyeglasses").slug("eyeglasses").description("Everyday prescription and optical frames").build(),
                Category.builder().name("Sunglasses").slug("sunglasses").description("UV-protected designer and lifestyle sunglasses").build(),
                Category.builder().name("Blue Light Glasses").slug("blue-light-glasses").description("Screen-safe blue light filtering eyewear").build(),
                Category.builder().name("Reading Glasses").slug("reading-glasses").description("Lightweight magnifying and reading frames").build(),
                Category.builder().name("Sports Eyewear").slug("sports-eyewear").description("Impact-resistant wraparound athletic eyewear").build(),
                Category.builder().name("Kids Eyewear").slug("kids-eyewear").description("Flexible, durable frames sized for kids").build(),
                Category.builder().name("Polarized Shades").slug("polarized-shades").description("Glare-eliminating polarized outdoor sunglasses").build(),
                Category.builder().name("Smart Eyewear").slug("smart-eyewear").description("Next-gen connected audio and photochromic frames").build()
        );

        for (Category cat : defaults) {
            categoryRepository.findBySlugIgnoreCase(cat.getSlug())
                    .orElseGet(() -> categoryRepository.save(cat));
        }

        return categoryRepository.findAll().stream()
                .collect(Collectors.toMap(Category::getSlug, c -> c));
    }

    private void seedProducts(Map<String, Category> categories) throws Exception {
        if (productRepository.count() > 0) {
            return;
        }

        ClassPathResource resource = new ClassPathResource("data/products-dataset.json");
        if (!resource.exists()) {
            log.warn("products-dataset.json not found on classpath, skipping product seed");
            return;
        }

        try (InputStream is = resource.getInputStream()) {
            List<SeedProduct> items = objectMapper.readValue(is, new TypeReference<>() {});
            List<Product> entities = items.stream().map(item -> {
                Category category = categories.getOrDefault(item.categorySlug(), categories.values().iterator().next());
                return Product.builder()
                        .sku(item.sku())
                        .name(item.name())
                        .brand(item.brand())
                        .description(item.description())
                        .price(item.price())
                        .discountPrice(item.discountPrice())
                        .stockQuantity(item.stockQuantity())
                        .category(category)
                        .frameShape(FrameShape.valueOf(item.frameShape()))
                        .frameMaterial(FrameMaterial.valueOf(item.frameMaterial()))
                        .frameColor(item.frameColor())
                        .lensType(LensType.valueOf(item.lensType()))
                        .gender(Gender.valueOf(item.gender()))
                        .frameSize(FrameSize.valueOf(item.frameSize()))
                        .imageUrl(item.imageUrl())
                        .galleryImages(item.galleryImages() != null ? item.galleryImages() : List.of(item.imageUrl()))
                        .rating(item.rating() != null ? item.rating() : 4.5)
                        .reviewCount(item.reviewCount() != null ? item.reviewCount() : 25)
                        .active(true)
                        .featured(Boolean.TRUE.equals(item.featured()))
                        .build();
            }).toList();

            productRepository.saveAll(entities);
            log.info("Seeded {} eyewear products into VisionCart database.", entities.size());
        }
    }

    private record SeedProduct(
            String sku,
            String name,
            String brand,
            String description,
            BigDecimal price,
            BigDecimal discountPrice,
            Integer stockQuantity,
            String categorySlug,
            String frameShape,
            String frameMaterial,
            String frameColor,
            String lensType,
            String gender,
            String frameSize,
            String imageUrl,
            List<String> galleryImages,
            Double rating,
            Integer reviewCount,
            Boolean featured
    ) {}
}
