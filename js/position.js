// Uppercase letters are Sente's pieces, lowercase letters are Gote's.
const START_POSITION = [
    'lnsgkgsnl',
    '.r.....b.',
    'ppppppppp',
    '.........',
    '.........',
    '.........',
    'PPPPPPPPP',
    '.B.....R.',
    'LNSGKGSNL',
];

const LETTER_TYPES = {
    p: PAWN,
    l: LANCE,
    n: KNIGHT,
    s: SILVER,
    g: GOLD,
    b: BISHOP,
    r: ROOK,
    k: KING,
};

// Squares are numbered 0 to 80, row by row from the top-left.
function toSquare(row, col) {
    return row * 9 + col;
}

function rowOf(square) {
    return Math.floor(square / 9);
}

function colOf(square) {
    return square % 9;
}

function isOnBoard(row, col) {
    return row >= 0 && row < 9 && col >= 0 && col < 9;
}

class Position {
    constructor() {
        this.board = new Int8Array(81);
        this.hands = [new Uint8Array(8), new Uint8Array(8)]; // hands[side][type] = count
        this.kingSquares = [0, 0];
        this.sideToMove = SENTE;
        this.undoStack = [];

        this.setUp(START_POSITION);
    }

    setUp(rows) {
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 9; col++) {
                const letter = rows[row][col];

                if (letter === '.') {
                    continue;
                }

                const type = LETTER_TYPES[letter.toLowerCase()];
                const side = letter === letter.toUpperCase() ? SENTE : GOTE;
                const square = toSquare(row, col);

                this.board[square] = makePiece(type, side);

                if (type === KING) {
                    this.kingSquares[side] = square;
                }
            }
        }
    }

    makeMove(move) {
        const side = this.sideToMove;
        let moved = EMPTY;
        let captured = EMPTY;

        if (move.drop) {
            this.board[move.to] = makePiece(move.drop, side);
            this.hands[side][move.drop]--;
        } else {
            moved = this.board[move.from];
            captured = this.board[move.to];

            if (captured !== EMPTY) {
                this.hands[side][unpromote(typeOf(captured))]++;
            }

            const type = typeOf(moved);

            this.board[move.to] = move.promote ? makePiece(PROMOTED[type], side) : moved;
            this.board[move.from] = EMPTY;

            if (type === KING) {
                this.kingSquares[side] = move.to;
            }
        }

        this.undoStack.push({ move, moved, captured });
        this.sideToMove = opponent(side);
    }

    unmakeMove() {
        const { move, moved, captured } = this.undoStack.pop();
        const side = opponent(this.sideToMove);

        if (move.drop) {
            this.board[move.to] = EMPTY;
            this.hands[side][move.drop]++;
        } else {
            this.board[move.from] = moved;
            this.board[move.to] = captured;

            if (captured !== EMPTY) {
                this.hands[side][unpromote(typeOf(captured))]--;
            }

            if (typeOf(moved) === KING) {
                this.kingSquares[side] = move.from;
            }
        }

        this.sideToMove = side;
    }

    // Every square the piece on `from` can reach, including squares held by its own side.
    reachableSquares(from) {
        const piece = this.board[from];
        const { steps, slides } = MOVES[typeOf(piece)];
        const row = rowOf(from);
        const col = colOf(from);
        const squares = [];

        // Directions are written for Sente. Gote's are mirrored top to bottom.
        const flip = sideOf(piece) === SENTE ? 1 : -1;

        for (const [rowStep, colStep] of steps) {
            const toRow = row + rowStep * flip;
            const toCol = col + colStep;

            if (isOnBoard(toRow, toCol)) {
                squares.push(toSquare(toRow, toCol));
            }
        }

        for (const [rowStep, colStep] of slides) {
            let toRow = row + rowStep * flip;
            let toCol = col + colStep;

            while (isOnBoard(toRow, toCol)) {
                const square = toSquare(toRow, toCol);
                squares.push(square);

                if (this.board[square] !== EMPTY) {
                    break;
                }

                toRow += rowStep * flip;
                toCol += colStep;
            }
        }

        return squares;
    }

    isAttacked(square, bySide) {
        for (let from = 0; from < 81; from++) {
            const piece = this.board[from];

            if (piece === EMPTY || sideOf(piece) !== bySide) {
                continue;
            }

            if (this.reachableSquares(from).includes(square)) {
                return true;
            }
        }

        return false;
    }

    isInCheck(side) {
        return this.isAttacked(this.kingSquares[side], opponent(side));
    }

    // Identifies the position, to detect repetition.
    key() {
        return [this.sideToMove, ...this.board, ...this.hands[SENTE], ...this.hands[GOTE]].join(',');
    }
}
