export const maps=[
  {
    "name": "Première porte",
    "mode": "day",
    "intro": "Fonctionne sur un tronçon dégagé. Passe ensuite derrière les crêtes.",
    "base": 21,
    "targets": [
      27
    ],
    "sites": [
      9,
      10,
      16,
      24,
      31,
      37,
      40
    ],
    "wall": [
      3,
      17,
      30,
      39
    ],
    "storm": [],
    "high": [],
    "echo": null,
    "budget": 2,
    "best": 1
  },
  {
    "name": "La Crête de verre",
    "mode": "day",
    "intro": "Une crête coupe le trajet direct. Repère les sites qui se voient.",
    "base": 28,
    "targets": [
      13
    ],
    "sites": [
      9,
      15,
      18,
      22,
      23,
      30,
      33,
      37,
      38
    ],
    "wall": [
      8,
      46,
      26,
      3,
      36,
      16
    ],
    "storm": [],
    "high": [],
    "echo": null,
    "best": 2,
    "budget": 3
  },
  {
    "name": "La Fourche des brumes",
    "mode": "day",
    "intro": "Deux stations demandent le signal. Une même balise peut alimenter les deux branches.",
    "base": 28,
    "targets": [
      13,
      41
    ],
    "sites": [
      3,
      10,
      16,
      17,
      18,
      22,
      24,
      26,
      29,
      33,
      37,
      45
    ],
    "wall": [
      43,
      4,
      44,
      36,
      31,
      1
    ],
    "storm": [],
    "high": [],
    "echo": null,
    "best": 3,
    "budget": 4
  },
  {
    "name": "Reflets de Lumen",
    "mode": "day",
    "intro": "Les pylônes renforcés portent plus loin, mais coûtent deux unités.",
    "base": 28,
    "targets": [
      13,
      41
    ],
    "sites": [
      8,
      9,
      10,
      11,
      12,
      23,
      26,
      33,
      36,
      44,
      46,
      47
    ],
    "wall": [
      16,
      3,
      43,
      17,
      25,
      2
    ],
    "storm": [],
    "high": [
      47,
      26
    ],
    "echo": null,
    "best": 4,
    "budget": 5
  },
  {
    "name": "La Marée voilée",
    "mode": "tide",
    "intro": "À marée haute, la brume étouffe certains liens. Ton plan doit tenir dans les deux états.",
    "base": 28,
    "targets": [
      13,
      41
    ],
    "sites": [
      1,
      11,
      12,
      22,
      25,
      26,
      29,
      39,
      40,
      44,
      45,
      47
    ],
    "wall": [
      18,
      9,
      46,
      37,
      15,
      24
    ],
    "storm": [
      43,
      17,
      4,
      31,
      8
    ],
    "high": [
      39,
      44
    ],
    "echo": 48,
    "best": 4,
    "budget": 5
  },
  {
    "name": "Le Repli boréal",
    "mode": "tide",
    "intro": "Cherche une route de secours. Les deux marées peuvent utiliser des branches différentes.",
    "base": 28,
    "targets": [
      13,
      41
    ],
    "sites": [
      5,
      9,
      10,
      12,
      15,
      23,
      24,
      25,
      26,
      38,
      40,
      43
    ],
    "wall": [
      36,
      44,
      33,
      30,
      37,
      4
    ],
    "storm": [
      16,
      29,
      8,
      47,
      1
    ],
    "high": [
      9,
      15
    ],
    "echo": null,
    "best": 5,
    "budget": 6
  },
  {
    "name": "Les Vasques jumelles",
    "mode": "tide",
    "intro": "Les échos fauniques sont facultatifs. Les stations passent en priorité.",
    "base": 14,
    "targets": [
      13,
      41
    ],
    "sites": [
      1,
      5,
      8,
      9,
      15,
      16,
      17,
      18,
      24,
      31,
      33,
      40
    ],
    "wall": [
      10,
      4,
      36,
      23,
      26,
      37
    ],
    "storm": [
      2,
      45,
      47,
      3,
      11
    ],
    "high": [
      9,
      33
    ],
    "echo": 48,
    "best": 4,
    "budget": 5
  },
  {
    "name": "Dernière lueur",
    "mode": "spare",
    "intro": "Teste un réseau qui reste connecté même si une balise tombe.",
    "base": 14,
    "targets": [
      13
    ],
    "sites": [
      1,
      16,
      17,
      19,
      22,
      23,
      25,
      30,
      31,
      38,
      40,
      43,
      44,
      47
    ],
    "wall": [
      11,
      2,
      9,
      33
    ],
    "storm": [
      12,
      4,
      39,
      10,
      26
    ],
    "high": [
      25,
      38
    ],
    "echo": null,
    "best": 4,
    "budget": 5
  },
  {
    "name": "Les Deux Refuges",
    "mode": "spare",
    "intro": "Les deux refuges doivent rester joignables, même après une panne.",
    "base": 14,
    "targets": [
      13,
      41
    ],
    "sites": [
      2,
      4,
      5,
      10,
      11,
      15,
      17,
      19,
      24,
      25,
      30,
      32,
      33,
      40
    ],
    "wall": [
      43,
      1,
      46,
      47
    ],
    "storm": [
      31,
      3,
      44,
      9,
      23
    ],
    "high": [
      4,
      32
    ],
    "echo": 48,
    "best": 5,
    "budget": 6
  },
  {
    "name": "Le Havre des Veilleurs",
    "mode": "spare",
    "intro": "Ouvre un passage permanent au Veilleur. Résiste à la marée haute et à la perte d’une balise.",
    "base": 14,
    "targets": [
      13,
      41
    ],
    "sites": [
      2,
      5,
      8,
      9,
      10,
      16,
      17,
      22,
      25,
      33,
      36,
      39,
      43,
      47
    ],
    "wall": [
      31,
      3,
      1,
      44
    ],
    "storm": [
      46,
      4,
      45,
      24,
      11
    ],
    "high": [
      5,
      10
    ],
    "echo": null,
    "best": 6,
    "budget": 6
  }
];
