package io.github.username.stickydesk.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.jayway.jsonpath.JsonPath;

import io.github.username.stickydesk.app.StickyDeskApplication;

/** Menjalankan Spring lengkap dengan database uji terpisah di folder target. */
@SpringBootTest(classes = StickyDeskApplication.class, properties =
        "spring.datasource.url=jdbc:sqlite:target/api-test-${random.uuid}.db?foreign_keys=on")
@AutoConfigureMockMvc
class ApiTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void noteLifecycle() throws Exception {
        String response = mvc.perform(post("/api/notes").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"TODO","title":"Tes","deadline":"2026-12-24",
                                 "deadlineTime":"09:30","items":[{"text":"satu","done":true}]}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.completed").value(true))
                .andExpect(jsonPath("$.deadline").value("2026-12-24"))
                .andExpect(jsonPath("$.deadlineTime").value("09:30:00"))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(response, "$.id");

        mvc.perform(delete("/api/notes/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/notes/deleted")).andExpect(jsonPath("$[0].id").value(id));
        mvc.perform(post("/api/notes/" + id + "/restore")).andExpect(status().isOk());
        mvc.perform(delete("/api/notes/" + id + "/permanent")).andExpect(status().isBadRequest());
        mvc.perform(delete("/api/notes/" + id)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/notes/" + id + "/permanent")).andExpect(status().isNoContent());
        mvc.perform(get("/api/notes/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void calendarEventsAndErrors() throws Exception {
        String response = mvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Rapat","date":"2026-12-24","startTime":"10:00",
                                 "endTime":"11:00","allDay":false}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(response, "$.id");

        mvc.perform(get("/api/events?start=2026-12-24&end=2026-12-24"))
                .andExpect(jsonPath("$[0].id").value(id));
        mvc.perform(get("/api/events?start=2026-12-25&end=2026-12-24"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Tanpa tanggal\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(delete("/api/events/" + id)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/events/" + id)).andExpect(status().isNotFound());
    }
}
