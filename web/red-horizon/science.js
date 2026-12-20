// Curated source-backed facts. Simulation resources and timing are separate game rules.
export const DONKI_SUMMARY = Object.freeze({
  "id": "DONKI-FLR-2024-05-08_2024-05-12",
  "sourceUrl": "https://ccmc.gsfc.nasa.gov/DONKI-API/get/FLR?startDate=2024-05-08&endDate=2024-05-12",
  "aboutUrl": "https://ccmc.gsfc.nasa.gov/tools/DONKI/",
  "retrieved": "2026-11-14",
  "archived": true,
  "quality": "prototyping and research context",
  "dateRange": {
    "start": "2024-05-08",
    "end": "2024-05-12",
    "timezone": "UTC"
  },
  "recordCount": 76,
  "uniqueRecordCount": 76,
  "classCounts": {
    "M": 67,
    "X": 9
  },
  "topClass": "X5.8",
  "topRecordId": "2024-05-11T01:10:00-FLR-001",
  "topPeakTime": "2024-05-11T01:23Z",
  "units": "Count of returned catalog records; catalog flare-class strings; event times in UTC",
  "snapshotFile": "data/donki-flares-2024-05-08-12.json",
  "snapshotSha256": "cdd4fbbe90b34e1563002f03f164ee444c5fb53b40ebea619ddd5a26bdb85ffa",
  "interpretation": "A dated archive-reading challenge: select the strongest class in the displayed records or choose which archived report to transmit first. Counts describe this retrieved catalog snapshot only, not every solar flare. This is not current Mars weather, a radiation dose, or a reason to change present crew safety limits.",
  "records": [
    {
      "id": "2024-05-09T14:01:00-FLR-001",
      "flrID": "2024-05-09T14:01:00-FLR-001",
      "classType": "M1.0",
      "beginTime": "2024-05-09T14:01Z",
      "peakTime": "2024-05-09T14:05Z",
      "endTime": "2024-05-09T14:09Z",
      "catalog": "M2M_CATALOG",
      "instruments": [
        "GOES-P: EXIS 1.0-8.0"
      ],
      "versionId": 1,
      "sourceUrl": "https://ccmc.gsfc.nasa.gov/DONKI/view/FLR/30637/-1"
    },
    {
      "id": "2024-05-08T22:05:00-FLR-001",
      "flrID": "2024-05-08T22:05:00-FLR-001",
      "classType": "M9.8",
      "beginTime": "2024-05-08T22:05Z",
      "peakTime": "2024-05-08T22:27Z",
      "endTime": "2024-05-08T23:12Z",
      "catalog": "M2M_CATALOG",
      "instruments": [
        "GOES-P: EXIS 1.0-8.0"
      ],
      "versionId": 3,
      "sourceUrl": "https://ccmc.gsfc.nasa.gov/DONKI/view/FLR/30603/-1"
    },
    {
      "id": "2024-05-08T01:33:00-FLR-001",
      "flrID": "2024-05-08T01:33:00-FLR-001",
      "classType": "X1.0",
      "beginTime": "2024-05-08T01:33Z",
      "peakTime": "2024-05-08T01:41Z",
      "endTime": "2024-05-08T01:48Z",
      "catalog": "M2M_CATALOG",
      "instruments": [
        "GOES-P: EXIS 1.0-8.0"
      ],
      "versionId": 2,
      "sourceUrl": "https://ccmc.gsfc.nasa.gov/DONKI/view/FLR/30548/-1"
    },
    {
      "id": "2024-05-11T01:10:00-FLR-001",
      "flrID": "2024-05-11T01:10:00-FLR-001",
      "classType": "X5.8",
      "beginTime": "2024-05-11T01:10Z",
      "peakTime": "2024-05-11T01:23Z",
      "endTime": "2024-05-11T01:39Z",
      "catalog": "M2M_CATALOG",
      "instruments": [
        "GOES-P: EXIS 1.0-8.0"
      ],
      "versionId": 3,
      "sourceUrl": "https://ccmc.gsfc.nasa.gov/DONKI/view/FLR/30711/-1"
    }
  ]
});

export const SCIENCE_CARDS = Object.freeze([
  {
    id: 'lighter-world', chapter: 'landing', title: 'A lighter world',
    text: "Mars pulls with about 38% of Earth's gravity. A lander still needs careful thrust to slow down.",
    value: 3.73, unit: 'm/s² mean surface gravity',
    sourceUrl: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
    recordId: 'NSSDCA Mars Fact Sheet / Bulk parameters / surface gravity (mean)',
    image: 'nasa-media/perseverance-landing.jpg', credit: 'NASA/JPL-Caltech',
    imageAlt: 'Perseverance rover hanging beneath its descent stage above the rocky surface of Mars.'
  },
  {
    id: 'mars-clock', chapter: 'handover', title: 'A different clock',
    text: 'Mars takes about 24.6 hours to spin once. Its solar day, called a sol, is a little longer still.',
    value: 24.6, unit: 'hours per rotation, rounded',
    sourceUrl: 'https://science.nasa.gov/mars/facts/',
    recordId: 'NASA Science Mars Facts / Orbit and Rotation',
    image: 'nasa-media/perseverance-sample.jpg', credit: 'NASA/JPL-Caltech/MSSS',
    imageAlt: 'Perseverance rover at the Rochette rock on the wide Martian plain.'
  },
  {
    id: 'plants-need-a-home', chapter: 'greenhouse', title: 'Plants need a home',
    text: 'Mars air is about 95% carbon dioxide. Our plants need a sealed home with warmth, water and light.',
    value: 95, unit: '% carbon dioxide by volume, rounded from 95.1%',
    sourceUrl: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
    recordId: 'NSSDCA Mars Fact Sheet / Martian Atmosphere / composition',
    image: 'nasa-media/perseverance-sample.jpg', credit: 'NASA/JPL-Caltech/MSSS',
    imageAlt: 'Dry, rocky Mars terrain surrounding the Perseverance rover.'
  },
  {
    id: 'read-the-sun-log', chapter: 'circuit', title: 'Read the Sun log',
    text: 'This archive holds 76 flare records from five days in 2024. Its strongest listed flare is X5.8. Can you find it?',
    value: 'X5.8', unit: 'archived catalog flare class',
    sourceUrl: 'https://ccmc.gsfc.nasa.gov/DONKI/view/FLR/30711/-1',
    recordId: '2024-05-11T01:10:00-FLR-001',
    credit: 'NASA CCMC / Moon to Mars Space Weather Analysis Office'
  },
  {
    id: 'water-becomes-air', chapter: 'leak', title: 'Water becomes air',
    text: 'Electricity can split water into oxygen and hydrogen. Making breathing oxygen uses water that the crew also needs.',
    sourceUrl: 'https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/',
    recordId: 'NASA ECLSS / Oxygen Generation System',
    credit: 'NASA Marshall Space Flight Center'
  },
  {
    id: 'dust-hides-light', chapter: 'solar', title: 'Dust hides the light',
    text: 'This real InSight photo shows dusty solar panels. Less sunlight reached the panels, so less electricity was available.',
    sourceUrl: 'https://science.nasa.gov/photojournal/insights-final-selfie/',
    recordId: 'PIA25287 / InSight final selfie / 2022-04-24',
    image: 'nasa-media/insight-dust.jpg', credit: 'NASA/JPL-Caltech',
    imageAlt: 'InSight lander and its circular solar panels coated in reddish Mars dust.'
  },
  {
    id: 'a-fainter-sun', chapter: 'solar', title: 'A fainter Sun',
    text: "Mars gets about 43% of Earth's incoming sunlight at its average distance from the Sun. Dust can hide even more.",
    value: 43, unit: '% of Earth solar irradiance, rounded ratio',
    sourceUrl: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
    recordId: 'NSSDCA Mars Fact Sheet / Bulk parameters / Solar irradiance',
    image: 'nasa-media/insight-dust.jpg', credit: 'NASA/JPL-Caltech',
    imageAlt: 'Dust-covered InSight solar panels on Mars.'
  },
  {
    id: 'vanishing-ice', chapter: 'ice', title: 'Vanishing ice!',
    text: "Phoenix saw exposed ice disappear over four days. Ice can turn straight into gas in Mars' thin air.",
    value: 4, unit: 'days in the source comparison description',
    sourceUrl: 'https://science.nasa.gov/photojournal/disappearing-ice/',
    recordId: 'PIA10906 / Phoenix SSI / Sols 20 and 24',
    image: 'nasa-media/phoenix-ice.jpg',
    credit: 'NASA/JPL-Caltech/University of Arizona/Texas A&M University',
    imageAlt: 'A shallow trench dug by Phoenix in pale Martian soil, with bright patches inside.'
  },
  {
    id: 'more-than-dirt', chapter: 'garden', title: 'More than dirt',
    text: 'Martian soil is mostly broken rock. Food crops need suitable nutrients, water, light and a protected growing space.',
    sourceUrl: 'https://www.nasa.gov/science-research/nasa-plant-researchers-explore-question-of-deep-space-food-crops/',
    recordId: 'NASA / Deep-Space Food Crops / 2016-02-17',
    image: 'nasa-media/phoenix-ice.jpg',
    credit: 'NASA/JPL-Caltech/University of Arizona/Texas A&M University',
    imageAlt: 'Phoenix photographs of a real Martian soil trench, not a working greenhouse.'
  },
  {
    id: 'wait-for-earth', chapter: 'comms', title: 'Hello... Earth?',
    text: 'An Earth message takes about 3 to 22 minutes just to arrive. Your nearby crew must often think before Earth can reply.',
    value: '3 to 22.4', unit: 'minutes one way, depending on planetary positions',
    sourceUrl: 'https://science.nasa.gov/mars/mars-relay-network/',
    recordId: 'NASA Mars Relay Network / Earth-Mars distance and light time',
    image: 'nasa-media/earth-apollo17.jpg',
    credit: 'NASA / Earth Science and Remote Sensing Unit, Johnson Space Center',
    imageAlt: 'The sunlit Earth photographed by the Apollo 17 crew in 1972.'
  },
  {
    id: 'rock-time-capsules', chapter: 'explore', title: 'Rock time capsules',
    text: 'This rover selfie joins 57 pictures. The two holes beside Perseverance are places where it drilled for rock samples.',
    value: 57, unit: 'individual images per selfie version',
    sourceUrl: 'https://science.nasa.gov/photojournal/perseverances-selfie-at-rochette/',
    recordId: 'PIA24836 / WATSON / 2021-09-10 / Sol 198',
    image: 'nasa-media/perseverance-sample.jpg', credit: 'NASA/JPL-Caltech/MSSS',
    imageAlt: 'Perseverance rover beside the Rochette rock where it drilled two sample holes.'
  },
  {
    id: 'one-small-home', chapter: 'return', title: 'One small home',
    text: "Apollo 17's crew photographed this Earth on 7 December 1972. Exploring space can help us see our shared home differently.",
    value: '1972-12-07', unit: 'UTC calendar date of photograph',
    sourceUrl: 'https://svs.gsfc.nasa.gov/30613/',
    recordId: 'AS17-148-22727 / NASA SVS 30613',
    image: 'nasa-media/earth-apollo17.jpg',
    credit: 'NASA / Earth Science and Remote Sensing Unit, Johnson Space Center',
    imageAlt: 'The Blue Marble photograph showing Africa, Antarctica, oceans and swirling clouds.'
  }
].map(card => Object.freeze({...card, retrieved: '2026-11-14'})));

