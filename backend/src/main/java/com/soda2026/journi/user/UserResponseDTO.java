package com.soda2026.journi.user;

public class UserResponseDTO {

    private Long id;
    private String name;
    private String email;
    private String profileImage;

    public UserResponseDTO(Long id, String name, String email, String profileImage) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.profileImage = profileImage;

    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getProfileImage() {
        return profileImage;
    }

}
