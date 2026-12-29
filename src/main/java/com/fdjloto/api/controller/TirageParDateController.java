package com.fdjloto.api.controller;

import com.fdjloto.api.model.Historique6Detail;
import com.fdjloto.api.service.Historique6DetailService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.view.RedirectView;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.Locale;
import java.util.Optional;

@Controller
public class TirageParDateController {

    private final Historique6DetailService detailService;

    public TirageParDateController(Historique6DetailService detailService) {
        this.detailService = detailService;
    }


@GetMapping("/resultat-loto-{date}")
public RedirectView resultatLotoSeo(@PathVariable String date, Model model) {
    return permanentDateRedirect(date);
}

// @GetMapping("/tirage-loto-{jour}-{date:\\d{4}-\\d{2}-\\d{2}}")
@GetMapping("/tirage-loto-{jour:lundi|mercredi|samedi}-{date:\\d{4}-\\d{2}-\\d{2}}")
public RedirectView tirageLotoJourSeo(
        @PathVariable String jour,
        @PathVariable String date,
        Model model) {

    return permanentDateRedirect(date);
}

@GetMapping("/resultat-loto-aujourdhui")
public String resultatLotoAujourdhui(Model model) {
    return "redirect:/dernier-tirage";
}

@GetMapping("/resultat-loto-hier")
public String resultatLotoHier(Model model) {
    return detailService.getTiragePrecedent(LocalDate.now(ZoneId.of("Europe/Paris")))
            .map(d -> "redirect:/tirage/" + dateOf(d)).orElse("redirect:/dernier-tirage");
}

@GetMapping("/prochain-tirage-loto")
public String prochainTirage(Model model) {
    LocalDate today = LocalDate.now(ZoneId.of("Europe/Paris"));
    LocalDate draw = nearestDrawOnOrAfter(today);
    if (detailService.getTirageByDate(draw.toString()).isPresent()) draw = nextDrawDay(draw);
    return "redirect:/tirage/" + draw;
}


@GetMapping("/tirage/{date}")
public String tirageParDate(@PathVariable String date, Model model) {

    ZoneId paris = ZoneId.of("Europe/Paris");

    // 1) Valider format
    LocalDate ld;
    try {
        ld = LocalDate.parse(date); // yyyy-MM-dd
    } catch (Exception e) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Format attendu : yyyy-MM-dd");
    }

    // 2) Autoriser uniquement Lundi/Mercredi/Samedi
    DayOfWeek day = ld.getDayOfWeek();
    boolean isDrawDay = (day == DayOfWeek.MONDAY || day == DayOfWeek.WEDNESDAY || day == DayOfWeek.SATURDAY);


    // 3) Chercher en base
    Optional<Historique6Detail> detailsOpt = detailService.getTirageByDate(date);

    LocalDate today = LocalDate.now(paris);
    if (detailsOpt.isEmpty() && (!isDrawDay || ld.isBefore(today) || ld.isAfter(today.plusDays(31)))) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Aucun résultat publié pour cette date");
    }
    String prevIso = detailService.getTiragePrecedent(ld).map(TirageParDateController::dateOf).orElse(null);
    String nextIso = detailService.getTirageSuivant(ld).map(TirageParDateController::dateOf).orElse(null);

    // Formats affichage
    String dateFr = ld.format(DateTimeFormatter.ofPattern("EEEE d MMMM yyyy", Locale.FRENCH));
    dateFr = dateFr.substring(0, 1).toUpperCase(Locale.FRENCH) + dateFr.substring(1);
    String pageUrl = "https://loto-tracker.fr/tirage/" + date;

    // Date SEO courte (sans le jour)
    String dateFrSeo = ld.format(DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.FRENCH));


    model.addAttribute("seoH1", "Résultat Loto du " + dateFr);
    // Les dates futures sont exclues de l’index.
    if (detailsOpt.isEmpty()) {
        model.addAttribute("details", null);
        model.addAttribute("isPending", true);

        model.addAttribute("dateFr", dateFr);
        model.addAttribute("dateFrSeo", dateFrSeo);          // ✅ AJOUT

        model.addAttribute("dateIso", date);
        model.addAttribute("pageUrl", pageUrl);

        model.addAttribute("prevIso", prevIso);
        model.addAttribute("nextIso", nextIso);

        model.addAttribute("seoTitle", "Résultat Loto (FDJ) : tirage du " + dateFr + " | Loto Tracker");
        model.addAttribute("seoDescription",
                "Résultat du Loto du " + dateFr + " : résultat non encore disponible. Consultez le dernier tirage publié.");

        return "tirage-date"; // ✅ HTTP 200
    }

    // 5) Cas OK (en base)
    Historique6Detail details = detailsOpt.get();
    model.addAttribute("details", details);
    model.addAttribute("isPending", false);

    model.addAttribute("dateFr", dateFr);
    model.addAttribute("dateFrSeo", dateFrSeo);           // ✅ AJOUT
    model.addAttribute("dateIso", date);
    model.addAttribute("pageUrl", pageUrl);

    // (optionnel) tu peux garder ton prev/next DB si tu préfères,
    // mais ces dates "calendrier" fonctionnent toujours.
    model.addAttribute("prevIso", prevIso);
    model.addAttribute("nextIso", nextIso);

    model.addAttribute("seoTitle", "Résultat Loto (FDJ) : tirage du " + dateFr + " | Loto Tracker");
    model.addAttribute("seoDescription",
            "Résultat Loto du " + dateFr + " : " + details.getBoule1() + ", " + details.getBoule2() + ", " + details.getBoule3() + ", " + details.getBoule4() + ", " + details.getBoule5() + ". Numéro Chance : " + details.getNumeroChance() + ". Rapports du tirage.");

    return "tirage-date";
}

private static String dateOf(Historique6Detail detail) {
    return detail.getDateDeTirage().toInstant().atZone(ZoneId.of("Europe/Paris")).toLocalDate().toString();
}

private RedirectView permanentDateRedirect(String date) {
    try { LocalDate.parse(date); }
    catch (java.time.format.DateTimeParseException e) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Format attendu : yyyy-MM-dd");
    }
    RedirectView redirect = new RedirectView("/tirage/" + date);
    redirect.setStatusCode(HttpStatus.MOVED_PERMANENTLY);
    redirect.setExposeModelAttributes(false);
    return redirect;
}

private LocalDate nextDrawDay(LocalDate d) {
    LocalDate x = d.plusDays(1);
    while (x.getDayOfWeek() != DayOfWeek.MONDAY
            && x.getDayOfWeek() != DayOfWeek.WEDNESDAY
            && x.getDayOfWeek() != DayOfWeek.SATURDAY) {
        x = x.plusDays(1);
    }
    return x;
}

private LocalDate previousDrawDay(LocalDate d) {
    LocalDate x = d.minusDays(1);
    while (x.getDayOfWeek() != DayOfWeek.MONDAY
            && x.getDayOfWeek() != DayOfWeek.WEDNESDAY
            && x.getDayOfWeek() != DayOfWeek.SATURDAY) {
        x = x.minusDays(1);
    }
    return x;
}



private LocalDate effectiveTodayForDraws() {
    // ✅ après 20h35 (heure officielle), on considère que "aujourd'hui" SEO devient demain
    ZoneId paris = ZoneId.of("Europe/Paris");
    LocalDate today = LocalDate.now(paris);
    LocalTime now = LocalTime.now(paris);
    if (now.isAfter(LocalTime.of(20, 35))) {
        return today.plusDays(1);
    }
    return today;
}

private boolean isDrawDay(LocalDate d) {
    DayOfWeek day = d.getDayOfWeek();
    return day == DayOfWeek.MONDAY || day == DayOfWeek.WEDNESDAY || day == DayOfWeek.SATURDAY;
}

private LocalDate nearestDrawOnOrAfter(LocalDate start) {
    LocalDate d = start;
    while (!isDrawDay(d)) d = d.plusDays(1);
    return d;
}

private LocalDate nearestDrawOnOrBefore(LocalDate start) {
    LocalDate d = start;
    while (!isDrawDay(d)) d = d.minusDays(1);
    return d;
}

}
