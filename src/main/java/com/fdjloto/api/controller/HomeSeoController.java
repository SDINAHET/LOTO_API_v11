package com.fdjloto.api.controller;

import com.fdjloto.api.service.Historique6Service;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Controller
public class HomeSeoController {
    private final Historique6Service service;
    public HomeSeoController(Historique6Service service) { this.service = service; }
    public record DrawCard(String iso, String label, List<Integer> numbers, Integer chance) {}
    @GetMapping("/")
    public String home(Model model) {
        var cards = service.getLast6Results().stream()
                .filter(d -> d.getDateDeTirage() != null)
                .map(d -> {
                    var date = d.getDateDeTirage().toInstant().atZone(ZoneId.of("Europe/Paris")).toLocalDate();
                    return new DrawCard(date.toString(), date.format(DateTimeFormatter.ofPattern("EEEE d MMMM yyyy", Locale.FRENCH)),
                        List.of(d.getBoule1(), d.getBoule2(), d.getBoule3(), d.getBoule4(), d.getBoule5()), d.getNumeroChance());
                }).toList();
        model.addAttribute("drawCards", cards);
        model.addAttribute("latestSummary", cards.isEmpty() ? "Aucun résultat n’est actuellement disponible." :
            "Dernier tirage du " + cards.get(0).label() + " : " + cards.get(0).numbers().stream().map(String::valueOf).collect(java.util.stream.Collectors.joining(", ")) + ". Numéro Chance : " + cards.get(0).chance() + ".");
        return "home-seo";
    }
}
