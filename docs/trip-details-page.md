# Resedetaljsidan – sammanfattning av branchen

Branch: `tripdetails-page-layout-update`

## Sammanfattning

Den här branchen gör om resedetaljsidan så att den blir enklare att överblicka
och använda: en tydligare hero, en tvåkolumnslayout med sticky sidopanel, ett
ihopfällbart aktivitetsformulär, mer kompakta aktivitets- och platslistor samt
inline-redigering av reseanteckningar.

## Frontend

### Resedetaljsidan (`TripInfo.tsx`)
- Ny hero med genererad stadsgradient som bakgrund, resans titel, datumintervall,
  skapad-datum, räknare för destinationer/dagar och resans ägare.
- Kortet "Resedetaljer" är borttaget; skapad-datumet visas nu i heren.
- Huvudkolumn: resplan (destinationer) och anteckningar.
- Sticky sidopanel: deltagare, inbjudningar och resehändelser (eller ett kompakt
  "du deltar i den här resan"-kort med knappen för att lämna resan).
- Bredare responsiv layout (`max-w-6xl`).

### Destinationer och aktiviteter
- Formuläret för att lägga till aktivitet är ihopfällt bakom knappen
  "Lägg till aktivitet" och kan avbrytas.
- Aktiviteter grupperas per datum med svenska datumrubriker, tidsbadge,
  destinationsetikett, beskrivning och skapare.
- Aktiviteter utan datum samlas under "Utan datum" istället för att visas som
  1 januari 1970. `activityDate` är nu nullable.
- `ActivityList` är uppdelad i små komponenter: `ActivityRow`,
  `ActivityEditForm` och `TimeBadge`.
- Formuläret för att lägga till aktivitet använder tvåkolumnslayout och en
  gemensam input-stil.

### Platsförslag
- Förslagen visas som kompakta kort i två kolumner med namn, kategoribadge,
  beskrivning på max två rader och en rund "+"-knapp för snabbtillägg.
- Fixade ogiltig markup (nästlade `<p>`) och en stavfel i tomtexten.

### Inbjudningar
- Inbjudningsformuläret och listan över skickade inbjudningar är sammanslagna
  till ett kompakt "Bjud in"-kort.
- Ettradigt e-postformulär med sr-only-label och placeholder.
- Skickade inbjudningar använder statusbadges ("Väntar på svar", "Accepterad",
  "Avböjd") istället för nästlade kort.

### Reseanteckningar
- Anteckningar kan redigeras inline med "Redigera" → "Spara"/"Avbryt".
- Endast anteckningens författare ser "Redigera".
- "Ta bort" visas för författaren eller resans ägare.

### Övrigt
- `TripMembers` och `TripEvents` är nu kortstilade sektioner.
- Lade till `cityGradient` för dekorativa hero-bakgrunder.
- Lade till typen `DestinationOption`.
- Tog bort den oanvända komponenten `TripActivities` och död kod.

## Backend

- Ny endpoint: `PUT /trips/{tripId}/notes/{noteId}`.
- `TripNoteService.updateTripNote` kontrollerar att användaren är medlem i resan
  och att användaren är anteckningens författare innan den sparar.
- Uppslagningen av anteckningar är utbruten till `getNoteInTrip` och återanvänds
  av delete.
- Nya controller- och servicetester för uppdateringsflödet.

## Behörigheter

| Åtgärd | Tillåtet för |
| --- | --- |
| Läsa anteckningar | Resans medlemmar och ägare |
| Skapa anteckning | Resans medlemmar och ägare |
| Redigera anteckning | Anteckningens författare |
| Ta bort anteckning | Anteckningens författare eller resans ägare |

## Verifiering

- Frontend: `npx vitest run` → 62 tester i 9 filer passerar.
- Frontend: `npx vite build` går igenom.
- Backend: tester för reseanteckningar (controller, service, mapper) → 50 passerar.

## Kända förbättringsområden

Följande fel fanns redan före den här branchen och är inte orsakade av ändringarna:

- `npx tsc -b` fallerar i `HomePage.tsx`, `NavBar.tsx` och
  `Invitations.test.tsx` (oanvända variabler / fixtures som saknar `cityId`).
- Full `mvn test` fallerar i `TripDestinationControllerTest` (saknad mock för
  `TripActivityRepository`).
- `npm run lint` har befintliga `set-state-in-effect`-varningar i
  `DestinationSelect`, `SentInvitations`, `PlaceSuggestions` med flera.
