# GhostChat — Android instalacija i testiranje

**Autor:** brijaZG  
**Copyright:** © 2026 brijaZG. Sva prava pridržana.  
**Kontakt:** brijazgapps@gmail.com

## Status izdanja

GhostChat 0.1.1 trenutačno je priprema za testiranje. APK/AAB još nije potvrđen kao uspješno izgrađen i instaliran na fizičkom uređaju. Nemoj ovu granu smatrati izdanjem spremnim za produkcijski Play Store.

## Instalacija testnog APK-a (kad build bude objavljen)

1. Otvori službenu stranicu [GitHub Releases](https://github.com/brijazg/Ghost-chat/releases).
2. Preuzmi samo APK koji je objavljen kao službeni GhostChat release.
3. Otvori APK na Android uređaju i potvrdi instalaciju.
4. Ako Android traži dopuštenje za instaliranje aplikacija iz tog izvora, dopusti ga samo za preglednik/upravitelj datoteka kojem vjeruješ. Nakon instalacije možeš ga isključiti.
5. Pokreni GhostChat, izradi Ghost ID i postavi zaporku sefa.
6. Testiraj izradu sefa, slanje/primanje poruka, offline ponašanje i biometrijsko zaključavanje.

## Trial i Full

- **Trial:** 7 dana, osnovni privatni chat, najviše 5 minuta po kontaktu, osnovni Ghost ID i lokalni sef. Izvoz sigurnosne kopije i napredna provjera sefa ograničeni su na Full.
- **Full:** bez isteka Triala i bez vremenskog ograničenja razgovora, izvoz/vraćanje šifrirane sigurnosne kopije i napredne kontrole.
- Kupnja je predviđena kao jednokratni proizvod Google Play Billinga. Cijena, proizvod i poslužiteljska verifikacija moraju biti podešeni u Play Consoleu prije aktivacije.

## Biometrija

Androidov sistemski prozor obrađuje otisak prsta, prepoznavanje lica ako ga uređaj podržava ili PIN uređaja. GhostChat ne snima niti pohranjuje fotografiju lica ili biometrijski predložak.

## Testni popis prije Play Store objave

- [ ] Uspješan debug APK build.
- [ ] Uspješan release AAB build i potpisivanje upload ključem.
- [ ] Test instalacije i nadogradnje na fizičkom Android uređaju.
- [ ] Test Trial roka i ograničenja po kontaktu.
- [ ] Test Full entitlementa i Google Play testne kupnje/obnove.
- [ ] Test zaključavanja pri pokretanju, povratku iz pozadine i otkazivanju biometrije.
- [ ] Test push obavijesti, offline poruka i brisanja Trial podataka.
- [ ] Produkcijska pravila privatnosti, Data safety obrazac, sadržajna ocjena i Play listing.
- [ ] Provjera pristupačnosti, rušenja i performansi.

**Važno:** trenutačni Play Store listing, kupnja i testni APK nisu aktivni dok gore navedene provjere ne prođu.
