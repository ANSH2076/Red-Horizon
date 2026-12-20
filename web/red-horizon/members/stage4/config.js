export const config = {
  "stage": 4,
  "name": "Greenhouse Damage",
  "initialResources": {
    "power": 42,
    "oxygen": 90,
    "water": 45,
    "food": 60,
    "fuel": 55,
    "crewHealth": 100,
    "scienceScore": 0,
    "battery": 100,
    "spareParts": 7
  },
  "initialFlags": {
    "greenhouseDamaged": true,
    "stage04TutorialSeen": false,
    "dustStormWarning": false,
    "stage04InspectionComplete": false,
    "stage04DiagnosisMade": false,
    "stage04Complete": false,
    "stage04BatteryDepleted": false,
    "stage04Accepted": false,
    "stage04Retries": 0
  },
  "world": {
    "width": 1000,
    "height": 640,
    "bounds": {
      "left": 106,
      "right": 894,
      "top": 120,
      "bottom": 546
    }
  },
  "drone": {
    "start": {
      "x": 500,
      "y": 498
    },
    "speed": 165,
    "batteryCapacity": 100,
    "idleDrainPerSecond": 0.12,
    "movingDrainPerSecond": 0.14,
    "scanRadius": 98,
    "arrivalRadius": 5,
    "keyboardNudgeSeconds": 0.25,
    "maxFrameSeconds": 0.05,
    "lowBatteryWarning": 20
  },
  "costs": {
    "scan": {
      "battery": 2
    },
    "retry": {
      "power": 6,
      "water": 3,
      "spareParts": 1
    }
  },
  "effects": {
    "clueFound": {
      "scienceScore": 1
    }
  },
  "damage": [
    {
      "id": "north-seal",
      "label": "North seal",
      "kind": "crack",
      "x": 176,
      "y": 151,
      "clue": "A thin crack is letting air escape.",
      "cost": {
        "water": 8,
        "power": 5,
        "spareParts": 1
      }
    },
    {
      "id": "east-pane",
      "label": "East pane",
      "kind": "panel",
      "x": 824,
      "y": 176,
      "clue": "A broken panel cannot hold the greenhouse air in.",
      "cost": {
        "water": 12,
        "power": 8,
        "spareParts": 2
      }
    },
    {
      "id": "west-pane",
      "label": "West pane",
      "kind": "panel",
      "x": 154,
      "y": 475,
      "clue": "This broken panel has a gap around its edge.",
      "cost": {
        "water": 12,
        "power": 8,
        "spareParts": 2
      }
    },
    {
      "id": "south-seal",
      "label": "South seal",
      "kind": "crack",
      "x": 825,
      "y": 509,
      "clue": "A cracked seal is leaking moist air.",
      "cost": {
        "water": 8,
        "power": 5,
        "spareParts": 1
      }
    }
  ],
  "science": {
    "title": "Why this matters",
    "heading": "A safe little world for plants",
    "paragraphs": [
      "Mars has very thin air and is cold. Earth plants need a protected place with enough air pressure, warmth, water, and light to grow.",
      "A sealed greenhouse keeps its air and water inside. Pumps and heaters help control the conditions. Cracks let air and moisture escape, so fixing them protects our food.",
      "NASA researchers proposed a sealed, pressurized plant chamber for Mars. Our damaged base and approaching storm are made-up story events. The drone and repair numbers are game rules, not NASA measurements."
    ],
    "sources": [
      {
        "title": "NASA Mars Greenhouse Experiment Module",
        "url": "https://ntrs.nasa.gov/citations/20010020470",
        "recordId": "NTRS 20010020470",
        "retrieved": "2026-11-14",
        "published": "2000-07-01",
        "units": "Qualitative research proposal; no numerical values imported",
        "interpretation": "Sealed, pressurized chamber with temperature and gas controls supports the need to repair greenhouse leaks.",
        "status": "Archived research proposal; not a flown Mars greenhouse"
      },
      {
        "title": "NASA Mars Facts",
        "url": "https://science.nasa.gov/mars/facts/",
        "recordId": "NASA Science / Mars / Facts / Atmosphere and Climate",
        "retrieved": "2026-11-14",
        "units": "Qualitative context; no numerical values imported",
        "interpretation": "Thin atmosphere and cold conditions mean Earth crops need an engineered environment.",
        "status": "NASA educational reference"
      }
    ],
    "balanceLabel": "All resource units, costs, battery endurance, positions and science points are invented prototype balance values."
  }
};
