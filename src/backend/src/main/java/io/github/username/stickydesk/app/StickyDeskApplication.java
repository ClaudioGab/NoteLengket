package io.github.username.stickydesk.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "io.github.username.stickydesk")
public class StickyDeskApplication {

    public static void main(String[] args) {
        SpringApplication.run(StickyDeskApplication.class, args);
    }
}
