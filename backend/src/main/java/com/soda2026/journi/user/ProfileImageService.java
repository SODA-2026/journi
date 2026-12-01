package com.soda2026.journi.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class ProfileImageService {
    private static final Logger log = LoggerFactory.getLogger(ProfileImageService.class);
    private static final long MAX_FILE_SIZE = 2 * 1024 * 1024;
    private static final int MAX_DIMENSION = 4096;
    private static final int AVATAR_SIZE = 512;
    private static final String IMAGE_URL_PREFIX = "/api/profile-images/";

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final Path directory;

    public ProfileImageService(UserRepository userRepository, UserMapper userMapper,
            @Value("${journi.profile-images.directory:uploads/profile-images}") String directory) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    @Transactional
    public UserResponseDTO upload(Long userId, MultipartFile file) {
        UserModel user = getUserForUpdate(userId);
        BufferedImage image = readImage(file);
        String filename = UUID.randomUUID() + ".png";
        String oldImage = user.getProfileImage();

        // Files and SQL have different lifecycles: clean up only after the outcome is known.
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                deleteLocalImage(status == STATUS_COMMITTED ? oldImage : IMAGE_URL_PREFIX + filename);
            }
        });

        try {
            Files.createDirectories(directory);
            if (!ImageIO.write(image, "png", directory.resolve(filename).toFile())) {
                throw new IOException("PNG encoder unavailable");
            }
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Kunde inte spara profilbilden.");
        }

        user.setProfileImage(IMAGE_URL_PREFIX + filename);
        return userMapper.toDto(userRepository.saveAndFlush(user));
    }

    @Transactional
    public UserResponseDTO remove(Long userId) {
        UserModel user = getUserForUpdate(userId);
        String oldImage = user.getProfileImage();
        user.setProfileImage(null);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteLocalImage(oldImage);
            }
        });
        return userMapper.toDto(userRepository.saveAndFlush(user));
    }

    public Resource getImage(String filename) {
        if (!isStoredFilename(filename)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bilden hittades inte.");
        }
        try {
            Resource resource = new UrlResource(directory.resolve(filename).toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            }
        } catch (IOException exception) {
            // Return the same response for unreadable and missing files.
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bilden hittades inte.");
    }

    private UserModel getUserForUpdate(Long userId) {
        return userRepository.findForUpdate(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));
    }

    private BufferedImage readImage(MultipartFile file) {
        if (file.isEmpty() || file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Välj en JPG- eller PNG-bild på högst 2 MB.");
        }
        try (var input = new MemoryCacheImageInputStream(file.getInputStream())) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw invalidImage();
            }
            var reader = readers.next();
            try {
                reader.setInput(input, true, true);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!Set.of("png", "jpeg", "jpg").contains(format)) {
                    throw invalidImage();
                }
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1 || width > MAX_DIMENSION || height > MAX_DIMENSION) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bilden får vara högst 4096 × 4096 pixlar.");
                }
                BufferedImage source = reader.read(0);
                BufferedImage avatar = new BufferedImage(AVATAR_SIZE, AVATAR_SIZE, BufferedImage.TYPE_INT_ARGB);
                var graphics = avatar.createGraphics();
                try {
                    graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                    int side = Math.min(width, height);
                    int x = (width - side) / 2;
                    int y = (height - side) / 2;
                    graphics.drawImage(source, 0, 0, AVATAR_SIZE, AVATAR_SIZE, x, y, x + side, y + side, null);
                } finally {
                    graphics.dispose();
                }
                return avatar;
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException exception) {
            throw invalidImage();
        }
    }

    private ResponseStatusException invalidImage() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Filen måste vara en giltig JPG- eller PNG-bild.");
    }

    private boolean isStoredFilename(String filename) {
        return filename.matches("[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\\.png");
    }

    private void deleteLocalImage(String imageUrl) {
        if (imageUrl == null || !imageUrl.startsWith(IMAGE_URL_PREFIX)) {
            return;
        }
        String filename = imageUrl.substring(IMAGE_URL_PREFIX.length());
        if (!isStoredFilename(filename)) {
            return;
        }
        try {
            Files.deleteIfExists(directory.resolve(filename));
        } catch (IOException exception) {
            log.warn("Could not remove an unused profile image.");
        }
    }
}
