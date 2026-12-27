import type { PuzzleCandidateDraft } from './puzzleTypes';

export const GENERATED_PUZZLE_CANDIDATE_DRAFTS: PuzzleCandidateDraft[] = [
  {
    "id": 9000,
    "title": "Real-Game Discovery (selfplay-0001 @ ply 14)",
    "description": "Win material in 2. Find the discovered attack that reveals the winning line.",
    "explanation": "A quiet move opens a hidden line of attack, forcing the defense to react while the knight remains loose.",
    "source": "Offline self-play medium vs medium (ply 14)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0001",
    "sourcePly": 14,
    "theme": "Discovery",
    "motif": "Real-game discovery candidate: wins knight",
    "tags": [
      "tactic",
      "material-gain",
      "discovery",
      "real-game",
      "middlegame",
      "forcing-sequence"
    ],
    "difficultyScore": 1830,
    "difficulty": "advanced",
    "toMove": "black",
    "board": [
      [
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      }
    ]
  },
  {
    "id": 9001,
    "title": "Real-Game Promotion (selfplay-0001 @ ply 20)",
    "description": "Promote in 2. Start with the forcing move that escorts the bia to promotion.",
    "explanation": "The first move forces the reply, and the final move promotes the bia into a met.",
    "source": "Offline self-play medium vs medium (ply 20)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0001",
    "sourcePly": 20,
    "theme": "Promotion",
    "motif": "Real-game promotion candidate",
    "tags": [
      "promotion",
      "real-game",
      "middlegame"
    ],
    "difficultyScore": 1300,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      }
    ]
  },
  {
    "id": 9002,
    "title": "Real-Game Fork (selfplay-0001 @ ply 56)",
    "description": "Win material in 2. Start with the fork that attacks the king and the rook, then collect it after the king steps away.",
    "explanation": "The fork matters because White must move the king first. Once the king steps away, the same knight collects the rook cleanly on the next move.",
    "source": "Offline self-play medium vs medium (ply 56)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0001",
    "sourcePly": 56,
    "theme": "Fork",
    "motif": "Real-game fork candidate: wins khon",
    "tags": [
      "tactic",
      "material-gain",
      "fork",
      "real-game"
    ],
    "difficultyScore": 1110,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 0
        }
      }
    ]
  },
  {
    "id": 9003,
    "title": "Real-Game Fork (selfplay-0001 @ ply 62)",
    "description": "Win material in 2. Start with the fork that attacks the king and the khon.",
    "explanation": "The first move creates a double attack, and the follow-up wins the khon cleanly.",
    "source": "Offline self-play medium vs medium (ply 62)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0001",
    "sourcePly": 62,
    "theme": "Fork",
    "motif": "Real-game fork candidate: wins khon",
    "tags": [
      "quiet-first-move",
      "tactic",
      "material-gain",
      "fork",
      "real-game",
      "forcing-sequence"
    ],
    "difficultyScore": 1538,
    "difficulty": "advanced",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      }
    ]
  },
  {
    "id": 9004,
    "title": "Real-Game Fork (selfplay-0002 @ ply 28)",
    "description": "Win material in 2. Start with the fork that attacks the king and the rook, then collect it after White answers.",
    "explanation": "The first move creates the fork, but the real point is the next turn: after White responds, the same knight still collects the rook cleanly.",
    "source": "Offline self-play medium vs medium (ply 28)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0002",
    "sourcePly": 28,
    "theme": "Fork",
    "motif": "Real-game fork candidate: wins khon",
    "tags": [
      "tactic",
      "material-gain",
      "fork",
      "real-game",
      "middlegame"
    ],
    "difficultyScore": 1288,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 7
        }
      }
    ]
  },
  {
    "id": 9005,
    "title": "Real-Game Trapped Piece (selfplay-0002 @ ply 29)",
    "description": "Win material in 2. Start with the move that traps the piece before collecting it.",
    "explanation": "The first move cuts off the escape squares. Black can shuffle, but the trapped piece still falls on the next move.",
    "source": "Offline self-play medium vs medium (ply 29)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0002",
    "sourcePly": 29,
    "theme": "TrappedPiece",
    "motif": "Real-game trapped piece candidate",
    "tags": [
      "tactic",
      "material-gain",
      "trap",
      "real-game",
      "middlegame",
      "forcing-sequence"
    ],
    "difficultyScore": 1782,
    "difficulty": "advanced",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      }
    ]
  },
  {
    "id": 9006,
    "title": "Real-Game Pin (selfplay-0002 @ ply 44)",
    "description": "Win material in 1. Start with the pin that leaves the knight stuck.",
    "explanation": "The first move pins the defender in place, and the follow-up wins the knight.",
    "source": "Offline self-play medium vs medium (ply 44)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0002",
    "sourcePly": 44,
    "theme": "Pin",
    "motif": "Real-game pin candidate: wins knight",
    "tags": [
      "tactic",
      "material-gain",
      "pin",
      "real-game"
    ],
    "difficultyScore": 1030,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 7
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      }
    ]
  },
  {
    "id": 9007,
    "title": "Real-Game Pin (selfplay-0002 @ ply 44)",
    "description": "Win material in 2. Start with the pin that leaves the knight stuck.",
    "explanation": "The first move pins the defender in place, and the follow-up wins the knight.",
    "source": "Offline self-play medium vs medium (ply 44)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0002",
    "sourcePly": 44,
    "theme": "Pin",
    "motif": "Real-game pin candidate: wins knight",
    "tags": [
      "tactic",
      "material-gain",
      "pin",
      "real-game",
      "forcing-sequence"
    ],
    "difficultyScore": 1410,
    "difficulty": "advanced",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 7
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 7
        }
      }
    ]
  },
  {
    "id": 9008,
    "title": "Real-Game Double Attack (selfplay-0002 @ ply 50)",
    "description": "Win material in 1. Start with the double attack that overloads the defense.",
    "explanation": "The first move creates two threats at once, so the defender cannot save everything and the knight falls.",
    "source": "Offline self-play medium vs medium (ply 50)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0002",
    "sourcePly": 50,
    "theme": "DoubleAttack",
    "motif": "Real-game double attack candidate: wins knight",
    "tags": [
      "tactic",
      "material-gain",
      "double-attack",
      "real-game"
    ],
    "difficultyScore": 1080,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 5
        }
      }
    ]
  },
  {
    "id": 9009,
    "title": "Real-Game Double Attack (selfplay-0002 @ ply 52)",
    "description": "Win material in 1. Start with the double attack that overloads the defense.",
    "explanation": "The first move creates two threats at once, so the defender cannot save everything and the met falls.",
    "source": "Offline self-play medium vs medium (ply 52)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0002",
    "sourcePly": 52,
    "theme": "DoubleAttack",
    "motif": "Real-game double attack candidate: wins met",
    "tags": [
      "tactic",
      "material-gain",
      "double-attack",
      "real-game"
    ],
    "difficultyScore": 1074,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 2
        }
      }
    ]
  },
  {
    "id": 9010,
    "title": "Real-Game Promotion (selfplay-0002 @ ply 71)",
    "description": "Promote in 2. Start with the forcing move that escorts the bia to promotion.",
    "explanation": "The first move forces the reply, and the final move promotes the bia into a met.",
    "source": "Offline self-play medium vs medium (ply 71)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0002",
    "sourcePly": 71,
    "theme": "Promotion",
    "motif": "Real-game promotion candidate",
    "tags": [
      "promotion",
      "real-game"
    ],
    "difficultyScore": 906,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      }
    ]
  },
  {
    "id": 9011,
    "title": "Real-Game Trapped Piece (selfplay-0003 @ ply 24)",
    "description": "Win material in 2. Start with the move that traps the piece before collecting it.",
    "explanation": "The first move cuts off the escape squares. Black can shuffle, but the trapped piece still falls on the next move.",
    "source": "Offline self-play medium vs medium (ply 24)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0003",
    "sourcePly": 24,
    "theme": "TrappedPiece",
    "motif": "Real-game trapped piece candidate",
    "tags": [
      "tactic",
      "material-gain",
      "trap",
      "real-game",
      "middlegame",
      "forcing-sequence"
    ],
    "difficultyScore": 1802,
    "difficulty": "advanced",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      }
    ]
  },
  {
    "id": 9012,
    "title": "Real-Game Promotion (selfplay-0003 @ ply 30)",
    "description": "Promote in 2. Start with the forcing move that escorts the bia to promotion.",
    "explanation": "The first move forces the reply, and the final move promotes the bia into a met.",
    "source": "Offline self-play medium vs medium (ply 30)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0003",
    "sourcePly": 30,
    "theme": "Promotion",
    "motif": "Real-game promotion candidate",
    "tags": [
      "promotion",
      "real-game",
      "middlegame"
    ],
    "difficultyScore": 1240,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      }
    ]
  },
  {
    "id": 9013,
    "title": "Real-Game Double Attack (selfplay-0003 @ ply 32)",
    "description": "Win material in 1. Start with the double attack that overloads the defense.",
    "explanation": "The first move creates two threats at once, so the defender cannot save everything and the knight falls.",
    "source": "Offline self-play medium vs medium (ply 32)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0003",
    "sourcePly": 32,
    "theme": "DoubleAttack",
    "motif": "Real-game double attack candidate: wins knight",
    "tags": [
      "tactic",
      "material-gain",
      "double-attack",
      "real-game",
      "middlegame"
    ],
    "difficultyScore": 1242,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "PM",
          "color": "black"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      }
    ]
  },
  {
    "id": 9014,
    "title": "Real-Game Pin (selfplay-0004 @ ply 18)",
    "description": "Win material in 1. Start with the pin that leaves the knight stuck.",
    "explanation": "The first move pins the defender in place, and the follow-up wins the knight.",
    "source": "Offline self-play medium vs medium (ply 18)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0004",
    "sourcePly": 18,
    "theme": "Pin",
    "motif": "Real-game pin candidate: wins knight",
    "tags": [
      "tactic",
      "material-gain",
      "pin",
      "real-game",
      "middlegame"
    ],
    "difficultyScore": 1240,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      }
    ]
  },
  {
    "id": 9015,
    "title": "Real-Game Pin (selfplay-0004 @ ply 18)",
    "description": "Win material in 2. Start with the pin that leaves the knight stuck.",
    "explanation": "The first move pins the defender in place, and the follow-up wins the knight.",
    "source": "Offline self-play medium vs medium (ply 18)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0004",
    "sourcePly": 18,
    "theme": "Pin",
    "motif": "Real-game pin candidate: wins knight",
    "tags": [
      "tactic",
      "material-gain",
      "pin",
      "real-game",
      "middlegame",
      "forcing-sequence"
    ],
    "difficultyScore": 1740,
    "difficulty": "advanced",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      }
    ]
  },
  {
    "id": 9016,
    "title": "Real-Game Promotion (selfplay-0004 @ ply 22)",
    "description": "Promote in 2. Start with the forcing move that escorts the bia to promotion.",
    "explanation": "The first move forces the reply, and the final move promotes the bia into a met.",
    "source": "Offline self-play medium vs medium (ply 22)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0004",
    "sourcePly": 22,
    "theme": "Promotion",
    "motif": "Real-game promotion candidate",
    "tags": [
      "promotion",
      "real-game",
      "middlegame"
    ],
    "difficultyScore": 1240,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "PM",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      }
    ]
  },
  {
    "id": 9017,
    "title": "Real-Game Discovery (selfplay-0004 @ ply 22)",
    "description": "Win material in 2. Find the discovered attack that reveals the winning line.",
    "explanation": "A quiet move opens a hidden line of attack, forcing the defense to react while the pawn remains loose.",
    "source": "Offline self-play medium vs medium (ply 22)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0004",
    "sourcePly": 22,
    "theme": "Discovery",
    "motif": "Real-game discovery candidate: wins pawn",
    "tags": [
      "tactic",
      "material-gain",
      "discovery",
      "real-game",
      "middlegame",
      "forcing-sequence"
    ],
    "difficultyScore": 1830,
    "difficulty": "advanced",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "PM",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ]
  },
  {
    "id": 9018,
    "title": "Real-Game Trapped Piece (selfplay-0004 @ ply 37)",
    "description": "Win material in 2. Start with the move that traps the piece before collecting it.",
    "explanation": "The first move cuts off the escape squares. Black can shuffle, but the trapped piece still falls on the next move.",
    "source": "Offline self-play medium vs medium (ply 37)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0004",
    "sourcePly": 37,
    "theme": "TrappedPiece",
    "motif": "Real-game trapped piece candidate",
    "tags": [
      "tactic",
      "material-gain",
      "trap",
      "real-game",
      "middlegame",
      "forcing-sequence"
    ],
    "difficultyScore": 1780,
    "difficulty": "advanced",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "PM",
          "color": "black"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "PM",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      }
    ]
  },
  {
    "id": 9019,
    "title": "Real-Game Promotion (selfplay-0004 @ ply 45)",
    "description": "Promote in 2. Start with the forcing move that escorts the bia to promotion.",
    "explanation": "The first move forces the reply, and the final move promotes the bia into a met.",
    "source": "Offline self-play medium vs medium (ply 45)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0004",
    "sourcePly": 45,
    "theme": "Promotion",
    "motif": "Real-game promotion candidate",
    "tags": [
      "promotion",
      "real-game",
      "middlegame"
    ],
    "difficultyScore": 1232,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "PM",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "PM",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      }
    ]
  },
  {
    "id": 9020,
    "title": "Real-Game Pin (selfplay-0004 @ ply 54)",
    "description": "Win material in 1. Start with the pin that leaves the knight stuck.",
    "explanation": "The first move pins the defender in place, and the follow-up wins the knight.",
    "source": "Offline self-play medium vs medium (ply 54)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0004",
    "sourcePly": 54,
    "theme": "Pin",
    "motif": "Real-game pin candidate: wins knight",
    "tags": [
      "tactic",
      "material-gain",
      "pin",
      "real-game"
    ],
    "difficultyScore": 1034,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "PM",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "PM",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 3
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 3
        }
      }
    ]
  },
  {
    "id": 9021,
    "title": "Real-Game Promotion (selfplay-0004 @ ply 65)",
    "description": "Promote in 2. Start with the forcing move that escorts the bia to promotion.",
    "explanation": "The first move forces the reply, and the final move promotes the bia into a met.",
    "source": "Offline self-play medium vs medium (ply 65)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0004",
    "sourcePly": 65,
    "theme": "Promotion",
    "motif": "Real-game promotion candidate",
    "tags": [
      "promotion",
      "real-game"
    ],
    "difficultyScore": 1068,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "PM",
          "color": "white"
        },
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "PM",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 6
        }
      }
    ]
  },
  {
    "id": 9022,
    "title": "Real-Game Promotion (selfplay-0005 @ ply 46)",
    "description": "Promote in 2. Start with the forcing move that escorts the bia to promotion.",
    "explanation": "The first move forces the reply, and the final move promotes the bia into a met.",
    "source": "Offline self-play medium vs medium (ply 46)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0005",
    "sourcePly": 46,
    "theme": "Promotion",
    "motif": "Real-game promotion candidate",
    "tags": [
      "promotion",
      "real-game",
      "middlegame"
    ],
    "difficultyScore": 1230,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 3
        }
      }
    ]
  },
  {
    "id": 9023,
    "title": "Real-Game Hanging Piece (selfplay-0005 @ ply 55)",
    "description": "Win material in 2. Start by taking the loose knight.",
    "explanation": "The target is insufficiently defended, so the forcing line wins the knight cleanly.",
    "source": "Offline self-play medium vs medium (ply 55)",
    "origin": "seed-game",
    "sourceGameId": "selfplay-0005",
    "sourcePly": 55,
    "theme": "HangingPiece",
    "motif": "Real-game hanging piece candidate: wins knight",
    "tags": [
      "quiet-first-move",
      "tactic",
      "material-gain",
      "real-game",
      "middlegame",
      "forcing-sequence"
    ],
    "difficultyScore": 1640,
    "difficulty": "advanced",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ]
  },
  {
    "id": 20000,
    "title": "Game-Blunder Mate in 1 (81ca75d9-9f07-4dee-ad2c-326061450b11)",
    "description": "Black to move. Find the checkmate in 1.",
    "explanation": "The real game blunder b2-a1 left a mating net. The forcing line starting with a4-a3 checkmates White.",
    "source": "Saved game 81ca75d9-9f07-4dee-ad2c-326061450b11 (ply 49)",
    "origin": "real-game",
    "sourceGameId": "81ca75d9-9f07-4dee-ad2c-326061450b11",
    "sourcePly": 49,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "MateIn1",
    "motif": "Mined from a real game blunder: forced mate in 1",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "mate",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"K\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"PM\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,null,null,null,null],[null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,null],[null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},null],[null,null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"black\"},null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 49,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "PM",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 5,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 0
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 0
        }
      }
    ],
    "streakTier": "mate_pressure"
  },
  {
    "id": 20001,
    "title": "Game-Blunder Tactic (81ca75d9-9f07-4dee-ad2c-326061450b11)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder e7-d5 left a decisive tactic. The line starting with c3-d5 wins material for White.",
    "source": "Saved game 81ca75d9-9f07-4dee-ad2c-326061450b11 (ply 14)",
    "origin": "real-game",
    "sourceGameId": "81ca75d9-9f07-4dee-ad2c-326061450b11",
    "sourcePly": 14,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null,{\"type\":\"R\",\"color\":\"black\"}],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 67,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20002,
    "title": "Game-Blunder Tactic (6c643191-fa0e-4c3c-812f-58384bfafae4)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder e6-c7 left a decisive tactic. The line starting with c8-c7 wins material for Black.",
    "source": "Saved game 6c643191-fa0e-4c3c-812f-58384bfafae4 (ply 19)",
    "origin": "real-game",
    "sourceGameId": "6c643191-fa0e-4c3c-812f-58384bfafae4",
    "sourcePly": 19,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null,null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"K\",\"color\":\"black\"},null,null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 70,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20003,
    "title": "Game-Blunder Tactic (6c643191-fa0e-4c3c-812f-58384bfafae4)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder d2-e4 left a decisive tactic. The line starting with f6-e4 wins material for Black.",
    "source": "Saved game 6c643191-fa0e-4c3c-812f-58384bfafae4 (ply 13)",
    "origin": "real-game",
    "sourceGameId": "6c643191-fa0e-4c3c-812f-58384bfafae4",
    "sourcePly": 13,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null,null],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"K\",\"color\":\"black\"},null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 50,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20004,
    "title": "Game-Blunder Tactic (fc8f3906-4e99-499d-b6dd-b02c892416a0)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder c1-c2 left a decisive tactic. The line starting with d1-a1 wins material for Black.",
    "source": "Saved game fc8f3906-4e99-499d-b6dd-b02c892416a0 (ply 35)",
    "origin": "real-game",
    "sourceGameId": "fc8f3906-4e99-499d-b6dd-b02c892416a0",
    "sourcePly": 35,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"K\",\"color\":\"white\"},null,null,null,null,null],[null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,{\"type\":\"S\",\"color\":\"white\"},null,null,null,null,null],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,null],[null,null,null,null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 31,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 0
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20005,
    "title": "Game-Blunder Tactic (df29322c-33d1-4af3-878d-c57425e9f4d6)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder e4-d6 left a decisive tactic. The line starting with c8-d6 wins material for Black.",
    "source": "Saved game df29322c-33d1-4af3-878d-c57425e9f4d6 (ply 27)",
    "origin": "real-game",
    "sourceGameId": "df29322c-33d1-4af3-878d-c57425e9f4d6",
    "sourcePly": 27,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null,{\"type\":\"R\",\"color\":\"black\"}],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 64,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20006,
    "title": "Game-Blunder Tactic (fab167a8-3e71-4ab8-8bda-b1c0ad6cc77e)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder h7-h3 left a decisive tactic. The line starting with h1-h3 wins material for White.",
    "source": "Saved game fab167a8-3e71-4ab8-8bda-b1c0ad6cc77e (ply 34)",
    "origin": "real-game",
    "sourceGameId": "fab167a8-3e71-4ab8-8bda-b1c0ad6cc77e",
    "sourcePly": 34,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,null,{\"type\":\"R\",\"color\":\"white\"},null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"black\"}],[null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,null],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null],[null,null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 82,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 7
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 7
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20007,
    "title": "Game-Blunder Tactic (6cff66bc-ab4c-4664-8caf-59629ff00702)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder b4-c5 left a decisive tactic. The line starting with b5-c3 wins material for Black.",
    "source": "Saved game 6cff66bc-ab4c-4664-8caf-59629ff00702 (ply 37)",
    "origin": "real-game",
    "sourceGameId": "6cff66bc-ab4c-4664-8caf-59629ff00702",
    "sourcePly": 37,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "forcing-sequence",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null],[null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,null,null],[null,{\"type\":\"M\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,null,{\"type\":\"R\",\"color\":\"black\"},null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 42,
      "onlyMoveChainLength": 3,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "intermediate",
    "toMove": "black",
    "board": [
      [
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 1
        }
      }
    ],
    "streakTier": "practical_attack"
  },
  {
    "id": 20008,
    "title": "Game-Blunder Tactic (6506b6e5-b04d-409e-a9d1-dea116b515ee)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder f2-e3 left a decisive tactic. The line starting with d5-e3 wins material for Black.",
    "source": "Saved game 6506b6e5-b04d-409e-a9d1-dea116b515ee (ply 27)",
    "origin": "real-game",
    "sourceGameId": "6506b6e5-b04d-409e-a9d1-dea116b515ee",
    "sourcePly": 27,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"S\",\"color\":\"white\"},null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,{\"type\":\"M\",\"color\":\"white\"},null,null,null,null],[null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 32,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20009,
    "title": "Game-Blunder Tactic (22ffe94e-1eb0-47bc-bcc4-38a0487e6969)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder g5-d5 left a decisive tactic. The line starting with f6-d5 wins material for Black.",
    "source": "Saved game 22ffe94e-1eb0-47bc-bcc4-38a0487e6969 (ply 45)",
    "origin": "real-game",
    "sourceGameId": "22ffe94e-1eb0-47bc-bcc4-38a0487e6969",
    "sourcePly": 45,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[null,null,null,{\"type\":\"K\",\"color\":\"white\"},null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,{\"type\":\"R\",\"color\":\"white\"},null,null,null,null],[null,{\"type\":\"R\",\"color\":\"white\"},null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"}],[null,null,null,null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"}],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"K\",\"color\":\"black\"},null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 63,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20010,
    "title": "Game-Blunder Tactic (16654792-8b0f-4ded-9342-eb4d061e0fd9)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder b4-b5 left a decisive tactic. The line starting with c6-d4 wins material for Black.",
    "source": "Saved game 16654792-8b0f-4ded-9342-eb4d061e0fd9 (ply 25)",
    "origin": "real-game",
    "sourceGameId": "16654792-8b0f-4ded-9342-eb4d061e0fd9",
    "sourcePly": 25,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,null,null,null,null,null],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 56,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20011,
    "title": "Game-Blunder Tactic (16654792-8b0f-4ded-9342-eb4d061e0fd9)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder b3-b4 left a decisive tactic. The line starting with c6-d4 wins material for Black.",
    "source": "Saved game 16654792-8b0f-4ded-9342-eb4d061e0fd9 (ply 23)",
    "origin": "real-game",
    "sourceGameId": "16654792-8b0f-4ded-9342-eb4d061e0fd9",
    "sourcePly": 23,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,null,null],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 33,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20012,
    "title": "Game-Blunder Tactic (bc2a3c78-7d58-4e98-90e7-4041b897ea6e)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder h7-g7 left a decisive tactic. The line starting with g1-g7 wins material for White.",
    "source": "Saved game bc2a3c78-7d58-4e98-90e7-4041b897ea6e (ply 40)",
    "origin": "real-game",
    "sourceGameId": "bc2a3c78-7d58-4e98-90e7-4041b897ea6e",
    "sourcePly": 40,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},null],[null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"},null],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"K\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 49,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20013,
    "title": "Game-Blunder Tactic (bc2a3c78-7d58-4e98-90e7-4041b897ea6e)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder h8-h7 left a decisive tactic. The line starting with g1-g7 wins material for White.",
    "source": "Saved game bc2a3c78-7d58-4e98-90e7-4041b897ea6e (ply 30)",
    "origin": "real-game",
    "sourceGameId": "bc2a3c78-7d58-4e98-90e7-4041b897ea6e",
    "sourcePly": 30,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},null],[null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,null],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null,null,null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,null,null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"}],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"K\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 36,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20014,
    "title": "Game-Blunder Tactic (df37c082-03b8-49b4-b4f8-01aca31c877d)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder h3-g4 left a decisive tactic. The line starting with h8-h1 wins material for Black.",
    "source": "Saved game df37c082-03b8-49b4-b4f8-01aca31c877d (ply 9)",
    "origin": "real-game",
    "sourceGameId": "df37c082-03b8-49b4-b4f8-01aca31c877d",
    "sourcePly": 9,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},null,null],[null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 72,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 7
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20015,
    "title": "Game-Blunder Tactic (89f1047f)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder e4-f6 left a decisive tactic. The line starting with g8-f6 wins material for Black.",
    "source": "Saved game 89f1047f (ply 9)",
    "origin": "real-game",
    "sourceGameId": "89f1047f",
    "sourcePly": 9,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 56,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20016,
    "title": "Game-Blunder Tactic (89f1047f)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder b6-c6 left a decisive tactic. The line starting with c7-c6 wins material for Black.",
    "source": "Saved game 89f1047f (ply 19)",
    "origin": "real-game",
    "sourceGameId": "89f1047f",
    "sourcePly": 19,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,null],[null,null,null,null,null,null,{\"type\":\"P\",\"color\":\"black\"},null],[{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"S\",\"color\":\"black\"},null,null,null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 64,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 2
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20017,
    "title": "Game-Blunder Tactic (184163a7-b7c3-4be9-aff5-2ff318e37213)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder d3-d5 left a decisive tactic. The line starting with e7-d5 wins material for Black.",
    "source": "Saved game 184163a7-b7c3-4be9-aff5-2ff318e37213 (ply 31)",
    "origin": "real-game",
    "sourceGameId": "184163a7-b7c3-4be9-aff5-2ff318e37213",
    "sourcePly": 31,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,{\"type\":\"M\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null,null],[null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null,null],[null,null,null,{\"type\":\"R\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,null,{\"type\":\"R\",\"color\":\"black\"}],[null,null,null,null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 30,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20018,
    "title": "Game-Blunder Tactic (0e0c8188-b23b-4710-82e3-c8c169118aa0)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder d6-c7 left a decisive tactic. The line starting with f2-f3 wins material for White.",
    "source": "Saved game 0e0c8188-b23b-4710-82e3-c8c169118aa0 (ply 24)",
    "origin": "real-game",
    "sourceGameId": "0e0c8188-b23b-4710-82e3-c8c169118aa0",
    "sourcePly": 24,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,null,null,{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null],[null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null],[null,null,null,{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 57,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20019,
    "title": "Game-Blunder Tactic (3b7a834a-f014-4c9d-b27e-74f2a51f7e0d)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder f3-h2 left a decisive tactic. The line starting with f1-f6 wins material for White.",
    "source": "Saved game 3b7a834a-f014-4c9d-b27e-74f2a51f7e0d (ply 60)",
    "origin": "real-game",
    "sourceGameId": "3b7a834a-f014-4c9d-b27e-74f2a51f7e0d",
    "sourcePly": 60,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"R\",\"color\":\"white\"},null,null],[null,null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null,{\"type\":\"N\",\"color\":\"black\"}],[null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"},null],[{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,null,null],[null,null,null,null,null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},null,null,null],[null,null,null,null,{\"type\":\"K\",\"color\":\"black\"},null,null,null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 44,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 7
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 5
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20020,
    "title": "Game-Blunder Tactic (3b7a834a-f014-4c9d-b27e-74f2a51f7e0d)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder a1-f1 left a decisive tactic. The line starting with f3-d2 wins material for Black.",
    "source": "Saved game 3b7a834a-f014-4c9d-b27e-74f2a51f7e0d (ply 57)",
    "origin": "real-game",
    "sourceGameId": "3b7a834a-f014-4c9d-b27e-74f2a51f7e0d",
    "sourcePly": 57,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},null,null],[null,null,null,{\"type\":\"R\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,null,null],[null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,null,null],[{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,null,null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},null,null,null],[null,null,null,null,{\"type\":\"K\",\"color\":\"black\"},null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 40,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 5
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20021,
    "title": "Game-Blunder Tactic (0ff49adc-7395-4826-bd1e-3e912fffbe29)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder a6-b5 left a decisive tactic. The line starting with a2-a8 wins material for White.",
    "source": "Saved game 0ff49adc-7395-4826-bd1e-3e912fffbe29 (ply 18)",
    "origin": "real-game",
    "sourceGameId": "0ff49adc-7395-4826-bd1e-3e912fffbe29",
    "sourcePly": 18,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},null,{\"type\":\"R\",\"color\":\"white\"},null],[{\"type\":\"R\",\"color\":\"white\"},null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null,null],[null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null],[null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null],[{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null,null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 52,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 1,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 0
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20022,
    "title": "Game-Blunder Tactic (15985f49-0211-47ba-a020-e07d7c4d48a1)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder g1-b1 left a decisive tactic. The line starting with b8-b3 wins material for Black.",
    "source": "Saved game 15985f49-0211-47ba-a020-e07d7c4d48a1 (ply 57)",
    "origin": "real-game",
    "sourceGameId": "15985f49-0211-47ba-a020-e07d7c4d48a1",
    "sourcePly": 57,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null],[null,null,null,{\"type\":\"K\",\"color\":\"white\"},null,null,{\"type\":\"R\",\"color\":\"white\"},null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"PM\",\"color\":\"black\"}],[{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null,null],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null],[null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"},null,null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 41,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "PM",
          "color": "black"
        }
      ],
      [
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 0,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 1
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20023,
    "title": "Game-Blunder Tactic (f232d4fe-cee8-495a-8b8d-e604c590eda1)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder c2-b2 left a decisive tactic. The line starting with b4-d3 wins material for Black.",
    "source": "Saved game f232d4fe-cee8-495a-8b8d-e604c590eda1 (ply 23)",
    "origin": "real-game",
    "sourceGameId": "f232d4fe-cee8-495a-8b8d-e604c590eda1",
    "sourcePly": 23,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,{\"type\":\"K\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,null,null],[null,null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,null,null],[null,null,{\"type\":\"R\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 37,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20024,
    "title": "Game-Blunder Tactic (6bf6116b-e699-40cd-8fca-1346cc5b0d4f)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder g3-h4 left a decisive tactic. The line starting with g7-g1 wins material for Black.",
    "source": "Saved game 6bf6116b-e699-40cd-8fca-1346cc5b0d4f (ply 55)",
    "origin": "real-game",
    "sourceGameId": "6bf6116b-e699-40cd-8fca-1346cc5b0d4f",
    "sourcePly": 55,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},null],[null,null,null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"white\"},null,null,null,{\"type\":\"M\",\"color\":\"white\"},null,null,{\"type\":\"N\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,null,null],[null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,null],[null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"},null],[null,null,null,{\"type\":\"M\",\"color\":\"black\"},null,null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 55,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 7
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 0,
          "col": 6
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20025,
    "title": "Game-Blunder Tactic (6bf6116b-e699-40cd-8fca-1346cc5b0d4f)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder f6-g4 left a decisive tactic. The line starting with f2-g4 wins material for White.",
    "source": "Saved game 6bf6116b-e699-40cd-8fca-1346cc5b0d4f (ply 78)",
    "origin": "real-game",
    "sourceGameId": "6bf6116b-e699-40cd-8fca-1346cc5b0d4f",
    "sourcePly": 78,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "forcing-sequence",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,null,null,null],[null,null,null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"M\",\"color\":\"white\"},null],[null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,null],[null,null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null],[null,null,null,null,null,{\"type\":\"K\",\"color\":\"black\"},null,null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 64,
      "onlyMoveChainLength": 3,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "intermediate",
    "toMove": "white",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "streakTier": "practical_attack"
  },
  {
    "id": 20026,
    "title": "Game-Blunder Tactic (e930d7db-74e1-4f15-acd3-caae42c77da4)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder h5-h4 left a decisive tactic. The line starting with h1-h4 wins material for White.",
    "source": "Saved game e930d7db-74e1-4f15-acd3-caae42c77da4 (ply 16)",
    "origin": "real-game",
    "sourceGameId": "e930d7db-74e1-4f15-acd3-caae42c77da4",
    "sourcePly": 16,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null],[null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,null,{\"type\":\"R\",\"color\":\"black\"}],[null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 60,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20027,
    "title": "Game-Blunder Tactic (52ca48c4-cc5b-49cb-80ce-854633ae0563)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder d2-c4 left a decisive tactic. The line starting with b6-c4 wins material for Black.",
    "source": "Saved game 52ca48c4-cc5b-49cb-80ce-854633ae0563 (ply 23)",
    "origin": "real-game",
    "sourceGameId": "52ca48c4-cc5b-49cb-80ce-854633ae0563",
    "sourcePly": 23,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,{\"type\":\"K\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"R\",\"color\":\"black\"}],[null,null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,null],[{\"type\":\"R\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,null,{\"type\":\"S\",\"color\":\"black\"},null,null,null],[null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 58,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 5,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20028,
    "title": "Game-Blunder Promotion (24784c64-2596-475f-918f-2e8a93b10498)",
    "description": "Black to move. Force the bia through to promotion.",
    "explanation": "After the real game blunder e4-g3, the line starting with h4-g3 clears the promotion path for the bia.",
    "source": "Saved game 24784c64-2596-475f-918f-2e8a93b10498 (ply 37)",
    "origin": "real-game",
    "sourceGameId": "24784c64-2596-475f-918f-2e8a93b10498",
    "sourcePly": 37,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Promotion",
    "motif": "Mined from a real game blunder: forced promotion",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "promotion",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,null],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,null,null,null,{\"type\":\"K\",\"color\":\"black\"},null,null],[null,null,null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 60,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20029,
    "title": "Game-Blunder Tactic (24784c64-2596-475f-918f-2e8a93b10498)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder e7-f5 left a decisive tactic. The line starting with e4-d6 wins material for White.",
    "source": "Saved game 24784c64-2596-475f-918f-2e8a93b10498 (ply 34)",
    "origin": "real-game",
    "sourceGameId": "24784c64-2596-475f-918f-2e8a93b10498",
    "sourcePly": 34,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,null],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,null,null,null,{\"type\":\"K\",\"color\":\"black\"},null,null],[null,null,null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 49,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20030,
    "title": "Game-Blunder Tactic (2757aaf6-f6fc-46a6-a2a8-dedf49914967)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder d7-e5 left a decisive tactic. The line starting with f4-e5 wins material for White.",
    "source": "Saved game 2757aaf6-f6fc-46a6-a2a8-dedf49914967 (ply 6)",
    "origin": "real-game",
    "sourceGameId": "2757aaf6-f6fc-46a6-a2a8-dedf49914967",
    "sourcePly": 6,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"R\",\"color\":\"white\"}],[{\"type\":\"R\",\"color\":\"white\"},null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,null],[null,null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 41,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20031,
    "title": "Game-Blunder Tactic (aa71aa3d-7506-4ad4-8293-3a897dbbd877)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder e7-d5 left a decisive tactic. The line starting with c4-d5 wins material for White.",
    "source": "Saved game aa71aa3d-7506-4ad4-8293-3a897dbbd877 (ply 4)",
    "origin": "real-game",
    "sourceGameId": "aa71aa3d-7506-4ad4-8293-3a897dbbd877",
    "sourcePly": 4,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,null,null],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,null,null,null,null,null],[{\"type\":\"R\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 43,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20032,
    "title": "Game-Blunder Mate in 1 (2cdda68c-30ef-479b-9b5c-5aeeb1e9a302)",
    "description": "Black to move. Find the checkmate in 1.",
    "explanation": "The real game blunder d2-c3 left a mating net. The forcing line starting with e7-d6 checkmates White.",
    "source": "Saved game 2cdda68c-30ef-479b-9b5c-5aeeb1e9a302 (ply 71)",
    "origin": "real-game",
    "sourceGameId": "2cdda68c-30ef-479b-9b5c-5aeeb1e9a302",
    "sourcePly": 71,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "MateIn1",
    "motif": "Mined from a real game blunder: forced mate in 1",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "mate",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null,null,null,null,null],[null,null,null,null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,null,null,null,null,{\"type\":\"R\",\"color\":\"black\"},null],[null,null,{\"type\":\"K\",\"color\":\"white\"},null,null,null,null,null],[null,{\"type\":\"PM\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},null,null,null],[null,null,{\"type\":\"S\",\"color\":\"black\"},null,null,null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 72,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "PM",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      }
    ],
    "streakTier": "mate_pressure"
  },
  {
    "id": 20033,
    "title": "Game-Blunder Promotion (6ccbd8f4-3d53-4d7c-8d57-58127cd08b8f)",
    "description": "Black to move. Force the bia through to promotion.",
    "explanation": "After the real game blunder g2-g3, the line starting with h4-g3 clears the promotion path for the bia.",
    "source": "Saved game 6ccbd8f4-3d53-4d7c-8d57-58127cd08b8f (ply 19)",
    "origin": "real-game",
    "sourceGameId": "6ccbd8f4-3d53-4d7c-8d57-58127cd08b8f",
    "sourcePly": 19,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Promotion",
    "motif": "Mined from a real game blunder: forced promotion",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "promotion",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},null,null,null],[null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"black\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,null],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,null,null,null,null],[null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 44,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20034,
    "title": "Game-Blunder Tactic (6f60329c-d31e-407b-ac2b-0dae16a3b3ed)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder a4-b3 left a decisive tactic. The line starting with f3-e5 wins material for White.",
    "source": "Saved game 6f60329c-d31e-407b-ac2b-0dae16a3b3ed (ply 80)",
    "origin": "real-game",
    "sourceGameId": "6f60329c-d31e-407b-ac2b-0dae16a3b3ed",
    "sourcePly": 80,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"},null,null],[null,null,null,null,null,null,null,null],[null,{\"type\":\"PM\",\"color\":\"black\"},null,{\"type\":\"K\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},null,null],[null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,{\"type\":\"S\",\"color\":\"white\"},null],[null,null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"S\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,null,null],[null,null,null,null,{\"type\":\"S\",\"color\":\"black\"},null,null,null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 100,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "PM",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20035,
    "title": "Game-Blunder Tactic (6f60329c-d31e-407b-ac2b-0dae16a3b3ed)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder f2-e1 left a decisive tactic. The line starting with b6-b3 wins material for Black.",
    "source": "Saved game 6f60329c-d31e-407b-ac2b-0dae16a3b3ed (ply 69)",
    "origin": "real-game",
    "sourceGameId": "6f60329c-d31e-407b-ac2b-0dae16a3b3ed",
    "sourcePly": 69,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"},null,null],[null,null,null,{\"type\":\"N\",\"color\":\"white\"},null,null,null,null],[null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},null,null,{\"type\":\"S\",\"color\":\"white\"},null],[null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null],[{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null],[null,null,null,null,null,null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 36,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 1
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20036,
    "title": "Game-Blunder Tactic (370dc2cf-e7f4-498c-94e6-393999642711)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder e6-c5 left a decisive tactic. The line starting with c4-c5 wins material for Black.",
    "source": "Saved game 370dc2cf-e7f4-498c-94e6-393999642711 (ply 59)",
    "origin": "real-game",
    "sourceGameId": "370dc2cf-e7f4-498c-94e6-393999642711",
    "sourcePly": 59,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"R\",\"color\":\"white\"},null,null,{\"type\":\"M\",\"color\":\"white\"},null,null,null,null],[null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,null,null],[null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"N\",\"color\":\"black\"},null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,null,null,null],[{\"type\":\"P\",\"color\":\"black\"},null,null,null,null,null,{\"type\":\"P\",\"color\":\"black\"},null],[null,null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,null,null],[null,null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 55,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 1,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 7
        },
        "to": {
          "row": 5,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20037,
    "title": "Game-Blunder Promotion (fc49d937-02fb-4317-a684-383747d6789f)",
    "description": "Black to move. Force the bia through to promotion.",
    "explanation": "After the real game blunder a3-a4, the line starting with c4-d3 clears the promotion path for the bia.",
    "source": "Saved game fc49d937-02fb-4317-a684-383747d6789f (ply 21)",
    "origin": "real-game",
    "sourceGameId": "fc49d937-02fb-4317-a684-383747d6789f",
    "sourcePly": 21,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Promotion",
    "motif": "Mined from a real game blunder: forced promotion",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "promotion",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},null,null,{\"type\":\"R\",\"color\":\"white\"}],[{\"type\":\"R\",\"color\":\"white\"},null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},null,null,null],[null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,null,null],[{\"type\":\"R\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"},null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 38,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        },
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20038,
    "title": "Game-Blunder Promotion (fc49d937-02fb-4317-a684-383747d6789f)",
    "description": "Black to move. Force the bia through to promotion.",
    "explanation": "After the real game blunder d1-e2, the line starting with c4-d3 clears the promotion path for the bia.",
    "source": "Saved game fc49d937-02fb-4317-a684-383747d6789f (ply 19)",
    "origin": "real-game",
    "sourceGameId": "fc49d937-02fb-4317-a684-383747d6789f",
    "sourcePly": 19,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Promotion",
    "motif": "Mined from a real game blunder: forced promotion",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "promotion",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},null,null,{\"type\":\"R\",\"color\":\"white\"}],[{\"type\":\"R\",\"color\":\"white\"},null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null],[null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,null,{\"type\":\"N\",\"color\":\"black\"},null,null,null],[{\"type\":\"R\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"},null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 35,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        },
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20039,
    "title": "Game-Blunder Tactic (78a07e0c-bbf7-4a20-bad2-6d35e2ca165e)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder g3-h5 left a decisive tactic. The line starting with g8-g2 wins material for Black.",
    "source": "Saved game 78a07e0c-bbf7-4a20-bad2-6d35e2ca165e (ply 49)",
    "origin": "real-game",
    "sourceGameId": "78a07e0c-bbf7-4a20-bad2-6d35e2ca165e",
    "sourcePly": 49,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},null],[null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"},null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"}],[null,null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null,null],[null,null,null,null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 75,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 6
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20040,
    "title": "Game-Blunder Tactic (78a07e0c-bbf7-4a20-bad2-6d35e2ca165e)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder b5-b1 left a decisive tactic. The line starting with d2-b1 wins material for White.",
    "source": "Saved game 78a07e0c-bbf7-4a20-bad2-6d35e2ca165e (ply 80)",
    "origin": "real-game",
    "sourceGameId": "78a07e0c-bbf7-4a20-bad2-6d35e2ca165e",
    "sourcePly": 80,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,{\"type\":\"R\",\"color\":\"black\"},null,null,null,null,null,null],[null,null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},null,null],[null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"}],[null,null,null,null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null,null],[null,null,null,null,null,null,null,null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 78,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 1
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20041,
    "title": "Game-Blunder Tactic (7765f164-afcf-486a-b926-c5abbea25a7d)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder g3-f5 left a decisive tactic. The line starting with g6-f5 wins material for Black.",
    "source": "Saved game 7765f164-afcf-486a-b926-c5abbea25a7d (ply 47)",
    "origin": "real-game",
    "sourceGameId": "7765f164-afcf-486a-b926-c5abbea25a7d",
    "sourcePly": 47,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null],[{\"type\":\"R\",\"color\":\"white\"},null,null,null,{\"type\":\"K\",\"color\":\"white\"},null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},null,null,null],[null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null],[null,null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},null],[null,{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"},null],[null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 31,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20042,
    "title": "Game-Blunder Tactic (cfcf94f0-e448-4824-bc06-97ef329d2003)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder e1-c1 left a decisive tactic. The line starting with b3-c1 wins material for Black.",
    "source": "Saved game cfcf94f0-e448-4824-bc06-97ef329d2003 (ply 59)",
    "origin": "real-game",
    "sourceGameId": "cfcf94f0-e448-4824-bc06-97ef329d2003",
    "sourcePly": 59,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null],[null,null,null,null,{\"type\":\"K\",\"color\":\"white\"},null,null,null],[null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"white\"},null,null,null,null,null,null],[null,{\"type\":\"N\",\"color\":\"white\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,{\"type\":\"S\",\"color\":\"black\"},null,null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null],[null,null,null,null,null,null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 41,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 5,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 0,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 2
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20043,
    "title": "Game-Blunder Promotion (cfcf94f0-e448-4824-bc06-97ef329d2003)",
    "description": "Black to move. Force the bia through to promotion.",
    "explanation": "After the real game blunder d1-c2, the line starting with a4-b3 clears the promotion path for the bia.",
    "source": "Saved game cfcf94f0-e448-4824-bc06-97ef329d2003 (ply 15)",
    "origin": "real-game",
    "sourceGameId": "cfcf94f0-e448-4824-bc06-97ef329d2003",
    "sourcePly": 15,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Promotion",
    "motif": "Mined from a real game blunder: forced promotion",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "promotion",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,null,null],[null,null,null,{\"type\":\"P\",\"color\":\"black\"},null,null,null,{\"type\":\"P\",\"color\":\"black\"}],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 35,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 1
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20044,
    "title": "Game-Blunder Tactic (87b8ae55-69cc-4d58-a0ca-8dd8aa80e8a6)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder f7-f6 left a decisive tactic. The line starting with e5-f6 wins material for White.",
    "source": "Saved game 87b8ae55-69cc-4d58-a0ca-8dd8aa80e8a6 (ply 36)",
    "origin": "real-game",
    "sourceGameId": "87b8ae55-69cc-4d58-a0ca-8dd8aa80e8a6",
    "sourcePly": 36,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "forcing-sequence",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"K\",\"color\":\"white\"},null,null,{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,null],[null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null],[null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"M\",\"color\":\"black\"},null,null,null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 89,
      "onlyMoveChainLength": 3,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "intermediate",
    "toMove": "white",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 5
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      }
    ],
    "streakTier": "practical_attack"
  },
  {
    "id": 20045,
    "title": "Game-Blunder Tactic (5b0e5372-f741-4e9f-9710-6e4ee0c40a2f)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder d3-e4 left a decisive tactic. The line starting with f5-e4 wins material for Black.",
    "source": "Saved game 5b0e5372-f741-4e9f-9710-6e4ee0c40a2f (ply 73)",
    "origin": "real-game",
    "sourceGameId": "5b0e5372-f741-4e9f-9710-6e4ee0c40a2f",
    "sourcePly": 73,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},null,null],[null,null,{\"type\":\"K\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null,null,null],[null,null,{\"type\":\"N\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"black\"},null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null,null,null],[null,null,{\"type\":\"R\",\"color\":\"black\"},null,null,null,null,null],[null,{\"type\":\"N\",\"color\":\"black\"},null,null,null,{\"type\":\"R\",\"color\":\"black\"},null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 33,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20046,
    "title": "Game-Blunder Tactic (5b0e5372-f741-4e9f-9710-6e4ee0c40a2f)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder c1-c2 left a decisive tactic. The line starting with f8-f2 wins material for Black.",
    "source": "Saved game 5b0e5372-f741-4e9f-9710-6e4ee0c40a2f (ply 65)",
    "origin": "real-game",
    "sourceGameId": "5b0e5372-f741-4e9f-9710-6e4ee0c40a2f",
    "sourcePly": 65,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"},null,null],[null,null,{\"type\":\"K\",\"color\":\"white\"},null,null,{\"type\":\"M\",\"color\":\"white\"},null,null],[null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null,{\"type\":\"P\",\"color\":\"white\"},null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"black\"},null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null,null],[null,null,{\"type\":\"R\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null,null,null,null],[null,{\"type\":\"N\",\"color\":\"black\"},null,null,null,{\"type\":\"R\",\"color\":\"black\"},null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 35,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 0,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 0
        },
        "to": {
          "row": 6,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 5
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 6,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20047,
    "title": "Game-Blunder Tactic (5aefd0f2-dba9-4a0d-a3b1-ece2d93c8e46)",
    "description": "Black to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder a8-b8 left a decisive tactic. The line starting with c6-b8 wins material for Black.",
    "source": "Saved game 5aefd0f2-dba9-4a0d-a3b1-ece2d93c8e46 (ply 67)",
    "origin": "real-game",
    "sourceGameId": "5aefd0f2-dba9-4a0d-a3b1-ece2d93c8e46",
    "sourcePly": 67,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,null,null,null,null,null,null],[null,null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},null,null],[null,{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"M\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"K\",\"color\":\"white\"},null,null],[null,null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,null],[null,null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,null,null],[null,null,null,null,{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"},null],[null,{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 49,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "M",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        },
        null
      ],
      [
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 4,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 0
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 4
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 1
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20048,
    "title": "Game-Blunder Tactic (5aefd0f2-dba9-4a0d-a3b1-ece2d93c8e46)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder c5-e4 left a decisive tactic. The line starting with c3-e4 wins material for White.",
    "source": "Saved game 5aefd0f2-dba9-4a0d-a3b1-ece2d93c8e46 (ply 20)",
    "origin": "real-game",
    "sourceGameId": "5aefd0f2-dba9-4a0d-a3b1-ece2d93c8e46",
    "sourcePly": 20,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"S\",\"color\":\"white\"},null,null,null,null,null],[{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},null,null],[null,{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,null],[{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,{\"type\":\"S\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,null,{\"type\":\"R\",\"color\":\"black\"}],[null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 41,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 6,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 4
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 4
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20049,
    "title": "Game-Blunder Tactic (c4809518-a7ba-4c21-b566-b166eb8aa1af)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder c7-b6 left a decisive tactic. The line starting with b4-c5 wins material for White.",
    "source": "Saved game c4809518-a7ba-4c21-b566-b166eb8aa1af (ply 24)",
    "origin": "real-game",
    "sourceGameId": "c4809518-a7ba-4c21-b566-b166eb8aa1af",
    "sourcePly": 24,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"M\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"}],[null,{\"type\":\"P\",\"color\":\"white\"},null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,null],[null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"}],[null,null,null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null,null,null],[{\"type\":\"R\",\"color\":\"black\"},null,null,null,{\"type\":\"K\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 34,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "M",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        null
      ],
      [
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null,
        {
          "type": "K",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 3,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 2
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20050,
    "title": "Game-Blunder Tactic (69601235-e9fa-4bd3-80f2-658accf23f39)",
    "description": "White to move. Win a full piece with the only winning tactic.",
    "explanation": "The real game blunder c7-b6 left a decisive tactic. The line starting with c1-c6 wins material for White.",
    "source": "Saved game 69601235-e9fa-4bd3-80f2-658accf23f39 (ply 52)",
    "origin": "real-game",
    "sourceGameId": "69601235-e9fa-4bd3-80f2-658accf23f39",
    "sourcePly": 52,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Tactic",
    "motif": "Mined from a real game blunder: decisive material win",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "tactic",
      "material-gain",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[null,null,{\"type\":\"R\",\"color\":\"white\"},null,null,null,null,{\"type\":\"R\",\"color\":\"white\"}],[null,null,null,{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},null,null,null],[{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"S\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"white\"},null],[{\"type\":\"P\",\"color\":\"white\"},null,null,null,null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"}],[{\"type\":\"P\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"}],[null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},null],[null,null,null,null,{\"type\":\"M\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},{\"type\":\"S\",\"color\":\"black\"},null],[null,null,{\"type\":\"R\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,null,{\"type\":\"R\",\"color\":\"black\"}]],\"toMove\":\"white\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 67,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "white",
    "board": [
      [
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        }
      ],
      [
        null,
        null,
        null,
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null
      ],
      [
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "S",
          "color": "white"
        },
        {
          "type": "P",
          "color": "white"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        }
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        }
      ],
      [
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        {
          "type": "S",
          "color": "black"
        },
        null
      ],
      [
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        null,
        {
          "type": "R",
          "color": "black"
        }
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 6
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 0
        }
      },
      {
        "from": {
          "row": 1,
          "col": 1
        },
        "to": {
          "row": 2,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 1
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 0
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 0,
          "col": 7
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 0
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 4
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 7,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 1
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 2
        }
      }
    ],
    "streakTier": "foundation"
  },
  {
    "id": 20051,
    "title": "Game-Blunder Promotion (3454d744-3d4f-4dff-9f7d-5e6fa7cccfa1)",
    "description": "Black to move. Force the bia through to promotion.",
    "explanation": "After the real game blunder h6-g5, the line starting with g4-f3 clears the promotion path for the bia.",
    "source": "Saved game 3454d744-3d4f-4dff-9f7d-5e6fa7cccfa1 (ply 69)",
    "origin": "real-game",
    "sourceGameId": "3454d744-3d4f-4dff-9f7d-5e6fa7cccfa1",
    "sourcePly": 69,
    "sourceLicense": "internal-real-game",
    "sourceGameUrl": null,
    "theme": "Promotion",
    "motif": "Mined from a real game blunder: forced promotion",
    "tags": [
      "real-game",
      "blunder-punishment",
      "mined-from-game",
      "promotion",
      "middlegame",
      "editorial-live"
    ],
    "positionKey": "{\"board\":[[{\"type\":\"R\",\"color\":\"white\"},null,{\"type\":\"N\",\"color\":\"white\"},null,null,null,{\"type\":\"R\",\"color\":\"white\"},null],[null,null,null,{\"type\":\"K\",\"color\":\"white\"},{\"type\":\"N\",\"color\":\"white\"},{\"type\":\"M\",\"color\":\"white\"},null,null],[{\"type\":\"P\",\"color\":\"white\"},null,null,{\"type\":\"S\",\"color\":\"white\"},null,{\"type\":\"S\",\"color\":\"white\"},null,null],[{\"type\":\"R\",\"color\":\"black\"},null,null,{\"type\":\"P\",\"color\":\"white\"},null,{\"type\":\"P\",\"color\":\"white\"},{\"type\":\"P\",\"color\":\"black\"},null],[{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"P\",\"color\":\"black\"},null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"P\",\"color\":\"black\"},{\"type\":\"PM\",\"color\":\"white\"},null],[null,{\"type\":\"N\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},null,null,null,null],[null,null,{\"type\":\"M\",\"color\":\"black\"},null,{\"type\":\"S\",\"color\":\"black\"},{\"type\":\"K\",\"color\":\"black\"},null,null],[null,null,null,null,{\"type\":\"R\",\"color\":\"black\"},null,null,null]],\"toMove\":\"black\",\"counting\":null}",
    "verification": {
      "engineSource": "local",
      "searchDepth": 1,
      "searchNodes": null,
      "multiPvGap": 37,
      "onlyMoveChainLength": 1,
      "countCriticality": "none",
      "verificationStatus": "solver_verified"
    },
    "duplicateOf": null,
    "difficulty": "beginner",
    "toMove": "black",
    "board": [
      [
        {
          "type": "R",
          "color": "white"
        },
        null,
        {
          "type": "N",
          "color": "white"
        },
        null,
        null,
        null,
        {
          "type": "R",
          "color": "white"
        },
        null
      ],
      [
        null,
        null,
        null,
        {
          "type": "K",
          "color": "white"
        },
        {
          "type": "N",
          "color": "white"
        },
        {
          "type": "M",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "P",
          "color": "white"
        },
        null,
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        {
          "type": "S",
          "color": "white"
        },
        null,
        null
      ],
      [
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        {
          "type": "P",
          "color": "white"
        },
        null,
        {
          "type": "P",
          "color": "white"
        },
        {
          "type": "P",
          "color": "black"
        },
        null
      ],
      [
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "P",
          "color": "black"
        },
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "P",
          "color": "black"
        },
        {
          "type": "PM",
          "color": "white"
        },
        null
      ],
      [
        null,
        {
          "type": "N",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        null,
        null,
        null,
        null
      ],
      [
        null,
        null,
        {
          "type": "M",
          "color": "black"
        },
        null,
        {
          "type": "S",
          "color": "black"
        },
        {
          "type": "K",
          "color": "black"
        },
        null,
        null
      ],
      [
        null,
        null,
        null,
        null,
        {
          "type": "R",
          "color": "black"
        },
        null,
        null,
        null
      ]
    ],
    "setupMoves": [
      {
        "from": {
          "row": 2,
          "col": 5
        },
        "to": {
          "row": 3,
          "col": 5
        }
      },
      {
        "from": {
          "row": 5,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 7,
          "col": 6
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 7,
          "col": 1
        },
        "to": {
          "row": 6,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 4
        }
      },
      {
        "from": {
          "row": 5,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 0,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 4,
          "col": 4
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 3
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 5,
          "col": 2
        },
        "to": {
          "row": 4,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 3
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 5
        },
        "to": {
          "row": 1,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 3,
          "col": 4
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 4,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 3,
          "col": 4
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 4,
          "col": 3
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 2
        }
      },
      {
        "from": {
          "row": 7,
          "col": 4
        },
        "to": {
          "row": 6,
          "col": 5
        }
      },
      {
        "from": {
          "row": 0,
          "col": 0
        },
        "to": {
          "row": 0,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 5,
          "col": 7
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 6,
          "col": 3
        },
        "to": {
          "row": 5,
          "col": 1
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 7,
          "col": 0
        },
        "to": {
          "row": 7,
          "col": 2
        }
      },
      {
        "from": {
          "row": 1,
          "col": 5
        },
        "to": {
          "row": 2,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 4,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      },
      {
        "from": {
          "row": 6,
          "col": 2
        },
        "to": {
          "row": 5,
          "col": 3
        }
      },
      {
        "from": {
          "row": 1,
          "col": 3
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 7,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 4,
          "col": 0
        },
        "to": {
          "row": 2,
          "col": 1
        }
      },
      {
        "from": {
          "row": 3,
          "col": 0
        },
        "to": {
          "row": 3,
          "col": 2
        }
      },
      {
        "from": {
          "row": 0,
          "col": 2
        },
        "to": {
          "row": 1,
          "col": 3
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 7
        }
      },
      {
        "from": {
          "row": 1,
          "col": 2
        },
        "to": {
          "row": 2,
          "col": 3
        }
      },
      {
        "from": {
          "row": 3,
          "col": 2
        },
        "to": {
          "row": 3,
          "col": 0
        }
      },
      {
        "from": {
          "row": 0,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 0
        }
      },
      {
        "from": {
          "row": 7,
          "col": 3
        },
        "to": {
          "row": 6,
          "col": 2
        }
      },
      {
        "from": {
          "row": 2,
          "col": 6
        },
        "to": {
          "row": 1,
          "col": 5
        }
      },
      {
        "from": {
          "row": 7,
          "col": 7
        },
        "to": {
          "row": 7,
          "col": 4
        }
      },
      {
        "from": {
          "row": 2,
          "col": 7
        },
        "to": {
          "row": 3,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 0
        },
        "to": {
          "row": 4,
          "col": 0
        }
      },
      {
        "from": {
          "row": 2,
          "col": 1
        },
        "to": {
          "row": 0,
          "col": 2
        }
      },
      {
        "from": {
          "row": 6,
          "col": 4
        },
        "to": {
          "row": 5,
          "col": 5
        }
      },
      {
        "from": {
          "row": 3,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 6
        },
        "to": {
          "row": 4,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 7
        },
        "to": {
          "row": 5,
          "col": 7
        }
      },
      {
        "from": {
          "row": 5,
          "col": 5
        },
        "to": {
          "row": 6,
          "col": 4
        }
      },
      {
        "from": {
          "row": 0,
          "col": 7
        },
        "to": {
          "row": 0,
          "col": 6
        }
      },
      {
        "from": {
          "row": 4,
          "col": 6
        },
        "to": {
          "row": 3,
          "col": 6
        }
      },
      {
        "from": {
          "row": 5,
          "col": 7
        },
        "to": {
          "row": 4,
          "col": 6
        }
      }
    ],
    "solution": [
      {
        "from": {
          "row": 3,
          "col": 6
        },
        "to": {
          "row": 2,
          "col": 5
        }
      }
    ],
    "streakTier": "foundation"
  }
];
