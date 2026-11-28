package com.soda2026.journi.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping(value = {
            "/",
            "/login",
            "/register",
            "/dashboard",
            "/invitations",
            "/explore",
            "/trips",
            "/trips/new",
            "/trips/{id:\\d+}",
            "/trips/edit/{id:\\d+}"
    })
    public String forwardToIndex() {
        return "forward:/index.html";
    }
}