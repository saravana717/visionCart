package com.visioncart.service;

import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import com.visioncart.exception.BadRequestException;
import lombok.Getter;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class RazorpayService {

    @Getter
    private final String keyId;
    private final String keySecret;
    private final boolean mockMode;

    public RazorpayService(
            @Value("${app.razorpay.key-id}") String keyId,
            @Value("${app.razorpay.key-secret}") String keySecret,
            @Value("${app.razorpay.mock-mode:true}") boolean mockMode) {
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.mockMode = mockMode;
    }

    public String createRazorpayOrder(String orderNumber, BigDecimal amountInInr) {
        long amountInPaise = amountInInr.multiply(BigDecimal.valueOf(100)).longValueExact();

        if (mockMode) {
            return "order_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        }

        try {
            RazorpayClient client = new RazorpayClient(keyId, keySecret);
            JSONObject options = new JSONObject();
            options.put("amount", amountInPaise);
            options.put("currency", "INR");
            options.put("receipt", orderNumber);
            com.razorpay.Order rzpOrder = client.orders.create(options);
            return rzpOrder.get("id");
        } catch (RazorpayException ex) {
            throw new BadRequestException("Failed to initialize Razorpay order");
        }
    }

    public boolean verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId, String signature) {
        if (mockMode) {
            String expected = generateHmacSha256(razorpayOrderId + "|" + razorpayPaymentId, keySecret);
            return MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    signature.getBytes(StandardCharsets.UTF_8)
            );
        }

        try {
            JSONObject attributes = new JSONObject();
            attributes.put("razorpay_order_id", razorpayOrderId);
            attributes.put("razorpay_payment_id", razorpayPaymentId);
            attributes.put("razorpay_signature", signature);
            return Utils.verifyPaymentSignature(attributes, keySecret);
        } catch (RazorpayException ex) {
            return false;
        }
    }

    public String generateHmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to compute HMAC-SHA256", ex);
        }
    }
}
