package com.fdjloto.api.integration;

import com.fdjloto.api.model.Historique6Detail;
import com.fdjloto.api.repository.Historique6DetailRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class HistoriqueControllerIT extends BaseIntegrationTest {

    @Autowired
    private Historique6DetailRepository repository;

    @Test
    void shouldGetLast6Draws() throws Exception {
        mockMvc.perform(get("/api/historique/last6"))
                .andExpect(status().isOk());
    }

    @Test
    void shouldGetDrawByDate() throws Exception {
        // A synthetic historical date, independent of production data and the clock.
        LocalDate drawDate = LocalDate.of(2000, 1, 3);
        Historique6Detail draw = new Historique6Detail();
        draw.setId("it-draw-" + UUID.randomUUID());
        draw.setDateDeTirage(Date.from(drawDate.atStartOfDay(ZoneId.of("Europe/Paris")).toInstant()));
        draw.setJourDeTirage("Lundi");
        draw.setAnneeNumeroDeTirage(2000001);
        draw.setBoule1(1);
        draw.setBoule2(12);
        draw.setBoule3(23);
        draw.setBoule4(34);
        draw.setBoule5(45);
        draw.setNumeroChance(6);
        draw.setCombinaisonGagnante("1-12-23-34-45");

        repository.insert(draw);
        try {
            mockMvc.perform(get("/tirage/" + drawDate))
                    .andExpect(status().isOk())
                    .andExpect(view().name("tirage-date"))
                    .andExpect(model().attribute("isPending", false))
                    .andExpect(model().attribute("dateIso", drawDate.toString()))
                    .andExpect(model().attributeExists("details"))
                    .andExpect(model().attribute("seoDescription", containsString("1, 12, 23, 34, 45")));
        } finally {
            repository.deleteById(draw.getId());
        }
    }

    @Test
    void shouldReturn404ForInvalidDate() throws Exception {
        // Exercise the real canonical page route, not a nonexistent URL.
        mockMvc.perform(get("/tirage/1900-01-01"))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/historique/1900-01-01"))
                .andExpect(status().isNotFound());
    }
}
