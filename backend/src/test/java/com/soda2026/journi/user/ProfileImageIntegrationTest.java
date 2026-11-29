package com.soda2026.journi.user;

import com.soda2026.journi.security.UserPrincipal;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class ProfileImageIntegrationTest {
    private static final Path DIRECTORY = Path.of(System.getProperty("java.io.tmpdir"), "journi-profile-test-" + UUID.randomUUID());

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry registry) {
        registry.add("journi.profile-images.directory", () -> DIRECTORY.toString());
    }

    @Autowired WebApplicationContext context;
    @Autowired UserRepository users;
    @Autowired ProfileImageService images;
    @Autowired PlatformTransactionManager transactions;
    UserModel account;
    MockMvc mvc;

    @BeforeEach void setup() {
        account = users.saveAndFlush(new UserModel("profile-test-" + UUID.randomUUID() + "@example.com", "Photo test", "unused-hash", null));
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @AfterEach void cleanup() {
        if (account != null) {
            images.remove(account.getId());
            users.deleteById(account.getId());
        }
    }

    @AfterAll static void removeDirectory() throws Exception {
        Files.deleteIfExists(DIRECTORY);
    }

    private MockMultipartFile png(int width, int height) throws Exception {
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "png", output);
        return new MockMultipartFile("photo", "original.png", "image/png", output.toByteArray());
    }

    @Test void uploadsForSessionUserAndServesOnlyAuthenticatedRequests() throws Exception {
        mvc.perform(multipart("/api/users/me/photo").file(png(30, 20))
                .param("userId", "999999").with(user(new UserPrincipal(account))).with(csrf()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(account.getId()));
        String url = users.findById(account.getId()).orElseThrow().getProfileImage();
        assertTrue(url.startsWith("/api/profile-images/"));
        String filename = url.substring(url.lastIndexOf('/') + 1);
        var stored = ImageIO.read(DIRECTORY.resolve(filename).toFile());
        assertEquals(512, stored.getWidth());
        assertEquals(512, stored.getHeight());
        mvc.perform(get(url).with(user(new UserPrincipal(account))))
                .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        mvc.perform(get(url)).andExpect(status().isUnauthorized());
    }

    @Test void replacesAndRemovesImageWithoutLeavingOldFiles() throws Exception {
        String first = images.upload(account.getId(), png(10, 10)).getProfileImage();
        String second = images.upload(account.getId(), png(20, 20)).getProfileImage();
        assertNotEquals(first, second);
        assertFalse(Files.exists(DIRECTORY.resolve(first.substring(first.lastIndexOf('/') + 1))));
        images.remove(account.getId());
        assertNull(users.findById(account.getId()).orElseThrow().getProfileImage());
        assertFalse(Files.exists(DIRECTORY.resolve(second.substring(second.lastIndexOf('/') + 1))));
    }

    @Test void rollbackRemovesNewFileAndPreservesSavedProfile() throws Exception {
        var file = png(10, 10);
        new TransactionTemplate(transactions).executeWithoutResult(status -> {
            images.upload(account.getId(), file);
            status.setRollbackOnly();
        });
        assertNull(users.findById(account.getId()).orElseThrow().getProfileImage());
        try (var files = Files.list(DIRECTORY)) {
            assertEquals(0, files.count());
        }
    }

    @Test void rejectsFakeImagesOversizedFilesAndTooManyPixels() throws Exception {
        var fake = new MockMultipartFile("photo", "image.png", "image/png", "<svg></svg>".getBytes());
        var large = new MockMultipartFile("photo", "large.png", "image/png", new byte[2 * 1024 * 1024 + 1]);
        for (var file : new MockMultipartFile[]{fake, large, png(4097, 1)}) {
            var error = assertThrows(ResponseStatusException.class, () -> images.upload(account.getId(), file));
            assertEquals(400, error.getStatusCode().value());
        }
        assertNull(users.findById(account.getId()).orElseThrow().getProfileImage());
        assertThrows(ResponseStatusException.class, () -> images.getImage("../private.env"));
    }

    @Test void uploadRequiresAuthenticationAndCsrf() throws Exception {
        mvc.perform(multipart("/api/users/me/photo").file(png(10, 10)).with(csrf()))
                .andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/users/me/photo").file(png(10, 10)).with(user(new UserPrincipal(account))))
                .andExpect(status().isForbidden());
        assertNull(users.findById(account.getId()).orElseThrow().getProfileImage());
    }
}
