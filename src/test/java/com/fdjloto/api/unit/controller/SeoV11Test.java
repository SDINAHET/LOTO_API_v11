package com.fdjloto.api.unit.controller;

import com.fdjloto.api.controller.*;
import com.fdjloto.api.model.Historique6Detail;
import com.fdjloto.api.service.Historique6DetailService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.ui.ExtendedModelMap;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SeoV11Test {
    private final Historique6DetailService details = mock(Historique6DetailService.class);

    @Test void sitemapUsesOnlyUniquePublishedCanonicalUrls() {
        var draw = new Historique6Detail();
        draw.setDateDeTirage(Date.from(LocalDate.of(2024, 12, 31).atStartOfDay(ZoneId.of("Europe/Paris")).toInstant()));
        when(details.getAllTirages()).thenReturn(List.of(draw, draw));
        String xml = new SitemapController(details).sitemapTirages();
        assertTrue(xml.contains("/tirage/2024-12-31"));
        assertEquals(1, xml.split("<url>", -1).length - 1);
        assertFalse(xml.contains("resultat-loto-"));
        assertFalse(xml.contains("<lastmod>"));
    }

    @Test void unknownHistoricalDrawIs404() {
        var controller = new TirageParDateController(details);
        when(details.getTirageByDate("2024-12-30")).thenReturn(Optional.empty());
        var error = assertThrows(ResponseStatusException.class, () -> controller.tirageParDate("2024-12-30", new ExtendedModelMap()));
        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
    }

    @Test void aliasPointsToCanonical() {
        var redirect = new TirageParDateController(details).resultatLotoSeo("2024-12-30", new ExtendedModelMap());
        assertEquals("/tirage/2024-12-30", redirect.getUrl());
    }

    @Test void populatedDrawHasNonEmptyH1AndDateDescription() {
        var draw = new Historique6Detail();
        when(details.getTirageByDate("2024-12-31")).thenReturn(Optional.of(draw));
        var model = new ExtendedModelMap();
        assertEquals("tirage-date", new TirageParDateController(details).tirageParDate("2024-12-31", model));
        assertEquals(false, model.get("isPending"));
        assertTrue(model.get("seoH1").toString().contains("2024"));
        assertTrue(model.get("seoDescription").toString().contains("Numéro Chance"));
    }
}
