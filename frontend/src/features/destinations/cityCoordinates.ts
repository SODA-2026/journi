type Coordinates = [latitude: number, longitude: number];

// City-centre coordinates from GeoNames (CC BY 4.0), keyed by catalogue names.
// https://www.geonames.org/export/
const cityCoordinates: Record<string, Coordinates> = {
    "Sverige:Stockholm": [59.3294, 18.0687],
    "Sverige:Göteborg": [57.7072, 11.9668],
    "Sverige:Malmö": [55.6059, 13.0007],
    "Sverige:Uppsala": [59.8588, 17.6389],
    "Sverige:Visby": [57.6409, 18.2960],
    "Sverige:Lund": [55.7058, 13.1932],
    "Sverige:Kiruna": [67.8557, 20.2251],
    "Sverige:Umeå": [63.8284, 20.2597],
    "Sverige:Örebro": [59.2741, 15.2066],
    "Sverige:Helsingborg": [56.0467, 12.6944],
    "Norge:Oslo": [59.9127, 10.7461],
    "Norge:Bergen": [60.3930, 5.3242],
    "Norge:Trondheim": [63.4305, 10.3951],
    "Norge:Stavanger": [58.9701, 5.7333],
    "Norge:Tromsö": [69.6489, 18.9551],
    "Norge:Ålesund": [62.4723, 6.1549],
    "Norge:Kristiansand": [58.1467, 7.9956],
    "Norge:Bodö": [67.2827, 14.3751],
    "Norge:Lillehammer": [61.1151, 10.4663],
    "Norge:Alta": [69.9689, 23.2717],
    "Danmark:Köpenhamn": [55.6759, 12.5655],
    "Danmark:Århus": [56.1567, 10.2108],
    "Danmark:Odense": [55.3959, 10.3883],
    "Danmark:Ålborg": [57.0480, 9.9187],
    "Danmark:Esbjerg": [55.4703, 8.4519],
    "Danmark:Roskilde": [55.6415, 12.0803],
    "Danmark:Helsingör": [56.0361, 12.6136],
    "Danmark:Ribe": [55.3305, 8.7697],
    "Danmark:Billund": [55.7335, 9.1078],
    "Danmark:Skagen": [57.7209, 10.5839],
};

export function getCityCoordinates(countryName: string, cityName: string): Coordinates | undefined {
    return cityCoordinates[`${countryName}:${cityName}`];
}
