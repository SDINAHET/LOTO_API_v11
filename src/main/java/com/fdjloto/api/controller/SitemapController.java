package com.fdjloto.api.controller;

import com.fdjloto.api.service.Historique6DetailService;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseBody;
import java.time.*;
import java.util.*;

@Controller
public class SitemapController {
    private static final String BASE = "https://loto-tracker.fr";
    private static final ZoneId PARIS = ZoneId.of("Europe/Paris");
    private static final String XML = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>";
    private static final String NS = " xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">";
    private final Historique6DetailService detailService;
    public SitemapController(Historique6DetailService detailService) { this.detailService = detailService; }

    @GetMapping(value="/sitemap.xml", produces=MediaType.APPLICATION_XML_VALUE)
    @ResponseBody public String sitemapIndex() {
        StringBuilder xml = new StringBuilder(XML + "<sitemapindex" + NS);
        for (String file : List.of("sitemap-pages.xml", "sitemap-tirages.xml", "sitemap-static.xml")) {
            xml.append("<sitemap><loc>").append(BASE).append("/").append(file).append("</loc></sitemap>");
        }
        return xml.append("</sitemapindex>").toString();
    }

    @GetMapping(value="/sitemap-pages.xml", produces=MediaType.APPLICATION_XML_VALUE)
    @ResponseBody public String sitemapPages() { return urlset(List.of("/", "/dernier-tirage")); }

    @GetMapping(value="/sitemap-static.xml", produces=MediaType.APPLICATION_XML_VALUE)
    @ResponseBody public String sitemapStatic() { return urlset(List.of("/politique_confidentialite.html")); }

    @GetMapping(value="/sitemap-tirages.xml", produces=MediaType.APPLICATION_XML_VALUE)
    @ResponseBody public String sitemapTirages() {
        // Only published canonical results. Never invent lastmod or index empty pages.
        LocalDate today = LocalDate.now(PARIS);
        SortedSet<LocalDate> dates = new TreeSet<>(Comparator.reverseOrder());
        for (var draw : detailService.getAllTirages()) {
            if (draw.getDateDeTirage() == null) continue;
            LocalDate date = draw.getDateDeTirage().toInstant().atZone(PARIS).toLocalDate();
            if (!date.isAfter(today)) dates.add(date);
        }
        // Current archive is far below the protocol limit. Split before exceeding 50,000.
        return urlset(dates.stream().limit(50000).map(d -> "/tirage/" + d).toList());
    }

    private String urlset(List<String> paths) {
        StringBuilder xml = new StringBuilder(XML + "<urlset" + NS);
        for (String path : paths) xml.append("<url><loc>").append(BASE).append(path).append("</loc></url>");
        return xml.append("</urlset>").toString();
    }
}
