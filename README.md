# CI Maturity – Pulse Checking

Webová aplikace pro vyhodnocení **Pulse Checkingu z POKA** podle **CI Assessment Frameworku Knauf 2024 (5 dimenzí, 25 konceptů)**.
Nahrajete exporty z POKA, aplikace vše spočítá a zobrazí – pavoučí graf zralosti, žebříček konceptů, pokrytí oblastí, kvalitu dat, všechny záznamy – a vytvoří prezentaci PPTX v korporátním designu Knauf Insulation.

## Ochrana dat

- Soubory se zpracují **jen v prohlížeči**. Nic se neodesílá na server ani na GitHub.
- Načtené řádky se pro pohodlí ukládají v prohlížeči (localStorage). Tlačítko *Odstranit data z prohlížeče* je smaže.
- Repozitář **neobsahuje žádná data** z POKA; `.gitignore` brání commitu souborů `.xlsx`, `.csv` a `.pptx`.
- **Interní zjištění a pracovní hypotézy v repozitáři nejsou.** Nahrávají se zvlášť jako soukromý soubor JSON (viz níže) a `.gitignore` brání jejich commitu.

## Použití

1. Otevřete aplikaci (GitHub Pages, nebo lokálně dvojklikem na `index.html` – funguje i bez internetu).
2. V POKA exportujte vyplněné formuláře šablon *Pulse Checking* (form completions list, `.xlsx`). Název šablony musí začínat kódem konceptu, např. `1a - Pulse Checking - Vize a mise`.
3. Přetáhněte do aplikace všechny soubory najednou. Duplicitní záznamy se sloučí podle `Completion ID`.
4. **Export PPTX** v levém panelu: volba jazyka (CZ/EN), přílohy s detailem konceptů, skóre assessora a shopfloor tour. Grafy v prezentaci jsou nativní a dají se upravit v PowerPointu. Jména autorů ani citace komentářů do prezentace nejdou.
5. **Období**: v levém panelu lze výsledky omezit na rok, posledních 6 / 12 měsíců nebo vlastní rozsah dat. Rozhoduje datum provedení Pulse Checku. Koncepty bez záznamu v období jsou v grafu šedé a přeškrtnuté.
6. **Hodnocení assessora**: zadejte Maturity a Deployment 0–5 a SQCDPE %, aplikace spočítá CI skóre (40 / 40 / 20). Skóre se ukládají jen v prohlížeči – exportujte je do JSON a sdílejte s dalšími assessory.

## Pravidla výpočtu

| Co | Jak |
|---|---|
| Validní záznam | stav *Dokončeno*, alespoň jedna odpověď, není testovací |
| Sebehodnocení (skóre) | průměr číselných odpovědí na kontrolní otázky 0–5, uváděný v % (5 = 100 %, zaokrouhleno na celé %); obrácené otázky (`reversed` v `config.js`) se počítají jako 5 − x. Starší odpovědi Ano/Ne se převádějí na škálu (`binaryMap` v `config.js`, výchozí Ano = 4,0, Ne = 2,5 – kalibrováno tak, aby podíl „Ne“ odpovídal stejně velkému nejnižšímu podílu číselných odpovědí); převod lze v aplikaci vypnout. |
| Cíle | `targets` v analytické vrstvě (JSON) nebo v `config.js`, rok → %. Poslední rok je hlavní cíl. Stav konceptu: splňuje hlavní cíl / splňuje jen předchozí / pod cílem; počítá se ze zobrazeného celého %. |
| Slovní popisek | *Úroveň zralosti* → 0–5 (Fáze učení 1, Děláme to dobře 3, Jsme pokročilí 4, Nejlepší v Knauf 5), jen pro srovnání |
| Škály | Ano/Ne a 0–5 se nesčítají, zobrazují se zvlášť |
| Oblasti | pracoviště z POKA se mapují podle klíčů v `js/config.js` |
| Prázdná příležitost | „nevím“, „nic“, „vždy je co zlepšovat“ apod. |

## Analytická vrstva (soukromý JSON)

Zjištění ke konceptům, cíle (`targets`), shopfloor tour a anglické překlady k datu analýzy. **Není to výsledek assessmentu** a není součástí repozitáře.

- Nahrajte ji v aplikaci: *Nahrát data → Analytická vrstva CI → Nahrát JSON*. Uloží se jen v daném prohlížeči a jde odtud odstranit.
- Bez ní aplikace funguje dál a ukazuje vypočtená data (sebehodnocení, kvalitu dat, pokrytí, záznamy, skóre assessora, export PPTX).
- Při nahrání novějších POKA dat se čísla a grafy přepočítají; texty a hypotézy zůstanou a aplikace upozorní, že mohou být zastaralé.
- Soubor sdílejte jen interně. Názvy `*analyza*.json` a `*analysis*.json` jsou v `.gitignore`.

## Konfigurace (`js/config.js`)

- názvy konceptů CZ/EN, mapování pracovišť na oblasti, převod úrovní zralosti, práh malého vzorku,
- `logo`: cesta k logu do PPTX (např. `assets/logo.png`; načte se jen z webového serveru, ne z `file://`).

## Nasazení na GitHub Pages

*Settings → Pages → Deploy from a branch → `main` / root.* Aplikace je čistě statická (HTML, CSS, JS), nic se nebuildí.
Po zapnutí poběží na `https://holyvatz-cyber.github.io/pulse-checking/`. Stránka je veřejná, ale neobsahuje žádná data – ta zůstávají u uživatele.

## Struktura

```
index.html        aplikace
css/app.css       styly (barvy Knauf Insulation, světlý i tmavý režim)
js/config.js      konfigurace
js/parse.js       čtení POKA exportů a výpočty
js/app.js         pohledy a interakce
js/pptx.js        export PowerPoint
lib/              SheetJS 0.18.5 (Apache-2.0), PptxGenJS 3.12.0 (MIT)
```
