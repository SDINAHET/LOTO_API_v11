package com.fdjloto.api.controller;

import com.fdjloto.api.service.Historique6Service;
import com.fdjloto.api.service.Historique6DetailService;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseBody;
import java.time.ZoneId;

@Controller
public class DrawFeedController {
    private final Historique6Service service;
    private final Historique6DetailService details;
    public DrawFeedController(Historique6Service service, Historique6DetailService details) {
        this.service = service; this.details = details;
    }

    @GetMapping(value="/resultats.xml", produces="application/rss+xml;charset=UTF-8")
    @ResponseBody public String feed() {
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?><rss version=\"2.0\"><channel><title>Loto Tracker – derniers résultats</title><link>https://loto-tracker.fr/dernier-tirage</link><description>Résultats enregistrés du Loto français, site indépendant.</description><language>fr</language>");
        for (var draw : service.getLast6Results()) {
            if (draw.getDateDeTirage() == null) continue;
            var date = draw.getDateDeTirage().toInstant().atZone(ZoneId.of("Europe/Paris")).toLocalDate();
            if (details.getTirageByDate(date.toString()).isEmpty()) continue;
            String url = "https://loto-tracker.fr/tirage/" + date;
            xml.append("<item><title>Résultat Loto du ").append(date).append("</title><link>").append(url)
                .append("</link><guid isPermaLink=\"true\">").append(url).append("</guid><description>Numéros : ")
                .append(draw.getBoule1()).append(", ").append(draw.getBoule2()).append(", ").append(draw.getBoule3())
                .append(", ").append(draw.getBoule4()).append(", ").append(draw.getBoule5())
                .append(". Numéro Chance : ").append(draw.getNumeroChance()).append(".</description></item>");
        }
        return xml.append("</channel></rss>").toString();
    }
}
