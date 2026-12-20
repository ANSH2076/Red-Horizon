export const config = {
  "stage": 6,
  "title": "Solar Panel Failure",
  "balanceNotice": "All resource units, suit percentages, timings and thresholds are invented game balance values, not NASA measurements.",
  "initialResources": {
    "power": 35,
    "oxygen": 100,
    "water": 65,
    "food": 70,
    "fuel": 55,
    "crewHealth": 100,
    "scienceScore": 0,
    "battery": 80,
    "spareParts": 3
  },
  "resourceMaximum": 100,
  "grid": {
    "columns": 7,
    "rows": 5,
    "hatch": {
      "x": 0,
      "y": 2
    },
    "tetherTiles": 6,
    "damagedTetherTiles": 4
  },
  "timing": {
    "simulationStepSeconds": 0.05,
    "moveSeconds": 0.2,
    "brushSeconds": 1.5
  },
  "suit": {
    "capacity": 100,
    "drainPerSecond": 0.6,
    "lowOxygen": 25,
    "returnReserve": 8
  },
  "effects": {
    "departureCost": {
      "oxygen": 12,
      "battery": 2
    },
    "retryCost": {
      "oxygen": 8,
      "battery": 6
    },
    "emergencyCost": {
      "battery": 10,
      "power": 8
    },
    "diagnosisReward": {
      "scienceScore": 5
    }
  },
  "power": {
    "generationAtFull": 2,
    "shortageBelowPercent": 60
  },
  "hardware": {
    "unrepairedLossPercent": 30,
    "connectors": [
      { "id": "north", "x": 2, "y": 1, "targets": [2, 0, 1] },
      { "id": "east", "x": 4, "y": 3, "targets": [1, 2, 0] }
    ]
  },
  "science": {
    "title": "Why this matters",
    "paragraphs": [
      "Solar panels turn sunlight into electricity. Dust on a panel blocks some of that light, so the panel makes less power. Dust floating in the sky can block sunlight too.",
      "NASA's Opportunity rover lost contact during a huge Mars dust storm in 2018. The dark sky kept sunlight from reaching its panels. NASA believes drained batteries ended its mission.",
      "In this game, a suit tool clears panel dust while you move along service lanes. It cannot clear dust from the sky. Our oxygen timer, tether and power numbers are invented rules, not a real Mars safety guide.",
      "The crew stays sheltered until a simulated gust all-clear. Separate fictional connector faults are repaired only on an isolated training circuit. Matching cables is a simplified replacement task, not a repair to cracked photovoltaic cells or an EVA cleaning procedure."
    ],
    "sources": [
      {
        "url": "https://www.nasa.gov/solar-system/nasas-insight-sees-power-levels-stabilize-after-dust-storm/",
        "title": "NASA’s InSight Sees Power Levels Stabilize After Dust Storm",
        "recordId": "NASA/JPL news release 2022-001",
        "publishedDate": "2022-01-11",
        "retrievalDate": "2026-11-14",
        "units": "Qualitative historical context; no numerical dataset imported",
        "archivedContext": true,
        "interpretation": "Panel dust and atmospheric dust both reduce available solar energy; Opportunity illustrates the consequences of low solar input. Linear panel-cleaning efficiency, oxygen rates, tether rules and all resource costs are invented simplifications."
      }
    ]
  }
};
