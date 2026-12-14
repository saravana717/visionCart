package com.visioncart;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.visioncart.dto.auth.LoginRequest;
import com.visioncart.dto.auth.RegisterRequest;
import com.visioncart.dto.cart.CartItemRequest;
import com.visioncart.dto.order.CheckoutRequest;
import com.visioncart.dto.order.VerifyPaymentRequest;
import com.visioncart.entity.Product;
import com.visioncart.repository.ProductRepository;
import com.visioncart.service.RazorpayService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class VisionCartIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private RazorpayService razorpayService;

    @Value("${app.razorpay.key-secret}")
    private String razorpaySecret;

    @Test
    void shouldSeedAtLeast500ProductsAndSupportAdvancedSearch() throws Exception {
        assertThat(productRepository.count()).isGreaterThanOrEqualTo(500);

        mockMvc.perform(get("/api/products")
                        .param("frameShape", "AVIATOR")
                        .param("inStockOnly", "true")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").isNumber())
                .andExpect(jsonPath("$.content[0].frameShape").value("AVIATOR"))
                .andExpect(jsonPath("$.content[0].imageUrl").isNotEmpty());
    }

    @Test
    void shouldEnforceRoleAuthorizationAndCompleteOrderPaymentFlow() throws Exception {
        // 1. Register new customer
        RegisterRequest reg = new RegisterRequest("Neha Verma", "neha@visioncart.com", "Secret@123", "9876543210");
        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        String customerToken = objectMapper.readTree(regRes.getResponse().getContentAsString()).get("token").asText();

        // 2. Customer is forbidden from admin endpoints
        mockMvc.perform(get("/api/admin/dashboard/stats")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        // 3. Pick a product and verify stock before checkout
        Product product = productRepository.findBySkuIgnoreCase("VC-EYE-0001").orElseThrow();
        int initialStock = product.getStockQuantity();

        // 4. Add to cart
        CartItemRequest addCart = new CartItemRequest(product.getId(), 2, "BLUE_LIGHT");
        mockMvc.perform(post("/api/cart/items")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addCart)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2));

        // 5. Checkout (decrements stock atomically)
        CheckoutRequest checkout = new CheckoutRequest("42 MG Road", "Bengaluru", "Karnataka", "560001");
        MvcResult orderRes = mockMvc.perform(post("/api/orders/checkout")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(checkout)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.razorpayOrderId").isNotEmpty())
                .andReturn();

        JsonNode orderJson = objectMapper.readTree(orderRes.getResponse().getContentAsString());
        long orderId = orderJson.get("id").asLong();
        String rzpOrderId = orderJson.get("razorpayOrderId").asText();

        Product afterCheckout = productRepository.findById(product.getId()).orElseThrow();
        assertThat(afterCheckout.getStockQuantity()).isEqualTo(initialStock - 2);

        // 6. Verify Razorpay payment signature server-side
        String paymentId = "pay_test_998877";
        String signature = razorpayService.generateHmacSha256(rzpOrderId + "|" + paymentId, razorpaySecret);
        VerifyPaymentRequest verifyReq = new VerifyPaymentRequest(rzpOrderId, paymentId, signature);

        mockMvc.perform(post("/api/orders/verify-payment")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));

        // 7. Cancel order and verify stock is restored
        mockMvc.perform(post("/api/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.paymentStatus").value("REFUNDED"));

        Product afterCancel = productRepository.findById(product.getId()).orElseThrow();
        assertThat(afterCancel.getStockQuantity()).isEqualTo(initialStock);

        // 8. Admin can access dashboard stats
        LoginRequest adminLogin = new LoginRequest("admin@visioncart.com", "Admin@123");
        MvcResult adminRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adminLogin)))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(adminRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/admin/dashboard/stats")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProducts").value(520));
    }
}
