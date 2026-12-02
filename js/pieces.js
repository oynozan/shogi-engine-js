const SENTE = 0;
const GOTE = 1;
const SIDE_NAMES = ['Sente', 'Gote'];

const EMPTY = 0;
const PAWN = 1;
const LANCE = 2;
const KNIGHT = 3;
const SILVER = 4;
const GOLD = 5;
const BISHOP = 6;
const ROOK = 7;
const KING = 8;
const PRO_PAWN = 9;
const PRO_LANCE = 10;
const PRO_KNIGHT = 11;
const PRO_SILVER = 12;
const HORSE = 13;
const DRAGON = 14;

const PROMOTED = {
    [PAWN]: PRO_PAWN,
    [LANCE]: PRO_LANCE,
    [KNIGHT]: PRO_KNIGHT,
    [SILVER]: PRO_SILVER,
    [BISHOP]: HORSE,
    [ROOK]: DRAGON,
};

const UNPROMOTED = {
    [PRO_PAWN]: PAWN,
    [PRO_LANCE]: LANCE,
    [PRO_KNIGHT]: KNIGHT,
    [PRO_SILVER]: SILVER,
    [HORSE]: BISHOP,
    [DRAGON]: ROOK,
};

// Directions are [rowStep, colStep] as seen by Sente. Row 0 is the top, so forward is -1.
const GOLD_STEPS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0]];
const KING_STEPS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const STRAIGHTS = [[-1, 0], [0, -1], [0, 1], [1, 0]];

// steps: one square in that direction. slides: any number of squares until blocked.
const MOVES = {
    [PAWN]: { steps: [[-1, 0]], slides: [] },
    [LANCE]: { steps: [], slides: [[-1, 0]] },
    [KNIGHT]: { steps: [[-2, -1], [-2, 1]], slides: [] },
    [SILVER]: { steps: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 1]], slides: [] },
    [GOLD]: { steps: GOLD_STEPS, slides: [] },
    [BISHOP]: { steps: [], slides: DIAGONALS },
    [ROOK]: { steps: [], slides: STRAIGHTS },
    [KING]: { steps: KING_STEPS, slides: [] },
    [PRO_PAWN]: { steps: GOLD_STEPS, slides: [] },
    [PRO_LANCE]: { steps: GOLD_STEPS, slides: [] },
    [PRO_KNIGHT]: { steps: GOLD_STEPS, slides: [] },
    [PRO_SILVER]: { steps: GOLD_STEPS, slides: [] },
    [HORSE]: { steps: STRAIGHTS, slides: DIAGONALS },
    [DRAGON]: { steps: DIAGONALS, slides: STRAIGHTS },
};

// A piece is stored as a signed number: +type for Sente, -type for Gote.
function makePiece(type, side) {
    return side === SENTE ? type : -type;
}

function typeOf(piece) {
    return Math.abs(piece);
}

function sideOf(piece) {
    return piece > 0 ? SENTE : GOTE;
}

function opponent(side) {
    return 1 - side;
}

function canPromote(type) {
    return type in PROMOTED;
}

function isPromoted(type) {
    return type in UNPROMOTED;
}

// A captured piece goes to the hand unpromoted.
function unpromote(type) {
    return UNPROMOTED[type] ?? type;
}
