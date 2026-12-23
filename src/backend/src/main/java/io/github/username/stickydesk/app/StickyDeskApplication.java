package io.github.username.stickydesk.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.web.context.WebServerApplicationContext;

@SpringBootApplication(scanBasePackages = "io.github.username.stickydesk")
public class StickyDeskApplication {

    public static void main(String[] args) {
        var context = SpringApplication.run(StickyDeskApplication.class, args);
        if (context instanceof WebServerApplicationContext webContext) {
            System.out.println("STICKYDESK_READY:" + webContext.getWebServer().getPort());
        }
    }
}
